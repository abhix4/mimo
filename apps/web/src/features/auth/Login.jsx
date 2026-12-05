import React from "react";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
import { SiGmail } from "react-icons/si";
import { login } from "./auth";

function Login() {
  const handleLogin = async () => {
    await login();
  };

  return (
    <div className="flex flex-col items-center gap-4 py-6 px-2 md:py-6 md:px-8">
      <div className="text-center space-y-4">
        <h2 className="meadow-invitation">
          A little space for what’s on your mind.
        </h2>
    
      </div>

      <Dialog>
        <DialogTrigger asChild>
          <Button
            className="meadow-cta"
          >
            Start your journal
          </Button>
        </DialogTrigger>

        <DialogContent className="meadow-dialog">
          <div className="relative w-full h-full overflow-hidden">
            {/* Background SVG */}
       

            {/* Content */}
            <div className="relative z-10">
              <DialogHeader className="items-center pt-6">
                <img src="/mimo.png" alt="Mimo" width="120" height="80" className="h-20 w-[120px] object-contain" />
                <DialogTitle className="meadow-dialog-title text-2xl md:text-3xl text-center pt-2">
                  Welcome to{" "}
                  <span>Mimo</span>
                </DialogTitle>
              </DialogHeader>

              <div className="p-8 space-y-6">
                <div className="text-center space-y-2">
                  <p className="meadow-dialog-copy text-sm md:text-base">
                    Save a thought, revisit a memory, or reflect with Mimo.
                  </p>
                </div>

                <Button
                  onClick={handleLogin}
                  className="meadow-google"
                >
                  <SiGmail className="text-lg md:text-xl text-red-500" />
                  Continue with Google
                </Button>


              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default Login;