import React, { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { useNavigate } from "react-router-dom";
import { useRecoilState} from "recoil";
import { userState } from "../app/state";
import { useAccount } from "../features/auth/SessionGate";
import { supabase } from "../features/auth/auth";
import { toast } from 'react-hot-toast';
import Mimo from "../features/reflection/Reflection";

function Nav() {
  const navigate = useNavigate();
  const [userData, setUserData] = useRecoilState(userState);
  const { session } = useAccount();
  const isLogged = !!session;

 

  const logout = async () => {
    try {
      await supabase.auth.signOut();
      setUserData({});
      navigate("/");
    } catch (e) {
      toast.error("Failed to logout");
    }
  };

  return (
    <nav className="fixed top-0 w-full z-50 backdrop-blur-sm bg-white/60">
      <div className="max-w-4xl mx-auto px-6 py-4">
        <div className={`flex ${isLogged ? "justify-between": "justify-center"} items-center`}>
          {/* Logo */}
          <div
            onClick={() => navigate("/")}
            className="cursor-pointer group flex items-center gap-2"
          >
            <img src="/mimo.webp" alt="Mimo" width="60" height="40" className="h-12 w-16 object-contain" />
            <span className="text-2xl font-semibold tracking-tight text-[#2d4933]" style={{ fontFamily: "'Outfit', sans-serif" }}>Mimo</span>
          </div>

          {/* Right Side Menu */}
          <div className="flex items-center gap-2 md:gap-6">
            {/* <div> <button className="text-[14px]  hidden md:block md:text-base text-gray-600 hover:text-gray-800" onClick={() => navigate("/features")}>Features</button></div> */}
            {isLogged && (

                <DropdownMenu>
                <DropdownMenuTrigger>
                <Button 
                    variant="ghost" 
                    className="text-gray-700 hover:text-gray-900 hover:bg-gray-100/50  items-center"
                  >
                    Mimo <span className="text-[10px] rounded-xl bg-purple-600 px-2 text-white">new</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-white/70 backdrop-blur-md border-none shadow-lg font-Poppins max-w-lg">
                  <Mimo/>
                </DropdownMenuContent>
              </DropdownMenu>

              // <Dialog>
              //   <DialogTrigger>
              //     <Button 
              //       variant="ghost" 
              //       className="text-gray-700 hover:text-gray-900 hover:bg-gray-100/50  items-center"
              //     >
              //       Mimo <span className="text-[10px] rounded-xl bg-purple-600 px-1 text-white">new</span>
              //     </Button>
              //   </DialogTrigger>
              //   <DialogContent className="bg-white/95 backdrop-blur-md border-none shadow-xl max-w-xs md:max-w-lg w-full font-Poppins">
              //     <DialogHeader>
              //       <DialogTitle className="text-xl font-medium text-gray-800">
              //       Get Mimos
              //       </DialogTitle>
              //     </DialogHeader>
              //    <Mimo/>
              //   </DialogContent>
              // </Dialog>
            )}

            {isLogged ? (
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/50 transition-all hover:ring-white/80">
                   {
                    userData.imageUrl ?   <img
                      src={userData?.imageUrl}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    /> : 
                    <div className="font-medium">
                      {userData?.name?.charAt(0)}
                    </div>
                   }
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-white/95 backdrop-blur-md border-none shadow-lg w-48 font-Poppins">
                  <DropdownMenuLabel className="text-gray-800">
                    {userData.name}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-200" />
                  <DropdownMenuItem
                    onClick={() => navigate("/profile")}
                    className="cursor-pointer text-gray-600 hover:text-gray-900 hover:bg-gray-50/80"
                  >
                    Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => navigate("/vault")}
                    className="cursor-pointer text-gray-600 hover:text-gray-900 hover:bg-gray-50/80"
                  >
                    My Vault
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={logout}
                    className="cursor-pointer text-gray-600 hover:text-gray-900 hover:bg-gray-50/80"
                  >
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Nav;
