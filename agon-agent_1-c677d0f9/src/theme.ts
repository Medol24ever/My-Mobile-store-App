export const F = {
  regular: 'Cairo_400Regular',
  medium: 'Cairo_500Medium',
  semi: 'Cairo_600SemiBold',
  bold: 'Cairo_700Bold',
  extra: 'Cairo_800ExtraBold',
  black: 'Cairo_900Black',
} as const;

export const R = { xs: 6, sm: 10, md: 14, lg: 18, xl: 24, xxl: 32 } as const;

export type ThemeMode = 'system' | 'light' | 'dark';
export type Lang = 'ar' | 'en';

export type Theme = {
  dark: boolean;
  bg: string;
  surface: string;
  surfaceAlt: string;
  surfaceHi: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  divider: string;
  primary: string;
  primarySoft: string;
  onPrimary: string;
  accent: string;
  accentSoft: string;
  success: string;
  successSoft: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  purple: string;
  purpleSoft: string;
  overlay: string;
  gradient: [string, string];
  hero: [string, string, string];
  chart: string[];
};

const light: Theme = {
  dark: false,
  bg: '#F3F6FC',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF2FA',
  surfaceHi: '#E3EBF7',
  text: '#0C1B33',
  muted: '#64748B',
  faint: '#9AA9BF',
  border: '#E2EAF5',
  divider: '#EDF1F8',
  primary: '#1565C0',
  primarySoft: '#E7F0FC',
  onPrimary: '#FFFFFF',
  accent: '#0E9F9F',
  accentSoft: '#DFF6F4',
  success: '#0E9F6E',
  successSoft: '#E1F6EE',
  danger: '#DC2F50',
  dangerSoft: '#FDE8ED',
  warning: '#E8930C',
  warningSoft: '#FEF2DC',
  purple: '#7C4DE0',
  purpleSoft: '#F0E9FE',
  overlay: 'rgba(8, 20, 40, 0.55)',
  gradient: ['#1565C0', '#2E8FE8'],
  hero: ['#0A2A6B', '#1565C0', '#1E88E5'],
  chart: ['#1565C0', '#0E9F9F', '#7C4DE0', '#E8930C', '#DC2F50'],
};

const dark: Theme = {
  dark: true,
  bg: '#070E1C',
  surface: '#101C30',
  surfaceAlt: '#17263E',
  surfaceHi: '#20314D',
  text: '#F0F6FF',
  muted: '#93A7C2',
  faint: '#6C819F',
  border: '#22334F',
  divider: '#1B2A43',
  primary: '#5AA2FF',
  primarySoft: '#173054',
  onPrimary: '#04122B',
  accent: '#2FD4C4',
  accentSoft: '#123B3C',
  success: '#34D399',
  successSoft: '#123C32',
  danger: '#FB7185',
  dangerSoft: '#3E1E2C',
  warning: '#FBBF24',
  warningSoft: '#3C311A',
  purple: '#B18BFF',
  purpleSoft: '#2C2350',
  overlay: 'rgba(2, 7, 16, 0.72)',
  gradient: ['#2E7BE0', '#4FA8FF'],
  hero: ['#071A3E', '#123F86', '#1B62C4'],
  chart: ['#5AA2FF', '#2FD4C4', '#B18BFF', '#FBBF24', '#FB7185'],
};

export function getTheme(mode: ThemeMode, systemDark: boolean): Theme {
  if (mode === 'dark') return dark;
  if (mode === 'light') return light;
  return systemDark ? dark : light;
}

export function cardShadow(dark: boolean, level: 1 | 2 = 1) {
  return dark
    ? { shadowColor: '#000000', shadowOffset: { width: 0, height: level * 3 }, shadowOpacity: 0.35, shadowRadius: level * 8, elevation: level * 3 }
    : { shadowColor: '#1B3A6B', shadowOffset: { width: 0, height: level * 3 }, shadowOpacity: level === 1 ? 0.07 : 0.13, shadowRadius: level * 9, elevation: level * 3 };
}

export type WalletType = 'Vodafone_Cash' | 'Etisalat_Cash' | 'Orange_Cash' | 'InstaPay';

export const WALLET_META: Record<WalletType, { color: string; soft: string; icon: string; ar: string; en: string }> = {
  Vodafone_Cash: { color: '#E11D48', soft: '#FDE8ED', icon: 'radio-outline', ar: 'فودافون كاش', en: 'Vodafone Cash' },
  Etisalat_Cash: { color: '#0E9F6E', soft: '#E1F6EE', icon: 'radio-outline', ar: 'اتصالات كاش', en: 'e& Cash' },
  Orange_Cash: { color: '#F97316', soft: '#FFF0E2', icon: 'radio-outline', ar: 'أورانج كاش', en: 'Orange Cash' },
  InstaPay: { color: '#7C4DE0', soft: '#F0E9FE', icon: 'swap-horizontal-outline', ar: 'إنستاباي', en: 'InstaPay' },
};

export type RepairStatus = 'Received' | 'Under_Inspection' | 'Fixing' | 'Ready' | 'Delivered';

export const REPAIR_META: Record<RepairStatus, { ar: string; en: string; color: string; icon: string }> = {
  Received: { ar: 'تم الاستلام', en: 'Received', color: '#64748B', icon: 'download-outline' },
  Under_Inspection: { ar: 'تحت الفحص', en: 'Inspecting', color: '#E8930C', icon: 'search-outline' },
  Fixing: { ar: 'جاري الإصلاح', en: 'Repairing', color: '#1565C0', icon: 'build-outline' },
  Ready: { ar: 'جاهز للاستلام', en: 'Ready', color: '#0E9F9F', icon: 'checkmark-circle-outline' },
  Delivered: { ar: 'تم التسليم', en: 'Delivered', color: '#0E9F6E', icon: 'bag-check-outline' },
};

export type ProductCategory = 'Mobile' | 'Accessory' | 'Spare_Part';

export const CATEGORY_META: Record<ProductCategory, { ar: string; en: string; color: string; icon: string }> = {
  Mobile: { ar: 'هاتف محمول', en: 'Mobile phone', color: '#1565C0', icon: 'phone-portrait-outline' },
  Accessory: { ar: 'إكسسوارات', en: 'Accessories', color: '#E8930C', icon: 'headset-outline' },
  Spare_Part: { ar: 'قطع غيار', en: 'Spare parts', color: '#7C4DE0', icon: 'hardware-chip-outline' },
};

export const ROLE_META: Record<string, { ar: string; en: string; color: string; icon: string }> = {
  Admin: { ar: 'مدير النظام', en: 'Admin', color: '#7C4DE0', icon: 'shield-checkmark-outline' },
  Cashier: { ar: 'كاشير', en: 'Cashier', color: '#1565C0', icon: 'cash-outline' },
  Technician: { ar: 'فني صيانة', en: 'Technician', color: '#0E9F9F', icon: 'build-outline' },
};
