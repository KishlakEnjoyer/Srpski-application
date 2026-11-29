import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router";
import "@fontsource-variable/inter";
import { ready } from "@srpski/i18n";
import { App } from "./shell";
import "./styles.css";

void ready.then(() =>
  createRoot(document.getElementById("root")!).render(
    <HashRouter>
      <App />
    </HashRouter>,
  ),
);
