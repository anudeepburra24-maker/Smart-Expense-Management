import { Budget } from '../models/Budget.js';
import { Transaction } from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function monthBounds(monthKey) {
  const [year, month] = monthKey.split('-').map(Number);
  const start = new Date(year, month - 1, 1, 0, 0, 0, 0);
  const end = new Date(year, month, 0, 23, 59, 59, 999);
  return { start, end };
}

export async function computeBudgetsWithUsage(userId, monthKey) {
  const { start, end } = monthBounds(monthKey);

  const [budgets, spendingAgg] = await Promise.all([
    Budget.find({ userId, month: monthKey }).sort({ category: 1 }),
    Transaction.aggregate([
      {
        $match: {
          userId,
          type: 'expense',
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const spentByCategory = {};
  let totalSpent = 0;
  for (const row of spendingAgg) {
    spentByCategory[row._id] = Number(row.spent.toFixed(2));
    totalSpent += row.spent;
  }
  totalSpent = Number(totalSpent.toFixed(2));

  const enriched = budgets.map((b) => {
    const spent = b.category === 'Overall' ? totalSpent : spentByCategory[b.category] || 0;
    const remaining = Number((b.limitAmount - spent).toFixed(2));
    const percentage = Number(((spent / b.limitAmount) * 100).toFixed(1));
    let status = 'on_track';
    if (percentage >= 100) status = 'exceeded';
    else if (percentage >= b.alertThreshold) status = 'warning';

    return {
      ...b.toJSON(),
      spent,
      remaining,
      percentage,
      status,
    };
  });

  // Sort Overall first, then highest usage %
  enriched.sort((a, b) => {
    if (a.category === 'Overall') return -1;
    if (b.category === 'Overall') return 1;
    return b.percentage - a.percentage;
  });

  const overallBudget = enriched.find((b) => b.category === 'Overall');
  const categoryBudgets = enriched.filter((b) => b.category !== 'Overall');
  const totalBudgeted = overallBudget
    ? overallBudget.limitAmount
    : Number(categoryBudgets.reduce((acc, b) => acc + b.limitAmount, 0).toFixed(2));

  return {
    month: monthKey,
    budgets: enriched,
    summary: {
      totalBudgeted,
      totalSpent,
      remaining: Number((totalBudgeted - totalSpent).toFixed(2)),
      warningCount: enriched.filter((b) => b.status === 'warning').length,
      exceededCount: enriched.filter((b) => b.status === 'exceeded').length,
      spentByCategory,
    },
  };
}

export const getBudgets = asyncHandler(async (req, res) => {
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month || '')
    ? req.query.month
    : getCurrentMonthKey();

  const data = await computeBudgetsWithUsage(req.user._id, month);
  res.json(data);
});

export const createBudget = asyncHandler(async (req, res) => {
  const { category, month, limitAmount, alertThreshold, notes } = req.body;

  const existing = await Budget.findOne({ userId: req.user._id, category, month });
  if (existing) {
    return res.status(409).json({
      message: `A budget for "${category}" already exists in ${month}. Edit it instead.`,
    });
  }

  const budget = await Budget.create({
    userId: req.user._id,
    category,
    month,
    limitAmount,
    alertThreshold,
    notes,
  });

  res.status(201).json({ message: 'Budget created successfully.', budget });
});

export const updateBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!budget) {
    return res.status(404).json({ message: 'Budget not found.' });
  }

  res.json({ message: 'Budget updated successfully.', budget });
});

export const deleteBudget = asyncHandler(async (req, res) => {
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!budget) {
    return res.status(404).json({ message: 'Budget not found.' });
  }
  res.json({ message: 'Budget deleted successfully.', id: budget._id });
});
