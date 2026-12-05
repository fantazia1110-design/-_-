import { useEffect } from 'react';
import type { Tour } from '../game/tours';
import { TOURS } from '../game/tours';

/* =========================================================================
   CityBackdrop — خلفية الطور: صورة المدينة كاملة + طبقة لون الطور + تعتيم للنص
   -------------------------------------------------------------------------
   · صورة واحدة لكل طور من public/cities/<id>.webp (مضغوطة WebP 720×1280)
   · فوقها تدرّج بلون الطور (هوية اللون) ثم تعتيم متدرّج عشان النص يفضل مقروء
   · التبديل بين الأطوار بيعمل fade (كلاس tour-bg) زي باقي الشاشات
   ========================================================================= */

const CITY_FILES: Record<string, string> = { eg: 'eg', giza: 'giza', cairo: 'cairo', alex: 'alex' };

export const cityImageUrl = (id: string): string =>
  `${import.meta.env.BASE_URL}cities/${CITY_FILES[id] ?? 'eg'}.webp`;

/** تحميل مسبق لكل صور المدن بعد أول رسم عشان تبديل الطور يبقى فوري */
export function usePreloadCityImages() {
  useEffect(() => {
    const ids = Object.keys(TOURS);
    const timer = window.setTimeout(() => {
      ids.forEach((id) => { const img = new Image(); img.src = cityImageUrl(id); });
    }, 600);
    return () => window.clearTimeout(timer);
  }, []);
}

export function CityBackdrop({ tour }: { tour: Tour }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div
        key={tour.id}
        className="tour-bg absolute inset-0"
        style={{
          backgroundImage: `url(${cityImageUrl(tour.id)})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 42%',
        }}
      />
      {/* لون الطور فوق الصورة — خفيف عشان الصورة تفضل واضحة */}
      <div
        className="absolute inset-0"
        style={{
          background:
            `radial-gradient(900px 620px at 86% -12%, ${tour.glow}33, transparent 62%),` +
            `linear-gradient(160deg, ${tour.b}59 0%, #15073540 55%, #0d042480 100%)`,
        }}
      />
      {/* لون الثيم فوق صورة المدينة — بيدي كل ثيم هويته من غير أي filter على الشخصيات أو ألوان اللاعبين */}
      <div className="th-tint absolute inset-0" />
      {/* تعتيم متدرّج للنص: غامق فوق (العنوان) وفوق الكارت (الشرح) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(8,3,24,.94) 0%, rgba(8,3,24,.86) 15%, rgba(8,3,24,.68) 27%, rgba(8,3,24,.40) 40%, rgba(8,3,24,.30) 55%, rgba(8,3,24,.58) 75%, rgba(8,3,24,.90) 100%)',
        }}
      />
    </div>
  );
}
