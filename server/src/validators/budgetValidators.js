import { z } from 'zod';

const monthRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const createBudgetSchema = z.object({
  category: z.string().trim().min(1, 'Category is required').max(40),
  month: z.string().regex(monthRegex, 'Month must be in YYYY-MM format'),
  limitAmount: z.coerce.number().min(1, 'Budget limit must be at least 1').max(1_000_000_000),
  alertThreshold: z.coerce.number().min(10).max(100).optional().default(80),
  notes: z.string().trim().max(200).optional().default(''),
});

export const updateBudgetSchema = createBudgetSchema.partial();
