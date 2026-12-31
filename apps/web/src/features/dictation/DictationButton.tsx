import { LoaderCircle, Mic, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Button } from '../../components/ui/mimo';
import { startCapture, type Phase } from './capture';
import { speechInsertion } from './transcript';
import './dictation.css';

interface Target {
  before: string;
  after: string;
  remaining?: number;
  preview: (insert: string) => void;
  finish: (insert: string) => void;
}

// Keep the original draft untouched until the final recognition pass. Every
// interim result replaces the previous preview at the same cursor position.
export function textareaTarget(field: HTMLTextAreaElement, preview: (value: string | null) => void,
  commit: (value: string) => void): Target {
  const { value, selectionEnd: at, maxLength } = field;
  const before = value.slice(0, at);
  const after = value.slice(at);
  preview(value);
  return {
    before, after, remaining: maxLength - value.length,
    preview(insert) {
      preview(before + insert + after);
      if (!after) requestAnimationFrame(() => { field.scrollTop = field.scrollHeight; });
    },
    finish(insert) {
      preview(null);
      if (insert) commit(before + insert + after);
      requestAnimationFrame(() => {
        if (!field.isConnected || document.hidden) return;
        field.focus({ preventScroll: true });
        field.setSelectionRange(at + insert.length, at + insert.length);
      });
    },
  };
}

interface Props {
  disabled?: boolean;
  onStart: () => Target;
}

const status = {
  loading: 'Preparing voice typing…',
  permission: 'Waiting for microphone…',
  listening: 'Listening',
  finishing: 'Finishing…',
};

// Keep errors clear of the microphone so a retry is always reachable.
const notice = { id: 'dictation', position: 'top-center' } as const;

export default function DictationButton({ disabled, onStart }: Props) {
  const [phase, setPhase] = useState<Phase>('ready');
  const capture = useRef<ReturnType<typeof startCapture>>();
  const target = useRef<Target>();
  const active = phase !== 'ready';
  const listening = phase === 'listening';

  function finish(insert = '') {
    capture.current?.dispose();
    capture.current = undefined;
    target.current?.finish(insert);
    target.current = undefined;
    setPhase('ready');
  }

  useEffect(() => () => capture.current?.dispose(), []);
  useEffect(() => {
    if (!active) return;
    if (disabled) { finish(); return; }
    function cancel(event: KeyboardEvent) {
      if (event.key === 'Escape') finish();
    }
    document.addEventListener('keydown', cancel);
    return () => document.removeEventListener('keydown', cancel);
  }, [active, disabled]);

  function start() {
    toast.dismiss(notice.id);
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode ||
        !window.WebAssembly || !window.DecompressionStream || !window.Worker) {
      toast.error('Voice typing needs a recent browser with microphone support over HTTPS.', notice);
      return;
    }
    const field = onStart();
    target.current = field;
    let last = '';
    function update(speech: string, final = false) {
      const { insert, full } = speechInsertion(field.before, field.after, speech, field.remaining);
      last = insert;
      if (full) {
        finish(insert);
        toast('Character limit reached. Dictation stopped.', notice);
      } else if (final) finish(insert);
      else field.preview(insert);
    }
    try {
      capture.current = startCapture({
        phase: setPhase,
        text: update,
        done: speech => update(speech, true),
        error: message => { finish(last); toast.error(message, notice); },
      });
    } catch {
      finish();
      toast.error('Couldn’t start voice typing in this browser.', notice);
    }
  }

  const label = listening ? 'Stop dictation' : active ? 'Cancel dictation' : 'Dictate in English';
  return <span className="dictation-control">
    <Button variant="ghost" size="icon" className="dictation-trigger" disabled={disabled}
      data-phase={phase} aria-label={label}
      title={active ? label : 'Dictate in English on this device · 35 MB on first use'}
      onClick={() => listening ? capture.current?.stop() : active ? finish() : start()}>
      {listening ? <Square size={17} fill="currentColor" /> : active ? <X size={20} /> : <Mic size={21} />}
    </Button>
    {phase !== 'ready' && <span className="dictation-status">
      {listening ? <span className="dictation-wave" aria-hidden="true"><i /><i /><i /><i /><i /></span>
        : <LoaderCircle className="dictation-spinner" size={16} aria-hidden="true" />}
      <span role="status">{status[phase]}</span>
      {listening && <button type="button" aria-label="Cancel dictation" title="Cancel dictation" onClick={() => finish()}><X size={16} /></button>}
    </span>}
  </span>;
}
