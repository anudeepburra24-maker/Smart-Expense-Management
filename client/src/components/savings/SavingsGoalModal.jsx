import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import { Input, Textarea } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { api } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { toInputDate } from '../../utils/format';

const GOAL_CATEGORIES = ['Safety Net', 'Travel', 'Tech', 'Property', 'Education', 'Vehicle', 'General'];
const GOAL_COLORS = ['#7C3AED', '#2563EB', '#6366F1', '#0D9488', '#0EA5E9', '#EC4899'];

export function SavingsGoalModal({ isOpen, onClose, goal = null, onSaved }) {
  const toast = useToast();
  const isEditing = Boolean(goal);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Safety Net');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState('#7C3AED');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (goal) {
      setName(goal.name);
      setCategory(goal.category || 'General');
      setTargetAmount(String(goal.targetAmount));
      setCurrentAmount(String(goal.currentAmount));
      setTargetDate(toInputDate(goal.targetDate));
      setColor(goal.color || '#7C3AED');
      setDescription(goal.description || '');
    } else {
      const sixMonthsOut = new Date();
      sixMonthsOut.setMonth(sixMonthsOut.getMonth() + 6);
      setName('');
      setCategory('Safety Net');
      setTargetAmount('');
      setCurrentAmount('0');
      setTargetDate(toInputDate(sixMonthsOut));
      setColor('#7C3AED');
      setDescription('');
    }
  }, [isOpen, goal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const target = Number(targetAmount);
    if (!target || target < 1) {
      setError('Target amount must be greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        category,
        targetAmount: target,
        currentAmount: Number(currentAmount) || 0,
        targetDate,
        color,
        description: description.trim(),
      };
      if (isEditing) {
        await api.put(`/savings/${goal._id}`, payload);
        toast.success('Savings goal updated.');
      } else {
        await api.post('/savings', payload);
        toast.success('Savings goal created.');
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
      title={isEditing ? 'Edit Savings Goal' : 'Create Savings Goal'}
      subtitle="Stay motivated by tracking your progress toward a milestone."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Goal Name"
          placeholder="e.g. Emergency Fund, Europe Trip"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={GOAL_CATEGORIES}
          />
          <Input
            label="Target Date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Target Amount"
            type="number"
            step="0.01"
            min="1"
            placeholder="10000"
            value={targetAmount}
            onChange={(e) => setTargetAmount(e.target.value)}
            required
          />
          <Input
            label={isEditing ? 'Current Saved Amount' : 'Initial Deposit'}
            type="number"
            step="0.01"
            min="0"
            placeholder="0"
            value={currentAmount}
            onChange={(e) => setCurrentAmount(e.target.value)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Accent Color
          </label>
          <div className="flex items-center gap-2.5">
            {GOAL_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setColor(hex)}
                className={`h-7 w-7 rounded-full transition-transform ${
                  color === hex ? 'scale-110 ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-slate-900' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Select color ${hex}`}
              />
            ))}
          </div>
        </div>

        <Textarea
          label="Description (optional)"
          rows={2}
          placeholder="Why does this goal matter to you?"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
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
            {isEditing ? 'Save Changes' : 'Create Goal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
