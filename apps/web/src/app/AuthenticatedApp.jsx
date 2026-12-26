import Shop from '../features/shop/Shop';
import Conversations from '../features/world/Conversations';
import { useLayoutEffect, useRef } from "react";
import { useReducedMotionPreference } from "../components/ui/mimo/useReducedMotion";
import Talk from "../features/world/Talk";
import WorldNavigation from "../components/WorldNavigation";
import { supabase } from "../features/auth/auth";
import { useAccount } from "../features/auth/SessionGate";
import Insights from "../features/insights/Insights";
import AccountOnboarding from "../features/onboarding/AccountOnboarding";
import Nav from "../components/Nav";
import Home from "../features/thoughts/Home";
import { Routes, Route, useLocation, useNavigate, Navigate } from "react-router-dom";
import { useRecoilValue } from "recoil";
import { userState } from "./state";
import Vault from "../features/thoughts/Vault";
import Profile from "../features/auth/Profile";
import { Toaster } from "react-hot-toast";
import Features from "./Features";

function App() {
  const user = useRecoilValue(userState);
  const { session } = useAccount();
  const isLogged = !!session;
  const { pathname } = useLocation();
  const routeViewport = useRef(null);
  const navigate = useNavigate();
  // Keep the unsaved text out of the URL, browser history and persisted account state.
  const journalStart = useRef(null);
  function writeInJournal(text, options) {
    journalStart.current = text;
    navigate("/journals", options);
  }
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
    <div className={isLogged ? "App authenticated-landscape" : "App"}>
      {isLogged && !pathname.startsWith("/setup") && !pathname.startsWith("/onboarding") &&
        <WorldNavigation name={user.name || "friend"} onSignOut={async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        }} />}
      {!isLogged && !hideHeader && <Nav />}
      <div className="app-route-viewport" ref={routeViewport}>
      <Routes>
        <Route path="/setup/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={<AccountOnboarding onWriteJournal={prompt => writeInJournal(prompt, { replace: true })} />} />
        <Route path="/onboarding/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/features" element={<Features />} />
        <Route path="/" element={<Home onWriteJournal={writeInJournal} />} />
        <Route path="/talk" element={<Talk />} />
        <Route path="/talk/:conversationId" element={<Talk />} />
        <Route path="/conversations" element={<Conversations />} />
        <Route path="/journals" element={<Vault journalStart={journalStart} />} />
        <Route path="/insights" element={<Insights onWriteJournal={writeInJournal} />} />
        <Route path="/Vault" element={<Vault />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/shop" element={<Shop />} />
      </Routes>
      </div>
   
      <div className="toast">
        <Toaster position="bottom-right" reverseOrder={false} />
      </div>
    </div>
  );
}

export default App;
