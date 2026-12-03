/* ==================== بنك الحظ 2027 — المجموعة الأسطورية 50 (المرحلة 0) ====================
   تعريف مركزي للكروت الخمسين + جداول الندرة والقيم. لا يغيّر أي سلوك حالي:
   المحرك لسه شغال بـ LEGEND_CARDS في data.ts، والملف ده مرجع التنفيذ للمراحل الجاية.

   قرارات معتمدة (3 ديسمبر 2026):
   · التوزيع يتبع القائمة الفعلية مش الجدول القديم: نادر 10 / ملحمي 13 / أسطوري 17 / مظلم 9 / سري 1
   · 8 كروت قديمة خارج الـ50 تخرج من السحب مع بقاء كودها (كلها فورية، مفيش ترحيل محفوظات):
     انهيار السوق L3، ضربة الكارثة L5، تجميد الثروة L6، مصادرة الأرباح L7،
     الورقة السوداء L8، محكمة الطوارئ L10، حريق العقارات L14، عودة من الإفلاس L17
   · التنين الملكي: فحص مستقل 0.5% في بداية الجولة، بعد الجولة 10 فقط، مرة واحدة في الماتش،
     وبشرط 3 لاعبين أحياء على الأقل. «غضب التنين» (49) لا يدخل الكومة إلا بعد وقوع الحدث.
   · الشكل: قالب الكانفس الحالي + أيقونات، بإطار مميز لكل ندرة — مفيش صور مولّدة.
   · التخزين: 5 كروت عادية + 1 أسطوري. السحب يحط الكارت في المخزون ولا ينفّذ تلقائيًا.
   · الأصوات الموجودة فقط (ممنوع لمس sfx.ts أو توليد أصوات).

   مراجع القيم المالية (نفس أساس data.ts الموثق — ممنوع مبالغ مخترعة):
   · % من كاش اللاعب وقت التنفيذ (أساس: كارثة الدائري 6%)
   · % من رأس المال الابتدائي (أساس: كفالة السجن 4%، بونص البداية 2%، الضريبة العقارية 1%)
   · وحدة المرتب = economy.salary (أساس: كروت المكاسب الموجودة ≈ مرتب)
   · المدد = جولة واحدة (أساس: مدة السجن) */

/* ---------- الندرة ---------- */
export type Rarity50 = 'rare' | 'epic' | 'legendary' | 'dark' | 'secret';

export const RARITY50_META: Record<Rarity50, { name: string; color: string; hue: number; style: string }> = {
  rare:      { name: 'نادر',   color: '#c98a4b', hue: 28,  style: 'نحاسي وذهبي، نقوش فرعونية' },
  epic:      { name: 'ملحمي',  color: '#3f6fd8', hue: 222, style: 'أزرق ملكي، حواف ذهبية' },
  legendary: { name: 'أسطوري', color: '#9b5cf6', hue: 272, style: 'بنفسجي متوهج، أحجار كريمة' },
  dark:      { name: 'مظلم',   color: '#c21837', hue: 350, style: 'أسود وقرمزي، طاقة مرعبة' },
  secret:    { name: 'سري',    color: '#f5d76e', hue: 48,  style: 'التنين الملكي' },
};

/** التوزيع المعتمد = القائمة الفعلية (ليس جدول المواصفة القديم) */
export const CARDS50_DIST: Record<Rarity50, number> = { rare: 10, epic: 13, legendary: 17, dark: 9, secret: 1 };

/** أوزان السحب لكل كارت حسب ندرته (مبدئية قابلة للضبط بعد محاكاة الاقتصاد).
    المجاميع: نادر 10×4=40 (44%)، ملحمي 13×2=26 (29%)، أسطوري 17×1=17 (19%)، مظلم 9×0.8=7.2 (8%) */
export const RARITY50_WEIGHT: Record<Exclude<Rarity50, 'secret'>, number> = { rare: 4, epic: 2, legendary: 1, dark: 0.8 };

/* ---------- قواعد الظهور والتخزين ---------- */
export const DRAW50 = {
  /** فرصة السحب الأسطوري عند نقطة سحب مؤهلة (بدل 6% الحالية — تُثبّت بعد المحاكاة) */
  chance: 0.20,
  /** التنين الملكي: احتمال مستقل في بداية الجولة */
  dragonChance: 0.005,
  dragonMinRound: 10,     // لا فحص قبل الجولة 11
  dragonMinPlayers: 3,    // و3 لاعبين أحياء على الأقل
  dragonPerMatch: 1,      // مرة واحدة في الماتش
  heldNormalMax: 5,       // نادر + ملحمي
  heldLegendaryMax: 1,    // أسطوري + مظلم (السري حدث وليس كارتًا)
} as const;

/* ---------- نوع التوقيت ---------- */
export type Card50Timing =
  | 'ownTurn'   // يتستخدم في دور صاحبه (قبل/بعد الرمية في طور الدور)
  | 'reaction'  // رد فعل لحظي عند هجوم أو مطالبة مالية أو خسارة
  | 'armed'     // يتسلّح في الدور ويبقى أثره لمدة (عداد واضح)
  | 'event';    // حدث عالمي — لا يُحمل ولا يدخل الكومة

/* ---------- التأثيرات (كل المبالغ نسب/مضاعفات مرتب — تتحل وقت التنفيذ من اقتصاد البلد) ---------- */
export type Card50Fx =
  // المجموعة 1: الدفاع والانتقام (الاعتراض يعمل قبل تطبيق الأثر، بلا دوران لانهائي)
  | { t: 'mirrorShield' }                                              // 1 يلغي أول هجوم ثم يتحطم
  | { t: 'cobraRevenge' }                                              // 2 يعكس أول هجوم مؤهل على صاحبه
  | { t: 'fateReversal' }                                              // 3 يعكس نتيجة كارت مالي قبل تنفيذه
  | { t: 'immunityBreaker'; rounds: number }                           // 4 يعطل حصانة/تجميد إيجار
  | { t: 'rentHalf' }                                                  // 5 نصف الإيجار مرة واحدة
  | { t: 'revealHand' }                                                // 6 يكشف مخزون لاعب (مقترح)
  | { t: 'blackShield'; charges: number; rounds: number }              // 7 صد تأثيرين هجوميين خلال جولة
  | { t: 'reflectFine' }                                               // 8 يعيد العقوبة المالية لمصدرها
  | { t: 'debtGrace'; dueRounds: number }                              // 9 تقسيط دين مستحق (مقترح)
  | { t: 'estateFortress'; rounds: number }                            // 10 حماية العقارات من الاستهداف
  // المجموعة 2: المخاطرة والثروة
  | { t: 'goldenSacrifice'; cashPct: number; rentCutPct: number; rounds: number } // 11
  | { t: 'doubleDraw' }                                                // 12 تأثيران إيجابيان عشوائيان
  | { t: 'mystery' }                                                   // 13 تأثير مخفي عشوائي (مقترح)
  | { t: 'royalGamble'; threshold: number; winPct: number; losePct: number }      // 14
  | { t: 'devilDeal'; salaryMult: number; pctPerRound: number; rounds: number }   // 15
  | { t: 'bankBonus'; salaryMult: number }                             // 16 مكافأة بنك
  | { t: 'assetBonus'; salaryMultPerProp: number; capSalaryMult: number }         // 17
  | { t: 'richTax'; pct: number }                                      // 18 من رصيد أغنى منافس
  | { t: 'revenueBoost'; pct: number; rounds: number }                 // 19
  | { t: 'courtFine'; pct: number }                                    // 20 مساهمة للبنك
  // المجموعة 3: الحركة والتحكم
  | { t: 'stealTurn' }                                                 // 21
  | { t: 'reverseDirection'; rounds: number }                          // 22 (يتطلب حالة اتجاه عامة)
  | { t: 'pushBack'; tiles: number }                                   // 23
  | { t: 'teleportChoice' }                                            // 24
  | { t: 'royalJail' }                                                 // 25
  | { t: 'extraRoll' }                                                 // 26
  | { t: 'darkPath' }                                                  // 27 حركة معكوسة لمنافس (مقترح)
  | { t: 'skipTurn' }                                                  // 28
  | { t: 'secretPassage' }                                             // 29
  | { t: 'storm'; minTiles: number; maxTiles: number }                 // 30
  // المجموعة 4: التحالفات والعقارات والاقتصاد
  | { t: 'alliance'; rounds: number }                                  // 31
  | { t: 'rentDouble'; rounds: number; coverFirstRent: boolean }       // 32
  | { t: 'freeLoan'; salaryMult: number; dueRounds: number }           // 33
  | { t: 'duel'; pct: number }                                         // 34 (% من رصيد الخاسر)
  | { t: 'buyOffer' }                                                  // 35
  | { t: 'forceAuction' }                                              // 36
  | { t: 'inherit' }                                                   // 37
  | { t: 'rentCutGlobal'; pct: number; rounds: number }                // 38
  | { t: 'freeBuild'; levels: number }                                 // 39 (مقترح)
  | { t: 'tradePact'; rounds: number }                                 // 40 (مقترح)
  // المجموعة 5: الأساطير والظلام
  | { t: 'retaliate'; pct: number }                                    // 41 يعاقب من استهدفك سابقًا
  | { t: 'freeze'; rounds: number }                                    // 42
  | { t: 'randomTeleport' }                                            // 43
  | { t: 'debtAudit'; finePct: number }                                // 44
  | { t: 'meteor'; rentPct: number; buildPct: number; rounds: number } // 45 (مقترح)
  | { t: 'breakAlliance'; salaryMultPerMember: number }                // 46 (مقترح)
  | { t: 'curseLeader'; rounds: number }                               // 47 قيد على المتصدر
  | { t: 'royalCrown'; pct: number; rounds: number }                   // 48
  | { t: 'dragonWrath'; pct: number; keepShare: number }               // 49 بعد حدث التنين فقط
  | { t: 'royalDragon'; rounds: number };                              // 50 الحدث العالمي

export interface Card50Def {
  n: number;                 // رقم الكارت في القائمة المعتمدة (1..50)
  id: string;                // 'c01'..'c50'
  name: string;
  rarity: Rarity50;
  group: 1 | 2 | 3 | 4 | 5;
  desc: string;              // الوصف المطبوع على الكارت
  timing: Card50Timing;
  holdable: boolean;         // كل الكروت تدخل المخزون؛ الحدث العالمي فقط لا
  needsTarget: boolean;      // يحتاج اختيار منافس/خانة — يخضع لفحص أهلية الهدف قبل التنفيذ
  interceptor?: boolean;     // يعمل داخل نظام الاعتراض قبل تطبيق الأثر
  gatedByDragon?: boolean;   // لا يدخل الكومة إلا بعد وقوع حدث التنين الملكي
  proposed?: boolean;        // تعريف مقترح بانتظار اعتماد حسام قبل كتابة كوده
  legacyId?: string;         // الكارت القديم المقابل في LEGEND_CARDS إن وُجد
  fx: Card50Fx;
}

/* ---------- الكروت الخمسون (القائمة المعتمدة هي المرجع) ---------- */
export const CARDS50: Card50Def[] = [
  // ——— المجموعة 1: الدفاع والانتقام ———
  { n: 1, id: 'c01', name: 'درع المرايا', rarity: 'epic', group: 1, desc: 'يلغي أول هجوم عليك ثم يتحطم.', timing: 'reaction', holdable: true, needsTarget: false, interceptor: true, fx: { t: 'mirrorShield' } },
  { n: 2, id: 'c02', name: 'انتقام الكوبرا', rarity: 'legendary', group: 1, desc: 'يعكس أول هجوم مؤهل على صاحبه.', timing: 'reaction', holdable: true, needsTarget: false, interceptor: true, fx: { t: 'cobraRevenge' } },
  { n: 3, id: 'c03', name: 'القدر المقلوب', rarity: 'legendary', group: 1, desc: 'يعكس نتيجة كارت مالي قبل تنفيذه.', timing: 'reaction', holdable: true, needsTarget: false, interceptor: true, fx: { t: 'fateReversal' } },
  { n: 4, id: 'c04', name: 'كاسر الحصانة', rarity: 'epic', group: 1, desc: 'يعطل حصانة أو تجميد إيجار جولتين.', timing: 'ownTurn', holdable: true, needsTarget: true, interceptor: true, fx: { t: 'immunityBreaker', rounds: 2 } },
  { n: 5, id: 'c05', name: 'حرز الحماية', rarity: 'rare', group: 1, desc: 'تدفع نصف الإيجار مرة واحدة.', timing: 'reaction', holdable: true, needsTarget: false, fx: { t: 'rentHalf' } },
  { n: 6, id: 'c06', name: 'عين الصقر', rarity: 'rare', group: 1, desc: 'تكشف الكروت التي يحملها لاعب تختاره (أسماء فقط).', timing: 'ownTurn', holdable: true, needsTarget: true, proposed: true, fx: { t: 'revealHand' } },
  { n: 7, id: 'c07', name: 'الدرع الأسود', rarity: 'dark', group: 1, desc: 'يحميك من تأثيرين هجوميّين مؤهلين خلال جولة.', timing: 'armed', holdable: true, needsTarget: false, interceptor: true, fx: { t: 'blackShield', charges: 2, rounds: 1 } },
  { n: 8, id: 'c08', name: 'لعنة المرتد', rarity: 'legendary', group: 1, desc: 'تعيد أثر عقوبة مالية إلى مصدرها.', timing: 'reaction', holdable: true, needsTarget: false, interceptor: true, fx: { t: 'reflectFine' } },
  { n: 9, id: 'c09', name: 'ختم النجاة', rarity: 'rare', group: 1, desc: 'فرصة إضافية لتسوية دين مستحق: النصف الآن والباقي بعد جولتين بلا فوائد.', timing: 'reaction', holdable: true, needsTarget: false, proposed: true, fx: { t: 'debtGrace', dueRounds: 2 } },
  { n: 10, id: 'c10', name: 'حصن الفراعنة', rarity: 'epic', group: 1, desc: 'يحميك من استهداف العقارات لجولة كاملة.', timing: 'armed', holdable: true, needsTarget: false, fx: { t: 'estateFortress', rounds: 1 } },
  // ——— المجموعة 2: المخاطرة والثروة ———
  { n: 11, id: 'c11', name: 'التضحية الذهبية', rarity: 'epic', group: 2, desc: 'تتنازل عن 10% من رصيدك مقابل دور إضافي وتخفيض الإيجار الذي تدفعه 50% لجولة.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'goldenSacrifice', cashPct: 10, rentCutPct: 50, rounds: 1 } },
  { n: 12, id: 'c12', name: 'الكارت المزدوج', rarity: 'epic', group: 2, desc: 'تحصل على تأثيرين إيجابيين عشوائيين.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'doubleDraw' } },
  { n: 13, id: 'c13', name: 'الكارت المجهول', rarity: 'legendary', group: 2, desc: 'تأثير مخفي عشوائي من 8 (4 إيجابية و4 سلبية) يتكشف عند الاستخدام فقط.', timing: 'ownTurn', holdable: true, needsTarget: false, proposed: true, fx: { t: 'mystery' } },
  { n: 14, id: 'c14', name: 'القمار الملكي', rarity: 'dark', group: 2, desc: 'مجموع نرد 7 أو أكثر: تحصل على 15% من رصيد أغنى منافس؛ أقل من 7: تخسر 8% من رصيدك.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'royalGamble', threshold: 7, winPct: 15, losePct: 8 } },
  { n: 15, id: 'c15', name: 'صفقة الشيطان', rarity: 'dark', group: 2, desc: 'تحصل على ثلاثة أضعاف المرتب، مقابل خصم 4% من رصيدك كل جولة لثلاث جولات.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'devilDeal', salaryMult: 3, pctPerRound: 4, rounds: 3 } },
  { n: 16, id: 'c16', name: 'خزنة الأسرار', rarity: 'rare', group: 2, desc: 'مكافأة مالية من البنك = مرتب كامل.', timing: 'ownTurn', holdable: true, needsTarget: false, legacyId: 'L2', fx: { t: 'bankBonus', salaryMult: 1 } },
  { n: 17, id: 'c17', name: 'منجم الذهب', rarity: 'rare', group: 2, desc: 'ربع مرتب عن كل عقار مؤهل تملكه، بحد أقصى مرتبين.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'assetBonus', salaryMultPerProp: 0.25, capSalaryMult: 2 } },
  { n: 18, id: 'c18', name: 'انقلاب الثروة', rarity: 'legendary', group: 2, desc: 'تحصل على 20% من رصيد أغنى منافس.', timing: 'ownTurn', holdable: true, needsTarget: false, legacyId: 'L1', fx: { t: 'richTax', pct: 20 } },
  { n: 19, id: 'c19', name: 'تاج الأرباح', rarity: 'epic', group: 2, desc: 'تزيد إيراداتك المؤهلة 15% لجولتين.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'revenueBoost', pct: 15, rounds: 2 } },
  { n: 20, id: 'c20', name: 'ضريبة الملوك', rarity: 'legendary', group: 2, desc: 'تختار منافسًا يدفع مساهمة للبنك = 12% من كاشه.', timing: 'ownTurn', holdable: true, needsTarget: true, legacyId: 'L10', fx: { t: 'courtFine', pct: 12 } },
  // ——— المجموعة 3: الحركة والتحكم ———
  { n: 21, id: 'c21', name: 'سرقة الدور', rarity: 'legendary', group: 3, desc: 'تحصل على دور اللاعب التالي بدلًا منه، وفق شروط السجن.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'stealTurn' } },
  { n: 22, id: 'c22', name: 'عكس الاتجاه', rarity: 'epic', group: 3, desc: 'يعكس اتجاه الحركة لجولة.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'reverseDirection', rounds: 1 } },
  { n: 23, id: 'c23', name: 'الرياح العكسية', rarity: 'rare', group: 3, desc: 'تعيد منافسًا تختاره ثلاث خانات.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'pushBack', tiles: 3 } },
  { n: 24, id: 'c24', name: 'بوابة الزمن', rarity: 'legendary', group: 3, desc: 'تنتقل إلى خانة تختارها على اللوحة وفق حدود الحركة.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'teleportChoice' } },
  { n: 25, id: 'c25', name: 'السجن الملكي', rarity: 'epic', group: 3, desc: 'ترسل منافسًا للسجن وفق قواعد اللعبة.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'royalJail' } },
  { n: 26, id: 'c26', name: 'قفزة التنين', rarity: 'rare', group: 3, desc: 'تتحرك مرة إضافية برمية نرد جديدة.', timing: 'ownTurn', holdable: true, needsTarget: false, legacyId: 'L19', fx: { t: 'extraRoll' } },
  { n: 27, id: 'c27', name: 'الطريق المظلم', rarity: 'dark', group: 3, desc: 'تختار منافسًا؛ حركته القادمة تصبح معكوسة (للخلف) لرمية واحدة.', timing: 'ownTurn', holdable: true, needsTarget: true, proposed: true, fx: { t: 'darkPath' } },
  { n: 28, id: 'c28', name: 'تجميد الزمن', rarity: 'legendary', group: 3, desc: 'توقف دور لاعب مؤهل مرة واحدة.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'skipTurn' } },
  { n: 29, id: 'c29', name: 'الممر السري', rarity: 'rare', group: 3, desc: 'تنتقل إلى أقرب عقار غير مملوك مؤهل.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'secretPassage' } },
  { n: 30, id: 'c30', name: 'العاصفة الكبرى', rarity: 'epic', group: 3, desc: 'كل اللاعبين يتحركون للأمام 1-6 خانات (برمية موحدة لكل لاعب) وتتطبق قواعد الخانة عدا السحب.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'storm', minTiles: 1, maxTiles: 6 } },
  // ——— المجموعة 4: التحالفات والعقارات والاقتصاد ———
  { n: 31, id: 'c31', name: 'حلف الفراعنة', rarity: 'epic', group: 4, desc: 'تحالف جولتين؛ لا إيجار بين الحليفين وتقاسم مكافآت البنك المؤهلة.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'alliance', rounds: 2 } },
  { n: 32, id: 'c32', name: 'انقلاب السوق المصري', rarity: 'legendary', group: 4, desc: 'تضاعف الإيجارات لجولة، والبنك يتحمل أول إيجار مستحق عليك.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'rentDouble', rounds: 1, coverFirstRent: true } },
  { n: 33, id: 'c33', name: 'مدد الخير', rarity: 'rare', group: 4, desc: 'قرض بلا فوائد = مرتب كامل، يسدد خلال 3 جولات.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'freeLoan', salaryMult: 1, dueRounds: 3 } },
  { n: 34, id: 'c34', name: 'تحدي الأهرام', rarity: 'epic', group: 4, desc: 'تحدي نرد؛ الفائز يحصل على 7% من رصيد الخاسر.', timing: 'ownTurn', holdable: true, needsTarget: true, legacyId: 'L9', fx: { t: 'duel', pct: 7 } },
  { n: 35, id: 'c35', name: 'مفتاح الاستحواذ', rarity: 'epic', group: 4, desc: 'تعرض شراء عقار من منافس بموافقته.', timing: 'ownTurn', holdable: true, needsTarget: true, legacyId: 'L13', fx: { t: 'buyOffer' } },
  { n: 36, id: 'c36', name: 'مزاد الملوك', rarity: 'legendary', group: 4, desc: 'تطرح عقارًا مؤهلًا لمنافس في مزاد عام.', timing: 'ownTurn', holdable: true, needsTarget: true, legacyId: 'L12', fx: { t: 'forceAuction' } },
  { n: 37, id: 'c37', name: 'ميراث الفراعنة', rarity: 'rare', group: 4, desc: 'تحصل على عقار عشوائي غير مملوك من البنك.', timing: 'ownTurn', holdable: true, needsTarget: false, legacyId: 'L11', fx: { t: 'inherit' } },
  { n: 38, id: 'c38', name: 'انهيار العقارات', rarity: 'dark', group: 4, desc: 'تخفض إيرادات الإيجار المؤهلة 30% لجولة (على الجميع عدا صاحب الكارت).', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'rentCutGlobal', pct: 30, rounds: 1 } },
  { n: 39, id: 'c39', name: 'مشروع العاصمة', rarity: 'legendary', group: 4, desc: 'مستوى بناء مجاني واحد على عقار مؤهل تملكه.', timing: 'ownTurn', holdable: true, needsTarget: false, proposed: true, fx: { t: 'freeBuild', levels: 1 } },
  { n: 40, id: 'c40', name: 'سوق التحالفات', rarity: 'epic', group: 4, desc: 'اتفاق تجاري مؤقت بموافقة الطرفين: إيجار مخفّض 50% بينكما لجولتين.', timing: 'ownTurn', holdable: true, needsTarget: true, proposed: true, fx: { t: 'tradePact', rounds: 2 } },
  // ——— المجموعة 5: الأساطير والظلام ———
  { n: 41, id: 'c41', name: 'غضب الكوبرا', rarity: 'legendary', group: 5, desc: 'يعاقب لاعبًا استهدفك سابقًا بغرامة 10% من كاشه.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'retaliate', pct: 10 } },
  { n: 42, id: 'c42', name: 'لعنة المقبرة', rarity: 'dark', group: 5, desc: 'تجميد اقتصادي على منافس: ممنوع شراء وبناء وتداول جولة كاملة.', timing: 'ownTurn', holdable: true, needsTarget: true, legacyId: 'L6', fx: { t: 'freeze', rounds: 1 } },
  { n: 43, id: 'c43', name: 'بوابة العالم الآخر', rarity: 'legendary', group: 5, desc: 'تنقل لاعبًا إلى خانة عشوائية مؤهلة.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'randomTeleport' } },
  { n: 44, id: 'c44', name: 'محكمة الآلهة', rarity: 'dark', group: 5, desc: 'تختار لاعبًا: كل ديونه المعلقة تستحق فورًا تحت رقابة البنك + غرامة 5%.', timing: 'ownTurn', holdable: true, needsTarget: true, fx: { t: 'debtAudit', finePct: 5 } },
  { n: 45, id: 'c45', name: 'نيزك الفراعنة', rarity: 'legendary', group: 5, desc: 'حدث جماعي لجولة: الإيجارات -25% وتكاليف البناء -25% للجميع.', timing: 'ownTurn', holdable: true, needsTarget: false, proposed: true, fx: { t: 'meteor', rentPct: -25, buildPct: -25, rounds: 1 } },
  { n: 46, id: 'c46', name: 'خيانة الحلفاء', rarity: 'dark', group: 5, desc: 'تنهي تحالفًا قائمًا تختاره وتحصل على ربع مرتب من كل عضو فيه.', timing: 'ownTurn', holdable: true, needsTarget: true, proposed: true, fx: { t: 'breakAlliance', salaryMultPerMember: 0.25 } },
  { n: 47, id: 'c47', name: 'لعنة التاج', rarity: 'legendary', group: 5, desc: 'تفرض على المتصدر قيدًا اقتصاديًا: ممنوع شراء وبناء وتداول جولة كاملة.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'curseLeader', rounds: 1 } },
  { n: 48, id: 'c48', name: 'تاج الملك', rarity: 'legendary', group: 5, desc: 'تزيد إيراداتك المؤهلة 20% لجولتين وتحميك من الكروت الأسطورية العادية.', timing: 'ownTurn', holdable: true, needsTarget: false, fx: { t: 'royalCrown', pct: 20, rounds: 2 } },
  { n: 49, id: 'c49', name: 'غضب التنين', rarity: 'dark', group: 5, desc: 'يخصم 10% من رصيد منافس وتحصل على نصف المبلغ.', timing: 'ownTurn', holdable: true, needsTarget: true, gatedByDragon: true, fx: { t: 'dragonWrath', pct: 10, keepShare: 0.5 } },
  { n: 50, id: 'c50', name: 'الزعيم: التنين الملكي', rarity: 'secret', group: 5, desc: 'حدث عالمي: تضاعف الإيجارات، ويتوقف البيع والتداول، وتتعطل الحصانات خلال جولة.', timing: 'event', holdable: false, needsTarget: false, fx: { t: 'royalDragon', rounds: 1 } },
];

/* ---------- خريطة الكروت القديمة (LEGEND_CARDS) ---------- */
/** الـ8 الخارجون من السحب نهائيًا (فورية كلها، مفيش محفوظات للترحيل) — الكود يبقى لكن لا يُسحب */
export const RETIRED_LEGACY_IDS: ReadonlySet<string> = new Set(['L3', 'L5', 'L6', 'L7', 'L8', 'L10', 'L14', 'L17']);
/** المقابل الجديد للكروت القديمة الباقية داخل الـ50 */
export const LEGACY_TO_50: Record<string, string> = {
  L1: 'c18', L2: 'c16', L9: 'c34', L11: 'c37', L12: 'c36', L13: 'c35', L19: 'c26',
};

/* ---------- تحققات ساكنة (تتأكد في الاختبارات) ---------- */
export const cards50Stats = () => {
  const by: Record<Rarity50, number> = { rare: 0, epic: 0, legendary: 0, dark: 0, secret: 0 };
  for (const c of CARDS50) by[c.rarity]++;
  return { total: CARDS50.length, by, matchesDist: (Object.keys(by) as Rarity50[]).every((r) => by[r] === CARDS50_DIST[r]) };
};

/** حل مبلغ مبني على المرتب لوحدة الاقتصاد الحالية — نفس roundTo(step) بتاع المحرك */
export const salaryAmount = (mult: number, salary: number, step: number) => Math.round((salary * mult) / step) * step;

/** مخزون اللاعب: عادي = نادر+ملحمي (حد 5)، أسطوري = أسطوري+مظلم (حد 1) */
export const heldSlotOf = (r: Rarity50): 'normal' | 'legendary' | 'none' =>
  r === 'rare' || r === 'epic' ? 'normal' : r === 'legendary' || r === 'dark' ? 'legendary' : 'none';

/** كومة السحب المتاحة: الكل عدا السري (حدث) وعدا غضب التنين قبل وقوع الحدث */
export const poolIds = (dragonHappened: boolean): string[] =>
  CARDS50.filter((c) => c.rarity !== 'secret' && (!c.gatedByDragon || dragonHappened)).map((c) => c.id);
