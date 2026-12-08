import * as Dropdown from '@radix-ui/react-dropdown-menu';
import type { Thought } from '@wishper/contracts';
import JournalSticker, { getJournalSticker, journalStickers } from './JournalSticker';

export default function JournalEmojiPicker({ value, onChange, disabled }: {
  value: Thought['emoji']; onChange: (value: Thought['emoji']) => void; disabled: boolean;
}) {
  const selected = getJournalSticker(value);
  return <Dropdown.Root>
    <Dropdown.Trigger asChild>
      <button type="button" className="journal-emoji-trigger" disabled={disabled} aria-label={`Choose journal sticker: ${selected.label}`}><JournalSticker value={value} /></button>
    </Dropdown.Trigger>
    <Dropdown.Portal>
      <Dropdown.Content className="journal-emoji-menu" sideOffset={8} collisionPadding={12} align="start" aria-label="Journal stickers">
        {journalStickers.map(({ value: emoji, label }) => <Dropdown.Item key={emoji} className="journal-emoji-option" onSelect={() => onChange(emoji)} aria-label={label} title={label} data-selected={selected.value === emoji}>
          <JournalSticker value={emoji} />{selected.value === emoji && <span className="sr-only">Selected</span>}
        </Dropdown.Item>)}
      </Dropdown.Content>
    </Dropdown.Portal>
  </Dropdown.Root>;
}
