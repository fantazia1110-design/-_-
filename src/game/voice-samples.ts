/* =========================================================================
   فهرس عيّنات الشخصيات — مصدر واحد للحقيقة (بلا DOM، قابل للاختبار في Node)
   -------------------------------------------------------------------------
   العيّنات تعيش في:  public/audio/characters-preview/<charId>/sample.wav
   وفهرسها:           public/audio/characters-preview/preview-index.json
   يُستخدم من:
     - src/game/voice.ts          ← تشغيل عيّنة بداية الدور لكل شخصية
     - src/game/voice-preview.ts  ← أزرار التجربة اليدوية في لوحة الصوت
   ========================================================================= */

export const SAMPLE_ROOT = 'audio/characters-preview';
export const SAMPLE_INDEX_PATH = `${SAMPLE_ROOT}/preview-index.json`;

/** الشخصيات الأربع بترتيب العرض */
export const SAMPLE_CHARS = [
  { id: 'youssef', name: 'يوسف' },
  { id: 'layla', name: 'ليلى' },
  { id: 'karim', name: 'كريم' },
  { id: 'mona', name: 'منى' },
] as const;

export type SampleCharId = (typeof SAMPLE_CHARS)[number]['id'];

/** مسار عيّنة شخصية (نسبي داخل public) */
export const samplePath = (id: string) => `${SAMPLE_ROOT}/${id}/sample.wav`;

/**
 * يقرأ قائمة الشخصيات التي لها عيّنة فعلية من preview-index.json.
 * يقبل صيغتين: ["youssef", …] أو [{ id: "youssef", … }, …].
 * أي فهرس غائب/تالف/غير معروف ⇒ [] (صمت آمن، بلا أخطاء).
 */
export function parseSampleIndex(json: unknown): string[] {
  if (!json || typeof json !== 'object') return [];
  const chars = (json as { characters?: unknown }).characters;
  if (!Array.isArray(chars)) return [];
  const known = new Set<string>(SAMPLE_CHARS.map((c) => c.id));
  const out: string[] = [];
  for (const c of chars) {
    const id = typeof c === 'string' ? c : (c as { id?: unknown } | null)?.id;
    if (typeof id === 'string' && known.has(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

/** اسم الشخصية بالعربية من معرّفها (للعرض والتشخيص) */
export function sampleCharName(id: string): string {
  return SAMPLE_CHARS.find((c) => c.id === id)?.name ?? id;
}
