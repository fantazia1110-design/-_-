import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./design/tokens.css";
import "./index.css";
import "./themes/themes.css";
import "./motion.css";
import { initTheme } from "./themes/themes";
import App from "./App";
import CardQA from "./screens/CardQA";
import { preloadIcons, onFacesReady } from "./reel3d/face.js";
import { CARDS, LEGEND_CARDS } from "./game/data";

initTheme();

/* صفحة فحص الكروت: ?p=card */
const IS_CARD_QA = new URLSearchParams(location.search).get("p") === "card";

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


/* لوحة قياس الأداء: تفتح بـ ?perf=1 — بتقيس فريمات المتصفح الحقيقية على جهاز المستخدم
   وبتظهر FPS وp50 وp95 وأطول فريم. مفيش أي تأثير على اللعب وهي مقفولة افتراضيًا. */
if (typeof location !== 'undefined' && (/(^|[?&])perf=1(&|$)/.test(location.search) || location.hash === '#perf')) {
  const box = document.createElement('div');
  box.id = 'perf-hud';
  box.style.cssText = 'position:fixed;top:6px;left:6px;z-index:99998;background:rgba(8,3,24,.88);color:#fff;font:800 12px/1.35 Cairo,monospace;padding:6px 9px;border-radius:10px;border:1px solid #ffffff44;pointer-events:none;direction:ltr;white-space:pre;text-align:left';
  box.textContent = 'perf: warming up…';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '⏱ الأداء';
  btn.setAttribute('aria-label', 'عدّاد الأداء');
  btn.style.cssText = 'position:fixed;top:6px;right:6px;z-index:99999;background:rgba(8,3,24,.88);color:#fff;border:1px solid #ffffff44;border-radius:10px;padding:6px 10px;font:800 11px Cairo,sans-serif;cursor:pointer';
  let hudOn = true;
  btn.onclick = () => { hudOn = !hudOn; box.style.display = hudOn ? 'block' : 'none'; };
  const mount = () => { document.body.appendChild(box); document.body.appendChild(btn); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
  let last = 0; const deltas: number[] = [];
  const tick = (t: number) => {
    if (last) { deltas.push(t - last); if (deltas.length > 240) deltas.shift(); }
    last = t;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  let st = { blur: 0, shadow: 0, layoutMove: 0 }; let lastSt = 0;
  const scan = () => {
    let blur = 0, shadow = 0, layoutMove = 0;
    const els = document.querySelectorAll('body *');
    for (let i = 0; i < els.length; i++) {
      const cs = getComputedStyle(els[i] as Element);
      if ((cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.filter && cs.filter.indexOf('blur') >= 0)) blur++;
      if (cs.boxShadow && cs.boxShadow !== 'none') shadow++;
      if (cs.transitionProperty && /\b(left|top|right|bottom)\b/.test(cs.transitionProperty)) layoutMove++;
    }
    return { blur, shadow, layoutMove };
  };
  setInterval(() => {
    if (deltas.length < 10) return;
    const nowP = performance.now();
    if (nowP - lastSt > 2000) { st = scan(); lastSt = nowP; }
    const s = [...deltas].sort((a, b) => a - b);
    const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
    const avg = s.reduce((a, b) => a + b, 0) / s.length;
    const fps = Math.round(1000 / avg);
    const over = s.filter((x) => x > 20).length;
    box.textContent = `FPS ${fps}\np50 ${q(.5).toFixed(1)} ms\np95 ${q(.95).toFixed(1)} ms\nmax ${s[s.length - 1].toFixed(0)} ms\n>20ms ${over}/${s.length}\n${window.innerWidth}x${window.innerHeight} @${window.devicePixelRatio}\nblur ${st.blur}  shadow ${st.shadow}  left/top ${st.layoutMove}`;
  }, 500);
}

const root = createRoot(document.getElementById("root")!);
const tree = () => (IS_CARD_QA ? <CardQA /> :
  <StrictMode>
    <App />
  </StrictMode>
);
/* أول رسمة لازم تستنى حروف الإيموجي. الكانفس بيرسم فورًا ومش بيستنى الخط، فأول كارت
   بعد فتح الصفحة كان بيطلع مربع فاضي على أي جهاز من غير خط إيموجي مدمج.
   بننتظر تحميل حروف الكروت بمهلة قصيرة، وبعدها بنرسم أول مرة. */
{
  const icons = [...CARDS, ...LEGEND_CARDS].map((c) => c.icon).filter(Boolean).join("");
  void Promise.race([preloadIcons(icons), new Promise((r) => setTimeout(r, 3000))]).then(() => {
    root.render(tree());
    /* شبكة أمان بس: لو حرف وصل بعد المهلة، نعيد الرسم مرة واحدة */
    onFacesReady(() => { try { root.render(tree()); } catch { /* ignore */ } });
  });
}

/* فتح الصوت من أول لمسة (قيد autoplay على الموبايل) */
{
  const un = () => { void import('./game/sfx').then((m) => m.sfx && m.unlock()); };
  window.addEventListener('pointerdown', un, { once: true, passive: true });
  window.addEventListener('touchend', un, { once: true, passive: true });
}
