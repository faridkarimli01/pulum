import type { ComponentProps } from 'react';
import type Ionicons from '@expo/vector-icons/Ionicons';
import type { TxType } from './types';

type IconName = ComponentProps<typeof Ionicons>['name'];

export interface Category {
  key: string;
  label: string;
  icon: IconName;
  color: string;
}

export const EXPENSE_CATEGORIES: Category[] = [
  { key: 'food', label: 'Ərzaq', icon: 'cart-outline', color: '#F59E0B' },
  { key: 'restaurant', label: 'Kafe / restoran', icon: 'restaurant-outline', color: '#EF4444' },
  { key: 'transport', label: 'Nəqliyyat', icon: 'car-outline', color: '#3B82F6' },
  { key: 'utilities', label: 'Kommunal', icon: 'flash-outline', color: '#8B5CF6' },
  { key: 'rent', label: 'Kirayə / ev', icon: 'home-outline', color: '#0EA5E9' },
  { key: 'health', label: 'Sağlamlıq', icon: 'medkit-outline', color: '#10B981' },
  { key: 'shopping', label: 'Alış-veriş', icon: 'bag-outline', color: '#EC4899' },
  { key: 'entertainment', label: 'Əyləncə', icon: 'film-outline', color: '#F97316' },
  { key: 'education', label: 'Təhsil', icon: 'school-outline', color: '#6366F1' },
  { key: 'communication', label: 'Rabitə / internet', icon: 'wifi-outline', color: '#14B8A6' },
  { key: 'loan', label: 'Kredit ödənişi', icon: 'card-outline', color: '#64748B' },
  { key: 'other_expense', label: 'Digər', icon: 'ellipsis-horizontal-circle-outline', color: '#94A3B8' },
];

export const INCOME_CATEGORIES: Category[] = [
  { key: 'salary', label: 'Maaş', icon: 'briefcase-outline', color: '#16A34A' },
  { key: 'bonus', label: 'Bonus', icon: 'gift-outline', color: '#22C55E' },
  { key: 'freelance', label: 'Frilans', icon: 'laptop-outline', color: '#059669' },
  { key: 'debt_return', label: 'Borc qaytarılması', icon: 'swap-horizontal-outline', color: '#0D9488' },
  { key: 'other_income', label: 'Digər gəlir', icon: 'add-circle-outline', color: '#65A30D' },
];

const ALL = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

export function categoriesFor(type: TxType): Category[] {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

export function getCategory(key: string): Category {
  return (
    ALL.find((c) => c.key === key) ?? {
      key,
      label: key,
      icon: 'pricetag-outline',
      color: '#94A3B8',
    }
  );
}
