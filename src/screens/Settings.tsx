import { useEffect, useState } from 'react';
import { Button, Card, useStage } from '../ui/kit';
import { DEFAULT_PREFS, getPrefs, resetPrefs, setPrefs, subscribePrefs } from '../game/prefs';
import type { Prefs, Speed } from '../game/prefs';
import { voice } from '../game/voice';
import { sfx } from '../game/sfx';
import { clearSave, readSave } from '../game/save';
import { countryOf } from '../game/countries';

/* ------------------------------- عناصر مساعدة ------------------------------- */

/** شريط تمرير مستوى الصوت */
function Level({
  value, onChange, disabled, label,
}: {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
  label: string;
}) {
  const pct = Math.round(value * 100);
  return (
    <div className={`flex items-center gap-2 ${disabled ? 'opacity-45' : ''}`}>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="h-2 w-40 cursor-pointer appearance-none rounded-full bg-[#2b2670]/25 accent-[#FF9A1F] disabled:cursor-not-allowed sm:w-56"
        style={{ boxShadow: 'inset 0 1px 3px rgba(0,0,0,.35)' }}
      />
      <span className="w-10 shrink-0 text-center text-[13px] font-black tabular-nums text-[#2b2670]">{pct}%</span>
    </div>
  );
}

/** صف إعداد: عنوان + شرح + عنصر التحكم */
function Row({
  icon, title, hint, children,
}: {
  icon: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/70 px-3 py-2 shadow-[0_2px_0_rgba(43,38,112,.12)]">
      <div className="min-w-0 text-right">
        <div className="flex items-center gap-1.5 text-[15px] font-black text-[#2b2670]">
          <span className="text-[16px]">{icon}</span>
          <span className="truncate">{title}</span>
        </div>
        {hint && <div className="mt-0.5 text-[11.5px] font-bold leading-snug text-[#2b2670]/60">{hint}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** مفتاح تبديل مضغوط */
function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => { sfx.click(); onChange(!on); }}
      className="relative h-8 w-14 shrink-0 rounded-full transition-colors duration-150"
      style={{
        background: on ? 'linear-gradient(180deg,#34c76a,#1a8f45)' : 'linear-gradient(180deg,#9aa0b8,#6b7089)',
        boxShadow: `inset 0 2px 4px rgba(0,0,0,.28), 0 3px 0 ${on ? '#0f6b34' : '#4a4e63'}`,
      }}
    >
      <span
        className="absolute top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-[11px] font-black text-[#2b2670] shadow-[0_2px_3px_rgba(0,0,0,.35)] transition-[right,left] duration-150"
        style={{ right: on ? 4 : 36 }}
      >
        {on ? '✓' : '✕'}
      </span>
    </button>
  );
}

/* --------------------------------- الشاشة --------------------------------- */

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const short = useStage().h < 470;
  const [p, setP] = useState<Prefs>(getPrefs);
  const [saved, setSaved] = useState(() => readSave());
  const [note, setNote] = useState('');

  useEffect(() => subscribePrefs(() => setP(getPrefs())), []);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(''), 2200);
    return () => clearTimeout(id);
  }, [note]);

  const up = (patch: Partial<Prefs>) => setP(setPrefs(patch));

  const testVoice = () => {
    const ok = voice.play('youssef', 'turn-start');
    setNote(ok ? 'بيشتغل ✓ — لو مش سامع، ارفع مستوى الصوت' : 'مفيش ملف صوت متاح دلوقتي');
  };

  const savedInfo = saved
    ? `${countryOf(saved.countryId).nameAr} · جولة ${saved.round}/${saved.total}`
    : null;

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      <div className="relative mx-auto flex min-h-full w-full max-w-[860px] flex-col gap-2.5 p-3">
        {/* العنوان */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => { sfx.click(); onBack(); }}
            className="btn-3d grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#1d2a8a] text-lg font-black text-white"
            aria-label="رجوع"
          >
            ✕
          </button>
          <h1 className={`font-display font-extrabold text-[#FFD23F] drop-shadow-[0_3px_0_#7a1fb3] ${short ? 'text-[26px]' : 'text-[34px]'}`}>
            ⚙️ الإعدادات
          </h1>
          <span className="h-10 w-10 shrink-0" />
        </div>

        {/* الصوت */}
        <Card tone="cream" className="!p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#7a1fb3]">
            <span>🔊</span> الصوت
          </div>
          <div className="flex flex-col gap-1.5">
            <Row icon="🗣️" title="أصوات الشخصيات والمذيع" hint="يوسف · ليلى · كريم · منى · الدلال">
              <Switch on={p.voiceOn} onChange={(v) => up({ voiceOn: v })} label="أصوات الشخصيات" />
            </Row>
            <Row icon="🎚️" title="مستوى الصوت" hint={p.voiceOn ? undefined : 'مقفول — الأصوات متوقفة'}>
              <Level label="مستوى أصوات الشخصيات" value={p.voiceVol} disabled={!p.voiceOn} onChange={(v) => up({ voiceVol: v })} />
            </Row>
            <Row icon="🏙️" title="تعليق على الأماكن" hint="Zephyr بيقول اسم المحافظة/المعلم اللي وقفت عليه">
              <Switch on={p.placesOn} onChange={(v) => up({ placesOn: v })} label="تعليق الأماكن" />
            </Row>
            <Row icon="🔔" title="المؤثرات الصوتية" hint="النرد · الكاش · الشراء · الفوز">
              <Switch on={p.sfxOn} onChange={(v) => up({ sfxOn: v })} label="المؤثرات" />
            </Row>
            <Row icon="🎚️" title="مستوى المؤثرات">
              <Level label="مستوى المؤثرات" value={p.sfxVol} disabled={!p.sfxOn} onChange={(v) => up({ sfxVol: v })} />
            </Row>
            <div className="flex gap-2 pt-0.5">
              <Button variant="white" size="sm" className="flex-1" onClick={testVoice}>🔈 تجربة الصوت</Button>
              <Button variant="white" size="sm" className="flex-1" onClick={() => { sfx.buy(); setNote('اتسمّع مؤثر الشراء'); }}>🎵 تجربة المؤثر</Button>
            </div>
          </div>
        </Card>

        {/* اللعب */}
        <Card tone="cream" className="!p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#7a1fb3]">
            <span>🎮</span> قواعد اللعب <span className="text-[10.5px] font-bold opacity-60">(تُطبَّق على المباريات الجديدة)</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <Row icon="🧾" title="السماح بالتقسيط" hint="شراء العقار بمقدم + أقساط كل لفة">
              <Switch on={p.installments} onChange={(v) => up({ installments: v })} label="التقسيط" />
            </Row>
            <Row icon="🔨" title="السماح بالمزاد" hint="تسريب العقار للدلال بدل الشراء المباشر">
              <Switch on={p.auctions} onChange={(v) => up({ auctions: v })} label="المزاد" />
            </Row>
          </div>
        </Card>

        {/* السرعة والحركة */}
        <Card tone="cream" className="!p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#7a1fb3]">
            <span>⚡</span> السرعة والحركة
          </div>
          <div className="flex flex-col gap-1.5">
            <Row icon="⏩" title="سرعة اللعب" hint="بتقلّل وقت حركة النرد والانتقالات">
              <div className="flex gap-1 rounded-xl bg-[#2b2670]/10 p-1">
                {([1, 1.4, 2] as Speed[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => { sfx.click(); up({ speed: s }); }}
                    className="rounded-lg px-2 py-1 text-[12px] font-black transition-colors"
                    style={p.speed === s
                      ? { background: 'linear-gradient(180deg,#FFC928,#e0a000)', color: '#3a2200', boxShadow: '0 2px 0 #b27400' }
                      : { color: '#2b2670' }}
                  >
                    {s === 1 ? 'عادي' : s === 1.4 ? 'سريع' : 'فائق'}
                  </button>
                ))}
              </div>
            </Row>
            <Row icon="🎞️" title="الحركات والانتقالات" hint="إيقافها يخفّف الحمل على الأجهزة الضعيفة">
              <Switch on={p.anim} onChange={(v) => up({ anim: v })} label="الحركات" />
            </Row>
          </div>
        </Card>

        {/* البيانات */}
        <Card tone="cream" className="!p-2.5">
          <div className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-[#7a1fb3]">
            <span>💾</span> البيانات
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2">
              <div className="min-w-0 text-right">
                <div className="text-[15px] font-black text-[#2b2670]">المباراة المحفوظة</div>
                <div className="mt-0.5 text-[11.5px] font-bold text-[#2b2670]/60">{savedInfo ?? 'مفيش مباراة محفوظة'}</div>
              </div>
              <Button
                variant="red"
                size="sm"
                disabled={!savedInfo}
                onClick={() => { sfx.bang(); clearSave(); setSaved(null); setNote('اتمسحت المباراة المحفوظة'); }}
              >
                مسح
              </Button>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/70 px-3 py-2">
              <div className="min-w-0 text-right">
                <div className="text-[15px] font-black text-[#2b2670]">استعادة الافتراضي</div>
                <div className="mt-0.5 text-[11.5px] font-bold text-[#2b2670]/60">
                  كل الإعدادات ترجع زي الأول (صوت {Math.round(DEFAULT_PREFS.voiceVol * 100)}% · سرعة عادية · حركات شغالة)
                </div>
              </div>
              <Button variant="white" size="sm" onClick={() => { resetPrefs(); setP(getPrefs()); setNote('رجعنا للإعدادات الافتراضية'); }}>
                استعادة
              </Button>
            </div>
          </div>
        </Card>

        {note && (
          <div className="sticky bottom-2 mx-auto rounded-full bg-[#2b2670] px-4 py-1.5 text-[12.5px] font-black text-white shadow-[0_6px_16px_rgba(0,0,0,.35)]">
            {note}
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsScreen;
