import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from '@tiptap/markdown';
import { Bold, Italic, Strikethrough, Code, Undo2, Redo2 } from 'lucide-react';
import type { Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import DictationButton from '../dictation/DictationButton';
import './journal-editor.css';

interface Props {
  content: string;
  format: 'plain' | 'markdown';
  disabled: boolean;
  onDictatingChange: (active: boolean) => void;
  onChange: (markdown: string, empty: boolean) => void;
}
const blocks = [
  ['paragraph', 'Text'], ['heading1', 'Heading 1'], ['heading2', 'Heading 2'],
  ['heading3', 'Heading 3'], ['bulletList', 'Bullet list'],
  ['orderedList', 'Numbered list'], ['blockquote', 'Quote'],
] as const;

function setBlock(editor: Editor, value: string) {
  const chain = editor.chain().focus();
  if (value === 'bulletList') chain.toggleBulletList().run();
  else if (value === 'orderedList') chain.toggleOrderedList().run();
  else if (value === 'blockquote') chain.clearNodes().toggleBlockquote().run();
  else if (value.startsWith('heading')) chain.clearNodes().setHeading({ level: Number(value.at(-1)) as 1 | 2 | 3 }).run();
  else chain.clearNodes().setParagraph().run();
}

// Render the tentative words at the caret without writing them into the
// Markdown document or the undo stack. Only the final text is one edit.
function journalTarget(editor: Editor, setDictating: Props['onDictatingChange']) {
  const { $to } = editor.state.selection;
  const at = $to.pos;
  const key = new PluginKey<DecorationSet>('dictation');
  editor.registerPlugin(new Plugin({
    key,
    state: {
      init: () => DecorationSet.empty,
      apply: (transaction, previous) => transaction.getMeta(key) ?? previous,
    },
    props: {
      attributes: { 'aria-readonly': 'true' },
      decorations: state => key.getState(state),
    },
  }));
  editor.setEditable(false, false);
  setDictating(true);
  return {
    before: $to.nodeBefore?.text ?? '',
    after: $to.nodeAfter?.text ?? '',
    preview(insert: string) {
      const word = document.createElement('span');
      word.className = 'dictation-preview';
      word.textContent = insert;
      const decorations = DecorationSet.create(editor.state.doc, [Decoration.widget(at, word)]);
      editor.view.dispatch(editor.state.tr.setMeta(key, decorations));
      word.scrollIntoView({ block: 'nearest' });
    },
    finish(insert: string) {
      editor.unregisterPlugin(key);
      editor.setEditable(true, false);
      setDictating(false);
      if (insert) {
        const edit = closeHistory(editor.state.tr).insertText(insert, at, at);
        edit.setSelection(TextSelection.create(edit.doc, at + insert.length));
        editor.view.dispatch(edit.scrollIntoView());
      }
      if (!document.hidden) editor.commands.focus();
    },
  };
}

export default function JournalEditor({ content, format, disabled, onDictatingChange, onChange }: Props) {
  const notify = useRef(onChange);
  notify.current = onChange;
  const [slashOpen, setSlashOpen] = useState(false);
  const slashVisible = useRef(false);
  const [selected, setSelected] = useState(0);
  const [menuPosition, setMenuPosition] = useState({ top: 64, left: 24 });
  const blockMenu = useRef<HTMLDivElement>(null);
  const selection = useRef(0);
  const choose = useRef<(value: string) => void>(() => {});
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false, underline: false }),
      Placeholder.configure({ placeholder: 'Write something… or type / for blocks' }),
      Markdown,
    ],
    content: format === 'markdown' ? content : {
      type: 'doc',
      content: content.split('\n').map(line => ({
        type: 'paragraph', ...(line ? { content: [{ type: 'text', text: line }] } : {}),
      })),
    },
    contentType: format === 'markdown' ? 'markdown' : 'json',
    autofocus: false,
    editable: !disabled,
    immediatelyRender: false,
    editorProps: {
      attributes: { role: 'textbox', 'aria-label': 'Journal entry', 'aria-multiline': 'true', spellcheck: 'true' },
      handleKeyDown: (_view, event) => {
        if (!slashVisible.current) return false;
        if (event.key === 'Escape') {
          slashVisible.current = false;
          setSlashOpen(false);
          return true;
        }
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          selection.current = (selection.current + (event.key === 'ArrowDown' ? 1 : blocks.length - 1)) % blocks.length;
          setSelected(selection.current);
          return true;
        }
        if (event.key === 'Enter') {
          choose.current(blocks[selection.current][0]);
          return true;
        }
        return false;
      },
    },
    onCreate: ({ editor }) => {
      notify.current(editor.getMarkdown(), !editor.getText().trim());
    },
    onSelectionUpdate: ({ editor }) => {
      if (slashVisible.current && editor.state.selection.$from.parent.textContent !== '/') {
        slashVisible.current = false;
        setSlashOpen(false);
      }
    },
    onUpdate: ({ editor }) => {
      notify.current(editor.getMarkdown(), !editor.getText().trim());
      const open = editor.state.selection.$from.parent.textContent === '/';
      if (open && !slashVisible.current) { selection.current = 0; setSelected(0); }
      slashVisible.current = open;
      setSlashOpen(open);
      if (open) {
        const root = editor.view.dom.closest('.journal-tiptap')?.getBoundingClientRect();
        const caret = editor.view.coordsAtPos(editor.state.selection.from);
        if (root) setMenuPosition({
          top: caret.bottom - root.top + 8,
          left: Math.max(8, Math.min(caret.left - root.left, root.width - 220)),
        });
      }
    },
  });
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold'), italic: editor?.isActive('italic'),
      strike: editor?.isActive('strike'), code: editor?.isActive('code'),
      block: blocks.find(([key]) => key.startsWith('heading')
        ? editor?.isActive('heading', { level: Number(key.at(-1)) })
        : key !== 'paragraph' && editor?.isActive(key))?.[0] ?? 'paragraph',
      canUndo: editor?.can().undo(), canRedo: editor?.can().redo(),
    }),
  });
  useEffect(() => { editor?.setEditable(!disabled); }, [editor, disabled]);
  useEffect(() => {
    const menu = blockMenu.current;
    const item = menu?.querySelector<HTMLElement>('.is-selected');
    if (!menu || !item) return;
    if (item.offsetTop < menu.scrollTop) menu.scrollTop = item.offsetTop;
    else if (item.offsetTop + item.offsetHeight > menu.scrollTop + menu.clientHeight) {
      menu.scrollTop = item.offsetTop + item.offsetHeight - menu.clientHeight;
    }
  }, [selected, slashOpen]);

  choose.current = value => {
    if (!editor || disabled) return;
    const { $from } = editor.state.selection;
    if ($from.parent.textContent === '/') {
      editor.commands.deleteRange({ from: $from.start(), to: $from.end() });
    }
    setBlock(editor, value);
    slashVisible.current = false;
    setSlashOpen(false);
  };
  if (!editor) return <div className="journal-document" role="status">Opening editor…</div>;
  const tools = [
    { label: 'Bold', icon: Bold, active: state?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: 'Italic', icon: Italic, active: state?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Strikethrough', icon: Strikethrough, active: state?.strike, run: () => editor.chain().focus().toggleStrike().run() },
    { label: 'Inline code', icon: Code, active: state?.code, run: () => editor.chain().focus().toggleCode().run() },
  ];
  return <div className="journal-tiptap">
    <div className="journal-format-bar" role="group" aria-label="Text formatting">
      <DictationButton disabled={disabled} onStart={() => {
        slashVisible.current = false;
        setSlashOpen(false);
        return journalTarget(editor, onDictatingChange);
      }} />
      <span className="journal-tool-divider" />
      <select aria-label="Block type" value={state?.block} disabled={disabled} onChange={event => setBlock(editor, event.target.value)}>
        {blocks.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <span className="journal-tool-divider" />
      {tools.map(({ label, icon: Icon, active, run }) => <button key={label} type="button" aria-label={label} title={label} aria-pressed={!!active} disabled={disabled} onMouseDown={event => event.preventDefault()} onClick={run}><Icon size={17} /></button>)}
      <span className="journal-tool-divider" />
      <button type="button" aria-label="Undo" title="Undo" disabled={disabled || !state?.canUndo} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17} /></button>
      <button type="button" aria-label="Redo" title="Redo" disabled={disabled || !state?.canRedo} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17} /></button>
    </div>
    {slashOpen && !disabled && <div ref={blockMenu} className="journal-block-menu" style={menuPosition} role="group" aria-label="Insert a block">
      <span>Choose a block</span>
      {blocks.map(([value, label], index) => <button key={value} type="button" className={selected === index ? 'is-selected' : ''} onMouseDown={event => event.preventDefault()} onClick={() => choose.current(value)}>{label}</button>)}
    </div>}
    <div className="journal-document">
      <EditorContent editor={editor} className="journal-document-body" />
    </div>
  </div>;
}
