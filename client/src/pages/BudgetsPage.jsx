import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Wallet,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { BudgetModal } from '../components/budgets/BudgetModal';
import {
  formatCurrency,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format';
import { getCategoryMeta } from '../utils/categories';

export function BudgetsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { refreshTick } = useOutletContext() || {};
  const currency = user?.currency || 'INR';

  const [month, setMonth] = useState(getCurrentMonthKey());
  const [data, setData] = useState({ budgets: [], summary: { totalBudgeted: 0, totalSpent: 0, remaining: 0, warningCount: 0, exceededCount: 0 } });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/budgets', { params: { month } });
      setData(res.data);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [month, toast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets, refreshTick]);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/budgets/${deleting._id}`);
      toast.success('Budget removed.');
      setDeleting(null);
      loadBudgets();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  const { budgets, summary } = data;
  const overallPct = summary.totalBudgeted > 0 ? Math.min(100, (summary.totalSpent / summary.totalBudgeted) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Month selector & action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
          <button
            onClick={() => setMonth((m) => shiftMonthKey(m, -1))}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] px-2 text-center text-sm font-semibold text-slate-900 dark:text-white">
            {formatMonthLabel(month)}
          </span>
          <button
            onClick={() => setMonth((m) => shiftMonthKey(m, 1))}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Create Budget
        </Button>
      </div>

      {/* KPI summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Budgeted"
          value={formatCurrency(summary.totalBudgeted, currency)}
          sublabel={`${budgets.length} active limits`}
          icon={Wallet}
          accent="brand"
        />
        <StatCard
          label="Total Spent"
          value={formatCurrency(summary.totalSpent, currency)}
          sublabel={`${overallPct.toFixed(1)}% of monthly budget`}
          icon={AlertTriangle}
          accent={summary.totalSpent > summary.totalBudgeted && summary.totalBudgeted > 0 ? 'rose' : 'blue'}
        />
        <StatCard
          label="Remaining Budget"
          value={formatCurrency(summary.remaining, currency)}
          sublabel={summary.remaining >= 0 ? 'Available to spend' : 'Over monthly limit'}
          icon={CheckCircle2}
          accent={summary.remaining >= 0 ? 'emerald' : 'rose'}
        />
        <StatCard
          label="Alerts"
          value={`${summary.warningCount + summary.exceededCount}`}
          sublabel={`${summary.exceededCount} exceeded · ${summary.warningCount} near limit`}
          icon={AlertTriangle}
          accent={summary.exceededCount > 0 ? 'rose' : summary.warningCount > 0 ? 'amber' : 'emerald'}
        />
      </div>

      {/* Budget Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title={`No budgets for ${formatMonthLabel(month)}`}
            description="Create category-wise spending limits or an overall monthly cap to track your discipline."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" /> Create First Budget
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {budgets.map((b) => {
            const meta = getCategoryMeta(b.category);
            const Icon = meta.icon;
            const barWidth = Math.min(100, b.percentage);
            const isExceeded = b.status === 'exceeded';
            const isWarning = b.status === 'warning';
            const barColor = isExceeded
              ? 'bg-red-500'
              : isWarning
              ? 'bg-amber-500'
              : 'bg-brand-600';

            return (
              <Card
                key={b._id}
                hover
                className={
                  isExceeded
                    ? 'border-red-200 dark:border-red-900/60'
                    : isWarning
                    ? 'border-amber-200 dark:border-amber-900/60'
                    : ''
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.bg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {b.category}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Alert at {b.alertThreshold}%
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditing(b);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                      aria-label="Edit budget"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleting(b)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
                      aria-label="Delete budget"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-baseline justify-between">
                  <div>
                    <span className="tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                      {formatCurrency(b.spent, currency)}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                      of {formatCurrency(b.limitAmount, currency)}
                    </span>
                  </div>
                  <Badge tone={isExceeded ? 'danger' : isWarning ? 'warning' : 'success'}>
                    {isExceeded ? 'Exceeded' : isWarning ? 'Near Limit' : 'On Track'}
                  </Badge>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  <span className="tabular-nums font-medium text-slate-600 dark:text-slate-300">
                    {b.percentage}% used
                  </span>
                  <span
                    className={`tabular-nums font-semibold ${
                      b.remaining < 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {b.remaining >= 0
                      ? `${formatCurrency(b.remaining, currency)} left`
                      : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                  </span>
                </div>

                {b.notes && (
                  <p className="mt-3 border-t border-slate-100 pt-2.5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {b.notes}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <BudgetModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        budget={editing}
        month={month}
        onSaved={loadBudgets}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete budget?"
        description={`Remove the ${deleting?.category} budget limit for ${formatMonthLabel(month)}?`}
      />
    </div>
  );
}
