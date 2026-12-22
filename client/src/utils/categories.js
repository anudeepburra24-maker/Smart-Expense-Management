import {
  Utensils,
  ShoppingBag,
  Plane,
  GraduationCap,
  ReceiptText,
  Film,
  HeartPulse,
  Home,
  Car,
  Briefcase,
  Laptop,
  TrendingUp,
  Building2,
  Gift,
  Coins,
  Award,
  Tag,
} from 'lucide-react';

export const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Travel',
  'Education',
  'Bills',
  'Entertainment',
  'Health',
  'Housing',
  'Transport',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Investments',
  'Business',
  'Bonus',
  'Rental',
  'Gifts',
  'Other',
];

export const PAYMENT_METHODS = [
  'Bank Transfer',
  'Credit Card',
  'Debit Card',
  'Cash',
  'UPI / Wallet',
  'Other',
];

export const CATEGORY_META = {
  // Expenses
  Food: { icon: Utensils, color: '#7C3AED', bg: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300' },
  Shopping: { icon: ShoppingBag, color: '#2563EB', bg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  Travel: { icon: Plane, color: '#0EA5E9', bg: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-300' },
  Education: { icon: GraduationCap, color: '#6366F1', bg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300' },
  Bills: { icon: ReceiptText, color: '#F59E0B', bg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' },
  Entertainment: { icon: Film, color: '#EC4899', bg: 'bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300' },
  Health: { icon: HeartPulse, color: '#EF4444', bg: 'bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300' },
  Housing: { icon: Home, color: '#4F46E5', bg: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
  Transport: { icon: Car, color: '#0D9488', bg: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300' },
  // Income
  Salary: { icon: Briefcase, color: '#059669', bg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300' },
  Freelance: { icon: Laptop, color: '#2563EB', bg: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
  Investments: { icon: TrendingUp, color: '#7C3AED', bg: 'bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-300' },
  Business: { icon: Building2, color: '#4F46E5', bg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300' },
  Bonus: { icon: Award, color: '#D97706', bg: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300' },
  Rental: { icon: Home, color: '#0D9488', bg: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300' },
  Gifts: { icon: Gift, color: '#DB2777', bg: 'bg-pink-50 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300' },
  Other: { icon: Tag, color: '#64748B', bg: 'bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300' },
  Overall: { icon: Coins, color: '#7C3AED', bg: 'bg-purple-50 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300' },
};

export const CHART_COLORS = [
  '#7C3AED',
  '#2563EB',
  '#6366F1',
  '#0EA5E9',
  '#0D9488',
  '#F59E0B',
  '#EC4899',
  '#64748B',
  '#EF4444',
  '#10B981',
];

export function getCategoryMeta(category) {
  return CATEGORY_META[category] || CATEGORY_META.Other;
}
