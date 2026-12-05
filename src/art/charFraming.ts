/* إطار موحّد لصور الشخصيات: مربع قص واحد لكل شخصية، بحيث الراس تطلع بنفس
   الحجم ونفس المكان في كل الدواير (أفاتار/توكن/كارت). الأرقام بالكسل من
   الصورة الأصلية، ومقاسة من ألفا الصورة (وش + رقبة) مش بالتخمين.
   side = طول ضلع مربع القص، cx/cy = مركز الوش. */
export interface Frame { w: number; h: number; side: number; cx: number; cy: number }

/** نسبة ارتفاع الوش من مربع القص — كل الشخصيات على نفس النسبة */
export const FACE_HEAD_RATIO = 0.58;

export const CHAR_FRAME: Record<string, Frame> = {
  abdo: { w: 600, h: 749, side: 681, cx: 282, cy: 209 },
  fouad: { w: 600, h: 749, side: 716, cx: 298, cy: 216 },
  gaber: { w: 600, h: 749, side: 666, cx: 284, cy: 211 },
  hala: { w: 600, h: 749, side: 693, cx: 294, cy: 223 },
  hamada: { w: 600, h: 749, side: 660, cx: 276, cy: 210 },
  hesham: { w: 600, h: 749, side: 643, cx: 275, cy: 199 },
  karim: { w: 512, h: 688, side: 674, cx: 234, cy: 208 },
  layla: { w: 512, h: 826, side: 855, cx: 240, cy: 264 },
  mona: { w: 512, h: 829, side: 867, cx: 247, cy: 269 },
  nabawia: { w: 600, h: 749, side: 662, cx: 302, cy: 222 },
  nadia: { w: 600, h: 749, side: 784, cx: 300, cy: 248 },
  nour: { w: 600, h: 749, side: 722, cx: 282, cy: 232 },
  omali: { w: 600, h: 749, side: 731, cx: 302, cy: 220 },
  omar: { w: 600, h: 749, side: 659, cx: 264, cy: 207 },
  sayed: { w: 600, h: 749, side: 659, cx: 282, cy: 209 },
  sherine: { w: 600, h: 749, side: 548, cx: 278, cy: 177 },
  suaad: { w: 600, h: 749, side: 740, cx: 292, cy: 235 },
  tamer: { w: 600, h: 749, side: 795, cx: 296, cy: 242 },
  tarek: { w: 600, h: 749, side: 700, cx: 278, cy: 222 },
  youssef: { w: 512, h: 429, side: 576, cx: 262, cy: 179 },
};

export const FRAME_FALLBACK: Frame = { w: 600, h: 749, side: 690, cx: 300, cy: 215 };
