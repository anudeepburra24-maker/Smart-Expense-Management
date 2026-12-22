import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowDownLeft,
  Wallet,
  Calendar,
  TrendingUp,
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
import { INCOME_CATEGORIES, getCategoryMeta } from '../utils/categories';

export function IncomePage() {
  const { user } = useAuth();
  const toast = useToast();
  const { refreshTick, triggerRefresh } = useOutletContext() || {};
  const currency = user?.currency || 'INR';

  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ filteredIncome: 0, totalIncome: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadIncome = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/transactions', {
        params: {
          type: 'income',
          category: category !== 'All' ? category : undefined,
          search: search.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          limit: 100,
        },
      });
      setTransactions(data.transactions);
      setSummary(data.summary);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [category, search, startDate, endDate, toast]);

  useEffect(() => {
    const t = setTimeout(loadIncome, 180);
    return () => clearTimeout(t);
  }, [loadIncome, refreshTick]);

  const categoryTotals = useMemo(() => {
    const map = {};
    for (const tx of transactions) {
      map[tx.category] = (map[tx.category] || 0) + Number(tx.amount);
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/transactions/${deleting._id}`);
      toast.success('Income record deleted.');
      setDeleting(null);
      loadIncome();
      triggerRefresh?.();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Income (Filtered)"
          value={formatCurrency(summary.filteredIncome, currency)}
          sublabel={`${transactions.length} records shown`}
          icon={ArrowDownLeft}
          accent="emerald"
        />
        <StatCard
          label="All-Time Income"
          value={formatCurrency(summary.totalIncome, currency)}
          sublabel="Combined across all sources"
          icon={TrendingUp}
          accent="brand"
        />
        <StatCard
          label="Current Account Balance"
          value={formatCurrency(summary.balance, currency)}
          sublabel="Income minus total expenses"
          icon={Wallet}
          accent="blue"
        />
      </div>

      {/* Category chips */}
      {categoryTotals.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setCategory('All')}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              category === 'All'
                ? 'border-brand-600 bg-brand-600 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            All Sources
          </button>
          {categoryTotals.map(([cat, amt]) => (
            <button
              key={cat}
              onClick={() => setCategory(category === cat ? 'All' : cat)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                category === cat
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {cat} · <span className="tabular-nums font-semibold">{formatCurrency(amt, currency, { compact: true })}</span>
            </button>
          ))}
        </div>
      )}

      <Card>
        <CardHeader
          title="Income History"
          subtitle="Add, edit, or filter your income streams"
          action={
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Income
            </Button>
          }
        />

        {/* Filters */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input
            icon={Search}
            placeholder="Search description or source..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={['All', ...INCOME_CATEGORIES]}
          />
          <Input
            type="date"
            aria-label="Start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            type="date"
            aria-label="End date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ArrowDownLeft}
            title="No income records found"
            description="Record your salary, freelance payments, or dividends to start tracking earnings."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" /> Add Income
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="pb-3 pr-4">Source / Description</th>
                  <th className="pb-3 pr-4">Category</th>
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Method</th>
                  <th className="pb-3 pr-4 text-right">Amount</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {transactions.map((tx) => {
                  const meta = getCategoryMeta(tx.category);
                  const Icon = meta.icon;
                  return (
                    <tr
                      key={tx._id}
                      className="group transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/35"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.bg}`}>
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">
                              {tx.description || tx.category}
                            </p>
                            {tx.notes && (
                              <p className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                                {tx.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge tone="success">{tx.category}</Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-600 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatDate(tx.date)}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-slate-500 dark:text-slate-400">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3.5 pr-4 text-right tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(tx.amount, currency, { showSign: true })}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditing(tx);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-slate-800 dark:hover:text-brand-400"
                            title="Edit income"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleting(tx)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                            title="Delete income"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
        defaultType="income"
        lockType
        onSaved={() => {
          loadIncome();
          triggerRefresh?.();
        }}
      />

      <ConfirmDialog
        isOpen={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
        title="Delete income entry?"
        description={`This will permanently remove "${deleting?.description || deleting?.category}" and recalculate your account balance.`}
      />
    </div>
  );
}
