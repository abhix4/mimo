import React from "react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { SiGmail } from "react-icons/si";
import { login } from "./auth";

function Login({ showInvitation = true }) {
  const handleLogin = async () => {
    await login();
  };

  return (
    <div className="flex flex-col items-center gap-4 py-6 px-2 md:py-6 md:px-8">
      {showInvitation && <div className="text-center space-y-4">
        <h2 className="meadow-invitation">
          A little space for what’s on your mind.
        </h2>
    
      </div>}

      <Dialog>
        <DialogTrigger asChild>
          <Button
            className="meadow-cta meadow-journal-cta btn btn--primary"
          >
            Start your journal
          </Button>
        </DialogTrigger>

        <DialogContent className="meadow-dialog meadow-login-dialog">
          <DialogHeader className="meadow-login-header items-center space-y-0">
            <img src="/mimo.webp" alt="Mimo" width="120" height="80" className="h-20 w-[120px] object-contain" />
            <DialogTitle className="meadow-dialog-title">
              Welcome to <span>Mimo</span>
            </DialogTitle>
            <DialogDescription className="meadow-dialog-copy">
              Save a thought, revisit a memory, or reflect with Mimo.
            </DialogDescription>
          </DialogHeader>
          <Button onClick={handleLogin} className="meadow-google">
            <SiGmail className="text-lg md:text-xl text-red-500" />
            Continue with Google
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Login;
