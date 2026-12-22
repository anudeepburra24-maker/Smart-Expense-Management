import { Menu, Moon, Sun, Plus } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { Button } from '../ui/Button';

const TITLES = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of your income, spending, and savings.' },
  '/income': { title: 'Income', subtitle: 'Track and manage every source of earnings.' },
  '/expenses': { title: 'Expenses', subtitle: 'Monitor, filter, and categorize your spending.' },
  '/budgets': { title: 'Budgets', subtitle: 'Set monthly limits and stay ahead of overspending.' },
  '/analytics': { title: 'Analytics & Reports', subtitle: 'Deep insights with weekly, monthly, and yearly exports.' },
  '/savings': { title: 'Savings Goals', subtitle: 'Plan milestones and track contributions over time.' },
  '/settings': { title: 'Profile & Settings', subtitle: 'Personalize your account, currency, and alerts.' },
};

export function Topbar({ onOpenMenu, onQuickAdd }) {
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { user, updateUser } = useAuth();
  const meta = TITLES[pathname] || { title: 'FinTrack', subtitle: '' };

  const handleToggleTheme = async () => {
    const next = isDark ? 'light' : 'dark';
    toggleTheme();
    if (user) {
      try {
        const { data } = await api.put('/auth/profile', { theme: next });
        updateUser(data.user);
      } catch {
        // local preference already applied
      }
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-[#0B1120]/90">
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onOpenMenu}
          className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            {meta.title}
          </h1>
          {meta.subtitle && (
            <p className="hidden truncate text-xs text-slate-500 sm:block dark:text-slate-400">
              {meta.subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        {onQuickAdd && (
          <Button size="sm" onClick={onQuickAdd} className="h-9 px-3.5 text-xs">
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Add Transaction</span>
          </Button>
        )}
      </div>
    </header>
  );
}
