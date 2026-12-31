import * as Dialog from '@radix-ui/react-dialog';
import { Mic, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/mimo';
import { MimoMascot } from '../mascot/MimoMascot';
import { startCapture, type Phase } from './capture';
import './dictation.css';

interface Props {
  disabled?: boolean;
  remaining?: number;
  onInsert: (text: string) => void;
  focusDraft: () => void;
}

const headings: Record<Phase, string> = {
  ready: 'Dictate in English',
  loading: 'Preparing English dictation…',
  permission: 'Waiting for your microphone…',
  listening: 'Listening…',
  finishing: 'Finishing your transcript…',
  review: 'Review your words',
};

export default function DictationButton({ disabled, remaining, onInsert, focusDraft }: Props) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('ready');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const capture = useRef<ReturnType<typeof startCapture>>();
  const transcript = useRef<HTMLTextAreaElement>(null);
  const inserted = useRef(false);
  const overLimit = remaining != null && text.trim().length > remaining;
  const full = remaining != null && remaining <= 0;
  const listening = phase === 'listening';

  useEffect(() => () => capture.current?.dispose(), []);
  useEffect(() => {
    const field = transcript.current;
    if (field && listening) field.scrollTop = field.scrollHeight;
  }, [listening, text]);

  function changeOpen(next: boolean) {
    if (next) {
      inserted.current = false;
      setPhase('ready');
      setText('');
      setError('');
    } else {
      capture.current?.dispose();
      capture.current = undefined;
    }
    setOpen(next);
  }

  function start() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode ||
        !window.WebAssembly || !window.DecompressionStream || !window.Worker) {
      setError('Voice typing needs a recent browser with microphone support over HTTPS.');
      return;
    }
    setError('');
    let partial = '';
    try {
      capture.current = startCapture({
        phase: setPhase,
        text: value => { partial = value; setText(value); },
        error: message => { setError(message); setPhase(partial ? 'review' : 'ready'); },
      });
    } catch {
      setError('Couldn’t start voice typing in this browser.');
    }
  }

  return <Dialog.Root open={open} onOpenChange={changeOpen}>
    <Dialog.Trigger asChild>
      <Button variant="ghost" size="icon" className="dictation-trigger" disabled={disabled || full}
        aria-label="Dictate in English" title="Dictate in English"><Mic size={21} /></Button>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="mimo-modal-overlay" />
      <Dialog.Content className="mimo-ui mimo-modal dictation-dialog"
        onCloseAutoFocus={event => {
          if (inserted.current) { event.preventDefault(); focusDraft(); }
        }}>
        <Dialog.Close className="mimo-modal-close" aria-label="Cancel dictation"><X size={20} /></Dialog.Close>
        <div aria-hidden="true" className="dictation-mascot">
          <MimoMascot expression={listening ? 'listening' : phase === 'review' ? 'happy' : 'curious'} />
        </div>
        <Dialog.Title aria-live="polite">{headings[phase]}</Dialog.Title>
        <Dialog.Description>
          {phase === 'ready' ? 'Audio stays on this device. First use downloads about 35 MB.'
            : phase === 'loading' ? 'The first download may take a moment.'
            : phase === 'review' ? 'Edit the transcript before adding it to your draft.'
            : 'Your voice is processed on this device.'}
        </Dialog.Description>
        {(listening || phase === 'finishing' || phase === 'review' || text) &&
          <textarea ref={transcript} aria-label="Transcript" readOnly={phase !== 'review'} rows={4}
            value={text} onChange={event => setText(event.target.value)} placeholder="Your words will appear here…" />}
        {error && <p role="alert">{error}</p>}
        {phase === 'review' && overLimit && <p role="alert">Shorten the transcript to {remaining} {remaining === 1 ? 'character' : 'characters'}.</p>}
        {phase === 'review' ? <Button disabled={disabled || !text.trim() || overLimit} onClick={() => {
          onInsert(text.trim());
          inserted.current = true;
          changeOpen(false);
        }}>Add to draft</Button>
          : listening ? <Button onClick={() => capture.current?.stop()}><Square size={16} fill="currentColor" />Stop</Button>
          : phase === 'ready' ? <Button onClick={() => { setText(''); start(); }}><Mic size={20} />Start dictation</Button>
          : <Dialog.Close asChild><Button variant="secondary">Cancel</Button></Dialog.Close>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
