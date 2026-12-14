import Shop from '../features/shop/Shop';
import Conversations from '../features/world/Conversations';
import { useLayoutEffect, useRef } from "react";
import { useReducedMotionPreference } from "../components/ui/mimo/useReducedMotion";
import Talk from "../features/world/Talk";
import WorldNavigation from "../components/WorldNavigation";
import { supabase } from "../features/auth/auth";
import Insights from "../features/insights/Insights";
import SessionGate from "../features/auth/SessionGate";
import AccountOnboarding from "../features/onboarding/AccountOnboarding";
import "../App.css";
import "../styles/landscape-theme.css";
import Nav from "../components/Nav";
import Home from "../features/thoughts/Home";
import { Routes, Route, useLocation, Navigate, NavLink } from "react-router-dom";
import { useRecoilValue } from "recoil";
import { loginState, userState } from "./state";
import Vault from "../features/thoughts/Vault";
import Profile from "../features/auth/Profile";
import { Toaster } from "react-hot-toast";
import Features from "./Features";

function App() {
  const user = useRecoilValue(userState);
  const isLogged = useRecoilValue(loginState);
  const { pathname } = useLocation();
  const routeViewport = useRef(null);
  const reduceMotion = useReducedMotionPreference();
  const hideHeader = ["/", "/talk", "/journals", "/insights", "/profile", "/Vault"].includes(pathname) || (pathname.startsWith("/setup") || pathname.startsWith("/onboarding"));

  useLayoutEffect(() => {
    if (reduceMotion) return;
    const animation = routeViewport.current?.animate?.(
      [{ opacity: .55 }, { opacity: 1 }],
      { duration: 260, easing: 'cubic-bezier(.22, 1, .36, 1)' },
    );
    return () => animation?.cancel();
  }, [pathname, isLogged, reduceMotion]);

  return (
    <SessionGate>
    <div className={isLogged ? "App font-Poppins authenticated-landscape" : "App font-Poppins"}>
      {isLogged && !["/", "/talk", "/journals", "/Vault"].includes(pathname) && !pathname.startsWith("/talk/") && !pathname.startsWith("/setup") && !pathname.startsWith("/onboarding") &&
        <WorldNavigation showConversations={pathname === "/conversations"} name={user.name || "friend"} onSignOut={async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        }} />}
      {!isLogged && !hideHeader && <Nav />}
      <div className="app-route-viewport" ref={routeViewport}>
      <Routes>
        <Route path="/setup/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={<AccountOnboarding />} />
        <Route path="/onboarding/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/features" element={<Features />} />
        <Route path="/" element={<Home />} />
        <Route path="/talk" element={<Talk />} />
        <Route path="/talk/:conversationId" element={<Talk />} />
        <Route path="/conversations" element={<Conversations />} />
        <Route path="/journals" element={<Vault />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/Vault" element={<Vault />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/shop" element={<Shop />} />
      </Routes>
      </div>
   
      <div className="toast">
        <Toaster position="bottom-right" reverseOrder={false} />
      </div>
    </div>
    </SessionGate>
  );
}

export default App;
