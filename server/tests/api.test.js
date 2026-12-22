import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-fintrack-verification-key-2026';
process.env.ALLOW_DEV_RESET_PREVIEW = 'true';

import app from '../src/app.js';

let mongod;
let server;
let baseUrl;

async function apiFetch(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return { status: res.status, data: await res.json(), headers: res.headers };
  }
  const buf = await res.arrayBuffer();
  return { status: res.status, buffer: Buffer.from(buf), headers: res.headers };
}

before(async () => {
  mongod = await MongoMemoryServer.create({
    instance: {
      launchTimeout: 60000,
    },
  });
  await mongoose.connect(mongod.getUri('fintrack_test'));
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('FinTrack API End-to-End', () => {
  let userAToken;
  let userBToken;
  let incomeId;
  let expenseId;
  let budgetId;
  let goalId;

  const currentMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;

  it('health endpoint returns ok', async () => {
    const res = await apiFetch('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await apiFetch('/dashboard');
    assert.equal(res.status, 401);
  });

  it('registers two users, validates duplicates, and logs in', async () => {
    const regA = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Tester', email: 'alice@test.dev', password: 'Password123', currency: 'USD' },
    });
    assert.equal(regA.status, 201);
    assert.ok(regA.data.token);
    assert.equal(regA.data.user.passwordHash, undefined);
    userAToken = regA.data.token;

    const dup = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Alice Dup', email: 'alice@test.dev', password: 'Password123' },
    });
    assert.equal(dup.status, 409);

    const regB = await apiFetch('/auth/register', {
      method: 'POST',
      body: { name: 'Bob Tester', email: 'bob@test.dev', password: 'Password123' },
    });
    assert.equal(regB.status, 201);
    userBToken = regB.data.token;

    const loginRes = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: 'alice@test.dev', password: 'Password123' },
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.data.token);
  });

  it('supports forgot password and password reset flow', async () => {
    const forgot = await apiFetch('/auth/forgot-password', {
      method: 'POST',
      body: { email: 'bob@test.dev' },
    });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.data.devResetToken);

    const reset = await apiFetch('/auth/reset-password', {
      method: 'POST',
      body: { token: forgot.data.devResetToken, newPassword: 'NewPassword456' },
    });
    assert.equal(reset.status, 200);

    const loginNew = await apiFetch('/auth/login', {
      method: 'POST',
      body: { email: 'bob@test.dev', password: 'NewPassword456' },
    });
    assert.equal(loginNew.status, 200);
  });

  it('supports full transaction CRUD and enforces user isolation', async () => {
    const today = new Date().toISOString().slice(0, 10);

    const inc = await apiFetch('/transactions', {
      method: 'POST',
      token: userAToken,
      body: { type: 'income', amount: 5000, category: 'Salary', date: today, description: 'Payroll' },
    });
    assert.equal(inc.status, 201);
    incomeId = inc.data.transaction._id;

    const exp = await apiFetch('/transactions', {
      method: 'POST',
      token: userAToken,
      body: { type: 'expense', amount: 450, category: 'Food', date: today, description: 'Groceries' },
    });
    assert.equal(exp.status, 201);
    expenseId = exp.data.transaction._id;

    // User B must NOT be able to read/update/delete User A's transaction
    const readOther = await apiFetch(`/transactions/${expenseId}`, { token: userBToken });
    assert.equal(readOther.status, 404);

    const delOther = await apiFetch(`/transactions/${expenseId}`, { method: 'DELETE', token: userBToken });
    assert.equal(delOther.status, 404);

    // Update User A expense
    const upd = await apiFetch(`/transactions/${expenseId}`, {
      method: 'PUT',
      token: userAToken,
      body: { amount: 420, description: 'Updated groceries' },
    });
    assert.equal(upd.status, 200);
    assert.equal(upd.data.transaction.amount, 420);

    const list = await apiFetch('/transactions?search=groceries', { token: userAToken });
    assert.equal(list.status, 200);
    assert.equal(list.data.transactions.length, 1);
    assert.equal(list.data.summary.balance, 4580);
  });

  it('supports budgets with automatic usage and warning detection', async () => {
    const created = await apiFetch('/budgets', {
      method: 'POST',
      token: userAToken,
      body: { category: 'Food', month: currentMonth, limitAmount: 500, alertThreshold: 80 },
    });
    assert.equal(created.status, 201);
    budgetId = created.data.budget._id;

    const res = await apiFetch(`/budgets?month=${currentMonth}`, { token: userAToken });
    assert.equal(res.status, 200);
    assert.equal(res.data.budgets.length, 1);
    assert.equal(res.data.budgets[0].spent, 420);
    assert.equal(res.data.budgets[0].remaining, 80);
    assert.equal(res.data.budgets[0].percentage, 84);
    assert.equal(res.data.budgets[0].status, 'warning');
  });

  it('supports savings goals and contributions', async () => {
    const future = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const created = await apiFetch('/savings', {
      method: 'POST',
      token: userAToken,
      body: { name: 'Emergency Fund', targetAmount: 1000, currentAmount: 200, targetDate: future },
    });
    assert.equal(created.status, 201);
    goalId = created.data.goal._id;
    assert.equal(created.data.goal.percentage, 20);

    const contrib = await apiFetch(`/savings/${goalId}/contributions`, {
      method: 'POST',
      token: userAToken,
      body: { amount: 300, note: 'Monthly transfer' },
    });
    assert.equal(contrib.status, 201);
    assert.equal(contrib.data.goal.currentAmount, 500);
    assert.equal(contrib.data.goal.percentage, 50);
  });

  it('returns dashboard, analytics, CSV export, and PDF export', async () => {
    const dash = await apiFetch('/dashboard', { token: userAToken });
    assert.equal(dash.status, 200);
    assert.equal(dash.data.metrics.totalBalance, 4580);
    assert.equal(dash.data.budgetAlerts.length, 1);

    const analytics = await apiFetch('/analytics?period=monthly', { token: userAToken });
    assert.equal(analytics.status, 200);
    assert.equal(analytics.data.summary.totalIncome, 5000);
    assert.equal(analytics.data.summary.totalExpenses, 420);

    const csv = await apiFetch('/analytics/export/csv?period=monthly', { token: userAToken });
    assert.equal(csv.status, 200);
    assert.ok(csv.headers.get('content-type').includes('text/csv'));
    assert.ok(csv.buffer.toString('utf8').includes('Updated groceries'));

    const pdf = await apiFetch('/analytics/export/pdf?period=monthly', { token: userAToken });
    assert.equal(pdf.status, 200);
    assert.ok(pdf.headers.get('content-type').includes('application/pdf'));
    assert.equal(pdf.buffer.subarray(0, 4).toString('ascii'), '%PDF');
  });

  it('seeds demo user and authenticates via /auth/demo', async () => {
    const demo = await apiFetch('/auth/demo', { method: 'POST' });
    assert.equal(demo.status, 200);
    assert.equal(demo.data.user.isDemo, true);

    const dash = await apiFetch('/dashboard', { token: demo.data.token });
    assert.equal(dash.status, 200);
    assert.ok(dash.data.recentTransactions.length > 0);
    assert.ok(dash.data.savingsGoals.length > 0);
  });

  it('deletes created records cleanly', async () => {
    assert.equal((await apiFetch(`/transactions/${incomeId}`, { method: 'DELETE', token: userAToken })).status, 200);
    assert.equal((await apiFetch(`/transactions/${expenseId}`, { method: 'DELETE', token: userAToken })).status, 200);
    assert.equal((await apiFetch(`/budgets/${budgetId}`, { method: 'DELETE', token: userAToken })).status, 200);
    assert.equal((await apiFetch(`/savings/${goalId}`, { method: 'DELETE', token: userAToken })).status, 200);
  });
});
