import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { EXPENSE_CATEGORIES } from '../../utils/categories';

const BUDGET_CATEGORIES = ['Overall', ...EXPENSE_CATEGORIES];

export function BudgetModal({ isOpen, onClose, budget = null, month, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(budget);

  const [category, setCategory] = useState('Food');
  const [limitAmount, setLimitAmount] = useState('');
  const [alertThreshold, setAlertThreshold] = useState('80');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (budget) {
      setCategory(budget.category);
      setLimitAmount(String(budget.limitAmount));
      setAlertThreshold(String(budget.alertThreshold ?? 80));
      setNotes(budget.notes || '');
    } else {
      setCategory('Food');
      setLimitAmount('');
      setAlertThreshold('80');
      setNotes('');
    }
  }, [isOpen, budget]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const limit = Number(limitAmount);
    if (!limit || limit < 1) {
      setError('Budget limit must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        category,
        month: budget?.month || month,
        limitAmount: limit,
        alertThreshold: Number(alertThreshold) || 80,
        notes: notes.trim(),
      };
      if (isEditing) {
        await api.put(`/budgets/${budget._id}`, payload);
        toast.success('Budget updated successfully.');
      } else {
        await api.post('/budgets', payload);
        toast.success('Monthly budget created.');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Monthly Budget' : 'Create Monthly Budget'}
      subtitle={`Set a spending limit for ${budget?.month || month}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={BUDGET_CATEGORIES}
          disabled={isEditing}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Monthly Limit"
            type="number"
            step="1"
            min="1"
            placeholder="500"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            required
          />
          <Input
            label="Alert Threshold (%)"
            type="number"
            min="10"
            max="100"
            value={alertThreshold}
            onChange={(e) => setAlertThreshold(e.target.value)}
            hint="Warn when spending hits this %"
            required
          />
        </div>

        <Input
          label="Notes (optional)"
          placeholder="e.g. Dining out and groceries combined"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={200}
        />

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-500/10 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Budget'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
