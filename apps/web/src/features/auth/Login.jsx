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
import FriendsBanner from '../../components/FriendsBanner';
import { login } from './auth';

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
              <FriendsBanner />
            </div>
            <DialogHeader className="meadow-login-header items-center space-y-0">
              <DialogTitle className="meadow-dialog-title">
                {previewOnly ? 'Try Mimo' : signIn ? 'Sign in to Mimo' : 'Welcome to Mimo'}
              </DialogTitle>
              <DialogDescription className="meadow-dialog-copy">
                {previewOnly
                  ? 'Google sign-in is unavailable in this preview. You can still try a writing prompt without saving your answers.'
                  : signIn ? 'Pick up where you left off in your journal.' : 'Sign in to save your journal entries and conversations.'}
              </DialogDescription>
            </DialogHeader>
            {failed && <p role="alert" className="mimo-field-error">We couldn’t start sign-in. Please try again.</p>}
            {!previewOnly && <Button onClick={handleLogin} className="meadow-google" disabled={pending}>
              <FcGoogle size={21} aria-hidden="true" />
              {pending ? 'Opening Google…' : 'Continue with Google'}
            </Button>}
            <Link to="/onboarding/preview" className="meadow-preview-link">
              Try without signing in <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </DialogContent>
        </Dialog>}
    </div>
  );
}

export default Login;
