import { useEffect, useState } from 'react';
import { voice } from '../game/voice';
import { PREVIEW_CHARS, voicePreview } from '../game/voice-preview';

/**
 * تحكم في صوت الشخصيات: كتم + مستوى الصوت + حالة المكتبة.
 * showPreview: يضيف صف «تجربة العيّنات» (أزرار يوسف/ليلى/كريم/منى) —
 * يشغّل sample.wav من characters-preview فقط، بلا أي ربط بأحداث اللعب.
 */
export function VoiceControl({ tone = 'light', showPreview = false }: { tone?: 'light' | 'dark'; showPreview?: boolean }) {
  const [, bump] = useState(0);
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

  return (
    <div dir="rtl" className="flex flex-col gap-1">
    <div dir="rtl" className={`flex items-center gap-2 rounded-xl px-2 py-1 ${light ? 'bg-black/20' : 'bg-white/70'}`}>
      <button
        onClick={() => voice.toggleMuted()}
        aria-label={muted ? 'تشغيل صوت الشخصيات' : 'كتم صوت الشخصيات'}
        className="btn-3d grid h-6 w-6 shrink-0 place-items-center rounded-md text-[13px]"
        style={{ background: muted ? '#d6334a' : '#1c9a49', color: '#fff' }}
      >
        {muted ? '🔇' : '🔊'}
      </button>
      <input
        type="range" min={0} max={100} step={5} value={muted ? 0 : volume}
        onChange={(e) => voice.setVolume(Number(e.target.value) / 100)}
        aria-label="مستوى صوت الشخصيات"
        className="h-1.5 min-w-0 flex-1 cursor-pointer"
        style={{ accentColor: '#FFC928' }}
      />
      <span className={`w-8 shrink-0 text-center text-[10px] font-black ${light ? 'text-white/75' : 'text-[#1b1147]'}`}>{muted ? 'كتم' : `${volume}%`}</span>
      <span className={`min-w-0 truncate text-[9.5px] font-bold ${light ? 'text-white/50' : 'text-[#6b5fa3]'}`} title={label}>{label}</span>
    </div>
    {showPreview && (previewChars.length > 0 || previewLoading) && (
      <div dir="rtl" className="flex flex-wrap items-center gap-1" aria-label="تجربة عيّنات أصوات الشخصيات">
        <span className={`text-[9px] font-black ${light ? 'text-white/55' : 'text-[#6b5fa3]'}`}>
          {previewLoading ? 'بيحمّل العيّنات…' : 'تجربة:'}
        </span>
        {previewChars.map((c) => {
          const active = voicePreview.isPlaying(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => voicePreview.toggle(c.id)}
              aria-pressed={active}
              aria-label={active ? `إيقاف عينة ${c.name}` : `تشغيل عينة ${c.name}`}
              title={active ? `إيقاف عينة ${c.name}` : `تشغيل عينة ${c.name} (${'sample.wav'})`}
              className="btn-3d rounded-md px-1.5 py-0.5 text-[10px] font-black"
              style={{ background: active ? '#FFC928' : '#4b3fa8', color: active ? '#241a05' : '#fff' }}
            >
              {active ? '⏸' : '🎧'} {c.name}
            </button>
          );
        })}
        {voicePreview.current() && (
          <button
            type="button"
            onClick={() => voicePreview.stop()}
            className="rounded-md px-1 py-0.5 text-[9px] font-black"
            style={{ background: 'rgba(0,0,0,.25)', color: '#fff' }}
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
