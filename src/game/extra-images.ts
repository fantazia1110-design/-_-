/**
 * صور الأماكن الإضافية (خارج اللوح، تظهر في شاشة الدولة فقط).
 * الاسم العربي → ملف في public/images/extras/thumbs. لو الاسم مش هنا يظهر 📍.
 */
const FILES: Record<string, string> = {
  'الشرقية': 'eg_sharqia',
  'البحيرة': 'eg_beheira',
  'الوادي الجديد': 'eg_newvalley',
  'شمال سيناء': 'eg_northsinai',
  'كرداسة': 'giza_kerdasa',
  'أبو صير': 'giza_abusir',
  'منيل شيحة': 'giza_munyashiha',
  'الشروق': 'cairo_shorouk',
  'بدر': 'cairo_badr',
  'مدينتي': 'cairo_madinaty',
  'الهانوفيل': 'alex_hannoville',
  'الدخيلة': 'alex_dekheila',
  'وادي القمر': 'alex_wadielqamar',
};

export function extraThumbUrl(name: string): string | null {
  const f = FILES[name];
  return f ? `${import.meta.env.BASE_URL}images/extras/thumbs/${f}.webp` : null;
}
