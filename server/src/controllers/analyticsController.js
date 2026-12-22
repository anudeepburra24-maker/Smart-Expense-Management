import PDFDocument from 'pdfkit';
import { Transaction } from '../models/Transaction.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatMoney } from '../utils/categories.js';

function getDateRange(period) {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const start = new Date(now);

  if (period === 'weekly') {
    start.setDate(now.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'yearly') {
    start.setMonth(now.getMonth() - 11, 1);
    start.setHours(0, 0, 0, 0);
  } else {
    // monthly (last 6 months comparison / current month details)
    start.setMonth(now.getMonth() - 5, 1);
    start.setHours(0, 0, 0, 0);
  }

  return { start, end };
}

function buildCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const getAnalytics = asyncHandler(async (req, res) => {
  const period = ['weekly', 'monthly', 'yearly'].includes(req.query.period)
    ? req.query.period
    : 'monthly';

  const { start, end } = getDateRange(period);

  const transactions = await Transaction.find({
    userId: req.user._id,
    date: { $gte: start, $lte: end },
  }).sort({ date: 1 });

  let totalIncome = 0;
  let totalExpenses = 0;
  const expenseByCategoryMap = new Map();
  const incomeByCategoryMap = new Map();
  const bucketMap = new Map();

  // Initialize continuous buckets
  if (period === 'weekly') {
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleString('en-US', { weekday: 'short', day: 'numeric' });
      bucketMap.set(key, { key, label, income: 0, expenses: 0, net: 0 });
    }
  } else {
    const count = period === 'yearly' ? 12 : 6;
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: period === 'yearly' ? '2-digit' : undefined });
      bucketMap.set(key, { key, label, income: 0, expenses: 0, net: 0 });
    }
  }

  for (const tx of transactions) {
    const amt = Number(tx.amount);
    const d = new Date(tx.date);
    const bucketKey =
      period === 'weekly'
        ? d.toISOString().slice(0, 10)
        : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    const bucket = bucketMap.get(bucketKey);
    if (tx.type === 'income') {
      totalIncome += amt;
      incomeByCategoryMap.set(tx.category, (incomeByCategoryMap.get(tx.category) || 0) + amt);
      if (bucket) bucket.income += amt;
    } else {
      totalExpenses += amt;
      expenseByCategoryMap.set(tx.category, (expenseByCategoryMap.get(tx.category) || 0) + amt);
      if (bucket) bucket.expenses += amt;
    }
  }

  const timeline = Array.from(bucketMap.values()).map((b) => ({
    ...b,
    income: Number(b.income.toFixed(2)),
    expenses: Number(b.expenses.toFixed(2)),
    net: Number((b.income - b.expenses).toFixed(2)),
  }));

  const expenseByCategory = Array.from(expenseByCategoryMap.entries())
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      percentage: totalExpenses > 0 ? Number(((value / totalExpenses) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const incomeByCategory = Array.from(incomeByCategoryMap.entries())
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      percentage: totalIncome > 0 ? Number(((value / totalIncome) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.value - a.value);

  const netSavings = Number((totalIncome - totalExpenses).toFixed(2));
  const savingsRate = totalIncome > 0 ? Number(((netSavings / totalIncome) * 100).toFixed(1)) : 0;
  const topExpenseCategory = expenseByCategory[0] || null;
  const avgDailyExpense =
    transactions.length > 0
      ? Number((totalExpenses / Math.max(1, (end - start) / (1000 * 60 * 60 * 24))).toFixed(2))
      : 0;

  res.json({
    period,
    range: { start, end },
    summary: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpenses: Number(totalExpenses.toFixed(2)),
      netSavings,
      savingsRate,
      transactionCount: transactions.length,
      avgDailyExpense,
      topExpenseCategory,
    },
    timeline,
    expenseByCategory,
    incomeByCategory,
  });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const period = ['weekly', 'monthly', 'yearly', 'all'].includes(req.query.period)
    ? req.query.period
    : 'all';

  const filter = { userId: req.user._id };
  if (period !== 'all') {
    const { start, end } = getDateRange(period);
    filter.date = { $gte: start, $lte: end };
  }

  const transactions = await Transaction.find(filter).sort({ date: -1 });

  const header = ['Date', 'Type', 'Category', 'Description', 'Payment Method', 'Amount', 'Currency', 'Notes'];
  const rows = transactions.map((t) => [
    new Date(t.date).toISOString().slice(0, 10),
    t.type,
    t.category,
    t.description || '',
    t.paymentMethod || '',
    Number(t.amount).toFixed(2),
    req.user.currency || 'INR',
    t.notes || '',
  ]);

  const csv = [header, ...rows].map((row) => row.map(buildCsvCell).join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="fintrack-report-${period}.csv"`);
  res.send(csv);
});

export const exportPdf = asyncHandler(async (req, res) => {
  const period = ['weekly', 'monthly', 'yearly', 'all'].includes(req.query.period)
    ? req.query.period
    : 'monthly';

  const filter = { userId: req.user._id };
  let rangeLabel = 'All Time';
  if (period !== 'all') {
    const { start, end } = getDateRange(period);
    filter.date = { $gte: start, $lte: end };
    rangeLabel = `${start.toLocaleDateString('en-US')} – ${end.toLocaleDateString('en-US')}`;
  }

  const transactions = await Transaction.find(filter).sort({ date: -1 }).limit(150);
  const currency = req.user.currency || 'INR';

  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpenses;

  const categoryTotals = new Map();
  for (const t of transactions) {
    if (t.type === 'expense') {
      categoryTotals.set(t.category, (categoryTotals.get(t.category) || 0) + Number(t.amount));
    }
  }
  const topCategories = Array.from(categoryTotals.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="fintrack-report-${period}.pdf"`);

  const doc = new PDFDocument({ margin: 48, size: 'A4' });
  doc.pipe(res);

  // Header brand bar
  doc.rect(0, 0, doc.page.width, 84).fill('#4C1D95');
  doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('FinTrack', 48, 24);
  doc.fillColor('#DDD6FE').fontSize(10).font('Helvetica').text('Personal Finance & Expense Report', 48, 50);
  doc.fillColor('#FFFFFF').fontSize(10).text(`Period: ${period.toUpperCase()} (${rangeLabel})`, 320, 30, { align: 'right', width: 227 });
  doc.fillColor('#DDD6FE').fontSize(9).text(`Prepared for: ${req.user.name} (${req.user.email})`, 320, 48, { align: 'right', width: 227 });

  doc.moveDown(3.5);
  const yStart = 110;

  // Summary cards row
  const cards = [
    { label: 'TOTAL INCOME', value: formatMoney(totalIncome, currency, { ascii: true }), color: '#059669' },
    { label: 'TOTAL EXPENSES', value: formatMoney(totalExpenses, currency, { ascii: true }), color: '#DC2626' },
    { label: 'NET SAVINGS', value: formatMoney(netSavings, currency, { ascii: true }), color: '#2563EB' },
  ];

  cards.forEach((card, idx) => {
    const x = 48 + idx * 170;
    doc.roundedRect(x, yStart, 158, 62, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
    doc.fillColor('#64748B').fontSize(8).font('Helvetica-Bold').text(card.label, x + 12, yStart + 14);
    doc.fillColor(card.color).fontSize(15).font('Helvetica-Bold').text(card.value, x + 12, yStart + 32, { width: 134 });
  });

  // Top categories
  let y = yStart + 86;
  doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text('Top Expense Categories', 48, y);
  y += 20;

  if (topCategories.length === 0) {
    doc.fillColor('#64748B').fontSize(10).font('Helvetica').text('No expenses recorded in this period.', 48, y);
    y += 18;
  } else {
    topCategories.forEach(([cat, amt]) => {
      const pct = totalExpenses > 0 ? ((amt / totalExpenses) * 100).toFixed(1) : '0.0';
      doc.fillColor('#334155').fontSize(10).font('Helvetica').text(cat, 48, y, { width: 160 });
      doc.fillColor('#0F172A').font('Helvetica-Bold').text(formatMoney(amt, currency, { ascii: true }), 220, y, { width: 110, align: 'right' });
      doc.fillColor('#64748B').font('Helvetica').text(`${pct}%`, 340, y, { width: 60, align: 'right' });

      // Progress bar
      doc.roundedRect(416, y + 3, 128, 7, 3).fill('#E2E8F0');
      const barWidth = Math.max(2, (128 * Math.min(100, Number(pct))) / 100);
      doc.roundedRect(416, y + 3, barWidth, 7, 3).fill('#7C3AED');
      y += 20;
    });
  }

  // Transactions table
  y += 18;
  doc.fillColor('#0F172A').fontSize(12).font('Helvetica-Bold').text(`Recent Transactions (${transactions.length})`, 48, y);
  y += 22;

  const drawTableHeader = (topY) => {
    doc.rect(48, topY, 499, 20).fill('#F1F5F9');
    doc.fillColor('#475569').fontSize(8).font('Helvetica-Bold');
    doc.text('DATE', 56, topY + 6, { width: 68 });
    doc.text('CATEGORY', 128, topY + 6, { width: 90 });
    doc.text('DESCRIPTION', 222, topY + 6, { width: 195 });
    doc.text('AMOUNT', 425, topY + 6, { width: 112, align: 'right' });
    return topY + 24;
  };

  y = drawTableHeader(y);

  for (const tx of transactions) {
    if (y > doc.page.height - 64) {
      doc.addPage();
      y = drawTableHeader(48);
    }
    const sign = tx.type === 'income' ? '+' : '-';
    doc.fillColor('#64748B').fontSize(8.5).font('Helvetica').text(new Date(tx.date).toISOString().slice(0, 10), 56, y, { width: 68 });
    doc.fillColor('#334155').text(tx.category, 128, y, { width: 90, ellipsis: true });
    doc.fillColor('#0F172A').text(tx.description || tx.category, 222, y, { width: 195, ellipsis: true });
    doc
      .fillColor(tx.type === 'income' ? '#059669' : '#DC2626')
      .font('Helvetica-Bold')
      .text(`${sign}${formatMoney(tx.amount, currency, { ascii: true })}`, 425, y, { width: 112, align: 'right' });
    doc.moveTo(48, y + 14).lineTo(547, y + 14).strokeColor('#F1F5F9').lineWidth(0.5).stroke();
    y += 18;
  }

  doc.end();
});
