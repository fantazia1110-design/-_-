import { useEffect, useState } from 'react';
import { Glyph } from '../art/OnlineIcons';
import { voice } from '../game/voice';
import { sfx } from '../game/sfx';
import { PREVIEW_CHARS, voicePreview } from '../game/voice-preview';

/* --------------------------------- أيقونات --------------------------------- */
function MutedIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="var(--c-white)" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z" fill="var(--c-white)" stroke="none" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </svg>
  );
}

/** مُعدِّل صوتي متحرك: أعمدة بتتراقص لما الصوت شغال، وبتسكن لما يتكتم */
function EqIcon({ on }: { on: boolean }) {
  const bars = [0.45, 0.95, 0.7, 1];
  return (
    <span className="flex h-[18px] items-end justify-center gap-0.5" aria-hidden>
      {bars.map((h, i) => (
        <span
          key={i}
          className={on ? 'eq-bar' : ''}
          style={{
            width: 3,
            height: on ? `${h * 100}%` : '3px',
            borderRadius: 2,
            background: 'var(--c-white)',
            opacity: on ? 1 : 0.55,
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </span>
  );
}

/**
 * زر واحد كبير وواضح: يشغّل/يوقف أصوات الشخصيات كلها أثناء اللعب.
 * الحالة محفوظة في localStorage (voice.ts) فتبقى كما تركتها بعد إعادة الفتح.
 */
export function VoiceToggleButton({ className = '', tone = 'green' }: { className?: string; tone?: 'green' | 'gold' }) {
  const [, bump] = useState(0);
  useEffect(() => voice.subscribe(() => bump((n) => n + 1)), []);
  useEffect(() => { void voice.loadIndex(); }, []);
  const muted = voice.isMuted();
  const volume = voice.getVolumePercent();
  const { count } = voice.libraryState();

  const gold = tone === 'gold';

  const sub = muted
    ? 'مكتومة، اضغط للتشغيل'
    : count > 0
      ? `مفعّلة · ${volume}% · ${count} جملة`
      : `مفعّلة · ${volume}%`;

  return (
    <button
      type="button"
      onClick={() => { sfx.click(); voice.toggleMuted(); }}
      aria-pressed={!muted}
      aria-label={muted ? 'تشغيل أصوات الشخصيات' : 'كتم أصوات الشخصيات'}
      title={muted ? 'اضغط لتشغيل أصوات الشخصيات' : 'اضغط لكتم أصوات الشخصيات'}
      className={`group relative flex w-full items-center gap-2.5 overflow-hidden rounded-2xl px-2.5 py-2 text-right transition-transform duration-150 active:translate-y-[2px] ${className}`}
      style={{
        background: gold
          ? (muted ? 'linear-gradient(160deg,#2a1a66,#180f3a)' : 'linear-gradient(160deg,#4a3796,#2b1670)')
          : (muted
            ? 'linear-gradient(160deg,var(--k-8b7fd0),var(--k-4a3d9a))'
            : 'linear-gradient(160deg,var(--k-3ad07a),var(--k-12874a))'),
        boxShadow: gold
          ? (muted
            ? '0 4px 0 #0d0722, inset 0 1px 0 rgba(255,255,255,.12)'
            : '0 4px 0 #150c36, 0 6px 16px rgba(255,210,63,.22), inset 0 1px 0 rgba(255,255,255,.2)')
          : (muted
            ? '0 4px 0 var(--k-2a2070), inset 0 1px 0 rgba(255,255,255,.22)'
            : '0 4px 0 var(--k-0a6b38), 0 6px 14px rgba(26,143,69,.35), inset 0 1px 0 rgba(255,255,255,.28)'),
        border: gold
          ? (muted ? '1.5px solid rgba(255,255,255,.20)' : '1.5px solid var(--k-ffc22e)')
          : '1px solid rgba(255,255,255,.28)',
      }}
    >
      {/* لمعة علوية */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-gradient-to-b from-white/22 to-transparent" aria-hidden />

      {/* الأيقونة */}
      <span
        className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl transition-colors"
        style={{
          background: 'rgba(255,255,255,.18)',
          boxShadow: 'inset 0 0 0 1.5px rgba(255,255,255,.35), 0 2px 0 rgba(0,0,0,.18)',
        }}
      >
        {muted ? <MutedIcon size={17} /> : <EqIcon on />}
      </span>

      {/* النصوص + مؤشر المستوى */}
      <span className="relative min-w-0 flex-1 leading-tight">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[12.5px] font-black text-white">أصوات الشخصيات</span>
          {!muted && (
            <span className="shrink-0 rounded-full bg-[var(--g-white-25)] px-1.5 py-0 text-[length:var(--g-fs-8-5)] font-black text-white">ON</span>
          )}
        </span>
        <span className="mt-0 block truncate text-[length:var(--g-fs-9-5)] font-bold text-white/85">{sub}</span>
        <span className="mt-1 block h-[3px] w-full overflow-hidden rounded-full bg-black/25" aria-hidden>
          <span
            className="block h-full rounded-full transition-[width] duration-200"
            style={{
              width: muted ? '0%' : `${Math.max(4, volume)}%`,
              background: muted ? 'transparent' : 'linear-gradient(90deg,var(--k-fff6c2),var(--c-gold2))',
            }}
          />
        </span>
      </span>

      {/* مفتاح التبديل */}
      <span
        className="relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors duration-150"
        style={{
          background: muted ? 'rgba(0,0,0,.32)' : 'rgba(0,0,0,.22)',
          boxShadow: 'inset 0 1px 3px rgba(0,0,0,.35)',
        }}
        aria-hidden
      >
        <span
          className="absolute top-[3px] grid h-4 w-4 place-items-center rounded-full text-[9px] font-black transition-[right,box-shadow] duration-200 ease-out"
          style={{
            right: muted ? 21 : 3,
            color: muted ? 'var(--c-violet)' : 'var(--k-12874a)',
            background: 'linear-gradient(180deg,var(--c-white),var(--k-e9ecf4))',
            boxShadow: '0 1px 3px rgba(0,0,0,.4)',
          }}
        >
          {muted ? '' : '✓'}
        </span>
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

      <div className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${light ? 'bg-black/20' : 'bg-[var(--g-light-70)]'}`}>
        <span className={`text-[11px] ${light ? 'text-white/70' : 'text-[var(--c-violet)]'}`} aria-hidden>{<Glyph name="sound" size={12} />}</span>
        <input
          type="range" min={0} max={100} step={5} value={muted ? 0 : volume}
          onChange={(e) => voice.setVolume(Number(e.target.value) / 100)}
          aria-label="مستوى صوت الشخصيات"
          className="vc-range h-2 min-w-0 flex-1 cursor-pointer appearance-none rounded-full"
          style={{
            /* الصفر من الشمال والامتلاء ناحية اليمين */
            direction: 'ltr',
            background: `linear-gradient(90deg,var(--c-gold) 0%,var(--c-orange) ${muted ? 0 : volume}%, ${light ? 'rgba(255,255,255,.22)' : 'rgba(43,38,112,.18)'} ${muted ? 0 : volume}%, ${light ? 'rgba(255,255,255,.22)' : 'rgba(43,38,112,.18)'} 100%)`,
          }}
        />
        <span className={`w-9 shrink-0 text-center text-[10px] font-black tabular-nums ${light ? 'text-white/85' : 'text-[var(--c-ink)]'}`}>{muted ? 'مكتوم' : `${volume}%`}</span>
      </div>

      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className={`min-w-0 truncate text-[9px] font-bold ${light ? 'text-white/55' : 'text-[var(--c-violet)]'}`} title={label}>{label}</span>
        {showPreview && hasPreview && (
          <button
            type="button"
            onClick={() => setShowChips((v) => !v)}
            aria-expanded={showChips}
            className="shrink-0 rounded-lg bg-[var(--g-white-15)] px-2 py-0.5 text-[length:var(--g-fs-9-5)] font-black text-white ring-1 ring-white/20"
            title="عيّنات أصوات الشخصيات"
          >
            <Glyph name="music" size={14} className="inline-block align-[-2px]" /> {showChips ? 'إخفاء' : 'تجربة الأصوات'}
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
                style={{ background: active ? 'var(--c-gold2)' : 'rgba(255,255,255,.16)', color: active ? 'var(--k-241a05)' : 'var(--c-white)' }}
              >
                {active ? '■' : '▶'} {c.name}
              </button>
            );
          })}
          {voicePreview.current() && (
            <button
              type="button"
              onClick={() => voicePreview.stop()}
              className="rounded-lg px-1.5 py-1 text-[length:var(--g-fs-9-5)] font-black"
              style={{ background: 'rgba(0,0,0,.3)', color: 'var(--c-white)' }}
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
