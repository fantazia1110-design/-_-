import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "./themes/themes.css";
import { initTheme } from "./themes/themes";
import App from "./App";

initTheme();

/* تسجيل Service Worker: يخزّن الصور والأصوات محليًا فيُفتح اللعب فورًا
   بعد أول زيارة (وبدون إنترنت أيضًا). يعمل في البناء فقط، لا أثناء dev. */
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    const base = document.baseURI.endsWith("/") ? document.baseURI : `${document.baseURI}/`;
    navigator.serviceWorker
      .register(new URL("sw.js", base).href, { scope: new URL(".", base).pathname })
      .catch(() => { /* بعض المتصفحات/بيئات الـAPK تمنع SW — اللعبة تعمل عادي */ });
  });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
