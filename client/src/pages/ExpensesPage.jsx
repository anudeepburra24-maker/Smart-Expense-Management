import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowUpRight,
  Wallet,
  RotateCcw,
  ReceiptText,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Skeleton';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { formatCurrency, formatDate } from '../utils/format';
import { EXPENSE_CATEGORIES, getCategoryMeta } from '../utils/categories';

export function ExpensesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { refreshTick, triggerRefresh } = useOutletContext() || {};
  const currency = user?.currency || 'INR';

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ filteredExpenses: 0, totalExpenses: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadExpenses = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/transactions', {
        params: {
          type: 'expense',
          category: category !== 'All' ? category : undefined,
          search: search.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          sort,
          limit: 120,
        },
      });
      setTransactions(data.transactions);
      setSummary(data.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, search, startDate, endDate, sort, toast]);

  useEffect(() => {
    const t = setTimeout(loadExpenses, 180);
    return () => clearTimeout(t);
  }, [loadExpenses, refreshTick]);

  // Group date-wise for clean fintech ledger experience
  const groupedByDate = useMemo(() => {
    const groups = new Map();
    for (const tx of transactions) {
      const key = new Date(tx.date).toISOString().slice(0, 10);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(tx);
    }
    return Array.from(groups.entries());
  }, [transactions]);

  const hasFilters = Boolean(search || category !== 'All' || startDate || endDate);

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setStartDate('');
    setEndDate('');
    setSort('date_desc');
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/transactions/${deleting._id}`);
      toast.success('Expense deleted and balance updated.');
      setDeleting(null);
      loadExpenses();
      triggerRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Filtered Spending"
          value={formatCurrency(summary.filteredExpenses, currency)}
          sublabel={`${transactions.length} transactions shown`}
          icon={ArrowUpRight}
          accent="rose"
        />
        <StatCard
          label="All-Time Expenses"
          value={formatCurrency(summary.totalExpenses, currency)}
          sublabel="Total recorded spending"
          icon={ReceiptText}
          accent="amber"
        />
        <StatCard
          label="Remaining Balance"
          value={formatCurrency(summary.balance, currency)}
          sublabel="Auto-calculated net balance"
          icon={Wallet}
          accent="brand"
          trend={summary.balance >= 0 ? 'Healthy' : 'Negative'}
          trendTone={summary.balance >= 0 ? 'positive' : 'negative'}
        />
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...EXPENSE_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === cat
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Expense Transactions"
          subtitle="Date-wise spending history with instant search and filtering"
          action={
            <div className="flex items-center gap-2">
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                Add Expense
              </Button>
            </div>
          }
        />

        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            icon={Search}
            placeholder="Search food, bills, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: 'date_desc', label: 'Newest First' },
              { value: 'date_asc', label: 'Oldest First' },
              { value: 'amount_desc', label: 'Highest Amount' },
              { value: 'amount_asc', label: 'Lowest Amount' },
            ]}
          />
          <Input
            type="date"
            aria-label="From date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            type="date"
            aria-label="To date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? 'No matching expenses' : 'No expenses recorded yet'}
            description={
              hasFilters
                ? 'Try clearing or widening your search and date filters.'
                : 'Log your daily spending to unlock budgets and analytics.'
            }
            action={
              hasFilters ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Reset Filters
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                >
                  <Plus className="h-4 w-4" /> Add Expense
                </Button>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            {groupedByDate.map(([dateKey, items]) => {
              const dayTotal = items.reduce((s, i) => s + Number(i.amount), 0);
              return (
                <div key={dateKey}>
                  <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {formatDate(`${dateKey}T12:00:00`)}
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Day total: -{formatCurrency(dayTotal, currency)}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {items.map((tx) => {
                      const meta = getCategoryMeta(tx.category);
                      const Icon = meta.icon;
                      return (
                        <div
                          key={tx._id}
                          className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-slate-50/60 rounded-xl px-2 -mx-2 dark:hover:bg-slate-800/35"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.bg}`}>
                              <Icon className="h-[18px] w-[18px]" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                                {tx.description || tx.category}
                              </p>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <Badge tone="neutral" className="text-[11px]">{tx.category}</Badge>
                                <span className="hidden sm:inline">{tx.paymentMethod}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-3">
                            <span className="tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100">
                              -{formatCurrency(tx.amount, currency)}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <button
                                onClick={() => {
                                  setEditing(tx);
                                  setModalOpen(true);
                                }}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800 dark:hover:text-brand-400"
                                title="Edit expense"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setDeleting(tx)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                                title="Delete expense"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        transaction={editing}
        defaultType="expense"
        lockType
        onSaved={() => {
          loadExpenses();
          triggerRefresh?.();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete expense?"
        description={`This will permanently delete "${deleting?.description || deleting?.category}" and recalculate your balance and budgets.`}
      />
    </div>
  );
}
