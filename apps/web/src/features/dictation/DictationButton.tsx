import { Check, Download, LoaderCircle, LockKeyhole, Mic, Pause, Play, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Button, useReducedMotionPreference } from '../../components/ui/mimo';
import { startCapture, type Phase } from './capture';
import { speechInsertion } from './transcript';
import { elapsedTime } from './meter';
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

const emptyMeter = { samples: 0, bars: Array<number>(80).fill(0) };

// Keep errors clear of the microphone so a retry is always reachable.
const notice = { id: 'dictation', position: 'top-center' } as const;

export default function DictationButton({ disabled, onStart }: Props) {
  const [phase, setPhase] = useState<Phase>('ready');
  const capture = useRef<ReturnType<typeof startCapture>>();
  const target = useRef<Target>();
  const active = phase !== 'ready';
  const [progress, setProgress] = useState<number>();
  const [meter, setMeter] = useState(emptyMeter);
  const reducedMotion = useReducedMotionPreference();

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
    setProgress(undefined);
    setMeter(emptyMeter);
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
        progress: setProgress,
        meter: (samples, levels) => setMeter(previous => ({
          samples, bars: previous.bars.slice(levels.length).concat(levels),
        })),
        text: update,
        done: speech => update(speech, true),
        error: message => { finish(last); toast.error(message, notice); },
      });
    } catch {
      finish();
      toast.error('Couldn’t start voice typing in this browser.', notice);
    }
  }

  if (phase === 'ready') return <Button className="dictation-trigger" variant="ghost" size="icon"
    aria-label="Dictate in English" title="Dictate in English on this device · 35 MB on first use"
    disabled={disabled} onClick={start}>
    <Mic size={21} strokeWidth={2.25} aria-hidden="true" />
    <span>Dictate</span>
  </Button>;

  const paused = phase === 'paused';
  const recording = paused || phase === 'listening';
  const downloading = phase === 'loading' && progress != null && progress < 100;
  const status = downloading ? 'Downloading English'
    : phase === 'permission' ? 'Allow microphone access'
    : phase === 'finishing' ? 'Finishing up…'
    : 'Preparing voice typing…';

  return <div className="dictation-session" data-phase={phase} role="group" aria-label="Voice typing">
    {recording && <div className="dictation-heading">
      <span className="dictation-state" role="status">{paused ? 'Paused' : 'Listening'}</span>
      <span className="dictation-time" role="timer">{elapsedTime(meter.samples)}</span>
      <span className="dictation-private"><LockKeyhole size={14} aria-hidden="true" />On device</span>
    </div>}
    <div className="dictation-tools">
      <Button variant="ghost" size="icon" className="dictation-cancel" autoFocus
        aria-label="Cancel dictation" title="Cancel dictation (Esc)" onClick={() => finish()}>
        <X size={20} aria-hidden="true" />
      </Button>
      {recording ? <>
        <div className="dictation-meter" aria-hidden="true">
          {reducedMotion ? <Mic size={20} /> : meter.bars.map((level, index) =>
            <i key={index} style={{ height: 4 + Math.round(level * 28), opacity: .3 + level * .7 }} />)}
        </div>
        <Button variant="ghost" size="icon" className="dictation-pause"
          title={paused ? 'Resume dictation' : 'Pause dictation'}
          aria-label={paused ? 'Resume dictation' : 'Pause dictation'}
          onClick={() => capture.current?.setPaused(!paused)}>
          {paused ? <Play size={18} fill="currentColor" aria-hidden="true" />
            : <Pause size={18} fill="currentColor" aria-hidden="true" />}
        </Button>
        <Button className="dictation-done" size="small" title="Stop dictation"
          onClick={() => capture.current?.stop()}>
          <Check size={19} strokeWidth={3} aria-hidden="true" />Done
        </Button>
      </> : <div className="dictation-wait">
        {downloading ? <Download size={20} aria-hidden="true" /> :
          phase === 'permission' ? <Mic size={20} aria-hidden="true" /> :
          <LoaderCircle className="dictation-spinner" size={20} aria-hidden="true" />}
        <div>
          <span role="status">{status}</span>
          {downloading && <progress max={100} value={progress} aria-label="English model download" />}
        </div>
        {downloading && <span className="dictation-time">{progress}%</span>}
      </div>}
    </div>
  </div>;
}
