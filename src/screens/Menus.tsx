import { Title3D } from '../ui/Title3D';
import { ColorSwatches } from '../ui/ColorSwatches';
import { assignColors, skinOf, mixColor, freeColor } from '../game/palette';
import { useEffect, useRef, useState } from 'react';
import { OIcon, Glyph } from '../art/OnlineIcons';
import type { GlyphName } from '../art/OnlineIcons';
import { Character, Dallal, charExpSrc } from '../art/Characters';
import { BankLogo, CityIllustration, PropertyArt } from '../art/Landmarks';
import { Avatar, Button, Card, Chip, Coin, Confetti, Currency, Dialog, Die, IconButton, PlayerBadge, ProgressBar, PropertyCard, Stat, TimerBar, Toast0, Toggle, useStage } from '../ui/kit';
import { CHARS, RENT_GROWTH_PCT, TILES } from '../game/data';
import { nice } from '../game/countries';
import { FlagBadge } from '../art/Flags';
import type { Country } from '../game/countries';
import { tourOf } from '../game/tours';
import { CartoonBackdrop } from '../ui/CartoonBackdrop';
import type { CharId, Mood } from '../game/data';
import type { Settings } from '../game/engine';
import { BOT_LEVELS, botSeats } from '../game/modes';
import type { BotLevel, GameMode } from '../game/modes';
import { sfx } from '../game/sfx';
import { getPrefs } from '../game/prefs';

const MOODS: Mood[] = ['idle', 'cheer', 'wow', 'sad', 'win', 'lose'];
const MOOD_AR: Record<Mood, string> = { idle: 'هادي', cheer: 'احتفال', wow: 'دهشة', sad: 'حزن', win: 'فوز', lose: 'خسارة' };
const EXPS: [('neutral'|'wow'|'sad'|'win'|'lose'), string][] = [['neutral','احتمال'],['wow','دهشة'],['sad','حزن'],['win','فوز'],['lose','خسارة']];

/* ------------------------------ how to play ------------------------------ */
function HowTo({ onClose }: { onClose: () => void }) {
  const st = useStage();
  const mob = st.w < 560;
  const [open, setOpen] = useState<number[]>([0]);
  const toggle = (i: number) => setOpen((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]));
  /* ظل سفلي لما يكون فيه محتوى تحت السكرول، عشان يبان إن فيه باقي */
  const listRef = useRef<HTMLDivElement | null>(null);
  const [more, setMore] = useState(false);
  const syncMore = () => { const el = listRef.current; if (!el) return; setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 6); };
  useEffect(() => {
    const el = listRef.current; if (!el) return;
    syncMore();
    const ro = new ResizeObserver(syncMore);
    ro.observe(el);
    [...el.children].forEach((ch) => ro.observe(ch));
    const t = setTimeout(syncMore, 90);
    return () => { clearTimeout(t); ro.disconnect(); };
  }, [open, mob]);
  /* كل رقم هنا مقروء من كود المحرك: engine.ts + data.ts (المراجع جنب كل بند) */
  const secs: { t: string; g: GlyphName; items: [GlyphName, string, string][] }[] = [
    {
      t: 'دورك', g: 'dice',
      items: [
        ['dice', '#a78bfa', 'ارمي زردين من 1 لـ6'],
        ['map', '#7dd3fc', 'اتحرك بعددهم على اللوحة'],
        ['repeat', '#a78bfa', 'دبل؟ خد رمية كمان'],
        ['lock', '#fb7185', '3 دبل ورا بعض = السجن'],
        ['coin', '#ffd23f', 'عدّيت البداية؟ خد 1,500,000'],
        ['chart', '#ffd23f', 'متأخر في الترتيب؟ المرتب +25%'],
      ],
    },
    {
      t: 'البلاد والمجموعات', g: 'map',
      items: [
        ['map', '#7dd3fc', 'اللوحة 34 خانة'],
        ['star', '#ffd23f', 'كل بلد ليه لون مجموعة'],
        ['home', '#4ade80', 'ملكية كل بلاد المجموعة = الإيجار ×2'],
        ['build', '#4ade80', 'المجموعة الكاملة تفتح البناء'],
        ['lock', '#fb7185', 'بلد مرهونة في المجموعة؟ مفيش بناء'],
        ['globe', '#60a5fa', 'عدد بلاد المجموعة بيختلف حسب الدولة'],
      ],
    },
    {
      t: 'التطوير', g: 'home',
      items: [
        ['home', '#4ade80', '6 مستويات: أرض، بيت، عمارة، برج، فندق، مشروع'],
        ['chart', '#4ade80', 'مضاعفات الإيجار: ×1 ×3 ×7 ×14 ×22 ×34'],
        ['coin', '#ffd23f', 'الإيجار الأساسي 12% من سعر البلد'],
        ['chart', '#7dd3fc', 'الإيجار بيزيد 9% كل جولة'],
        ['build', '#4ade80', 'ابنِ بالتساوي: مفيش بيت قبل التاني'],
        ['cash', '#ffd23f', 'بيع المبنى = 50% من تكلفته'],
      ],
    },
    {
      t: 'البنك', g: 'coin',
      items: [
        ['coin', '#ffd23f', 'المرتب 1,500,000 كل لفة'],
        ['handshake', '#60a5fa', 'قرض بضمان عقار، واحد بس'],
        ['chart', '#fb7185', 'فايدة القرض 10% كل لفة'],
        ['shield', '#7dd3fc', 'حد القرض 50% من رهن عقاراتك الحرة'],
        ['lock', '#e879f9', 'الرهن 50% وفك الرهن 55%'],
        ['cash', '#ffd23f', 'الكاش مش مكفي؟ بيع مبنى أو ارهن أو اقترض'],
        ['clock', '#fb7185', 'المحكمة: مهلة جولتين وإلا إفلاس'],
      ],
    },
    {
      t: 'المزاد', g: 'trade',
      items: [
        ['trade', '#a78bfa', 'بيتفتح لما تسيب البلد للمزاد'],
        ['users', '#7dd3fc', 'أي لاعب عنده كاش يزايد'],
        ['coin', '#ffd23f', 'الدلال يبدأ من نص السعر (بحد أدنى 50,000)'],
        ['clock', '#a78bfa', 'كل مزايدة بتفتح 15 ثانية'],
        ['lock', '#fb7185', 'محدش زايد؟ البلد تفضل لصاحبها أو للبنك'],
      ],
    },
    {
      t: 'المحكمة والبطاقات', g: 'hammer',
      items: [
        ['hammer', '#fb7185', 'المحكمة: غرامة 600,000 أو 3 محاولات زرد'],
        ['lock', '#fb7185', 'فشلت 3 مرات؟ تدفع الغرامة وتخرج'],
        ['receipt', '#60a5fa', 'الإشعار: بطاقة من مجموعة chance'],
        ['hammer', '#fb7185', 'المحكمة: بطاقة من مجموعة stamp'],
        ['star', '#e879f9', '20% من السحبات أسطورية، وبحد أقصى كارتين في اليد'],
      ],
    },
    {
      t: 'الشراء والتقسيط', g: 'receipt',
      items: [
        ['cash', '#ffd23f', 'كاش: تدفع سعر البلد كامل'],
        ['receipt', '#60a5fa', 'تقسيط: مقدم 30% و4 أقساط'],
        ['chart', '#fb7185', 'الأقساط عليها 10% زيادة'],
        ['trade', '#a78bfa', 'مش عايز؟ سيبه للمزاد'],
      ],
    },
  ];
  return (
    <Dialog dw={mob ? Math.max(300, st.w - 20) : 760} dh={mob ? Math.max(430, st.h - 40) : 500} fitMaxVh={mob ? 0 : 0.85} z={60}>
      <div dir="rtl" className="flex h-full w-full flex-col overflow-hidden rounded-3xl border-2 border-[var(--c-gold)]/60 bg-[linear-gradient(180deg,#1a1233_0%,#120c26_55%,#0d0919_100%)] p-4 text-[var(--c-cream)] shadow-[0_18px_60px_rgba(0,0,0,0.55)]">
        <div className="flex shrink-0 items-center justify-between">
          <Title3D>طريقة اللعب</Title3D>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-[var(--c-gold)]/50 text-base font-black text-[var(--c-gold)]">✕</button>
        </div>
        <div className="relative mt-2 flex min-h-0 flex-1 flex-col">
        <div ref={listRef} onScroll={syncMore} className="scroll-y flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pl-1">
          {secs.map((s0, i) => {
            const isOpen = open.includes(i);
            return (
              <section key={s0.t} className="shrink-0 overflow-hidden rounded-xl border border-[var(--c-gold)]/25 bg-white/[0.04]">
                <button onClick={(ev) => { toggle(i); (ev.currentTarget.closest('section') as HTMLElement | null)?.scrollIntoView({ block: 'nearest' }); }} className="flex w-full items-center gap-2 px-2.5 py-2 text-right">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--c-gold)] font-display text-[length:var(--g-fs-15)] font-black text-[#1a1233]">{i + 1}</span>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-[var(--c-gold)]"><Glyph name={s0.g} size={16} /></span>
                  <span className="flex-1 font-display text-[length:var(--g-fs-18)] font-extrabold text-[var(--c-gold)]">{s0.t}</span>
                  <span className={`text-[length:var(--g-fs-12)] text-[var(--c-gold)]/70 transition-transform ${isOpen ? 'rotate-180' : ''}`}>▾</span>
                </button>
                {isOpen && (
                  <ul className="flex flex-col gap-1 px-2.5 pb-2.5">
                    {s0.items.map(([g, c, t]) => (
                      <li key={t} className="flex items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full" style={{ background: c + '22', color: c, boxShadow: 'inset 0 0 0 1px ' + c + '55' }}><Glyph name={g} size={15} /></span>
                        <span className="text-[length:var(--g-fs-13)] font-extrabold leading-[1.6] text-[var(--c-cream)]">{t}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
        {more && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-9 rounded-b-xl bg-[linear-gradient(180deg,rgba(13,9,25,0)_0%,rgba(13,9,25,0.94)_100%)]" />}
        </div>
        <Button variant="gold" size="md" onClick={onClose} className="mt-2 w-full shrink-0">تمام</Button>
      </div>
    </Dialog>
  );
}

/* ------------------------------ main menu ------------------------------ */
export function MainMenu({ onPlay, onGallery, onSettings, onContinue, saveInfo, onNewSave, onOnline, onProfile, onFriends }: {
  onPlay: () => void; onGallery: () => void; onSettings?: () => void; onOnline?: () => void; onProfile?: () => void; onFriends?: () => void;
  onContinue?: () => void;
  saveInfo?: { countryId: string; nameAr: string; round: number; total: number } | null;
  onNewSave?: () => void;
}) {
  const [tick, setTick] = useState(0);
  const [how, setHow] = useState(false);
  const stage = useStage();
  const short = stage.h < 720;
  const tight = stage.h < 720 && stage.w < 560;
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="scroll-y relative h-full w-full overflow-x-hidden" dir="rtl" style={{ background: '#1c0733' }}>
      <CartoonBackdrop />
      <div className="relative mx-auto flex min-h-full max-w-[1100px] flex-col-reverse items-center justify-center gap-3 p-3 landscape:flex-row landscape:gap-8 landscape:px-8">
        <div className="flex w-full max-w-[460px] flex-col items-center text-center gap-3 landscape:w-[44%]">
          <h1 className={`font-display font-extrabold leading-none text-[var(--c-gold)] ${short ? 'text-[length:var(--g-fs-42)]' : 'text-[length:var(--g-fs-56)] sm:text-[length:var(--g-fs-72)]'}`} style={{ textShadow: '0 4px 0 #7a1fb3, 3px 0 0 #2a1470, -3px 0 0 #2a1470, 0 -3px 0 #2a1470' }}>بنك الحظ</h1>
          <p className={`font-extrabold text-[#e6d9ff] ${short ? 'text-[length:var(--g-fs-12-5)] leading-tight' : 'text-base sm:text-lg'}`}>العب مع أصحابك واسترجع الذكريات</p>
          {/* الواجهة: 4 شخصيات بس في كل مرة، بتتبدل بالدور كل شوية وسط الـ20 */}
          <div className="flex w-full items-end justify-center gap-3">
            {Array.from({ length: 4 }, (_, k) => CHARS[(Math.floor(tick / 4) * 4 + k) % CHARS.length]).map((c, i) => (
              <div key={c.id} className="flex flex-col items-center">
                <Character id={c.id} mood={MOODS[(tick + i * 2) % MOODS.length]} size={short ? 48 : 84} />
                <span className="mt-1 whitespace-nowrap rounded-full px-2 font-display text-[14px] font-extrabold landscape:text-[16px]" style={{ background: c.color, color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,.45)' }}>{c.name}</span>
              </div>
            ))}
          </div>
          {onContinue && saveInfo && (
            <div className="flex w-full max-w-[340px] flex-col gap-1">
              <Button variant="green" size={short ? 'md' : 'lg'} onClick={() => { sfx.click(); onContinue(); }} className="w-full">
                <span className="inline-flex items-center gap-2">
                  <FlagBadge id={saveInfo.countryId} size={20} title={`علم ${saveInfo.nameAr}`} />
                  كمّل مباراة {saveInfo.nameAr}، جولة {saveInfo.round}/{saveInfo.total}
                </span>
              </Button>
              {onNewSave && (
                <button onClick={() => { sfx.click(); onNewSave(); }} className="text-[length:var(--g-fs-11)] font-black text-[#cdb8ef] underline">
                  مسح المباراة المحفوظة
                </button>
              )}
            </div>
          )}
          <Button variant="gold" size={short ? 'lg' : 'xl'} shine onClick={() => { sfx.click(); onPlay(); }} style={{ background: 'linear-gradient(180deg,#8b5cf6 0%,#5b21b6 100%)', color: '#ffffff', boxShadow: '0 0 0 12px rgba(139,92,246,.16), 0 6px 0 #3b1a7a' }} className="w-full max-w-[340px]">◀ ابدأ اللعب</Button>
          <div className="grid w-full max-w-[340px] grid-cols-2 gap-3.5 pt-1.5">
            {onProfile && <Button variant="gold" size="md" onClick={() => { sfx.click(); onProfile(); }} className="h-[52px] w-full whitespace-nowrap !px-2 !text-[length:var(--g-fs-15)]"><span className="flex items-center justify-center gap-1.5"><OIcon name="profile" size={24} />حسابي</span></Button>}
            {onFriends && <Button variant="gold" size="md" onClick={() => { sfx.click(); onFriends(); }} className="h-[52px] w-full whitespace-nowrap !px-2 !text-[length:var(--g-fs-15)]"><span className="flex items-center justify-center gap-1.5"><OIcon name="friends" size={24} />أصحابي</span></Button>}
            <Button variant="gold" size="md" onClick={() => setHow(true)} className="h-[52px] w-full whitespace-nowrap !px-2 !text-[length:var(--g-fs-15)]"><span className="flex items-center justify-center gap-1.5"><Glyph name="book" size={20} />طريقة اللعب</span></Button>
            {onSettings && <Button variant="gold" size="md" onClick={() => { sfx.click(); onSettings(); }} className="h-[52px] w-full whitespace-nowrap !px-2 !text-[length:var(--g-fs-15)]"><span className="flex items-center justify-center gap-1.5"><Glyph name="gear" size={20} />الإعدادات</span></Button>}
          </div>
        </div>        <div className={`relative w-full landscape:w-[48%] landscape:max-w-none ${tight ? 'max-w-[300px]' : 'max-w-[520px]'}`}>
          <div className="a-float overflow-hidden rounded-3xl border-[5px] border-white shadow-[0_10px_0_var(--k-2b1b7a),0_24px_40px_var(--g-black-45)]" style={{ aspectRatio: '3 / 2' }}>
            <CityIllustration className="h-full w-full" />
            <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-2">
              <BankLogo className="h-[28%] w-auto max-w-[70%] drop-shadow-[0_4px_6px_var(--g-black-35)]" />
            </div>
          </div>
          <span className="absolute -top-3 right-3 rounded-full bg-[var(--c-gold2)] px-4 py-1 font-display text-xl font-extrabold text-[var(--c-brown)] shadow-[0_4px_0_var(--k-b27400)] a-wobble">2027</span>
        </div>

      </div>
      {how && <HowTo onClose={() => setHow(false)} />}
    </div>
  );
}

/* ------------------------------ setup ------------------------------ */
export function Setup({ mode, country, onBack, onStart }: {
  mode: GameMode; country: Country; onBack: () => void; onStart: (s: Settings) => void; onChangeCountry?: (c: Country) => void;
}) {
  const isLocal = mode === 'local';
  const allIds = CHARS.map((c) => c.id) as CharId[];
  const [sel, setSel] = useState<CharId>('youssef');
  const [endMode, setEndMode] = useState<'timed' | 'open'>('timed');
  const [rounds, setRounds] = useState(30);
  const [cash, setCash] = useState(country.economy.startingBalance);
  useEffect(() => { setCash(country.economy.startingBalance); }, [country.id, country.economy.startingBalance]);
  const [inst, setInst] = useState(() => getPrefs().installments);
  const [auc, setAuc] = useState(() => getPrefs().auctions);
  const [evts, setEvts] = useState(() => getPrefs().events);
  const [rtax, setRtax] = useState(() => getPrefs().rentTax);
  const [loans, setLoans] = useState(() => getPrefs().loans);
  const [ally, setAlly] = useState(() => getPrefs().alliances);
  const [botCount, setBotCount] = useState(3);
  const [level, setLevel] = useState<BotLevel>('medium');
  const [courtG, setCourtG] = useState(2);
  const [pCount, setPCount] = useState(2);
  const [localChars, setLocalChars] = useState<CharId[]>(allIds.slice(0, 2));
  const [names, setNames] = useState<string[]>(['', '']);
  const [myName, setMyName] = useState('');
  const [myColor, setMyColor] = useState<string | undefined>();
  const [localColors, setLocalColors] = useState<(string | undefined)[]>([]);

  const chosen = CHARS.find((c) => c.id === sel)!;
  const [tx, setTx] = useState(0);
  const [exp, setExp] = useState<'neutral'|'cheer'|'wow'|'sad'|'win'|'lose'>('neutral');
  const stageS = useStage();
  const smallS = stageS.h < 720;
  const curColor = myColor ?? chosen.color;
  const curDark = mixColor(curColor, '#000000', 0.18);
  const curSkin = skinOf(curColor);
  const stepChar = (d: number) => {
    sfx.click();
    const i = CHARS.findIndex((c) => c.id === sel);
    setSel(CHARS[(i + d + CHARS.length) % CHARS.length].id);
  };

  const setPlayers = (n: number) => {
    sfx.click();
    setPCount(n);
    setNames((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ''));
    setLocalChars((prev) => {
      const next = prev.slice(0, n);
      for (const id of allIds) { if (next.length >= n) break; if (!next.includes(id)) next.push(id); }
      return next;
    });
  };
  /* المقعد الفاضي: بيضيف لاعب جديد بضغطة، بعدد متزامن مع العداد وشخصية ولون مش مستخدم */
  const addSeat = () => {
    if (localChars.length >= 8) return;
    const n = localChars.length + 1;
    sfx.click();
    setPCount(n);
    setNames((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ''));
    setLocalChars((prev) => {
      const used = new Set(prev);
      const id = allIds.find((x) => !used.has(x)) ?? allIds[0];
      return [...prev, id];
    });
    setLocalColors((prev) => {
      const used = prev.filter(Boolean) as string[];
      const next = [...prev];
      next[n - 1] = freeColor(used);
      return next;
    });
  };
  const cycleSeat = (i: number) => {
    sfx.click();
    const used = new Set(localChars.filter((_, k) => k !== i));
    const free = allIds.filter((id) => !used.has(id));
    const at = free.indexOf(localChars[i]);
    const nextChar = free[(at + 1) % free.length];
    setLocalChars((prev) => prev.map((c, k) => (k === i ? nextChar : c)));
  };

  /* شخصية عشوائية: بتختار شخصيات مختلفة للمقاعد من غير ما تلمس منطق الألوان */
  const randomChars = () => {
    sfx.click();
    setLocalChars((prev) => {
      const pool = [...allIds];
      for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
      const pick: CharId[] = [];
      for (const id of pool) { if (pick.length >= prev.length) break; if (!pick.includes(id)) pick.push(id); }
      return pick;
    });
  };
  const randomChar = () => {
    sfx.click();
    const free = allIds.filter((id) => id !== sel);
    setSel(free[Math.floor(Math.random() * free.length)] ?? sel);
  };

  const start = () => {
    sfx.click();
    if (isLocal) {
      onStart({
        mode: 'local', humanId: localChars[0], rounds, startCash: cash, installments: inst, auctions: auc, courtGrace: courtG, endMode,
        events: evts, rentTax: rtax, loans, alliances: ally, rentGrowthPct: RENT_GROWTH_PCT,
        countryId: country.id,
        seats: (() => { const cols = assignColors(localChars.map((id, i) => ({ id, color: localColors[i] }))); return localChars.map((id, i) => ({ id, kind: 'human' as const, label: names[i]?.trim() || `لاعب ${i + 1}`, color: cols[i] })); })(),
      });
    } else {
      onStart({
        mode: 'bots', humanId: sel, rounds, startCash: cash, installments: inst, auctions: auc, courtGrace: courtG, endMode,
        events: evts, rentTax: rtax, loans, alliances: ally, rentGrowthPct: RENT_GROWTH_PCT,
        countryId: country.id,
        botLevel: level, seats: (() => { const base = botSeats(sel, botCount, level, allIds).map((st) => st.kind === 'human' ? { ...st, label: myName.trim() || 'أنت', color: myColor } : st); const cols = assignColors(base); return base.map((st, i) => ({ ...st, color: cols[i] })); })(),
      });
    }
  };

  const cashBase = country.economy.startingBalance;
  const tour = tourOf(country.id);
  const cashOpts: [number, string][] = [0.6, 1, 1.5].map((k) => {
    const v = nice(cashBase * k);
    return [v, `${parseFloat((v / (v >= 1_000_000 ? 1_000_000 : 1000)).toFixed(v >= 1_000_000 ? 1 : 0))} ${v >= 1_000_000 ? 'مليون' : 'ألف'}`];
  });

  const Seg = <T extends number | string>({ value, set, opts, cols }: { value: T; set: (n: T) => void; opts: [T, string][]; cols?: number }) => (
    cols ? (
      /* شبكة متساوية لأزرار عدد اللاعبين: نفس العرض والارتفاع، والمختار بيتميز باللون والإطار بس */
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
        {opts.map(([v, l]) => (
          <button
            key={v}
            onClick={() => { sfx.click(); set(v); }}
            aria-pressed={value === v}
            className={`btn-3d flex h-9 items-center justify-center whitespace-nowrap rounded-xl text-[length:var(--g-fs-13)] font-black ${value === v ? 'bg-[var(--c-gold2)] text-[var(--c-brown)] ring-2 ring-[var(--c-gold)] shadow-[0_4px_0_var(--k-b27400)]' : 'bg-[var(--g-white-15)] text-white ring-2 ring-[rgba(245,185,20,0.55)] shadow-[0_4px_0_rgba(0,0,0,.35)]'}`}
          >
            {l}
          </button>
        ))}
      </div>
    ) : (
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, l]) => (
          <button key={v} onClick={() => { sfx.click(); set(v); }} className={`btn-3d min-w-fit flex-1 whitespace-nowrap rounded-xl px-2 py-2 text-sm font-black ${value === v ? 'bg-[var(--c-gold2)] text-[var(--c-brown)] shadow-[0_4px_0_var(--k-b27400)]' : 'bg-[var(--g-white-15)] text-white ring-1 ring-white/20'}`}>{l}</button>
        ))}
      </div>
    )
  );

  return (
    <div className="scroll-y relative h-full w-full" dir="rtl">
      <CartoonBackdrop />
      <div className="a-slide-up relative mx-auto flex min-h-0 max-w-[1100px] flex-col gap-6 px-5 pb-16 pt-6 landscape:flex-row landscape:items-start landscape:gap-8 landscape:px-8">
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex items-center gap-4 pb-1">
            <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
            <div className="min-w-0">
              <Title3D>{isLocal ? 'جهّز اللاعبين' : 'اختار شخصيتك'}</Title3D>
              <p className="text-[length:var(--g-fs-12)] font-extrabold text-white/70">{isLocal ? 'كل لاعب بيختار شخصيته، الأدوار بتتبادل على نفس الشاشة' : 'أنت ضد الكمبيوتر، اختار شخصيتك ومستوى المنافس'}</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[var(--g-white-12)] px-2 py-0.5 text-[length:var(--g-fs-10-5)] font-black ring-1 ring-white/15" style={{ color: tour.glow }}>
                <Glyph name="map" size={18} className="inline-block align-[-3px]" /> {tour.nameAr}
              </span>
            </div>
          </div>

          {isLocal ? (
            <>
            <div className="flex items-center justify-end pt-1">
              <button onClick={randomChars} className="btn-3d rounded-xl bg-[var(--g-white-15)] px-3 py-1.5 text-[length:var(--g-fs-12)] font-black text-white ring-1 ring-white/20"><Glyph name="shuffle" size={15} /> شخصية عشوائية</button>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2">
              {localChars.map((id, i) => {
                const c = CHARS.find((x) => x.id === id)!;
                /* لون اللاعب الفعلي: اللي اختاره من الدوائر، وإلا لون شخصيته، الخلفية بتتبعه فورًا */
                const pc = localColors[i] ?? c.color;
                const sk = skinOf(pc);
                const bgTo = mixColor(pc, '#000000', 0.18);
                return (
                  <button
                    key={i} onClick={() => cycleSeat(i)} data-testid={`seat-${i}`}
                    className="btn-3d relative flex w-full flex-col items-center gap-3 rounded-3xl p-3"
                    style={{ background: `linear-gradient(160deg, ${pc}, ${bgTo})`, boxShadow: `0 0 0 4px var(--c-white), 0 8px 0 ${sk.dark}` }}
                  >
                    <span className="absolute -top-3 right-2 rounded-full bg-white px-2 text-xs font-black text-[var(--c-ink)]">لاعب {i + 1}</span>
                    <span className="flex w-full items-center justify-center leading-none"><Character id={c.id} mood="cheer" size={80} /></span>
                    {/* شريط الاسم: لون اللاعب الغامق + أبيض، نفس ستايل كارت اللاعب في اللوحة، وتباينه عالي على كل الألوان */}
                    <span className="flex w-full flex-col items-center gap-3 rounded-2xl p-3" style={{ background: sk.deep, boxShadow: `inset 0 0 0 2px ${pc}` }}>
                    <span className="font-display text-xl font-extrabold text-white">{names[i]?.trim() || c.name}</span>
                    <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--g-white-18)] px-2 py-1.5 text-[length:var(--g-fs-11)] font-black text-white ring-2 ring-white whitespace-nowrap shadow-[0_2px_0_rgba(0,0,0,.4)]"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></svg>تغيير الشخصية</span>
                    </span>
                    <span className="w-full px-3"><input
                      value={names[i] ?? ''}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => setNames((prev) => prev.map((nm, k) => (k === i ? e.target.value : nm)))}
                      placeholder={`اسم لاعب ${i + 1}`}
                      maxLength={24}
                      aria-label={`اسم لاعب ${i + 1}`}
                      className="w-full rounded-xl bg-[var(--g-light-90)] px-2 py-1.5 text-center text-[length:var(--g-fs-13)] font-black text-[var(--c-ink)] outline-none placeholder:text-[var(--c-ink)]/45 focus:ring-2 focus:ring-[var(--c-gold2)]"
                    /></span>
                    <span className="block w-full rounded-2xl p-3" style={{ background: '#1B1340' }} onClick={(e) => e.stopPropagation()}>
                      <ColorSwatches label={`لون لاعب ${i + 1}`} value={pc} taken={localChars.map((cid, k) => (k === i ? undefined : localColors[k] ?? CHARS.find((x) => x.id === cid)?.color))} onChange={(hex) => setLocalColors((prev) => { const n = [...prev]; n[i] = hex; return n; })} />
                    </span>
                  </button>
                );
              })}
              {Array.from({ length: Math.max(0, 4 - localChars.length) }).map((_, i) => (
                <button key={`empty-${i}`} type="button" onClick={addSeat} aria-label="أضف لاعب"
                  className="btn-3d relative grid min-h-[120px] place-items-center rounded-3xl border-2 border-dashed border-[#f5b914] bg-[#2b1a66] p-3 text-center transition hover:bg-[#3a2480] active:translate-y-[1px]">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--c-gold2)] text-[26px] font-black leading-none text-[var(--c-brown)] shadow-[0_3px_0_var(--k-b27400)]">+</span>
                  <span className="absolute inset-x-0 bottom-3 text-[length:var(--g-fs-12)] font-black text-white">أضف لاعب</span>
                </button>
              ))}
            </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-end">
                <button onClick={randomChar} className="btn-3d rounded-xl bg-[var(--g-white-15)] px-3 py-1.5 text-[length:var(--g-fs-12)] font-black text-white ring-1 ring-white/20"><Glyph name="shuffle" size={15} /> شخصية عشوائية</button>
              </div>
              <div className="flex flex-col items-center gap-3 pt-2">
                <div className="flex w-full max-w-[520px] items-center justify-center gap-3">
                  <button onClick={() => stepChar(-1)} aria-label="الشخصية السابقة" className="btn-3d grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2b1a66] text-[length:var(--g-fs-16)] font-black text-white ring-2 ring-[#f5b914]">▶</button>
                  <div
                    className="min-w-0 flex-1"
                    onTouchStart={(e) => setTx(e.touches[0].clientX)}
                    onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 40) stepChar(dx > 0 ? -1 : 1); }}
                  >
                    <div className="a-pop btn-3d relative flex w-full flex-col items-center gap-3 rounded-3xl p-3" style={{ color: '#FFFFFF', background: `linear-gradient(160deg, ${curColor}, ${curDark})`, boxShadow: `0 0 0 4px var(--c-white), 0 8px 0 ${curSkin.dark}` }}>
                      <span className="absolute -top-3 right-2 rounded-full bg-white px-2 text-xs font-black text-[var(--c-ink)]">✔ مختار</span>
                      <span className="flex w-full items-center justify-center leading-none"><img src={charExpSrc(sel, exp)} alt="" draggable={false} style={{ height: smallS ? 168 : 232, width: 'auto', maxWidth: '100%', objectFit: 'contain' }} /></span>
                      <span className="flex w-full flex-col items-center gap-3 rounded-2xl p-3" style={{ background: curSkin.deep, boxShadow: `inset 0 0 0 2px ${curColor}` }}>
                        <span className="w-full text-center font-display text-xl font-extrabold leading-tight break-words" style={{ color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,.45)' }}>{myName.trim() ? myName.trim() : chosen.name}</span>
                        <span className="w-full text-center text-[length:var(--g-fs-11)] font-bold leading-tight" style={{ color: '#ffffff', textShadow: '0 1px 2px rgba(0,0,0,.45)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{chosen.bio}</span>
                      </span>
                    </div>
                  </div>
                  <button onClick={() => stepChar(1)} aria-label="الشخصية التالية" className="btn-3d grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2b1a66] text-[length:var(--g-fs-16)] font-black text-white ring-2 ring-[#f5b914]">◀</button>
                </div>
                <div className="flex items-center justify-center gap-1.5">
                  {CHARS.map((c) => (
                    <button key={c.id} onClick={() => { sfx.click(); setSel(c.id); }} aria-label={c.name} className={`rounded-full transition ${c.id === sel ? 'h-2 w-5 bg-[var(--c-gold)]' : 'h-2 w-2 bg-white/35'}`} />
                  ))}
                </div>
              </div>
              <Card tone="glass" className="flex flex-col gap-3 p-4">
                <div className="flex items-center gap-2">
                  <Avatar id={sel} size={40} still />
                  <div className="text-sm font-black">تعبيرات {chosen.name}</div>
                </div>
                <div className="flex w-full flex-wrap items-start justify-center gap-3">
                  {EXPS.map(([m, label]) => (
                    <button key={m} onClick={() => { sfx.click(); setExp(m); }} aria-pressed={exp === m} aria-label={`تعبير ${label}`} className="btn-3d flex flex-col items-center gap-1 rounded-2xl p-1.5" style={{ background: exp === m ? 'rgba(245,185,20,.18)' : 'rgba(255,255,255,.06)', boxShadow: exp === m ? '0 0 0 2px var(--c-gold)' : '0 0 0 1px rgba(255,255,255,.18)' }}>
                      <img src={charExpSrc(sel, m)} alt="" draggable={false} style={{ height: 82, width: 'auto', objectFit: 'contain' }} />
                      <span className="text-[length:var(--g-fs-10)] font-black" style={{ color: exp === m ? 'var(--c-gold)' : 'rgba(255,255,255,.8)' }}>{label}</span>
                    </button>
                  ))}
                </div>
              </Card>
              <Card tone="glass" className="flex items-center gap-4 p-4">
                <span className="text-[length:var(--g-fs-20)]"><Glyph name="gear" size={20} /></span>
                <div className="min-w-0 flex-1">
                  <div className="mb-2 text-sm font-black">اسمك في اللعبة</div>
                  <input
                    value={myName}
                    onChange={(e) => setMyName(e.target.value)}
                    placeholder="أنت"
                    maxLength={24}
                    aria-label="اسمك في اللعبة"
                    className="w-full rounded-xl bg-[var(--g-light-90)] px-2.5 py-1.5 text-[length:var(--g-fs-14)] font-black text-[var(--c-ink)] outline-none placeholder:text-[var(--c-ink)]/45 focus:ring-2 focus:ring-[var(--c-gold2)]"
                  />
                </div>
              </Card>
              <Card tone="glass" className="p-4">
                <ColorSwatches label="لون لاعبك (بيظهر على القطعة والملكية)" value={myColor ?? chosen.color} onChange={setMyColor} taken={allIds.filter((id) => id !== sel).slice(0, botCount).map((id) => CHARS.find((x) => x.id === id)?.color)} />
              </Card>
            </>
          )}
        </div>

        <div className="flex w-full flex-col gap-5 landscape:w-[360px]">
          <Card tone="glass" className="flex flex-col gap-5 p-5">
            {isLocal ? (
              <div>
                <div className="mb-2 text-sm font-black">عدد اللاعبين</div>
                <Seg cols={4} value={pCount} set={setPlayers} opts={[[2, '2 لاعبين'], [3, '3 لاعبين'], [4, '4 لاعبين'], [5, '5 لاعبين'], [6, '6 لاعبين'], [7, '7 لاعبين'], [8, '8 لاعبين']]} />
              </div>
            ) : (
              <>
                <div>
                  <div className="mb-2 text-sm font-black">عدد لاعبي الكمبيوتر</div>
                  <Seg value={botCount} set={(n) => { sfx.click(); setBotCount(n); }} opts={[[1, 'بوت 1'], [2, 'بوت 2'], [3, 'بوت 3'], [4, 'بوت 4'], [5, 'بوت 5'], [6, 'بوت 6'], [7, 'بوت 7']]} />
                </div>
                <div>
                  <div className="mb-2 text-sm font-black">مستوى الذكاء</div>
                  <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))' }}>
                    {BOT_LEVELS.map((b) => {
                      const on = b.id === level;
                      return (
                        <button key={b.id} onClick={() => { sfx.click(); setLevel(b.id); }} className="btn-3d flex flex-col items-center rounded-xl px-1 py-1.5 text-white"
                          style={{ background: on ? b.color : 'var(--g-white-014)', boxShadow: on ? '0 4px 0 var(--g-black-35)' : 'inset 0 0 0 1px var(--g-white-20)', color: on ? 'var(--k-2a1a00)' : 'var(--c-white)' }}>
                          <span className="text-[length:var(--g-fs-18)] leading-none"><Glyph name={b.id === 'easy' ? 'star' : b.id === 'medium' ? 'users' : 'bolt'} size={18} /></span>
                          <span className="text-[length:var(--g-fs-12-5)] font-black">{b.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-[length:var(--g-fs-11)] font-bold text-white/60">{BOT_LEVELS.find((b) => b.id === level)!.desc}</p>
                </div>
              </>
            )}
            <div>
              <div className="mb-2 text-sm font-black">مهلة المحكمة</div>
              <Seg value={courtG} set={setCourtG} opts={[[1, 'جولة'], [2, 'جولتين'], [3, '3 جولات']]} />
            </div>
            <div>
              <div className="mb-2 text-sm font-black">نهاية المباراة</div>
              <Seg value={endMode} set={setEndMode} opts={[['timed', 'جولات محددة'], ['open', 'مفتوحة لحد الإفلاس']]} />
              <p className="mt-1 text-[length:var(--g-fs-11)] font-bold text-white/60">{endMode === 'open' ? 'اللعب يفضل شغال لحد ما يفضل لاعب واحد واقف' : 'أعلى صافي ثروة بعد آخر جولة يكسب'}</p>
            </div>
            {endMode === 'timed' && (
              <div>
                <div className="mb-2 text-sm font-black">عدد الجولات</div>
                <Seg value={rounds} set={setRounds} opts={[[10, '10 جولات (سريع)'], [20, '20 جولة'], [30, '30 جولة'], [45, '45 جولة']]} />
              </div>
            )}
            <p className="text-[length:var(--g-fs-11)] font-bold text-white/60">الإيجار بيزيد 11% كل جولة، الدق على آخر الماتش</p>
            <div>
              <div className="mb-2 text-sm font-black">الرصيد الابتدائي</div>
              <Seg value={cash} set={setCash} opts={cashOpts} />
            </div>
            <Toggle on={inst} onChange={setInst} label="التقسيط" hint="مقدّم 30% + 4 أقساط مع كل لفة" />
            <Toggle on={auc} onChange={setAuc} label="المزادات" hint="العقار اللي ما اتشتراش بيتباع بالمزاد" />
            <Toggle on={evts} onChange={setEvts} label="الأحداث الاقتصادية" hint="طفرة وانهيار وأزمات بعد كل دورة" />
            <Toggle on={rtax} onChange={setRtax} label="ضريبة الإيجار المتغيرة" hint="من 2% لـ 8% من الإيجار للبنك حسب الحدث" />
            <Toggle on={loans} onChange={setLoans} label="القروض بضمان عقار" hint="قرض لحد 50% من قيمة الرهن بفايدة 10% كل لفة" />
            <Toggle on={ally} onChange={setAlly} label="التحالفات" hint="لاعبين يتحالفوا: مفيش إيجار بينهم" />
          </Card>
          <div className="py-4">
            <Button variant="gold" size="xl" shine onClick={start} className="w-full" style={{ boxShadow: `0 0 0 3px ${tour.glow}66, 0 10px 26px -10px ${tour.glow}` }}><span className="inline-flex items-center gap-1.5"><Glyph name="dice" size={20} />ابدأ المباراة</span></Button>
          </div>
          <div className="h-8 shrink-0" aria-hidden />
          <p className="text-center text-xs font-bold text-white drop-shadow-[0_1px_3px_rgba(10,4,32,.75)]">
            {isLocal
              ? `${localChars.length} لاعبين على نفس الجهاز، الدور بيتبدّل تلقائيًا · اللعب بالعرض أفضل`
              : `أنت + ${botCount} ${botCount === 1 ? 'بوت' : 'بوتات'} (مستوى ${BOT_LEVELS.find((b) => b.id === level)!.name})، اللعب بالعرض أفضل`}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ UI kit gallery ------------------------------ */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-[var(--g-white-08)] p-4 ring-1 ring-white/15">
      <h3 className="mb-3 font-display text-2xl font-extrabold text-[var(--c-gold)]">{title}</h3>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

export function Gallery({ onBack }: { onBack: () => void }) {
  const [roll, setRoll] = useState(1);
  const [val, setVal] = useState<[number, number]>([4, 3]);
  const [t, setT] = useState(12);
  const [party, setParty] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setT((x) => (x <= 0 ? 15 : x - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="bg-app scroll-y h-full w-full" dir="rtl">
      {party && <Confetti />}
      <div className="mx-auto flex max-w-[1000px] flex-col gap-4 p-4">
        <div className="flex items-center gap-3">
          <IconButton onClick={onBack} aria-label="رجوع">➜</IconButton>
          <h2 className="font-display text-[length:var(--g-fs-34)] font-extrabold">مكتبة عناصر الواجهة</h2>
        </div>
        <Section title="Buttons – الأزرار">
          <Button variant="primary">اشتري كاش</Button><Button variant="gold">بالتقسيط</Button><Button variant="green">زوّد</Button>
          <Button variant="red">انسحب</Button><Button variant="white">سيبها للمزاد</Button><Button variant="dark">خروج</Button><Button disabled>معطّل</Button>
        </Section>
        <Section title="Cards & Chips – البطاقات">
          <Card className="p-4"><b>بطاقة كريمية</b><div className="mt-1 text-sm">للنوافذ والعقارات</div></Card>
          <Card tone="glass" className="p-4"><b>زجاجية</b><div className="mt-1 text-sm">للوحات الجانبية</div></Card>
          <Card tone="dark" className="p-4"><b>داكنة</b><div className="mt-1 text-sm">للمزاد</div></Card>
          <Chip color="var(--k-1673b5)">القاهرة النيلية</Chip><Chip color="var(--k-238a3c)">المعادي الخضراء</Chip>
        </Section>
        <Section title="Avatars & Player Badges – الشخصيات واللاعبون">
          {CHARS.map((c) => <PlayerBadge key={c.id} id={c.id} name={c.name} money={12_500_000} active={c.id === 'layla'} />)}
          {CHARS.map((c) => <Avatar key={c.id} id={c.id} size={52} />)}
        </Section>
        <Section title="Characters – التعبيرات والحركات">
          {CHARS.map((c) => (
            <div key={c.id} className="flex gap-1 rounded-2xl bg-black/20 p-2">
              {MOODS.map((m) => <div key={m} className="flex flex-col items-center"><Character id={c.id} mood={m} size={62} /><span className="text-[length:var(--g-fs-10)] font-bold text-white/70">{MOOD_AR[m]}</span></div>)}
            </div>
          ))}
        </Section>
        <Section title="Dallal – أورس · راجل المزاد">
          <Dallal size={181} /><Dallal size={181} bang />
        </Section>
        <Section title="Dice – النرد">
          <Die value={val[0]} rollKey={roll} size={72} />
          <Die value={val[1]} rollKey={roll} size={72} />
          <Button variant="gold" onClick={() => { sfx.dice(); setVal([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]); setRoll((r) => r + 1); }}>ارمي</Button>
        </Section>
        <Section title="Progress, Timer & Currency – التقدّم والمؤقت والعملة">
          <div className="w-64 rounded-2xl bg-[var(--c-cream)] p-3 text-[var(--c-ink)]"><TimerBar left={t} max={15} /><ProgressBar value={60} max={100} color="var(--c-violet2)" className="mt-2" /></div>
          <Currency value={12_000_000} big className="text-[var(--c-gold-soft)]" /><Currency value={450_000} /><span className="flex items-center gap-1"><Coin size={26} /></span>
        </Section>
        <Section title="Notifications – الإشعارات">
          <Toast0 kind="good" text="يوسف اشترى الزمالك" /><Toast0 kind="bad" text="ليلى دفعت إيجار 900 ألف" /><Toast0 kind="warn" text="قسط الهرم: 2.3 مليون" /><Toast0 kind="info" text="الجولة 5 من 30" />
        </Section>
        <Section title="Property Cards – عقارات">
          {[1, 7, 28, 23, 15, 33].map((i) => <PropertyCard key={i} tile={i} />)}
        </Section>
        <Section title="Stats & Auction Panel – لوحة المزاد">
          <Stat label="الإيجار" value="900 ألف" /><Stat label="أرباح متوقعة" value="14 مليون" tone="good" /><Stat label="تكلفة البناء" value="6 مليون" tone="warn" />
          <div className="flex items-center gap-3 rounded-2xl bg-[var(--k-1c8a40)] px-4 py-2 text-white">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-white"><Avatar id="youssef" size={40} /></span>
            <div><div className="text-xl font-black">الزمالك ليوسف</div><div className="text-xs font-bold">اتباعت بـ 8.5 مليون · الفلوس للبنك</div></div>
          </div>
          <Button variant="gold" onClick={() => { setParty(true); sfx.win(); setTimeout(() => setParty(false), 4500); }}>احتفال</Button>
          <PropertyArt tile={1} className="h-24 w-24" animate />
        </Section>
        <div className="flex flex-wrap gap-2 pb-4 text-xs text-white/50">{TILES.filter((x) => x.kind === 'prop').length} عقار · 4 شخصيات · دلال</div>
      </div>
    </div>
  );
}
