// لون هالة/zل كل زرار = لون الزرار نفسه (مش ذهبي على الكل)
const TRANSPARENT = /^rgba\(0, 0, 0, 0\)$|^transparent$/i;

function bgOf(el: Element): string {
  const cs = getComputedStyle(el);
  let c = cs.backgroundColor;
  if (!c || TRANSPARENT.test(c)) {
    const m = (cs.backgroundImage || "").match(/rgba?\([^)]+\)/);
    c = m ? m[0] : "";
  }
  if (!c || TRANSPARENT.test(c)) {
    let p = el.parentElement;
    let i = 0;
    while (p && i < 4) {
      const pc = getComputedStyle(p).backgroundColor;
      if (pc && !TRANSPARENT.test(pc)) { c = pc; break; }
      p = p.parentElement;
      i++;
    }
  }
  return c && !TRANSPARENT.test(c) ? c : "";
}

function paint(el: Element) {
  const c = bgOf(el);
  const h = el as HTMLElement;
  if (c) {
    if (h.style.getPropertyValue("--btn-glow") !== c) h.style.setProperty("--btn-glow", c);
  }
}

let timer: number | undefined;
function scan() {
  document.querySelectorAll("[data-screen] button").forEach(paint);
}

export function installGlow() {
  if (typeof window === "undefined") return;
  scan();
  const kick = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(scan, 150) as unknown as number;
  };
  new MutationObserver(kick).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("pointerenter", (e) => {
    const t = e.target as Element | null;
    if (t && t.tagName === "BUTTON") paint(t);
  }, true);
  window.addEventListener("resize", kick);
}
