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
import Footer from "../components/Footer";
import Features from "./Features";

function App() {
  const user = useRecoilValue(userState);
  const isLogged = useRecoilValue(loginState);
  const { pathname } = useLocation();
  const hideHeader = ["/", "/talk", "/journals", "/insights", "/profile", "/Vault"].includes(pathname) || (pathname.startsWith("/setup") || pathname.startsWith("/onboarding"));

  return (
    <SessionGate>
    <div className={isLogged ? "App font-Poppins authenticated-landscape" : "App font-Poppins"}>
      {isLogged && !["/", "/talk"].includes(pathname) && !pathname.startsWith("/setup") && !pathname.startsWith("/onboarding") &&
        <WorldNavigation name={user.name || "friend"} onSignOut={async () => {
          const { error } = await supabase.auth.signOut();
          if (error) throw error;
        }} />}
      {!isLogged && !hideHeader && <Nav />}
      <Routes>
        <Route path="/setup/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/onboarding" element={<AccountOnboarding />} />
        <Route path="/onboarding/*" element={<Navigate to="/onboarding" replace />} />
        <Route path="/features" element={<Features />} />
        <Route path="/" element={<Home />} />
        <Route path="/talk" element={<Talk />} />
        <Route path="/journals" element={<Vault />} />
        <Route path="/insights" element={<Insights />} />
        <Route path="/Vault" element={<Vault />} />
        <Route path="/profile" element={<Profile />} />
      </Routes>
   
      <div className="toast">
        <Toaster position="bottom-right" reverseOrder={false} />
      </div>
    </div>
    </SessionGate>
  );
}

export default App;
