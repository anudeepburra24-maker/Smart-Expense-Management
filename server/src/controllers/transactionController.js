import { Transaction } from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getTransactions = asyncHandler(async (req, res) => {
  const {
    type,
    category,
    search,
    startDate,
    endDate,
    paymentMethod,
    sort = 'date_desc',
    page = 1,
    limit = 50,
  } = req.query;

  const filter = { userId: req.user._id };

  if (type === 'income' || type === 'expense') {
    filter.type = type;
  }

  if (category && category !== 'All') {
    filter.category = category;
  }

  if (paymentMethod && paymentMethod !== 'All') {
    filter.paymentMethod = paymentMethod;
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const start = new Date(startDate);
      if (!Number.isNaN(start.getTime())) {
        start.setHours(0, 0, 0, 0);
        filter.date.$gte = start;
      }
    }
    if (endDate) {
      const end = new Date(endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.date.$lte = end;
      }
    }
  }

  if (search && search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ description: rx }, { category: rx }, { notes: rx }, { paymentMethod: rx }];
  }

  const sortMap = {
    date_desc: { date: -1, createdAt: -1 },
    date_asc: { date: 1, createdAt: 1 },
    amount_desc: { amount: -1, date: -1 },
    amount_asc: { amount: 1, date: -1 },
  };
  const sortOrder = sortMap[sort] || sortMap.date_desc;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [transactions, total, aggSummary, overallBalanceAgg] = await Promise.all([
    Transaction.find(filter).sort(sortOrder).skip(skip).limit(limitNum),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
  ]);

  const filteredIncome = aggSummary.find((a) => a._id === 'income')?.total || 0;
  const filteredExpenses = aggSummary.find((a) => a._id === 'expense')?.total || 0;

  const allIncome = overallBalanceAgg.find((a) => a._id === 'income')?.total || 0;
  const allExpenses = overallBalanceAgg.find((a) => a._id === 'expense')?.total || 0;

  res.json({
    transactions,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum) || 1,
    },
    summary: {
      filteredIncome: Number(filteredIncome.toFixed(2)),
      filteredExpenses: Number(filteredExpenses.toFixed(2)),
      filteredNet: Number((filteredIncome - filteredExpenses).toFixed(2)),
      totalIncome: Number(allIncome.toFixed(2)),
      totalExpenses: Number(allExpenses.toFixed(2)),
      balance: Number((allIncome - allExpenses).toFixed(2)),
    },
  });
});

export const getTransactionById = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found.' });
  }
  res.json({ transaction });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.create({
    ...req.body,
    userId: req.user._id,
  });

  res.status(201).json({ message: 'Transaction added successfully.', transaction });
});

export const updateTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found.' });
  }

  res.json({ message: 'Transaction updated successfully.', transaction });
});

export const deleteTransaction = asyncHandler(async (req, res) => {
  const transaction = await Transaction.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!transaction) {
    return res.status(404).json({ message: 'Transaction not found.' });
  }

  res.json({ message: 'Transaction deleted successfully.', id: transaction._id });
});
