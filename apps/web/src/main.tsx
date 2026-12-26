import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/fredoka/wght.css";
import "@fontsource-variable/nunito/wght.css";
import "./index.css";
import "./styles/dialogs.css";
import "./styles/viewport.css";
import "./styles/layout.css";
import "./styles/motion.css";
import "./styles/restyle.css";
import App from "./app/App";
import { BrowserRouter } from "react-router-dom";
import { RecoilRoot } from "recoil";

const root = ReactDOM.createRoot(document.getElementById("root")!);
root.render(
  <RecoilRoot>
    <BrowserRouter>
      <div className="app-viewport"><App /></div>
    </BrowserRouter>
  </RecoilRoot>
);

