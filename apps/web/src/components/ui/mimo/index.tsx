import { Link } from 'react-router-dom';
import { forwardRef, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Check, Flower2, X } from 'lucide-react';
import '../../../styles/tokens.css';
import '../../../styles/mimo.css';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'normal' | 'small' | 'icon';
}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ variant = 'primary', size = 'normal', className = '', type = 'button', ...props }, ref) {
  return <button ref={ref} type={type} className={`mimo-button mimo-button--${variant} mimo-button--${size} ${className}`} {...props} />;
});
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`mimo-card ${className}`} {...props} />;
}
interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> { label: string; hint?: string; error?: string }
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField({ label, hint, error, id, className = '', ...props }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className={`mimo-field ${className}`}>
    <label htmlFor={fieldId}>{label}</label>
    <input ref={ref} id={fieldId} aria-invalid={!!error} aria-describedby={error || hint ? `${fieldId}-hint` : undefined} {...props} />
    {(hint || error) && <p id={`${fieldId}-hint`} className={error ? 'mimo-field-error' : 'mimo-field-hint'} role={error ? 'alert' : undefined}>{error ?? hint}</p>}
  </div>;
});
interface AutoResizeTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label: string; value: string; maxHeight?: number }
export const AutoResizeTextarea = forwardRef<HTMLTextAreaElement, AutoResizeTextareaProps>(function AutoResizeTextarea({ label, value, maxHeight = 144, id, className = '', ...props }, ref) {
  const generated = useId();
  const fieldId = id ?? generated;
  const element = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => element.current!);
  useLayoutEffect(() => {
    const textarea = element.current;
    if (!textarea) return;
    function resize(field: HTMLTextAreaElement) {
      field.style.height = 'auto';
      const height = field.scrollHeight + 4;
      field.style.height = `${Math.min(height, maxHeight)}px`;
      field.style.overflowY = height > maxHeight ? 'auto' : 'hidden';
    }
    resize(textarea);
    // The inline microphone controls can change wrapping without changing text.
    let width = textarea.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (textarea.offsetWidth === width) return;
      width = textarea.offsetWidth;
      resize(textarea);
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, [value, maxHeight]);
  return <div className={`mimo-field ${className}`}><label htmlFor={fieldId}>{label}</label><textarea ref={element} id={fieldId} rows={1} value={value} {...props} /></div>;
});
export function Progress({ value, max = 5, label = 'Your journey' }: { value: number; max?: number; label?: string }) {
  const boundedMax = Math.max(1, max);
  const progress = Math.min(boundedMax, Math.max(0, value));
  return <div className="mimo-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={boundedMax} aria-valuenow={progress}>
    <div className="mimo-progress-fill" style={{ width: `${progress / boundedMax * 100}%` }}><span /></div>
  </div>;
}
interface ChoiceProps { name: string; value: string; checked: boolean; title: string; description?: string; icon: ReactNode; tone?: string; onChange: () => void }
export function Choice({ name, value, checked, title, description, icon, tone = 'sage', onChange }: ChoiceProps) {
  return <label className={`mimo-choice ${checked ? 'is-selected' : ''}`}>
    <input type="radio" name={name} value={value} checked={checked} onChange={onChange} />
    <span className={`mimo-choice-icon mimo-tone-${tone}`} aria-hidden="true">{icon}</span>
    <span className="mimo-choice-copy"><span className="mimo-choice-title">{title}</span>{description && <span className="mimo-choice-description">{description}</span>}</span>
    <span className="mimo-choice-check" aria-hidden="true">{checked && <Check size={15} strokeWidth={3} />}</span>
  </label>;
}
export function Tooltip({ content, children }: { content: string; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return <span className="mimo-tooltip-anchor" tabIndex={0} aria-describedby={open ? id : undefined} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
    {children}{open && <span className="mimo-tooltip" role="tooltip" id={id}>{content}</span>}
  </span>;
}
export function Navigation({ children, brand = 'Mimo', brandHref }: { children?: ReactNode; brand?: string; brandHref?: string }) {
  const wordmark = <><img src="/mimo.webp" alt="" width="54" height="36" /><span className="mimo-wordmark-label">{brand}</span></>;
  return <nav className="mimo-navigation" aria-label="Main navigation">
    {brandHref ? <Link className="mimo-wordmark" to={brandHref} aria-label="Mimo home">{wordmark}</Link> : <span className="mimo-wordmark">{wordmark}</span>}
    <div className="mimo-navigation-actions">{children}</div>
  </nav>;
}
export function Dialog({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children?: ReactNode }) {
  return <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}><DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="mimo-dialog-overlay" />
    <DialogPrimitive.Content className="mimo-ui mimo-dialog">
      <DialogPrimitive.Title className="mimo-dialog-title">{title}</DialogPrimitive.Title>
      <DialogPrimitive.Description className="mimo-dialog-description">{description}</DialogPrimitive.Description>
      {children}
      <DialogPrimitive.Close asChild><Button variant="ghost" size="icon" className="mimo-dialog-close" aria-label="Close dialog"><X size={20} /></Button></DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal></DialogPrimitive.Root>;
}

export { useReducedMotionPreference } from './useReducedMotion';
