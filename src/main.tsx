import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { getLang, subscribeLang } from "./lib/i18n";
import { bootEntitlementFromUrl } from "./lib/product";
import { bootShot } from "./lib/shot";
import "./styles.css";

function syncTitle() {
  const zh = getLang() === "zh";
  document.title = zh ? "残差流 · 把 LLM 拧开" : "Residual Stream · Twist the LLM Open";
}
syncTitle();
subscribeLang(syncTitle);

bootEntitlementFromUrl();
bootShot();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
