import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FcGoogle } from 'react-icons/fc';
import { ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../../components/ui/dialog';
import BunnyFace from '../../components/BunnyFace';
import crumb from '../../assets/crumb.svg';
import { login } from './auth';

function JournalCover() {
  return (
    <svg viewBox="0 -16 320 196" aria-hidden="true">
      <ellipse cx="165" cy="174" rx="75" ry="65" fill="#f69361"/>
      <g transform="rotate(8 155 95)">
        <svg x="83" y="2" width="158" height="158"><BunnyFace mood="happy" /></svg>
      </g>
      <g transform="rotate(-3 160 166)">
        <path fill="#fff1c4" d="M39 120q73-15 121 13 49-28 121-12v60H39Z" />
        <path fill="#0d96ed" d="M33 130q0-9 9-8l118 21 115-20q11-3 11 8v61H33Z" />
        <path fill="#0972dc" d="M160 143q63-14 115-20 11-3 11 8v61H160Z"/>
        <path fill="#0a50a7" d="M149 141q11-7 22 0v56h-22Z" />
        <path fill="#fd4761" d="M219 124h16v34l-8-6-8 6Z"/>
        <path d="M51 134q30 3 60 11" fill="none" stroke="#78d4ff" strokeWidth="6" strokeLinecap="round" />
        <g fill="#ffb07f">
          <ellipse cx="44" cy="150" rx="24" ry="18" transform="rotate(20 44 150)" />
          <ellipse cx="278" cy="150" rx="24" ry="18" transform="rotate(-20 278 150)" />
        </g>
      </g>
      <image href={crumb} x="14" y="61" width="80" height="72" transform="translate(108 0) scale(-1 1)" />
      <path d="M251 67q3-9 9-16m4 26 13-6" stroke="#ffbf18" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function Login({ showInvitation = true, signIn = false }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const previewOnly = import.meta.env.VITE_MIMO_PREVIEW === 'true';
  const start = <>
    <svg aria-hidden="true" width="27" viewBox="0 0 32 32" className="start-pencil">
      <g transform="translate(16 16) rotate(41)">
        <path fill="#ffcb14" d="M-6-11H6v20H-6z"/>
        <path fill="#ff962b" d="M2-11h4V9H2Z"/>
        <path fill="#ff6372" d="M-6-11v-4q0-4 4-4h4q4 0 4 4v4Z"/>
        <path fill="white" d="M-6-12H6v4H-6Z"/>
        <path fill="#ffecb6" d="M-6 9 0 19 6 9Z"/>
        <path fill="#142755" d="M-2.6 15H2.6L0 20Z"/>
      </g>
    </svg>
    Start your journal
  </>;
  const handleLogin = async () => {
    setFailed(false);
    setPending(true);
    try {
      const { error } = await login();
      if (error) setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  return (
    <div className={signIn ? 'landing-sign-in' : 'flex flex-col items-center gap-4 py-6 px-2 md:py-6 md:px-8'}>
      {showInvitation && <h2 className="meadow-invitation text-center">A little space for what’s on your mind.</h2>}
      {previewOnly && !signIn
        ? <Link className="meadow-cta" to="/onboarding/preview">{start}</Link>
        : <Dialog onOpenChange={() => setFailed(false)}>
          <DialogTrigger asChild>
            {signIn
              ? <button type="button"><FcGoogle size={19} aria-hidden="true" />Sign in</button>
              : <button className="meadow-cta" type="button">{start}</button>}
          </DialogTrigger>
          <DialogContent className="meadow-dialog meadow-login-dialog">
            <div className="meadow-login-scene" aria-hidden="true">
              <JournalCover />
            </div>
            <DialogHeader className="meadow-login-header items-center space-y-0">
              <DialogTitle className="meadow-dialog-title">
                {previewOnly ? 'Try Mimo' : signIn ? 'Sign in to Mimo' : 'Welcome to Mimo'}
              </DialogTitle>
              <DialogDescription className="meadow-dialog-copy">
                {previewOnly
                  ? 'Google sign-in is off in this preview. You can still try a page without saving it.'
                  : signIn ? 'Use the Google account you started your journal with.' : 'Sign in to save your entries and chats.'}
              </DialogDescription>
            </DialogHeader>
            {failed && <p role="alert" className="mimo-field-error">We couldn’t start sign-in. Please try again.</p>}
            {!previewOnly && <Button onClick={handleLogin} className="meadow-google" disabled={pending}>
              <FcGoogle size={21} aria-hidden="true" />
              {pending ? 'Opening Google…' : 'Continue with Google'}
            </Button>}
            <Link to="/onboarding/preview" className="meadow-preview-link">
              {previewOnly ? 'Try a writing prompt' : 'Try without signing in'} <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </DialogContent>
        </Dialog>}
    </div>
  );
}

export default Login;
