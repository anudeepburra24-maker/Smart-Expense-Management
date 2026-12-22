import { SavingsGoal } from '../models/SavingsGoal.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function decorateGoal(goalDoc) {
  const g = goalDoc.toJSON ? goalDoc.toJSON() : goalDoc;
  const percentage = Math.min(100, Number(((g.currentAmount / g.targetAmount) * 100).toFixed(1)));
  const remaining = Math.max(0, Number((g.targetAmount - g.currentAmount).toFixed(2)));
  const msLeft = new Date(g.targetDate).getTime() - Date.now();
  const daysRemaining = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
  const isCompleted = g.currentAmount >= g.targetAmount;

  return {
    ...g,
    percentage,
    remaining,
    daysRemaining,
    isCompleted,
    contributions: [...(g.contributions || [])].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    ),
  };
}

export const getSavingsGoals = asyncHandler(async (req, res) => {
  const goals = await SavingsGoal.find({ userId: req.user._id }).sort({ targetDate: 1 });
  const decorated = goals.map(decorateGoal);

  const totalTarget = Number(decorated.reduce((sum, g) => sum + g.targetAmount, 0).toFixed(2));
  const totalSaved = Number(decorated.reduce((sum, g) => sum + g.currentAmount, 0).toFixed(2));
  const overallProgress = totalTarget > 0 ? Number(((totalSaved / totalTarget) * 100).toFixed(1)) : 0;

  res.json({
    goals: decorated,
    summary: {
      totalGoals: decorated.length,
      completedGoals: decorated.filter((g) => g.isCompleted).length,
      totalTarget,
      totalSaved,
      overallProgress: Math.min(100, overallProgress),
    },
  });
});

export const createSavingsGoal = asyncHandler(async (req, res) => {
  const payload = {
    ...req.body,
    userId: req.user._id,
  };

  if (payload.currentAmount > 0) {
    payload.contributions = [
      {
        amount: payload.currentAmount,
        date: new Date(),
        note: 'Initial deposit',
      },
    ];
  }

  const goal = await SavingsGoal.create(payload);
  res.status(201).json({ message: 'Savings goal created successfully.', goal: decorateGoal(goal) });
});

export const updateSavingsGoal = asyncHandler(async (req, res) => {
  const goal = await SavingsGoal.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!goal) {
    return res.status(404).json({ message: 'Savings goal not found.' });
  }

  res.json({ message: 'Savings goal updated successfully.', goal: decorateGoal(goal) });
});

export const addContribution = asyncHandler(async (req, res) => {
  const { amount, date, note } = req.body;
  const goal = await SavingsGoal.findOne({ _id: req.params.id, userId: req.user._id });

  if (!goal) {
    return res.status(404).json({ message: 'Savings goal not found.' });
  }

  goal.currentAmount = Number((goal.currentAmount + amount).toFixed(2));
  goal.contributions.push({
    amount,
    date: date || new Date(),
    note: note || 'Contribution',
  });

  await goal.save();
  res.status(201).json({
    message: 'Contribution added successfully.',
    goal: decorateGoal(goal),
  });
});

export const deleteSavingsGoal = asyncHandler(async (req, res) => {
  const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!goal) {
    return res.status(404).json({ message: 'Savings goal not found.' });
  }
  res.json({ message: 'Savings goal deleted successfully.', id: goal._id });
});
