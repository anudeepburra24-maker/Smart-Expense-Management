import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  Wallet,
  PiggyBank,
  Download,
  Moon,
  Sun,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { Logo } from '../components/ui/Logo';
import { Button } from '../components/ui/Button';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useState } from 'react';

const FEATURES = [
  {
    icon: Wallet,
    title: 'Smart Monthly Budgets',
    description: 'Set category-wise spending limits with real-time progress bars and early alerts before you overspend.',
    tone: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300',
  },
  {
    icon: BarChart3,
    title: 'Interactive Analytics',
    description: 'Visualize cashflow trends, weekly and yearly spending comparisons, and category breakdowns effortlessly.',
    tone: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
  },
  {
    icon: PiggyBank,
    title: 'Goal-Based Savings',
    description: 'Plan emergency funds, travel, or big purchases with contribution histories and completion forecasts.',
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  {
    icon: Download,
    title: 'CSV & PDF Exports',
    description: 'Generate clean, accountant-ready reports for any timeframe with one click directly from Analytics.',
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure by Design',
    description: 'JWT authentication, bcrypt password hashing, validated APIs, and strict per-user data isolation.',
    tone: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  {
    icon: TrendingUp,
    title: 'Multi-Currency & Themes',
    description: 'Built for INR (₹) by default, with easy switching to USD, EUR, GBP, CAD, AUD, or JPY.',
    tone: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  },
];

export function LandingPage() {
  const { isDark, toggleTheme } = useTheme();
  const { isAuthenticated, demoLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleTryDemo = async () => {
    setLoadingDemo(true);
    try {
      await demoLogin();
      toast.success('Signed in to the FinTrack demo workspace.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Could not start demo session.');
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1120]/90">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex dark:text-slate-300">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white">
              Features
            </a>
            <a href="#preview" className="hover:text-slate-900 dark:hover:text-white">
              Overview
            </a>
            <a href="#security" className="hover:text-slate-900 dark:hover:text-white">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:block">
                  <Button variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800/70 dark:bg-brand-500/10 dark:text-brand-300">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
            Personal Finance, Simplified
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1] dark:text-white">
            Take complete control of your{' '}
            <span className="text-brand-600 dark:text-brand-400">money and goals</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
            FinTrack brings income tracking, expense management, monthly budgets, savings milestones,
            and exportable financial analytics into one clean, secure dashboard.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/register" className="w-full sm:w-auto">
              <Button size="lg" className="w-full px-6">
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Button
              variant="secondary"
              size="lg"
              className="w-full px-6 sm:w-auto"
              onClick={handleTryDemo}
              loading={loadingDemo}
            >
              Explore Live Demo
            </Button>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> No credit card required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Instant CSV &amp; PDF exports
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Light &amp; dark mode
            </span>
          </div>
        </div>

        {/* Clean SaaS Product Preview Frame */}
        <div
          id="preview"
          className="mt-14 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/80 p-3 shadow-xl shadow-slate-900/5 sm:p-5 dark:border-slate-800 dark:bg-slate-900/60"
        >
          <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0F172A]">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200 dark:bg-slate-700" />
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                app.fintrack.io/dashboard
              </span>
              <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                Live Preview
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-4">
              {[
                { label: 'Total Balance', value: '₹2,45,000.00', badge: '+12.4%', tone: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400' },
                { label: 'Monthly Income', value: '₹85,000.00', badge: '3 sources', tone: 'text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400' },
                { label: 'Monthly Expenses', value: '₹38,450.00', badge: '74% of cap', tone: 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-400' },
                { label: 'Monthly Savings', value: '₹46,550.00', badge: '54.8% rate', tone: 'text-brand-600 bg-brand-50 dark:bg-brand-500/15 dark:text-brand-300' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                  <p className="mt-2 tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                    {stat.value}
                  </p>
                  <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${stat.tone}`}>
                    {stat.badge}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 px-5 pb-5 lg:grid-cols-3">
              {/* Bar chart mock */}
              <div className="rounded-xl border border-slate-100 p-4 lg:col-span-2 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Income vs Expenses
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      6-month cashflow overview
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-brand-600" /> Income
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-accent-600" /> Expenses
                    </span>
                  </div>
                </div>
                <div className="mt-5 flex h-36 items-end justify-between gap-3 px-2">
                  {[
                    { m: 'Jul', inc: 78, exp: 52 },
                    { m: 'Aug', inc: 84, exp: 58 },
                    { m: 'Sep', inc: 72, exp: 64 },
                    { m: 'Oct', inc: 90, exp: 54 },
                    { m: 'Nov', inc: 86, exp: 60 },
                    { m: 'Dec', inc: 96, exp: 49 },
                  ].map((b) => (
                    <div key={b.m} className="flex flex-1 flex-col items-center gap-2">
                      <div className="flex h-28 w-full items-end justify-center gap-1.5">
                        <div
                          className="w-full max-w-[20px] rounded-t-md bg-brand-600"
                          style={{ height: `${b.inc}%` }}
                        />
                        <div
                          className="w-full max-w-[20px] rounded-t-md bg-accent-500/85"
                          style={{ height: `${b.exp}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {b.m}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent list mock */}
              <div className="rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Activity
                </p>
                <div className="mt-3 space-y-3">
                  {[
                    { name: 'Monthly Salary', cat: 'Salary', amt: '+₹85,000.00', inc: true },
                    { name: 'Monthly Groceries', cat: 'Food', amt: '-₹5,420.00', inc: false },
                    { name: 'Cloud Course Renewal', cat: 'Education', amt: '-₹2,200.00', inc: false },
                    { name: 'Design Consulting', cat: 'Freelance', amt: '+₹12,000.00', inc: true },
                  ].map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                            item.inc
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {item.inc ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-900 dark:text-white">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.cat}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`tabular-nums text-xs font-semibold ${
                          item.inc ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {item.amt}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section
        id="features"
        className="border-t border-slate-100 bg-slate-50/70 py-20 dark:border-slate-800/80 dark:bg-[#0D1426]"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything you need for financial clarity
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              Built like a modern fintech SaaS platform with real database persistence, instant
              calculations, and thoughtful UX across every screen.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description, tone }) => (
              <div key={title} className="fintrack-card fintrack-card-hover p-6">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security strip */}
      <section id="security" className="py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-3xl border border-brand-200/70 bg-brand-50/50 p-8 sm:p-12 dark:border-brand-900/50 dark:bg-brand-950/30">
            <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
                  <ShieldCheck className="h-4 w-4" /> Security First
                </span>
                <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  Your financial records stay strictly yours
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  Every API endpoint verifies signed JWT tokens, enforces strict schema validation,
                  hashes credentials with bcrypt, and scopes MongoDB queries directly to your
                  authenticated account ID.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/register">
                  <Button size="lg">Start Tracking Free</Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Sign In
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <Logo size="sm" />
          <p>© {new Date().getFullYear()} FinTrack. Smart Expense Tracker &amp; Personal Finance Management.</p>
          <div className="flex items-center gap-5">
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
