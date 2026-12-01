import { PropertyArt } from '../art/Landmarks';
import { contentFitBox, contentRectOf, naturalAspectOf, placeImageUrl, type ImageVariant } from '../game/place-images';

/**
 * صورة المحافظة/المعلم الحقيقية محل الرسمة المتجهة القديمة — في نفس الموضع
 * وبنفس صنف الحركة (`a-float`) الذي كان يحمله `PropertyArt`، فترث الصورة نفس
 * الانتقالات والـtransforms بلا قاعدة حركة منفصلة.
 *
 * لماذا لا نكتفي بـ object-fit: contain؟
 *   الصور مربعة لكن المجسم داخلها يشغل ~70% فقط، والهوامش الشفافة مختلفة من
 *   صورة لأخرى (4%–19%). لذلك نحسب لكل صورة صندوق محتواها (Alpha Bounding Box
 *   من المانيفست) ونكبّرها بمقدار هامشها هي — بلا تكبير موحّد وبلا قص — ثم
 *   نضعها داخل صندوق العرض بـ left/top/width/height نِسَب محسوبة.
 *
 * - `zoom`: أقل من 1 لترك هامش صغير (نوافذ التفاصيل مثلًا).
 * - `boxRatio`: عرض/ارتفاع صندوق العرض (يحدّد أي بُعد يملأ أولًا).
 * - الخانات التي لا صورة لها تُعيد الرسمة القديمة كما هي.
 */
export function PlacePhoto({
  countryId,
  tile,
  className = '',
  animate = false,
  lazy = false,
  boxRatio = 1,
  zoom = 1,
  variant = 'thumb',
}: {
  countryId: string;
  tile: number;
  className?: string;
  animate?: boolean;
  lazy?: boolean;
  boxRatio?: number;
  zoom?: number;
  /** thumb (256px · افتراضي للخانات) · mid (512px · النوافذ) · full (PNG الأصلي) */
  variant?: ImageVariant;
}) {
  const src = placeImageUrl(countryId, tile, variant);
  if (!src) return <PropertyArt tile={tile} animate={animate} className={className} />;

  const box = contentFitBox(contentRectOf(countryId, tile), {
    ratio: boxRatio,
    zoom,
    naturalAspect: naturalAspectOf(countryId),
  });

  return (
    <span
      className={`relative block overflow-hidden ${className} ${animate ? 'a-float' : ''}`.trim()}
      style={{ lineHeight: 0 }}
    >
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        decoding="async"
        loading={lazy ? 'lazy' : 'eager'}
        className="absolute max-w-none select-none"
        style={{
          left: `${box.left * 100}%`,
          top: `${box.top * 100}%`,
          width: `${box.width * 100}%`,
          height: `${box.height * 100}%`,
          maxWidth: 'none',
        }}
      />
    </span>
  );
}
