import { User } from '../models/User.js';
import { Transaction } from '../models/Transaction.js';
import { Budget } from '../models/Budget.js';
import { SavingsGoal } from '../models/SavingsGoal.js';

export const DEMO_EMAIL = 'demo@fintrack.app';
export const DEMO_PASSWORD = 'Password123';

function monthStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function daysAgo(n, baseDate = new Date()) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - n);
  d.setHours(12, 0, 0, 0);
  return d;
}

function monthDay(monthsBack, day) {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsBack, 1, 12, 0, 0, 0);
  const maxDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, Math.min(maxDay, monthsBack === 0 ? Math.max(1, now.getDate() - 1) : maxDay)));
  if (monthsBack === 0 && d > now) return daysAgo(1, now);
  return d;
}

export async function seedSampleDataForUser(userId) {
  const now = new Date();
  const currentMonth = monthStr(now);

  const existingTxCount = await Transaction.countDocuments({ userId });
  if (existingTxCount > 0) return { seeded: false };

  const transactions = [];

  // Build 6 months of realistic income & expense records
  for (let m = 5; m >= 0; m--) {
    const isCurrent = m === 0;
    const salaryBase = 85000 + (5 - m) * 2000;
    transactions.push({
      userId,
      type: 'income',
      amount: salaryBase,
      category: 'Salary',
      date: monthDay(m, 1),
      description: 'Monthly salary — Northstar Labs',
      paymentMethod: 'Bank Transfer',
      notes: 'Direct deposit payroll',
    });

    if (m % 2 === 0 || m === 1) {
      transactions.push({
        userId,
        type: 'income',
        amount: 12000 + ((m * 1500) % 9000),
        category: 'Freelance',
        date: monthDay(m, isCurrent ? Math.min(14, now.getDate()) : 16),
        description: m === 0 ? 'UI design consulting sprint' : 'Frontend architecture review',
        paymentMethod: 'UPI / Wallet',
      });
    }

    if (m === 0 || m === 3) {
      transactions.push({
        userId,
        type: 'income',
        amount: m === 0 ? 6500 : 4800,
        category: 'Investments',
        date: monthDay(m, isCurrent ? Math.min(10, now.getDate()) : 11),
        description: 'Quarterly index ETF dividend',
        paymentMethod: 'Bank Transfer',
      });
    }

    // Core monthly expenses
    transactions.push(
      {
        userId,
        type: 'expense',
        amount: 22000,
        category: 'Housing',
        date: monthDay(m, 2),
        description: 'Apartment rent payment',
        paymentMethod: 'Bank Transfer',
      },
      {
        userId,
        type: 'expense',
        amount: 3200 + ((m * 350) % 950),
        category: 'Bills',
        date: monthDay(m, 5),
        description: 'Electricity, water & fiber internet',
        paymentMethod: 'UPI / Wallet',
      },
      {
        userId,
        type: 'expense',
        amount: 5400 + ((m * 450) % 1800),
        category: 'Food',
        date: monthDay(m, 7),
        description: 'Monthly groceries & fresh produce',
        paymentMethod: 'Credit Card',
      },
      {
        userId,
        type: 'expense',
        amount: 2400 + ((m * 280) % 1100),
        category: 'Transport',
        date: monthDay(m, 9),
        description: 'Metro pass & fuel refill',
        paymentMethod: 'UPI / Wallet',
      },
      {
        userId,
        type: 'expense',
        amount: 3800 + ((m * 750) % 3200),
        category: 'Shopping',
        date: monthDay(m, 12),
        description: m === 0 ? 'Winter jacket & desk accessories' : 'Home & apparel shopping',
        paymentMethod: 'Credit Card',
      },
      {
        userId,
        type: 'expense',
        amount: 1650 + ((m * 320) % 950),
        category: 'Entertainment',
        date: monthDay(m, 15),
        description: 'Streaming subscriptions & concert tickets',
        paymentMethod: 'Credit Card',
      },
      {
        userId,
        type: 'expense',
        amount: 2200 + ((m * 410) % 1500),
        category: 'Education',
        date: monthDay(m, 18),
        description: m === 0 ? 'System design course renewal' : 'Technical books & workshops',
        paymentMethod: 'Credit Card',
      },
      {
        userId,
        type: 'expense',
        amount: m === 2 ? 12500 : 2800 + ((m * 420) % 1600),
        category: 'Travel',
        date: monthDay(m, 21),
        description: m === 2 ? 'Weekend flight & hotel booking' : 'Cab rides & weekend getaway',
        paymentMethod: 'Credit Card',
      },
      {
        userId,
        type: 'expense',
        amount: 2150 + ((m * 210) % 950),
        category: 'Food',
        date: monthDay(m, 24),
        description: 'Dining out with friends',
        paymentMethod: 'UPI / Wallet',
      }
    );
  }

  // Extra recent expenses so weekly analytics and recent transactions look rich
  transactions.push(
    {
      userId,
      type: 'expense',
      amount: 850,
      category: 'Food',
      date: daysAgo(1, now),
      description: 'Cafe coffee & lunch bowl',
      paymentMethod: 'UPI / Wallet',
    },
    {
      userId,
      type: 'expense',
      amount: 1850,
      category: 'Health',
      date: daysAgo(3, now),
      description: 'Gym membership & pharmacy',
      paymentMethod: 'Credit Card',
    },
    {
      userId,
      type: 'expense',
      amount: 4299,
      category: 'Shopping',
      date: daysAgo(4, now),
      description: 'Wireless earbuds',
      paymentMethod: 'Credit Card',
    },
    {
      userId,
      type: 'income',
      amount: 5000,
      category: 'Bonus',
      date: daysAgo(5, now),
      description: 'Referral bonus payout',
      paymentMethod: 'Bank Transfer',
    }
  );

  // Clamp any future-shifted dates in current month safely to <= now
  for (const tx of transactions) {
    if (tx.date > now) tx.date = daysAgo(2, now);
  }

  await Transaction.insertMany(transactions);

  // Budgets for current month (one intentionally near limit, one over/warning so alerts shine!)
  const budgets = [
    { userId, category: 'Overall', month: currentMonth, limitAmount: 62000, alertThreshold: 80, notes: 'Total monthly spending cap' },
    { userId, category: 'Food', month: currentMonth, limitAmount: 8500, alertThreshold: 80, notes: 'Groceries and dining combined' },
    { userId, category: 'Shopping', month: currentMonth, limitAmount: 7500, alertThreshold: 80, notes: 'Personal & household shopping' },
    { userId, category: 'Travel', month: currentMonth, limitAmount: 6000, alertThreshold: 80, notes: 'Short trips and commutes' },
    { userId, category: 'Entertainment', month: currentMonth, limitAmount: 3000, alertThreshold: 80, notes: 'Streaming, movies & events' },
    { userId, category: 'Education', month: currentMonth, limitAmount: 4000, alertThreshold: 80, notes: 'Courses and books' },
    { userId, category: 'Bills', month: currentMonth, limitAmount: 5000, alertThreshold: 85, notes: 'Utilities and internet' },
  ];

  await Budget.insertMany(budgets);

  const nextYear = new Date(now.getFullYear() + 1, now.getMonth(), 15);
  const sixMonths = new Date(now.getFullYear(), now.getMonth() + 6, 20);
  const fourMonths = new Date(now.getFullYear(), now.getMonth() + 4, 10);
  const eighteenMonths = new Date(now.getFullYear() + 1, now.getMonth() + 6, 1);

  const savingsGoals = [
    {
      userId,
      name: 'Emergency Fund',
      category: 'Safety Net',
      targetAmount: 300000,
      currentAmount: 225000,
      targetDate: sixMonths,
      color: '#7C3AED',
      description: '6 months of essential living expenses in high-yield savings.',
      contributions: [
        { amount: 90000, date: daysAgo(90, now), note: 'Initial deposit transfer' },
        { amount: 70000, date: daysAgo(60, now), note: 'Annual bonus allocation' },
        { amount: 35000, date: daysAgo(30, now), note: 'Monthly auto-save' },
        { amount: 30000, date: daysAgo(5, now), note: 'Monthly auto-save' },
      ],
    },
    {
      userId,
      name: 'Goa & Kerala Trip',
      category: 'Travel',
      targetAmount: 85000,
      currentAmount: 52000,
      targetDate: nextYear,
      color: '#2563EB',
      description: 'Flights, resorts, and food budget for a 10-day coastal trip.',
      contributions: [
        { amount: 22000, date: daysAgo(75, now), note: 'Opening trip fund' },
        { amount: 18000, date: daysAgo(40, now), note: 'Freelance sprint payout' },
        { amount: 12000, date: daysAgo(10, now), note: 'Monthly transfer' },
      ],
    },
    {
      userId,
      name: 'MacBook Pro Upgrade',
      category: 'Tech',
      targetAmount: 195000,
      currentAmount: 162000,
      targetDate: fourMonths,
      color: '#0D9488',
      description: 'M-series laptop upgrade for software engineering work.',
      contributions: [
        { amount: 85000, date: daysAgo(55, now), note: 'Sold previous laptop' },
        { amount: 77000, date: daysAgo(20, now), note: 'Consulting bonus' },
      ],
    },
    {
      userId,
      name: 'Home Down Payment',
      category: 'Property',
      targetAmount: 1500000,
      currentAmount: 540000,
      targetDate: eighteenMonths,
      color: '#6366F1',
      description: 'Long-term savings toward a starter home down payment.',
      contributions: [
        { amount: 350000, date: daysAgo(120, now), note: 'FD maturity rollover' },
        { amount: 110000, date: daysAgo(50, now), note: 'Tax refund' },
        { amount: 80000, date: daysAgo(14, now), note: 'Monthly savings goal' },
      ],
    },
  ];

  await SavingsGoal.insertMany(savingsGoals);
  return { seeded: true, transactions: transactions.length, budgets: budgets.length, savingsGoals: savingsGoals.length };
}

export async function ensureDemoUser() {
  let demo = await User.findOne({ email: DEMO_EMAIL });
  if (!demo) {
    const passwordHash = await User.hashPassword(DEMO_PASSWORD);
    demo = await User.create({
      name: 'Alex Morgan',
      email: DEMO_EMAIL,
      passwordHash,
      phone: '+91 98765 43210',
      location: 'Bengaluru, India',
      bio: 'Product designer & indie developer tracking monthly cashflow and long-term savings.',
      currency: 'INR',
      theme: 'light',
      isDemo: true,
    });
  }
  await seedSampleDataForUser(demo._id);
  return demo;
}
