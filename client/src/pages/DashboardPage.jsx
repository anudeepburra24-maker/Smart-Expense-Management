import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  AlertTriangle,
  ChevronRight,
  Plus,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { StatCard } from '../components/ui/StatCard';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { formatCurrency, formatDate, formatMonthLabel } from '../utils/format';
import { CHART_COLORS, getCategoryMeta } from '../utils/categories';

function ChartTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label && <p className="mb-1.5 font-semibold text-slate-900 dark:text-white">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.name}
            </span>
            <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
              {formatCurrency(entry.value, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const { refreshTick, triggerRefresh } = useOutletContext() || {};
  const currency = user?.currency || 'INR';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshTick]);

  if (loading) return <PageSkeleton />;

  if (error) {
    return (
      <Card>
        <EmptyState
          icon={AlertTriangle}
          title="Could not load dashboard"
          description={error}
          action={
            <Button onClick={loadDashboard} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          }
        />
      </Card>
    );
  }

  const { metrics, incomeVsExpenses, categoryBreakdown, recentTransactions, budgets, budgetAlerts, savingsGoals } = data;
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Greeting + Alerts Banner */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Hello, {user?.name?.split(' ')[0] || 'there'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Financial snapshot for {formatMonthLabel(data.month)}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/analytics">
            <Button variant="secondary" size="sm">View Reports</Button>
          </Link>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Quick Add
          </Button>
        </div>
      </div>

      {budgetAlerts?.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 dark:border-amber-900/60 dark:bg-amber-500/10">
          <div className="flex items-center gap-2.5 text-sm text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{budgetAlerts.length}</strong>{' '}
              {budgetAlerts.length === 1 ? 'budget needs' : 'budgets need'} attention:{' '}
              {budgetAlerts.slice(0, 3).map((b) => `${b.category} (${b.percentage}%)`).join(', ')}.
            </span>
          </div>
          <Link
            to="/budgets"
            className="text-xs font-semibold text-amber-800 underline-offset-2 hover:underline dark:text-amber-300"
          >
            Review budgets →
          </Link>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Balance"
          value={formatCurrency(metrics.totalBalance, currency)}
          sublabel="Net all-time cashflow"
          icon={Wallet}
          accent="brand"
          trend={metrics.totalBalance >= 0 ? 'Positive' : 'Deficit'}
          trendTone={metrics.totalBalance >= 0 ? 'positive' : 'negative'}
        />
        <StatCard
          label="Total Income"
          value={formatCurrency(metrics.totalIncome, currency)}
          sublabel={`${formatCurrency(metrics.monthlyIncome, currency)} this month`}
          icon={ArrowDownLeft}
          accent="emerald"
        />
        <StatCard
          label="Total Expenses"
          value={formatCurrency(metrics.totalExpenses, currency)}
          sublabel={`${formatCurrency(metrics.monthlyExpenses, currency)} this month`}
          icon={ArrowUpRight}
          accent="rose"
        />
        <StatCard
          label="Monthly Savings"
          value={formatCurrency(metrics.monthlySavings, currency)}
          sublabel={`${formatMonthLabel(data.month)}`}
          icon={PiggyBank}
          accent="blue"
          trend={`${metrics.savingsRate}% rate`}
          trendTone={metrics.monthlySavings >= 0 ? 'positive' : 'negative'}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Income vs Expenses"
            subtitle="Last 6 months comparison"
            action={
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Income
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-accent-600" /> Expenses
                </span>
              </div>
            }
          />
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeVsExpenses} barGap={6} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                />
                <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }} />
                <Bar dataKey="income" name="Income" fill="#7C3AED" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="expenses" name="Expenses" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Monthly Spending"
            subtitle="By category"
            action={
              <Link to="/expenses" className="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                See all
              </Link>
            }
          />
          {categoryBreakdown.length === 0 ? (
            <EmptyState
              title="No expenses this month"
              description="Add your first expense to view category breakdown."
            />
          ) : (
            <div className="flex flex-col">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                      strokeWidth={0}
                    >
                      {categoryBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip currency={currency} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 space-y-2">
                {categoryBreakdown.slice(0, 5).map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                    <span className="tabular-nums font-medium text-slate-900 dark:text-white">
                      {formatCurrency(item.value, currency)}{' '}
                      <span className="text-slate-400">({item.percentage}%)</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Bottom Row: Recent Transactions + Budget Progress + Savings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Transactions"
            subtitle="Your latest income and expenses"
            action={
              <Link
                to="/expenses"
                className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
              >
                View history <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {recentTransactions.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No transactions yet"
              description="Start recording your income and expenses to see your cashflow come alive."
              action={
                <Button size="sm" onClick={() => setModalOpen(true)}>
                  <Plus className="h-4 w-4" /> Add Transaction
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTransactions.map((tx) => {
                const meta = getCategoryMeta(tx.category);
                const Icon = meta.icon;
                const isIncome = tx.type === 'income';
                return (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.bg}`}>
                        <Icon className="h-[18px] w-[18px]" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {tx.description || tx.category}
                        </p>
                        <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span>{tx.category}</span>
                          <span>•</span>
                          <span>{formatDate(tx.date, { year: undefined })}</span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 tabular-nums text-sm font-semibold ${
                        isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {formatCurrency(isIncome ? tx.amount : -tx.amount, currency, { showSign: isIncome })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          {/* Budgets Progress */}
          <Card>
            <CardHeader
              title="Budget Progress"
              subtitle={formatMonthLabel(data.month)}
              action={
                <Link to="/budgets" className="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                  Manage
                </Link>
              }
            />
            {budgets.length === 0 ? (
              <EmptyState
                title="No budgets configured"
                description="Set monthly spending caps to track progress here."
                action={
                  <Link to="/budgets">
                    <Button size="sm" variant="secondary">Create Budget</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {budgets.map((b) => {
                  const pct = Math.min(100, b.percentage);
                  const barColor =
                    b.status === 'exceeded'
                      ? 'bg-red-500'
                      : b.status === 'warning'
                      ? 'bg-amber-500'
                      : 'bg-brand-600';
                  return (
                    <div key={b._id}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                          {b.category}
                          {b.status === 'exceeded' && <Badge tone="danger">Over</Badge>}
                          {b.status === 'warning' && <Badge tone="warning">Near</Badge>}
                        </span>
                        <span className="tabular-nums text-slate-500 dark:text-slate-400">
                          {formatCurrency(b.spent, currency, { compact: true })} / {formatCurrency(b.limitAmount, currency, { compact: true })}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Savings Goals Snapshot */}
          <Card>
            <CardHeader
              title="Savings Goals"
              subtitle={`${formatCurrency(metrics.totalSavedInGoals, currency)} total saved`}
              action={
                <Link to="/savings" className="text-xs font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400">
                  View all
                </Link>
              }
            />
            {savingsGoals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No savings goals yet. Create one to start tracking targets.
              </p>
            ) : (
              <div className="space-y-3.5">
                {savingsGoals.slice(0, 3).map((g) => (
                  <div key={g._id}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {g.name}
                      </span>
                      <span className="tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                        {g.percentage}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${g.percentage}%`, backgroundColor: g.color || '#2563EB' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          loadDashboard();
          triggerRefresh?.();
        }}
      />
    </div>
  );
}
