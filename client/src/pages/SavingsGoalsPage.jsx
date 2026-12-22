import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  PiggyBank,
  Target,
  CheckCircle2,
  Pencil,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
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
import { SavingsGoalModal } from '../components/savings/SavingsGoalModal';
import { ContributionModal } from '../components/savings/ContributionModal';
import { formatCurrency, formatDate } from '../utils/format';

export function SavingsGoalsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const currency = user?.currency || 'INR';

  const [goals, setGoals] = useState([]);
  const [summary, setSummary] = useState({ totalGoals: 0, completedGoals: 0, totalTarget: 0, totalSaved: 0, overallProgress: 0 });
  const [loading, setLoading] = useState(true);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [contributingGoal, setContributingGoal] = useState(null);
  const [deletingGoal, setDeletingGoal] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const loadGoals = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/savings');
      setGoals(data.goals);
      setSummary(data.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleDelete = async () => {
    if (!deletingGoal) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/savings/${deletingGoal._id}`);
      toast.success('Savings goal deleted.');
      setDeletingGoal(null);
      loadGoals();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Your Financial Targets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Track milestones and add contributions anytime.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setEditingGoal(null);
            setGoalModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New Savings Goal
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Saved"
          value={formatCurrency(summary.totalSaved, currency)}
          sublabel={`Across ${summary.totalGoals} active goals`}
          icon={PiggyBank}
          accent="brand"
        />
        <StatCard
          label="Combined Target"
          value={formatCurrency(summary.totalTarget, currency)}
          sublabel="Total goal target value"
          icon={Target}
          accent="blue"
        />
        <StatCard
          label="Overall Progress"
          value={`${summary.overallProgress}%`}
          sublabel="Completion across all goals"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          label="Goals Completed"
          value={`${summary.completedGoals} / ${summary.totalGoals}`}
          sublabel="Milestones reached"
          icon={CheckCircle2}
          accent="amber"
        />
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-60 rounded-2xl" />
          ))}
        </div>
      ) : goals.length === 0 ? (
        <Card>
          <EmptyState
            icon={PiggyBank}
            title="No savings goals yet"
            description="Create a goal for your emergency fund, vacation, or dream purchase and watch it grow."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" /> Create Your First Goal
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {goals.map((goal) => {
            const isExpanded = expandedId === goal._id;
            const accentColor = goal.color || '#7C3AED';
            return (
              <Card key={goal._id} hover className="flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: accentColor }}
                      />
                      <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                        {goal.name}
                      </h3>
                      {goal.isCompleted ? (
                        <Badge tone="success">Completed</Badge>
                      ) : (
                        <Badge tone="neutral">{goal.category}</Badge>
                      )}
                    </div>
                    {goal.description && (
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {goal.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      onClick={() => {
                        setEditingGoal(goal);
                        setGoalModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800"
                      aria-label="Edit goal"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeletingGoal(goal)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Amounts & % */}
                <div className="mt-5 flex items-baseline justify-between gap-3">
                  <div>
                    <span className="tabular-nums text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                      {formatCurrency(goal.currentAmount, currency)}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">
                      of {formatCurrency(goal.targetAmount, currency)}
                    </span>
                  </div>
                  <span className="tabular-nums text-sm font-bold" style={{ color: accentColor }}>
                    {goal.percentage}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${goal.percentage}%`, backgroundColor: accentColor }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Target: {formatDate(goal.targetDate)} ({goal.daysRemaining} days left)
                  </span>
                  <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                    {goal.remaining > 0
                      ? `${formatCurrency(goal.remaining, currency)} to go`
                      : 'Goal reached!'}
                  </span>
                </div>

                {/* Footer actions */}
                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : goal._id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  >
                    {goal.contributions.length} contributions
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>

                  <Button
                    size="sm"
                    onClick={() => setContributingGoal(goal)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Contribution
                  </Button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                    {goal.contributions.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No contributions recorded yet.
                      </p>
                    ) : (
                      goal.contributions.slice(0, 6).map((c) => (
                        <div key={c._id} className="flex items-center justify-between text-xs">
                          <div>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {c.note || 'Contribution'}
                            </span>
                            <span className="ml-2 text-slate-400">{formatDate(c.date)}</span>
                          </div>
                          <span className="tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                            +{formatCurrency(c.amount, currency)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <SavingsGoalModal
        isOpen={goalModalOpen}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        goal={editingGoal}
        onSaved={loadGoals}
      />

      <ContributionModal
        isOpen={Boolean(contributingGoal)}
        onClose={() => setContributingGoal(null)}
        goal={contributingGoal}
        currency={currency}
        onSaved={loadGoals}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingGoal)}
        onClose={() => setDeletingGoal(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete savings goal?"
        description={`This will remove "${deletingGoal?.name}" and its contribution history permanently.`}
      />
    </div>
  );
}
