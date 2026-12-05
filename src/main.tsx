import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design/tokens.css";
import "./index.css";
import "./themes/themes.css";
import "./motion.css";
import { initTheme } from "./themes/themes";
import App from "./App";

initTheme();

/* التاب المخفي: نوقف كل الحركات (الكلاس في motion.css) */
document.addEventListener('visibilitychange', () => document.documentElement.classList.toggle('tab-hidden', document.hidden));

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

/* فحص تحديث: لو نزل إصدار جديد بينما اللعبة مفتوحة، يظهر شريط "تحديث جديد" بدل ما يفضل يشوف القديم */
declare const __BUILD_ID__: string;
if (import.meta.env.PROD) {
  let shown = false;
  const check = async () => {
    if (shown) return;
    try {
      const r = await fetch(`${document.baseURI.split("#")[0].split("?")[0]}?_v=${Date.now()}`, { cache: "no-store" });
      const t = await r.text();
      if (t.length > 1000 && !t.includes(__BUILD_ID__)) {
        shown = true;
        /* شريط رفيع تحت الشاشة: المسرح بيقصر 26px فمفيش أي حاجة بتتغطى،
           والعنوان والكروت والأزرار كلها بتفضل ظاهرة وقابلة للضغط */
        document.documentElement.classList.add("upd-open");
        const st = document.createElement("style");
        st.textContent = "#root > div { bottom: 26px !important; }";
        document.head.appendChild(st);
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "🔄 فيه تحديث جديد للعبة — اضغط للتحديث";
        b.setAttribute("aria-label", "فيه تحديث جديد للعبة، اضغط للتحديث");
        b.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:26px;z-index:99999;background:#7c3aed;color:#fff;font:800 12px Cairo,sans-serif;padding:0 10px;border:0;border-top:2px solid #fff;box-shadow:0 -2px 12px #0006;display:flex;align-items:center;justify-content:center;gap:6px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
        b.onclick = async () => {
          try { const ks = await caches.keys(); await Promise.all(ks.filter((k) => k.startsWith("beh-shell")).map((k) => caches.delete(k))); } catch { /* ignore */ }
          location.replace(`${location.pathname}?_v=${Date.now()}`);
        };
        document.body.appendChild(b);
      }
    } catch { /* offline */ }
  };
  window.addEventListener("load", () => { setTimeout(check, 3000); setInterval(check, 60000); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

/* فتح الصوت من أول لمسة (قيد autoplay على الموبايل) */
{
  const un = () => { void import('./game/sfx').then((m) => m.sfx && m.unlock()); };
  window.addEventListener('pointerdown', un, { once: true, passive: true });
  window.addEventListener('touchend', un, { once: true, passive: true });
}
