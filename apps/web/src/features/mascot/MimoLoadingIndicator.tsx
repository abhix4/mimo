import { MimoMascot } from './MimoMascot';
import './loading-indicator.css';

export default function MimoLoadingIndicator({ message, label }: { message: string; label?: string }) {
  return <div className="journal-loading" role="status">
    <div className="journal-loading-mascot" aria-hidden="true"><MimoMascot expression="thinking" /></div>
    <p aria-hidden={label ? true : undefined}>
      {message}<span className="thought-loading-dots" aria-hidden="true"><i /><i /><i /></span>
    </p>
    {label && <span className="sr-only">{label}</span>}
  </div>;
}
