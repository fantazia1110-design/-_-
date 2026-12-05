import { CARDS, LEGEND_CARDS, rarityOf, RARITY_META } from '../game/data';
import { cardFaceUrl, COURT_VARIANTS } from '../reel3d/face.js';
import { useFacesReady } from '../reel3d/face.js';

/**
 * صفحة فحص الكروت (تطوير فقط): ?p=card&deck=chance|stamp|legend&i=0
 * بترندر وش الكارت من نفس الكود اللي اللعبة بتستخدمه، من غير أي حالة لعب.
 */
export default function CardQA() {
  const q = new URLSearchParams(location.search);
  const deck = q.get('deck') || 'chance';
  const i = Math.max(0, Number(q.get('i') || 0) | 0);
  const list = deck === 'legend' ? LEGEND_CARDS : CARDS.filter((c) => c.deck === deck);
  const card = list[i] || list[0];
  const isLegend = deck === 'legend';
  const isCourt = deck === 'stamp';
  const v = isCourt ? (q.get('v') || '') : '';
  const cv = COURT_VARIANTS[v] ? v : '';
  const base = card ? { ...card, r: isLegend ? 'gold' : isCourt ? 'ruby' : card.r, ...(cv ? { courtVar: cv } : {}) } : null;
  const frame = !card ? null : isLegend ? RARITY_META[rarityOf(card.id)].color : isCourt ? (cv ? COURT_VARIANTS[cv].frame : '#C41E3A') : null;
  useFacesReady();
  const url = base ? cardFaceUrl(base, 2, frame) : '';
  return (
    <div style={{ minHeight: '100vh', background: '#0b0b12', display: 'grid', placeItems: 'center', gap: 12, padding: 20 }}>
      <img src={url} alt={card ? card.title : 'card'} style={{ width: 360, borderRadius: 22, boxShadow: '0 24px 60px rgba(0,0,0,.6)' }} />
      <div style={{ color: '#ffd23f', fontFamily: 'Cairo, sans-serif', fontSize: 15, fontWeight: 800 }}>
        {deck} #{i} · {card ? card.title : '—'} · {list.length} كارت في الديك
      </div>
    </div>
  );
}
