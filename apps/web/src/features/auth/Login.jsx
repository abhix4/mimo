import { useState } from "react";
import MimoGuide from "../landing/MimoGuide";
import JournalSticker from "../thoughts/JournalSticker";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { FcGoogle } from "react-icons/fc";
import { ArrowRight } from "lucide-react";
import { login } from "./auth";

function Login({ showInvitation = true, signIn = false }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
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
    <div className={signIn ? "landing-sign-in" : "flex flex-col items-center gap-4 py-6 px-2 md:py-6 md:px-8"}>
      {showInvitation && <div className="text-center space-y-4">
        <h2 className="meadow-invitation">
          A little space for what’s on your mind.
        </h2>
      </div>}

      <Dialog onOpenChange={() => setFailed(false)}>
        <DialogTrigger asChild>
          {signIn ? (
            <button type="button" className="world-back"><FcGoogle size={19} aria-hidden="true" />Sign in</button>
          ) : (
            <Button className="meadow-cta meadow-journal-cta btn btn--primary">
              Start your journal <ArrowRight size={19} aria-hidden="true" />
            </Button>
          )}
        </DialogTrigger>

        <DialogContent className="meadow-dialog meadow-login-dialog">
          <div className="meadow-login-scene" aria-hidden="true">
            <JournalSticker value="📔" />
          </div>
          <DialogHeader className="meadow-login-header items-center space-y-0">
            <DialogTitle className="meadow-dialog-title">
              {signIn ? 'Sign in to Mimo' : 'Welcome to Mimo'}
            </DialogTitle>
            <DialogDescription className="meadow-dialog-copy">
              {signIn ? 'Pick up where you left off in your journal.' : 'Sign in to save your entries and conversations.'}
            </DialogDescription>
          </DialogHeader>
          {failed && <p role="alert" className="mimo-field-error">We couldn’t start sign-in. Please try again.</p>}
          <Button onClick={handleLogin} className="meadow-google" disabled={pending}>
            <FcGoogle size={21} aria-hidden="true" />
            {pending ? 'Opening Google…' : 'Continue with Google'}
          </Button>
          <MimoGuide />
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Login;
