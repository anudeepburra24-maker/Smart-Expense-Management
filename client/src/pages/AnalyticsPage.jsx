import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Download,
  FileText,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { formatCurrency } from '../utils/format';
import { CHART_COLORS } from '../utils/categories';
import { downloadReport } from '../utils/export';

function CustomTooltip({ active, payload, label, currency }) {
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

const PERIODS = [
  { value: 'weekly', label: 'Weekly (7 Days)' },
  { value: 'monthly', label: 'Monthly (6 Months)' },
  { value: 'yearly', label: 'Yearly (12 Months)' },
];

export function AnalyticsPage() {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();
  const { refreshTick } = useOutletContext() || {};
  const currency = user?.currency || 'INR';

  const [period, setPeriod] = useState('monthly');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics', { params: { period } });
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [period, toast]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics, refreshTick]);

  const handleExport = async (type) => {
    setExporting(type);
    try {
      await downloadReport(type, period);
      toast.success(`${type.toUpperCase()} report downloaded successfully.`);
    } catch (err) {
      toast.error(err.message || `Failed to export ${type.toUpperCase()} report.`);
    } finally {
      setExporting('');
    }
  };

  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Toolbar: Period Switcher & Export */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                period === p.value
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleExport('csv')}
            loading={exporting === 'csv'}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            size="sm"
            onClick={() => handleExport('pdf')}
            loading={exporting === 'pdf'}
          >
            <FileText className="h-4 w-4" />
            Export PDF
          </Button>
        </div>
      </div>

      {loading || !data ? (
        <PageSkeleton />
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Income"
              value={formatCurrency(data.summary.totalIncome, currency)}
              sublabel={`${data.summary.transactionCount} total entries`}
              icon={ArrowDownLeft}
              accent="emerald"
            />
            <StatCard
              label="Total Expenses"
              value={formatCurrency(data.summary.totalExpenses, currency)}
              sublabel={`Avg ${formatCurrency(data.summary.avgDailyExpense, currency)} / day`}
              icon={ArrowUpRight}
              accent="rose"
            />
            <StatCard
              label="Net Savings"
              value={formatCurrency(data.summary.netSavings, currency)}
              sublabel="Income minus expenses"
              icon={PiggyBank}
              accent="blue"
              trend={`${data.summary.savingsRate}% rate`}
              trendTone={data.summary.netSavings >= 0 ? 'positive' : 'negative'}
            />
            <StatCard
              label="Top Spending Category"
              value={data.summary.topExpenseCategory?.name || '—'}
              sublabel={
                data.summary.topExpenseCategory
                  ? `${formatCurrency(data.summary.topExpenseCategory.value, currency)} (${data.summary.topExpenseCategory.percentage}%)`
                  : 'No expenses recorded'
              }
              icon={TrendingUp}
              accent="brand"
            />
          </div>

          {/* Bar Chart: Income vs Expense Comparison */}
          <Card>
            <CardHeader
              title="Income vs Expenses Comparison"
              subtitle={`Breakdown for the selected ${period} window`}
            />
            {data.summary.transactionCount === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No data for this period"
                description="Try switching to a wider timeframe or add new transactions."
              />
            ) : (
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.timeline} barGap={6} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                    />
                    <Tooltip content={<CustomTooltip currency={currency} />} cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="income" name="Income" fill="#7C3AED" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="expenses" name="Expenses" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Trend Line + Pie Breakdown */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Net Cashflow Trend"
                subtitle="Period-over-period net savings"
              />
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.timeline} margin={{ top: 8, right: 12, left: -6, bottom: 0 }}>
                    <defs>
                      <linearGradient id="netFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="label" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatCurrency(v, currency, { compact: true })}
                    />
                    <Tooltip content={<CustomTooltip currency={currency} />} />
                    <Area
                      type="monotone"
                      dataKey="net"
                      name="Net Savings"
                      stroke="#7C3AED"
                      strokeWidth={2.5}
                      fill="url(#netFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Expense Distribution"
                subtitle="Share of spending by category"
              />
              {data.expenseByCategory.length === 0 ? (
                <EmptyState
                  title="No expense categories"
                  description="Record expenses to generate a category pie chart."
                />
              ) : (
                <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.expenseByCategory}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={88}
                          paddingAngle={2.5}
                          strokeWidth={0}
                        >
                          {data.expenseByCategory.map((item, idx) => (
                            <Cell key={item.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip currency={currency} />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                    {data.expenseByCategory.map((item, idx) => (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            {item.name}
                          </span>
                          <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                            {item.percentage}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${item.percentage}%`,
                                backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                              }}
                            />
                          </div>
                          <span className="w-20 text-right tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                            {formatCurrency(item.value, currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* Income Sources Table */}
          {data.incomeByCategory.length > 0 && (
            <Card>
              <CardHeader
                title="Income Sources Breakdown"
                subtitle="Contribution of each earning stream during this period"
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {data.incomeByCategory.map((item, idx) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {item.name}
                      </span>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                    </div>
                    <p className="mt-2 tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                      {formatCurrency(item.value, currency)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.percentage}% of total income
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
