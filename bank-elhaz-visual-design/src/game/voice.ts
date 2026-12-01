import { isMuted } from './sfx';

/* Character voice lines: /public/audio/<char>/<event>_<take>.mp3
 * Rule: the same take never plays twice in a row for the same event.
 * Each character has its own channel: a new line for the same character
 * stops their previous one; different characters may overlap. */
const TAKES: Record<string, Record<string, number>> = {
  "karim": {
    "bad_luck": 3,
    "bankruptcy": 3,
    "bonus": 3,
    "build": 3,
    "buy_property": 3,
    "collect_rent": 3,
    "decline_buy": 3,
    "dice_roll": 3,
    "doubles": 3,
    "draw_card": 3,
    "enter_auction": 3,
    "enter_jail": 3,
    "exit_jail": 3,
    "good_luck": 3,
    "insufficient_funds": 3,
    "lose_auction": 3,
    "others_property": 3,
    "pay_installment": 3,
    "pay_rent": 3,
    "salary": 3,
    "sell_to_bank": 3,
    "taxes": 3,
    "turn_start": 3,
    "win_auction": 3,
    "win_game": 3
  },
  "layla": {
    "bad_luck": 3,
    "bankruptcy": 3,
    "bonus": 3,
    "build": 3,
    "buy_property": 3,
    "collect_rent": 3,
    "decline_buy": 3,
    "dice_roll": 3,
    "doubles": 3,
    "draw_card": 3,
    "enter_auction": 3,
    "enter_jail": 3,
    "exit_jail": 3,
    "good_luck": 3,
    "insufficient_funds": 3,
    "lose_auction": 3,
    "others_property": 3,
    "pay_installment": 3,
    "pay_rent": 3,
    "salary": 3,
    "sell_to_bank": 3,
    "taxes": 3,
    "turn_start": 3,
    "win_auction": 3,
    "win_game": 3
  },
  "mona": {
    "bad_luck": 3,
    "bankruptcy": 3,
    "bonus": 3,
    "build": 3,
    "buy_property": 3,
    "collect_rent": 3,
    "decline_buy": 3,
    "dice_roll": 3,
    "doubles": 3,
    "draw_card": 3,
    "enter_auction": 3,
    "enter_jail": 3,
    "exit_jail": 3,
    "good_luck": 3,
    "insufficient_funds": 3,
    "lose_auction": 3,
    "others_property": 3,
    "pay_installment": 3,
    "pay_rent": 3,
    "salary": 3,
    "sell_to_bank": 3,
    "taxes": 3,
    "turn_start": 3,
    "win_auction": 3,
    "win_game": 3
  },
  "orus": {
    "announce_property": 3,
    "auction_start": 3,
    "first_call": 3,
    "no_bidders": 3,
    "open_bidding": 3,
    "raise_price": 3,
    "round_start": 3,
    "second_call": 3,
    "sold": 3,
    "unsold": 3
  },
  "youssef": {
    "bad_luck": 3,
    "bankruptcy": 3,
    "bonus": 3,
    "build": 3,
    "buy_property": 3,
    "collect_rent": 3,
    "decline_buy": 3,
    "dice_roll": 3,
    "doubles": 3,
    "draw_card": 3,
    "enter_auction": 3,
    "enter_jail": 3,
    "exit_jail": 3,
    "good_luck": 3,
    "insufficient_funds": 3,
    "lose_auction": 3,
    "others_property": 3,
    "pay_installment": 3,
    "pay_rent": 3,
    "salary": 3,
    "sell_to_bank": 3,
    "taxes": 3,
    "turn_start": 3,
    "win_auction": 3,
    "win_game": 3
  },
  "zephyr": {
    "general_city": 2,
    "general_default": 2,
    "general_district": 2,
    "general_governorate": 2,
    "general_landmark": 2,
    "place_alexandria": 2,
    "place_aswan": 2,
    "place_asyut": 2,
    "place_benisuef": 2,
    "place_cairo": 2,
    "place_cairo_tower": 2,
    "place_dakahlia": 2,
    "place_damietta": 2,
    "place_fayoum": 2,
    "place_gharbia": 2,
    "place_giza": 2,
    "place_ismailia": 2,
    "place_kafrelsheikh": 2,
    "place_luxor": 2,
    "place_menoufia": 2,
    "place_minya": 2,
    "place_portsaid": 2,
    "place_pyramids": 2,
    "place_qalyubia": 2,
    "place_redsea": 2,
    "place_sharqia": 2,
    "place_sohag": 2,
    "place_suez": 2
  }
};

const lastTake: Record<string, number> = {};
const current: Record<string, HTMLAudioElement | null> = {};

function has(char: string, event: string): boolean {
  return (TAKES[char]?.[event] ?? 0) > 0;
}

function pick(char: string, event: string): number {
  const n = TAKES[char][event];
  const key = `${char}/${event}`;
  if (n <= 1) return 1;
  const last = lastTake[key] ?? 0;
  let t = 1 + Math.floor(Math.random() * n);
  if (t === last) t = (t % n) + 1;
  lastTake[key] = t;
  return t;
}

function stopCurrent(char: string) {
  const prev = current[char];
  if (prev) {
    prev.onended = null;
    prev.pause();
    prev.currentTime = 0;
    current[char] = null;
  }
}

/** Play one voice line for a character. No-op when muted or the line does not exist. */
export function voice(char: string, event: string) {
  if (isMuted() || !has(char, event)) return;
  stopCurrent(char);
  const t = pick(char, event);
  const a = new Audio(`/audio/${char}/${event}_${t}.mp3`);
  current[char] = a;
  a.onended = () => { if (current[char] === a) current[char] = null; };
  void a.play().catch(() => {});
}

/** Play voice lines back-to-back on the character's channel. */
export function voiceSeq(char: string, events: string[]) {
  if (isMuted()) return;
  const list = events.filter((e) => has(char, e));
  if (!list.length) return;
  stopCurrent(char);
  let i = 0;
  const next = () => {
    if (i >= list.length) return;
    const e = list[i++];
    const t = pick(char, e);
    const a = new Audio(`/audio/${char}/${e}_${t}.mp3`);
    current[char] = a;
    a.onended = () => {
      if (current[char] === a) { current[char] = null; next(); }
    };
    void a.play().catch(() => {});
  };
  next();
}

/* zephyr announces place names when landing on a property */
const ZEPHYR_TILE: Record<string, string> = {
  "الزمالك": "place_cairo_tower",
  "جاردن سيتي": "general_district",
  "العجوزة": "place_giza",
  "التجمع الخامس": "general_city",
  "العاصمة الإدارية": "general_city",
  "مدينتي": "general_city",
  "الرحاب": "general_city",
  "المهندسين": "place_giza",
  "الدقي": "place_giza",
  "نيو جيزة": "place_giza",
  "الشيخ زايد": "general_city",
  "6 أكتوبر": "general_city",
  "المعادي": "place_cairo",
  "زهراء المعادي": "general_district",
  "حدائق المعادي": "general_district",
  "مصر الجديدة": "place_cairo",
  "النزهة": "general_district",
  "مدينة نصر": "place_cairo",
  "الهرم": "place_pyramids",
  "فيصل": "place_giza",
  "حلمية الزيتون": "place_cairo",
  "عين شمس": "place_cairo",
  "المطرية": "place_cairo"
};

export function zephyrTile(tileName: string): string {
  return ZEPHYR_TILE[tileName] ?? 'general_default';
}
