import { Transaction } from '../models/Transaction.js';
import { SavingsGoal } from '../models/SavingsGoal.js';
import { computeBudgetsWithUsage, monthBounds } from './budgetController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(date) {
  return date.toLocaleString('en-US', { month: 'short' });
}

export const getDashboardOverview = asyncHandler(async (req, res) => {
  const now = new Date();
  const currentMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month || '')
    ? req.query.month
    : monthKey(now);

  const { start: monthStart, end: monthEnd } = monthBounds(currentMonth);
  const sixMonthsStart = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);

  const [
    allTotalsAgg,
    monthlyTotalsAgg,
    sixMonthAgg,
    categoryAgg,
    recentTransactions,
    budgetData,
    savingsGoals,
  ] = await Promise.all([
    Transaction.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          date: { $gte: sixMonthsStart, $lte: now },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$date' },
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
    ]),
    Transaction.aggregate([
      {
        $match: {
          userId: req.user._id,
          type: 'expense',
          date: { $gte: monthStart, $lte: monthEnd },
        },
      },
      { $group: { _id: '$category', value: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { value: -1 } },
    ]),
    Transaction.find({ userId: req.user._id }).sort({ date: -1, createdAt: -1 }).limit(8),
    computeBudgetsWithUsage(req.user._id, currentMonth),
    SavingsGoal.find({ userId: req.user._id }).sort({ targetDate: 1 }).limit(4),
  ]);

  const totalIncome = Number((allTotalsAgg.find((r) => r._id === 'income')?.total || 0).toFixed(2));
  const totalExpenses = Number((allTotalsAgg.find((r) => r._id === 'expense')?.total || 0).toFixed(2));
  const totalBalance = Number((totalIncome - totalExpenses).toFixed(2));

  const monthlyIncome = Number((monthlyTotalsAgg.find((r) => r._id === 'income')?.total || 0).toFixed(2));
  const monthlyExpenses = Number((monthlyTotalsAgg.find((r) => r._id === 'expense')?.total || 0).toFixed(2));
  const monthlySavings = Number((monthlyIncome - monthlyExpenses).toFixed(2));
  const savingsRate = monthlyIncome > 0 ? Number(((monthlySavings / monthlyIncome) * 100).toFixed(1)) : 0;

  // Build 6-month continuous chart series
  const chartSeries = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const inc = sixMonthAgg.find((r) => r._id.year === y && r._id.month === m && r._id.type === 'income')?.total || 0;
    const exp = sixMonthAgg.find((r) => r._id.year === y && r._id.month === m && r._id.type === 'expense')?.total || 0;
    chartSeries.push({
      month: monthLabel(d),
      key: `${y}-${String(m).padStart(2, '0')}`,
      income: Number(inc.toFixed(2)),
      expenses: Number(exp.toFixed(2)),
      savings: Number((inc - exp).toFixed(2)),
    });
  }

  const categoryBreakdown = categoryAgg.map((row) => ({
    name: row._id,
    value: Number(row.value.toFixed(2)),
    count: row.count,
    percentage: monthlyExpenses > 0 ? Number(((row.value / monthlyExpenses) * 100).toFixed(1)) : 0,
  }));

  const decoratedGoals = savingsGoals.map((g) => ({
    ...g.toJSON(),
    percentage: Math.min(100, Number(((g.currentAmount / g.targetAmount) * 100).toFixed(1))),
  }));

  const totalSavedInGoals = Number(decoratedGoals.reduce((sum, g) => sum + g.currentAmount, 0).toFixed(2));

  res.json({
    month: currentMonth,
    metrics: {
      totalBalance,
      totalIncome,
      totalExpenses,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      savingsRate,
      totalSavedInGoals,
    },
    incomeVsExpenses: chartSeries,
    categoryBreakdown,
    recentTransactions,
    budgets: budgetData.budgets.slice(0, 5),
    budgetAlerts: budgetData.budgets.filter((b) => b.status === 'warning' || b.status === 'exceeded'),
    savingsGoals: decoratedGoals,
  });
});
