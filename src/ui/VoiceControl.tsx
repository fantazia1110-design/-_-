import { useEffect, useState } from 'react';
import { voice } from '../game/voice';
import { PREVIEW_CHARS, voicePreview } from '../game/voice-preview';

/* --------------------------------- أيقونات --------------------------------- */
function SoundIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="#fff" stroke="none" />
      <path d="M15.5 8.2a5 5 0 010 7.6M18.3 5.6a8.6 8.6 0 010 12.8" />
    </svg>
  );
}
function MutedIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="#fff" stroke="none" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

/**
 * زر واحد كبير وواضح: يشغّل/يوقف أصوات الشخصيات كلها أثناء اللعب.
 * الحالة محفوظة في localStorage (voice.ts) فتبقى كما تركتها بعد إعادة الفتح.
 */
export function VoiceToggleButton({ className = '' }: { className?: string }) {
  const [, bump] = useState(0);
  useEffect(() => voice.subscribe(() => bump((n) => n + 1)), []);
  useEffect(() => { void voice.loadIndex(); }, []);
  const muted = voice.isMuted();
  const volume = voice.getVolumePercent();
  return (
    <button
      type="button"
      onClick={() => voice.toggleMuted()}
      aria-pressed={!muted}
      aria-label={muted ? 'تشغيل أصوات الشخصيات' : 'كتم أصوات الشخصيات'}
      title={muted ? 'اضغط لتشغيل أصوات الشخصيات' : 'اضغط لكتم أصوات الشخصيات'}
      className={`flex w-full items-center gap-2 rounded-2xl px-2.5 py-1.5 text-right transition-[transform,filter] active:translate-y-[2px] ${className}`}
      style={{
        background: muted ? 'linear-gradient(180deg,#60647a,#43465a)' : 'linear-gradient(180deg,#34c76a,#1a8f45)',
        boxShadow: muted ? '0 3px 0 #2c2e3c' : '0 3px 0 #0f6b34',
        border: '1px solid rgba(255,255,255,.28)',
      }}
    >
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-white/20 ring-1 ring-white/30">
        {muted ? <MutedIcon /> : <SoundIcon />}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-[12px] font-black text-white">أصوات الشخصيات</span>
        <span className="block truncate text-[9.5px] font-bold text-white/80">
          {muted ? 'مكتومة — اضغط للتشغيل' : `مفعّلة · مستوى ${volume}%`}
        </span>
      </span>
      <span className="shrink-0 rounded-full bg-white/25 px-2 py-[2px] text-[9.5px] font-black text-white">
        {muted ? 'مقفول' : 'مفعّل'}
      </span>
    </button>
  );
}

/**
 * لوحة إعدادات الصوت (تُستخدم داخل نافذة الصوت في اللوحة):
 * مفتاح تشغيل/إيقاف + مستوى الصوت + حالة المكتبة،
 * وعيّنات التجربة مخفية خلف زر واحد «تجربة الأصوات» حتى لا تزحم الشاشة.
 */
export function VoiceControl({ tone = 'light', showPreview = false }: { tone?: 'light' | 'dark'; showPreview?: boolean }) {
  const [, bump] = useState(0);
  const [showChips, setShowChips] = useState(false);
  useEffect(() => voice.subscribe(() => bump((n) => n + 1)), []);
  useEffect(() => voicePreview.subscribe(() => bump((n) => n + 1)), []);
  useEffect(() => { void voice.loadIndex(); }, []);
  useEffect(() => { if (showPreview) void voicePreview.load(); }, [showPreview]);

  const volume = voice.getVolumePercent();
  const muted = voice.isMuted();
  const { state, count } = voice.libraryState();
  const light = tone === 'light';
  const label = count > 0 ? `${count} جملة صوتية` : state === 'missing' ? 'ملفات الأصوات لسه متولّدتش' : 'بيحمّل الأصوات…';

  const previewLoading = showPreview && !voicePreview.isLoaded();
  const previewChars = PREVIEW_CHARS.filter((c) => voicePreview.isAvailable(c.id));
  const hasPreview = previewChars.length > 0 || previewLoading;

  return (
    <div dir="rtl" className="flex flex-col gap-1.5">
      <VoiceToggleButton />

      <div className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${light ? 'bg-black/20' : 'bg-white/70'}`}>
        <input
          type="range" min={0} max={100} step={5} value={muted ? 0 : volume}
          onChange={(e) => voice.setVolume(Number(e.target.value) / 100)}
          aria-label="مستوى صوت الشخصيات"
          className="h-1.5 min-w-0 flex-1 cursor-pointer"
          style={{ accentColor: '#FFC928' }}
        />
        <span className={`w-9 shrink-0 text-center text-[10px] font-black tabular-nums ${light ? 'text-white/80' : 'text-[#1b1147]'}`}>{muted ? 'مكتوم' : `${volume}%`}</span>
      </div>

      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className={`min-w-0 truncate text-[9px] font-bold ${light ? 'text-white/55' : 'text-[#6b5fa3]'}`} title={label}>{label}</span>
        {showPreview && hasPreview && (
          <button
            type="button"
            onClick={() => setShowChips((v) => !v)}
            aria-expanded={showChips}
            className="shrink-0 rounded-lg bg-white/15 px-2 py-[3px] text-[9.5px] font-black text-white ring-1 ring-white/20"
            title="عيّنات أصوات الشخصيات"
          >
            🎧 {showChips ? 'إخفاء' : 'تجربة الأصوات'}
          </button>
        )}
      </div>

      {showPreview && showChips && hasPreview && (
        <div dir="rtl" className="flex flex-wrap items-center gap-1 rounded-xl bg-black/15 p-1.5" aria-label="تجربة عيّنات أصوات الشخصيات">
          {previewLoading && <span className="text-[9px] font-black text-white/60">بيحمّل العيّنات…</span>}
          {previewChars.map((c) => {
            const active = voicePreview.isPlaying(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => voicePreview.toggle(c.id)}
                aria-pressed={active}
                aria-label={active ? `إيقاف عينة ${c.name}` : `تشغيل عينة ${c.name}`}
                title={active ? `إيقاف عينة ${c.name}` : `تشغيل عينة ${c.name}`}
                className="rounded-lg px-2 py-1 text-[10px] font-black transition-colors"
                style={{ background: active ? '#FFC928' : 'rgba(255,255,255,.16)', color: active ? '#241a05' : '#fff' }}
              >
                {active ? '⏸' : '🎧'} {c.name}
              </button>
            );
          })}
          {voicePreview.current() && (
            <button
              type="button"
              onClick={() => voicePreview.stop()}
              className="rounded-lg px-1.5 py-1 text-[9.5px] font-black"
              style={{ background: 'rgba(0,0,0,.3)', color: '#fff' }}
              title="إيقاف العينة"
            >
              إيقاف
            </button>
          )}
        </div>
      )}
    </div>
  );
}
