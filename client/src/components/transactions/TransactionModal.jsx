import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS } from '../../utils/categories';
import { toInputDate } from '../../utils/format';

export function TransactionModal({
  isOpen,
  onClose,
  transaction = null,
  defaultType = 'expense',
  lockType = false,
  onSaved,
}) {
  const toast = useToast();
  const isEditing = Boolean(transaction);

  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(defaultType === 'income' ? 'Salary' : 'Food');
  const [date, setDate] = useState(toInputDate());
  const [description, setDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Bank Transfer');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (transaction) {
      setType(transaction.type);
      setAmount(String(transaction.amount));
      setCategory(transaction.category);
      setDate(toInputDate(transaction.date));
      setDescription(transaction.description || '');
      setPaymentMethod(transaction.paymentMethod || 'Bank Transfer');
      setNotes(transaction.notes || '');
    } else {
      const nextType = defaultType;
      setType(nextType);
      setAmount('');
      setCategory(nextType === 'income' ? 'Salary' : 'Food');
      setDate(toInputDate());
      setDescription('');
      setPaymentMethod(nextType === 'income' ? 'Bank Transfer' : 'Credit Card');
      setNotes('');
    }
  }, [isOpen, transaction, defaultType]);

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType) => {
    setType(nextType);
    const list = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.includes(category)) setCategory(list[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError('Please enter a valid amount greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount: numericAmount,
        category,
        date,
        description: description.trim(),
        paymentMethod,
        notes: notes.trim(),
      };

      if (isEditing) {
        await api.put(`/transactions/${transaction._id}`, payload);
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} updated successfully.`);
      } else {
        await api.post('/transactions', payload);
        toast.success(`${type === 'income' ? 'Income' : 'Expense'} added successfully.`);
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
      title={isEditing ? `Edit ${type === 'income' ? 'Income' : 'Expense'}` : `Add ${lockType ? (defaultType === 'income' ? 'Income' : 'Expense') : 'Transaction'}`}
      subtitle="All account balances and analytics update automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!lockType && !isEditing && (
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                type === 'income'
                  ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
              }`}
            >
              Income
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={categories}
          />
          <Select
            label="Payment Method"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            options={PAYMENT_METHODS}
          />
        </div>

        <Input
          label="Description"
          type="text"
          placeholder={type === 'income' ? 'e.g. Monthly salary, freelance project' : 'e.g. Grocery shopping, flight ticket'}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
        />

        <Textarea
          label="Notes (optional)"
          rows={2}
          placeholder="Add any extra details or receipt reference..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={400}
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
            {isEditing ? 'Save Changes' : `Add ${type === 'income' ? 'Income' : 'Expense'}`}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
