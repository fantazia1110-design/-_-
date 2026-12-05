import { useEffect, useState } from 'react';
import { Glyph } from '../art/OnlineIcons';
import { Button, useStage } from '../ui/kit';
import { Dallal } from '../art/Characters';
import type { DallalVariant } from '../art/Characters';
import { VoiceToggleButton } from '../ui/VoiceControl';
import { DEFAULT_PREFS, getPrefs, resetPrefs, setPrefs, subscribePrefs } from '../game/prefs';
import type { Prefs, Speed } from '../game/prefs';
import { voice } from '../game/voice';
import { sfx } from '../game/sfx';
import { clearSave, readSave } from '../game/save';
import { countryOf } from '../game/countries';
import { ThemeSection } from '../themes/ThemePicker';

/* ------------------------------- عناصر مساعدة ------------------------------- */

/** شريط مستوى ذهبي متدرّج */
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
    <div className={`flex min-w-0 items-center gap-2 ${disabled ? 'opacity-40' : ''}`}>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="vc-range w-[56px] cursor-pointer appearance-none disabled:cursor-not-allowed sm:w-[170px]"
        style={{
          /* الصفر من الشمال والامتلاء ناحية اليمين */
          direction: 'ltr',
          background: `linear-gradient(90deg,var(--c-gold) 0%,var(--c-orange) ${pct}%,var(--g-indigo-16) ${pct}%,var(--g-indigo-16) 100%)`,
        }}
      />
      <span className="w-[34px] shrink-0 rounded-lg bg-[var(--c-panel2)]/8 py-0 text-center text-[length:var(--g-fs-11)] font-black tabular-nums text-[var(--c-panel2)]">
        {pct}%
      </span>
    </div>
  );
}

/**
 * مفتاح تبديل، اتجاه RTL: المقبض يبدأ يمين (مقفول) وينزلق شمال لما يتفتح،
 * مع توهّج أخضر وحلقة داخلية وسرعة انتقال ناعمة.
 */
function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => { sfx.click(); onChange(!on); }}
      className="relative h-[27px] w-[48px] shrink-0 rounded-full transition-[background,box-shadow] duration-200 active:translate-y-[1px]"
      style={{
        background: on ? 'linear-gradient(180deg,var(--k-46dc86),var(--k-0f8a48))' : 'linear-gradient(180deg,var(--k-9b8fd6),var(--k-5a4aa8))',
        boxShadow: on
          ? 'inset 0 1px 4px var(--g-black-028), inset 0 -1px 0 var(--g-white-25), 0 2px 0 var(--k-086230), 0 0 10px var(--g-rgb-52-199-106-45)'
          : 'inset 0 1px 4px var(--g-black-32), 0 2px 0 var(--k-3b2f7a)',
        border: '1px solid var(--g-white-32)',
      }}
    >
      {/* لمعة أعلى المسار */}
      <span className="pointer-events-none absolute inset-x-[3px] top-[2px] h-[38%] rounded-full bg-[var(--g-white-20)]" aria-hidden />
      <span
        className="absolute top-[3px] grid h-[19px] w-[19px] place-items-center rounded-full text-[length:var(--g-fs-10)] font-black transition-[right,box-shadow] duration-200 ease-out"
        style={{
          right: on ? 4 : 25,
          color: on ? 'var(--k-0f8a48)' : 'var(--c-violet)',
          background: 'linear-gradient(180deg,var(--c-white),var(--k-e8ebf3))',
          boxShadow: on ? '0 2px 5px var(--g-black-35), 0 0 0 1px var(--g-white-60)' : '0 2px 4px var(--g-black-35)',
        }}
      >
        {on ? '✓' : ''}
      </span>
    </button>
  );
}

/** صف إعداد */
function Row({
  icon, title, hint, tint, children,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  tint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-[var(--g-light-85)] px-2.5 py-2 ring-1 ring-[var(--c-panel2)]/10 transition-colors hover:bg-white">
      <div className="flex min-w-[92px] flex-1 items-center gap-2.5">
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[length:var(--g-fs-15)]"
          style={{ background: `color-mix(in srgb, ${tint} 15%, transparent)`, boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${tint} 34%, transparent)`, color: tint }}
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0 text-right">
          <div className="text-[length:var(--g-fs-14)] font-black leading-tight text-[var(--c-panel2)]">{title}</div>
          {hint && <div className="mt-0 text-[length:var(--g-fs-11)] font-bold leading-snug text-[var(--c-panel2)]/78">{hint}</div>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** كارت قسم بعنوان ملوّن */
function Section({
  icon, title, note, tint, children,
}: {
  icon: ReactNode;
  title: string;
  note?: string;
  tint: [string, string];
  children: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-[var(--g-r-24)] border-[3px] border-white/65 bg-[var(--c-cream)] shadow-[0_5px_0_var(--g-indigo-16),0_12px_22px_var(--g-rgb-20-10-60-18)]">
      <div
        className="relative flex items-center gap-2 px-3 py-1.5"
        style={{ background: `linear-gradient(160deg, ${tint[0]}, ${tint[1]})` }}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[45%] bg-[var(--g-white-20)]" aria-hidden />
        <span className="relative grid h-7 w-7 shrink-0 place-items-center rounded-xl bg-[var(--g-white-22)] text-[length:var(--g-fs-15)] ring-1 ring-white/45" aria-hidden>{icon}</span>
        <h2 className="relative text-[length:var(--g-fs-14)] font-black text-white drop-shadow-[0_1px_0_var(--g-black-25)]">{title}</h2>
        {note && <span className="relative mr-auto text-[length:var(--g-fs-10)] font-bold text-white/80">{note}</span>}
      </div>
      <div className="flex flex-col gap-1.5 p-2">{children}</div>
    </section>
  );
}

/* --------------------------------- الشاشة --------------------------------- */

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const short = useStage().h < 470;
  const [p, setP] = useState<Prefs>(getPrefs);
  const [muted, setMuted] = useState(() => voice.isMuted());
  const [vvol, setVvol] = useState(() => voice.getVolumePercent());
  const [saved, setSaved] = useState(() => readSave());
  const [note, setNote] = useState('');

  useEffect(() => subscribePrefs(() => setP(getPrefs())), []);
  // الصوت مصدره voice نفسه (الشريط والمفتاح لازم يفضلوا متزامنين)
  useEffect(() => voice.subscribe(() => {
    setMuted(voice.isMuted());
    setVvol(voice.getVolumePercent());
  }), []);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(''), 2200);
    return () => clearTimeout(id);
  }, [note]);

  const up = (patch: Partial<Prefs>) => setP(setPrefs(patch));

  const setVoiceVol = (v: number) => { voice.setVolume(v); up({ voiceVol: v }); };

  const testVoice = () => {
    const ok = voice.play('youssef', 'turn-start');
    setNote(ok ? 'بيشتغل ✓، لو مش سامع ارفع المستوى' : 'مفيش ملف صوت متاح دلوقتي');
  };

  const savedInfo = saved ? `${countryOf(saved.countryId).nameAr} · جولة ${saved.round}/${saved.total}` : null;

  return (
    <div className="bg-app scroll-y relative h-full w-full overflow-x-hidden" dir="rtl">
      <div className="relative mx-auto flex min-h-full w-full max-w-[780px] flex-col gap-2.5 p-3 pb-6">
        {/* العنوان */}
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => { sfx.click(); onBack(); }}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--th)] text-lg font-black text-white shadow-[0_4px_0_var(--th-deep)] transition-transform active:translate-y-[2px]"
            aria-label="رجوع"
          >
            ✕
          </button>
          <h1 className={`font-display font-extrabold text-[var(--c-gold)] drop-shadow-[0_3px_0_var(--k-7a1fb3)] ${short ? 'text-[length:var(--g-fs-24)]' : 'text-[length:var(--g-fs-32)]'}`}>
            <Glyph name="gear" size={22} className="inline-block align-[-3px]" /> الإعدادات
          </h1>
          <span className="h-10 w-10 shrink-0" />
        </div>

        {/* الصوت */}
        <Section icon={<Glyph name="volume" size={16} />} title="الصوت" tint={['var(--k-7d4bff)', 'var(--k-4a1fbf)']}>
          <VoiceToggleButton className="mb-0.5" />
          <Row icon={<Glyph name="sliders" size={16} />} title="مستوى الصوت" hint={muted ? 'مقفول، الأصوات متوقفة' : 'مستوى ثابت لكل الجمل'} tint="var(--c-violet2)">
            <Level label="مستوى أصوات الشخصيات" value={vvol / 100} disabled={muted} onChange={setVoiceVol} />
          </Row>
          <Row icon={<Glyph name="city" size={16} />} title="تعليق على الأماكن" hint="Zephyr يقول اسم المكان اللي وقفت عليه" tint="var(--k-e07b00)">
            <Switch on={p.placesOn} onChange={(v) => up({ placesOn: v })} label="تعليق الأماكن" />
          </Row>
          <Row icon={<Glyph name="bell" size={16} />} title="المؤثرات الصوتية" hint="النرد · الكاش · الشراء · الفوز" tint="var(--k-0e8f6b)">
            <Switch on={p.sfxOn} onChange={(v) => up({ sfxOn: v })} label="المؤثرات" />
          </Row>
          <Row icon={<Glyph name="sliders" size={16} />} title="مستوى المؤثرات" tint="var(--k-0e8f6b)">
            <Level label="مستوى المؤثرات" value={p.sfxVol} disabled={!p.sfxOn} onChange={(v) => up({ sfxVol: v })} />
          </Row>
          <div className="mt-0.5 flex gap-1.5">
            <Button variant="white" size="sm" className="flex-1" onClick={testVoice}><span className="inline-flex items-center justify-center gap-1"><Glyph name="sound" size={16} />تجربة الأصوات</span></Button>
            <Button variant="white" size="sm" className="flex-1" onClick={() => { sfx.buy(); setNote('اتسمّع مؤثر الشراء'); }}><span className="inline-flex items-center justify-center gap-1"><Glyph name="music" size={16} />تجربة المؤثر</span></Button>
          </div>
        </Section>

        {/* قواعد اللعب */}
        <Section icon={<Glyph name="gamepad" size={16} />} title="قواعد اللعب" note="للمباريات الجديدة" tint={['var(--k-ffa726)', 'var(--k-e07b00)']}>
          <Row icon={<Glyph name="receipt" size={16} />} title="السماح بالتقسيط" hint="مقدم + أقساط كل لفة" tint="var(--k-e07b00)">
            <Switch on={p.installments} onChange={(v) => up({ installments: v })} label="التقسيط" />
          </Row>
          <Row icon={<Glyph name="hammer" size={16} />} title="السماح بالمزاد" hint="تسريب العقار للدلال" tint="var(--k-b0324a)">
            <Switch on={p.auctions} onChange={(v) => up({ auctions: v })} label="المزاد" />
          </Row>
          <Row icon={<Glyph name="chart" size={16} />} title="الأحداث الاقتصادية" hint="طفرة وانهيار وأزمات بين الجولات" tint="var(--k-12803a)">
            <Switch on={p.events} onChange={(v) => up({ events: v })} label="الأحداث" />
          </Row>
          <Row icon={<Glyph name="coin" size={16} />} title="ضريبة الإيجار المتغيرة" hint="من 2% لـ 8% من الإيجار للبنك حسب الحدث" tint="var(--c-violet2)">
            <Switch on={p.rentTax} onChange={(v) => up({ rentTax: v })} label="ضريبة الإيجار" />
          </Row>
          <Row icon={<Glyph name="handshake" size={16} />} title="القروض بضمان عقار" hint="قرض واحد بفايدة 10% كل لفة من شاشة البنك" tint="var(--k-b06a00)">
            <Switch on={p.loans} onChange={(v) => up({ loans: v })} label="القروض" />
          </Row>
          <Row icon={<Glyph name="shield" size={16} />} title="التحالفات" hint="لاعبين يتحالفوا: مفيش إيجار بينهم" tint="var(--k-0e8f6b)">
            <Switch on={p.alliances} onChange={(v) => up({ alliances: v })} label="التحالفات" />
          </Row>
        </Section>

        {/* السرعة والحركة */}
        <Section icon={<Glyph name="bolt" size={16} />} title="السرعة والحركة" tint={['var(--k-26c6a0)', 'var(--k-0e7f68)']}>
          <Row icon={<Glyph name="clock" size={16} />} title="سرعة اللعب" hint="بتقصّر وقت حركة النرد والانتقالات" tint="var(--k-0e8f6b)">
            <div className="flex gap-1 rounded-xl bg-[var(--c-panel2)]/10 p-0.5">
              {([1, 1.4, 2] as Speed[]).map((s) => (
                <button
                  key={s}
                  onClick={() => { sfx.click(); up({ speed: s }); }}
                  className="rounded-lg px-2 py-0.5 text-[length:var(--g-fs-11-5)] font-black transition-all duration-150"
                  style={p.speed === s
                    ? { background: 'linear-gradient(180deg,var(--c-gold),var(--k-e8a300))', color: 'var(--c-brown)', boxShadow: '0 2px 0 var(--k-b27400)' }
                    : { color: 'var(--c-panel2)' }}
                >
                  {s === 1 ? 'عادي' : s === 1.4 ? 'سريع' : 'فائق'}
                </button>
              ))}
            </div>
          </Row>
          <Row icon={<Glyph name="repeat" size={16} />} title="الحركات والانتقالات" hint="إيقافها يخفّف الحمل على الأجهزة الضعيفة" tint="var(--c-violet2)">
            <Switch on={p.anim} onChange={(v) => up({ anim: v })} label="الحركات" />
          </Row>
        </Section>

        {/* شكل راجل المزاد */}
        <Section icon={<Glyph name="star" size={16} />} title="شكل راجل المزاد" note="يظهر في نافذة المزاد" tint={['var(--k-c05a2a)', 'var(--k-8a3a12)']}>
          {/* الأربع شخصيات في صف واحد بجوار بعض على كل المقاسات */}
          <div className="grid grid-cols-5 gap-1.5">
            {([['auto', 'تلقائي'], ['saeedi', 'صعيدي'], ['beach', 'قميص بحر'], ['suit', 'بدلة'], ['bahary', 'بحري إسكندري']] as [DallalVariant | 'auto', string][]).map(([v, name]) => {
              const on = p.dallal === v;
              return (
                <button
                  key={v}
                  onClick={() => { sfx.click(); up({ dallal: v }); }}
                  className="flex flex-col items-center gap-0.5 rounded-2xl px-0.5 pb-1 pt-1 transition-transform active:translate-y-[1px]"
                  style={{
                    background: on ? 'linear-gradient(180deg,#FFD23F33,#FF9A1F22)' : 'var(--g-indigo-06)',
                    boxShadow: on ? 'inset 0 0 0 2.5px var(--c-orange)' : 'inset 0 0 0 1.5px var(--g-indigo-12)',
                  }}
                  aria-pressed={on}
                >
                  {v === 'auto'
                    ? <div className="grid h-[56px] w-[56px] place-items-center rounded-full bg-[var(--c-panel2)]/10 text-[length:var(--g-fs-24)]"><Glyph name="map" size={26} /></div>
                    : <Dallal size={56} variant={v} />}
                  <span className="text-[length:var(--g-fs-10)] font-black leading-tight text-[var(--c-panel2)]">{name}</span>
                  <span className="text-[length:var(--g-fs-10)] font-bold" style={{ color: on ? 'var(--k-c46a06)' : '#2b267066' }}>{on ? '✓ مختار' : 'اختار'}</span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* شكل اللعبة (الثيمات) */}
        <ThemeSection />

        {/* البيانات */}
        <Section icon={<Glyph name="book" size={20} />} title="البيانات" tint={['var(--th-light)', 'var(--th-deep)']}>
          <Row icon={<Glyph name="star" size={20} />} title="المباراة المحفوظة" hint={savedInfo ?? 'مفيش مباراة محفوظة'} tint="var(--th)">
            <Button
              variant="red"
              size="sm"
              disabled={!savedInfo}
              onClick={() => { sfx.bang(); clearSave(); setSaved(null); setNote('اتمسحت المباراة المحفوظة'); }}
            >
              مسح
            </Button>
          </Row>
          <Row
            icon={<Glyph name="repeat" size={20} />}
            title="استعادة الافتراضي"
            hint={`صوت ${Math.round(DEFAULT_PREFS.voiceVol * 100)}% · سرعة عادية · حركات شغالة`}
            tint="var(--k-b0324a)"
          >
            <Button variant="white" size="sm" onClick={() => { resetPrefs(); setP(getPrefs()); setNote('رجعنا للإعدادات الافتراضية'); }}>
              استعادة
            </Button>
          </Row>
        </Section>

        {note && (
          <div className="sticky bottom-2 mx-auto rounded-full bg-[var(--c-panel2)] px-4 py-1.5 text-[length:var(--g-fs-12-5)] font-black text-white shadow-[0_6px_16px_var(--g-black-35)]">
            {note}
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsScreen;
