/* =========================================================================
   صور خانات اللوحة — محافظات ومعالم مصر
   -------------------------------------------------------------------------
   مصدر البيانات الوحيد: src/game/place-images.manifest.json
   استبدال مجموعة الصور = تعديل الملف JSON + وضع ملفات PNG في
   public/images/<folder>/ — بلا أي تعديل في كود اللعبة.

   الملفات تُقرأ نسبيًا (بلا اتصال خارجي). الخانات التي لا صورة لها
   (السويس · سوهاج · برج القاهرة) تبقى بالرسم المتجه الافتراضي.
   ========================================================================= */

import manifest from './place-images.manifest.json';
import manifestGiza from './place-images.giza.json';
import manifestCairo from './place-images.cairo.json';
import manifestAlex from './place-images.alex.json';
import manifestSaeed from './place-images.saeed.json';

export interface PlaceImage {
  /** رقم الخانة على اللوحة (tile.i) */
  tile: number;
  /** اسم المكان كما هو في بيانات اللوحة — يُستخدم للتحقق */
  name: string;
  /** اسم الملف داخل public/images/<countryId>/ */
  file: string;
}

/** صندوق المحتوى المرئي داخل الصورة كنِسَب (0..1) — يُحسب من قناة الشفافية */
export interface ContentRect { x: number; y: number; w: number; h: number }

/** شكل سجل الصورة الواحدة في المانيفست */
export interface PlaceImage {
  /** رقم الخانة على اللوحة (tile.i) */
  tile: number;
  /** اسم المكان كما هو في بيانات اللوحة — يُستخدم للتحقق */
  name: string;
  /** اسم الملف داخل public/images/<folder>/ */
  file: string;
  /** حدود المجسم داخل الصورة (شفافية) — تُحسب آليًا وتُستخدم لتكبير العرض */
  content?: ContentRect;
}

/** وصف المجموعة النشطة (تُتحقق منها الاختبارات والأداة) */
export interface PlaceImageSet {
  set: string;
  width: number;
  height: number;
  alpha: boolean;
  filePattern: string;
}

/** مواصفات المجموعات المقبولة عند الاستبدال */
export interface PlaceImageAccept {
  sets: string[];
  minSide: number;
  maxSide: number;
  maxKB: number;
  requireAlpha: boolean;
  pattern: string;
  count: number;
}

export interface PlaceImageManifest {
  version: number;
  countryId: string;
  folder: string;
  active: PlaceImageSet;
  accept: PlaceImageAccept;
  images: PlaceImage[];
}

/** المانيفست الكامل — مصدر الحقيقة الوحيد لأسماء الملفات وربطها بالخانات */
export const PLACE_MANIFEST = manifest as PlaceImageManifest;
const REGION_MANIFESTS = [manifestGiza, manifestCairo, manifestAlex, manifestSaeed] as PlaceImageManifest[];

/** صور مصر — 20 صورة فقط (لا بدائل للسويس/سوهاج/برج القاهرة) */
export const EGYPT_IMAGES: PlaceImage[] = PLACE_MANIFEST.images;

/**
 * اسم مجلد الصور لكل دولة داخل public/images/
 * مهم: معرّف الدولة («eg») ≠ اسم المجلد («egypt») — الخلط بينهما يجعل كل
 * الطلبات تسقط على index.html (SPA fallback) فلا تظهر أي صورة.
 */
const FOLDERS: Record<string, string> = Object.fromEntries(
  [PLACE_MANIFEST, ...REGION_MANIFESTS].map((m) => [m.countryId, m.folder]),
);

export const imageFolderOf = (countryId: string): string => FOLDERS[countryId] ?? countryId;

/** دولة → (رقم الخانة → سجل الصورة) */
const BY_COUNTRY: Record<string, Map<number, PlaceImage>> = Object.fromEntries(
  [PLACE_MANIFEST, ...REGION_MANIFESTS].map((m) => [m.countryId, new Map(m.images.map((i) => [i.tile, i]))]),
);

/** صندوق الشفافية الافتراضي (الصورة كلها محتوى) */
export const FULL_RECT: ContentRect = { x: 0, y: 0, w: 1, h: 1 };

/** صندوق المحتوى لصورة خانة — الوضع الافتراضي: الصورة كلها */
export function contentRectOf(countryId: string, tile: number): ContentRect {
  return BY_COUNTRY[countryId]?.get(tile)?.content ?? FULL_RECT;
}

/** نسبة أبعاد الصورة الأصلية (عرض/ارتفاع) للمجموعة النشطة */
export const naturalAspectOf = (countryId: string): number => {
  const a = [PLACE_MANIFEST, ...REGION_MANIFESTS].find((m) => m.countryId === countryId)?.active ?? null;
  return a ? a.width / a.height : 1;
};

/**
 * يحوّل صندوق المحتوى إلى أبعاد/إزاحة للصورة داخل صندوق العرض.
 * أهمية: الصور مربعة لكن المجسم داخلها يشغل ~70% فقط، ولهوامش مختلفة لكل صورة،
 * فنكبّر كل صورة بمقدار هامشها هي (لا تكبير موحّد) مع الحفاظ على النسبة تمامًا.
 *
 * كل القيم نِسَب (0..1) من عرض/ارتفاع الصندوق.
 */
export function contentFitBox(
  rect: ContentRect,
  { ratio, zoom = 1, naturalAspect = 1 }: { ratio: number; zoom?: number; naturalAspect?: number },
): { left: number; top: number; width: number; height: number } {
  const ca = (rect.w * naturalAspect) / rect.h;   // نسبة أبعاد المحتوى
  const widthLimited = ca > ratio;
  let width: number, height: number, left: number, top: number;
  if (widthLimited) {
    /* عرض الصندوق هو البعد المحدِّد ⇒ الصورة نفسها قد تتجاوز الصندوق رأسيًا (تُقصّ هوامشها فقط) */
    width = zoom / rect.w;
    height = (zoom * ratio) / (rect.w * naturalAspect);
    left = (1 - zoom) / 2 - rect.x * width;
    top = 0.5 - (zoom * ratio) / (2 * ca) - rect.y * height;
  } else {
    height = zoom / rect.h;
    width = (zoom * naturalAspect) / (rect.h * ratio);
    left = 0.5 - (zoom * ca) / (2 * ratio) - rect.x * width;
    top = (1 - zoom) / 2 - rect.y * height;
  }
  return { left, top, width, height };
}

export const IMAGE_COUNTRIES = Object.keys(BY_COUNTRY);

/**
 * يبني رابطًا نسبيًا يعمل في dev وعلى GitHub Pages تحت أي base فرعي («/-_-/»).
 * لو كانت baseURI بلا «/» في النهاية (مثل https://host/-_-) نكمّلها حتى لا
 * يُحذف اسم المستودع من المسار.
 */
function asset(relPath: string): string {
  const clean = relPath.replace(/^\/+/, '');
  if (typeof document !== 'undefined' && typeof document.baseURI === 'string' && document.baseURI) {
    try {
      const base = document.baseURI.endsWith('/') ? document.baseURI : `${document.baseURI}/`;
      return new URL(clean, base).href;
    } catch { /* fallback */ }
  }
  return `/${clean}`;
}

/**
 * نسخ الصورة:
 *   full  = PNG الأصلي (1147×1147 · ~1.3MB) — لا يُحمَّل تلقائيًا في الواجهة
 *   thumb = WebP 256px (~14KB)  — خانات اللوح الصغيرة
 *   mid   = WebP 512px (~50KB)  — نوافذ التفاصيل
 * النسخ تُولَّد بـ: node scripts/make-place-thumbs.mjs
 */
export type ImageVariant = 'full' | 'thumb' | 'mid';

/** مسار الملف داخل public (بلا base) — null لو الخانة بلا صورة */
export function placeImagePath(countryId: string, tile: number, variant: ImageVariant = 'full'): string | null {
  const rec = BY_COUNTRY[countryId]?.get(tile);
  if (!rec) return null;
  const folder = `images/${imageFolderOf(countryId)}`;
  if (variant === 'full') return `${folder}/${rec.file}`;
  const sub = variant === 'thumb' ? 'thumbs' : 'mids';
  return `${folder}/${sub}/${rec.file.replace(/\.[a-z0-9]+$/i, '.webp')}`;
}

/** الرابط الجاهز لعرض الصورة — null لو لا توجد صورة */
export function placeImageUrl(countryId: string, tile: number, variant: ImageVariant = 'thumb'): string | null {
  const p = placeImagePath(countryId, tile, variant);
  return p ? asset(p) : null;
}

/** صورة مجسم المترو الأيزومتريك (ركن اللوحة + نافذة التفاصيل) — WebP شفاف 512px */
export function metroImageUrl(countryId: string = 'egypt'): string {
  return asset(`images/${imageFolderOf(countryId)}/metro_island.webp`);
}

export function hasPlaceImage(countryId: string, tile: number): boolean {
  return !!BY_COUNTRY[countryId]?.get(tile);
}

/** عدد الخانات المصوّرة في دولة معيّنة */
export function imageCountOf(countryId: string): number {
  return BY_COUNTRY[countryId]?.size ?? 0;
}
