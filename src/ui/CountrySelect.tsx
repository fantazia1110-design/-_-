/**
 * CountrySelect — قائمة اختيار الدولة مبنية على `Combobox` العام.
 * · علم SVG داخلي + الاسم العربي + اسم العملة ورمزها (بدون أي كود ISO ظاهر)
 * · لا تحتوي أي بيانات دولة مكرّرة — تقرأ من `COUNTRIES`
 */
import { useMemo } from 'react';
import { FlagBadge } from '../art/Flags';
import { Combobox } from './Combobox';
import type { ComboOption, ComboTone } from './Combobox';
import { COUNTRIES, alphabetical, countryOf, searchCountries } from '../game/countries';
import type { Country } from '../game/countries';

interface Props {
  value: string;
  onChange: (c: Country) => void;
  tone?: ComboTone;
  /** عرض مضغوط (للشاشات الضيقة) */
  compact?: boolean;
  ariaLabel?: string;
  className?: string;
}

const ALL = alphabetical(COUNTRIES);

export function CountrySelect({ value, onChange, tone = 'dark', compact = false, ariaLabel = 'اختر الدولة', className = '' }: Props) {
  const options = useMemo<ComboOption[]>(() => ALL.map((c) => ({
    id: c.id,
    label: c.nameAr,
    sub: `${c.currency.symbol} · ${c.currency.nameAr}`,
    /* البحث يقبل الاسم الإنجليزي واسم العملة — دون إظهار أي كود للاعب */
    keywords: `${c.nameEn} ${c.currency.nameAr} ${c.currency.symbol} ${c.currency.code}`,
    icon: <FlagBadge id={c.id} size={compact ? 22 : 28} title={`علم ${c.nameAr}`} />,
  })), [compact]);

  return (
    <Combobox
      value={value}
      options={options}
      onChange={(id) => onChange(countryOf(id))}
      ariaLabel={ariaLabel}
      listLabel="قائمة الدول"
      searchLabel="بحث عن دولة"
      searchPlaceholder="ابحث باسم الدولة…"
      emptyText="مفيش دولة بالاسم ده"
      placeholder="اختر الدولة"
      tone={tone}
      compact={compact}
      className={className}
    />
  );
}

/** لاستخدامه في البحث النصي خارج المكوّن (اختبارات/شاشات أخرى) */
export const countryMatches = (q: string) => searchCountries(q);
