import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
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

/* ------------------------------- عناصر مساعدة ------------------------------- */

/** شريط مستوى ذهبي متدرّج على مسار موف غامق */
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
          background: `linear-gradient(90deg,var(--c-gold) 0%,var(--c-orange) ${pct}%,#1b1340 ${pct}%,#1b1340 100%)`,
          boxShadow: 'inset 0 0 0 2px #f5b914',
        }}
      />
      <span
        className="w-[34px] shrink-0 rounded-xl py-0 text-center text-[length:var(--g-fs-11)] font-black tabular-nums text-[var(--k-ffe27a)]"
        style={{ background: 'rgba(255,210,63,.16)', boxShadow: 'inset 0 0 0 2px #f5b914' }}
      >
        {pct}%
      </span>
    </div>
  );
}

/**
 * مفتاح تبديل على ستايل اللوبي: المقفول مسار موف غامق بمقبض فاتح من غير علامة،
 * والمفتوح مسار ذهبي متوهّج بمقبض غامق فيه ✓. اتجاه RTL: المقبض يبدأ يمين وينزلق شمال.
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
        background: on ? 'linear-gradient(180deg,#ffdc5e,#ffb300)' : 'linear-gradient(180deg,#2a1a66,#150c36)',
        boxShadow: on
          ? 'inset 0 1px 3px rgba(255,255,255,.45), 0 2px 0 #b27400, 0 0 12px rgba(255,210,63,.55)'
          : 'inset 0 1px 4px rgba(0,0,0,.5), 0 2px 0 #0d0722',
        border: on ? '1px solid rgba(255,255,255,.65)' : '1px solid rgba(255,255,255,.22)',
      }}
    >
      {/* لمعة أعلى المسار */}
      <span
        className="pointer-events-none absolute inset-x-[3px] top-[2px] h-[38%] rounded-full"
        style={{ background: on ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.10)' }}
        aria-hidden
      />
      <span
        className="absolute top-[3px] grid h-[19px] w-[19px] place-items-center rounded-full text-[length:var(--g-fs-10)] font-black transition-[right,box-shadow] duration-200 ease-out"
        style={{
          right: on ? 4 : 25,
          color: on ? '#3a2200' : '#4a3796',
          background: on ? 'linear-gradient(180deg,#ffffff,#ffeec2)' : 'linear-gradient(180deg,#ffffff,#ded8f2)',
          boxShadow: on ? '0 2px 5px rgba(0,0,0,.35), 0 0 0 1px rgba(58,34,0,.28)' : '0 2px 4px rgba(0,0,0,.45)',
        }}
      >
        {on ? '✓' : ''}
      </span>
    </button>
  );
}

/** صف إعداد: كارت موف غامق على بانل أغمق */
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
    <div
      className="flex items-center justify-between gap-2.5 rounded-2xl px-2.5 py-2"
      style={{ background: '#1b1340', boxShadow: 'inset 0 0 0 2px #f5b914' }}
    >
      <div className="flex min-w-[92px] flex-1 items-center gap-2.5">
        <span
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[length:var(--g-fs-15)]"
          style={{
            background: `color-mix(in srgb, ${tint} 30%, #1b1340)`,
            boxShadow: `inset 0 0 0 1.5px color-mix(in srgb, ${tint} 55%, transparent)`,
            color: `color-mix(in srgb, ${tint} 35%, #ffffff)`,
          }}
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0 text-right">
          <div className="text-[length:var(--g-fs-14)] font-black leading-tight text-white">{title}</div>
          {hint && <div className="mt-0 text-[length:var(--g-fs-11)] font-bold leading-snug text-white/70">{hint}</div>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** كارت قسم: بانل موف غامق بإطار ذهبي ورأس موف فاتح */
function Section({
  icon, title, note, children,
}: {
  icon: ReactNode;
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="relative overflow-hidden rounded-3xl border-2 shadow-[0_5px_0_#120a2e,0_12px_22px_rgba(0,0,0,.4)]"
      style={{ borderColor: '#f5b914', background: 'linear-gradient(180deg,#33207a 0%,#241457 100%)' }}
    >
      <div
        className="relative flex items-center gap-2 px-3 py-1.5"
        style={{ background: 'linear-gradient(160deg,#7b52ff,#3b1fa6)' }}
      >
        <span className="pointer-events-none absolute inset-x-0 top-0 h-[45%]" style={{ background: 'rgba(255,255,255,.12)' }} aria-hidden />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px]" style={{ background: 'rgba(255,210,63,.65)' }} aria-hidden />
        <span
          className="relative grid h-7 w-7 shrink-0 place-items-center rounded-xl text-[length:var(--g-fs-15)]"
          style={{ background: 'rgba(255,210,63,.18)', boxShadow: 'inset 0 0 0 1px rgba(255,210,63,.5)', color: '#ffe27a' }}
          aria-hidden
        >
          {icon}
        </span>
        <h2 className="relative text-[length:var(--g-fs-14)] font-black text-[var(--k-ffe27a)] drop-shadow-[0_1px_0_rgba(0,0,0,.35)]">{title}</h2>
        {note && <span className="relative mr-auto text-[length:var(--g-fs-10)] font-bold text-white/75">{note}</span>}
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
        <Section icon={<Glyph name="volume" size={16} />} title="الصوت">
          <VoiceToggleButton className="mb-0.5" tone="gold" />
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
          <div className="mt-0.5 flex gap-1.5 rounded-2xl p-1.5" style={{ background: '#1b1340', boxShadow: 'inset 0 0 0 2px #f5b914' }}>
            <Button variant="gold" size="sm" className="flex-1" onClick={testVoice}><span className="inline-flex items-center justify-center gap-1"><Glyph name="sound" size={16} />تجربة الأصوات</span></Button>
            <Button variant="dark" size="sm" className="flex-1" onClick={() => { sfx.buy(); setNote('اتسمّع مؤثر الشراء'); }}><span className="inline-flex items-center justify-center gap-1"><Glyph name="music" size={16} />تجربة المؤثر</span></Button>
          </div>
        </Section>

        {/* قواعد اللعب */}
        <Section icon={<Glyph name="gamepad" size={16} />} title="قواعد اللعب" note="للمباريات الجديدة">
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
        <Section icon={<Glyph name="bolt" size={16} />} title="السرعة والحركة">
          <Row icon={<Glyph name="clock" size={16} />} title="سرعة اللعب" hint="بتقصّر وقت حركة النرد والانتقالات" tint="var(--k-0e8f6b)">
            <div className="flex gap-1 rounded-xl p-0.5" style={{ background: 'rgba(0,0,0,.28)', boxShadow: 'inset 0 0 0 2px #f5b914' }}>
              {([1, 1.4, 2] as Speed[]).map((s) => (
                <button
                  key={s}
                  onClick={() => { sfx.click(); up({ speed: s }); }}
                  className="rounded-xl px-2 py-0.5 text-[length:var(--g-fs-11-5)] font-black transition-all duration-150"
                  style={p.speed === s
                    ? { background: 'linear-gradient(180deg,var(--c-gold),var(--k-e8a300))', color: 'var(--c-brown)', boxShadow: '0 2px 0 var(--k-b27400)' }
                    : { color: 'rgba(255,255,255,.72)' }}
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
        <Section icon={<Glyph name="star" size={16} />} title="شكل راجل المزاد" note="يظهر في نافذة المزاد">
          {/* الخمس اختيارات في صف واحد بجوار بعض على كل المقاسات */}
          <div className="grid grid-cols-5 gap-1.5">
            {([['auto', 'تلقائي'], ['saeedi', 'صعيدي'], ['beach', 'قميص بحر'], ['suit', 'بدلة'], ['bahary', 'بحري إسكندري']] as [DallalVariant | 'auto', string][]).map(([v, name]) => {
              const on = p.dallal === v;
              return (
                <button
                  key={v}
                  onClick={() => { sfx.click(); up({ dallal: v }); }}
                  className="flex flex-col items-center gap-0.5 rounded-2xl px-0.5 pb-1 pt-1 transition-transform active:translate-y-[1px]"
                  style={{
                    background: on ? 'linear-gradient(180deg,rgba(255,210,63,.26),rgba(255,154,31,.14))' : '#1b1340',
                    boxShadow: 'inset 0 0 0 2px #f5b914',
                  }}
                  aria-pressed={on}
                >
                  {v === 'auto'
                    ? <div className="grid h-[56px] w-[56px] place-items-center rounded-full text-[length:var(--g-fs-24)]" style={{ background: '#120a2e', color: '#ffe27a' }}><Glyph name="map" size={26} /></div>
                    : <Dallal size={56} variant={v} />}
                  <span className="text-[length:var(--g-fs-10)] font-black leading-tight text-white">{name}</span>
                  <span className="text-[length:var(--g-fs-10)] font-bold" style={{ color: on ? 'var(--k-ffe27a)' : 'rgba(255,255,255,.55)' }}>{on ? '✓ مختار' : 'اختار'}</span>
                </button>
              );
            })}
          </div>
        </Section>

        {/* البيانات */}
        <Section icon={<Glyph name="book" size={20} />} title="البيانات">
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
            <Button variant="dark" size="sm" onClick={() => { resetPrefs(); setP(getPrefs()); setNote('رجعنا للإعدادات الافتراضية'); }}>
              استعادة
            </Button>
          </Row>
        </Section>

        {note && (
          <div
            className="sticky bottom-2 mx-auto rounded-full px-4 py-1.5 text-[length:var(--g-fs-12-5)] font-black shadow-[0_6px_16px_rgba(0,0,0,.45)]"
            style={{ background: 'var(--c-gold)', color: 'var(--c-brown)' }}
          >
            {note}
          </div>
        )}
      </div>
    </div>
  );
}

export default SettingsScreen;
