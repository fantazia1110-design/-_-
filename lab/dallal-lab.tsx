import { createRoot } from 'react-dom/client';
import { Dallal } from '../src/art/Characters';
import type { DallalVariant, DallalFace } from '../src/art/Characters';

const faces: [DallalFace, string, string][] = [
  ['classic', 'الحالي', 'التصميم الموجود دلوقتي'],
  ['soft', 'ودود', 'عينين أكبر وابتسامة مفتوحة'],
  ['sharp', 'شاطر', 'نظرة واثقة وابتسامة جانبية'],
  ['flat', 'كرتوني', 'ستايل فلات بسيط ونضيف'],
];
const outfits: [DallalVariant, string][] = [
  ['saeedi', 'صعيدي'], ['beach', 'قميص بحر'], ['suit', 'بدلة'], ['bahary', 'بحري'],
];

function Lab() {
  return (
    <div dir="rtl" style={{ background: '#14101d', minHeight: '100vh', padding: 16, fontFamily: 'Cairo, sans-serif' }}>
      <h1 style={{ color: '#FFD23F', textAlign: 'center', fontSize: 28, margin: '8px 0 4px' }}>وشوش الدلال الجديدة</h1>
      <p style={{ color: '#fff9', textAlign: 'center', margin: '0 0 16px', fontSize: 14 }}>اختار شكل الوش — الهدوم بتفضل زي ما هي لكل منطقة</p>
      {faces.map(([f, name, desc], ri) => (
        <div key={f} style={{ marginBottom: 14, background: '#1d1826', borderRadius: 18, padding: '10px 12px', border: ri === 0 ? '2px dashed #ffffff33' : '2px solid #ffffff22' }}>
          <div style={{ color: '#fff', fontSize: 20, fontWeight: 900 }}>{ri + 1}. {name} <span style={{ color: '#fff8', fontSize: 13, fontWeight: 600 }}>{desc}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end' }}>
            {outfits.map(([v, vn]) => (
              <div key={v} style={{ textAlign: 'center' }}>
                <Dallal size={150} variant={v} face={f} />
                <div style={{ color: '#FFD23F', fontSize: 13, fontWeight: 800 }}>{vn}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
createRoot(document.getElementById('root')!).render(<Lab />);
