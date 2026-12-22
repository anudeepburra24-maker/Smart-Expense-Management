import { z } from 'zod';

export const createSavingsGoalSchema = z.object({
  name: z.string().trim().min(2, 'Goal name must be at least 2 characters').max(80),
  category: z.string().trim().max(40).optional().default('General'),
  targetAmount: z.coerce.number().min(1, 'Target amount must be greater than zero').max(1_000_000_000),
  currentAmount: z.coerce.number().min(0, 'Initial amount cannot be negative').optional().default(0),
  targetDate: z.coerce.date({ invalid_type_error: 'Please enter a valid target date' }),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/).optional().default('#7C3AED'),
  description: z.string().trim().max(200).optional().default(''),
});

export const updateSavingsGoalSchema = createSavingsGoalSchema.partial();

export const contributionSchema = z.object({
  amount: z.coerce.number().positive('Contribution must be greater than zero').max(1_000_000_000),
  date: z.coerce.date().optional(),
  note: z.string().trim().max(140).optional().default(''),
});
