import { z } from 'zod';
import { PAYMENT_METHODS } from '../utils/categories.js';

export const createTransactionSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(1_000_000_000),
  category: z.string().trim().min(1, 'Category is required').max(40),
  date: z.coerce.date({ invalid_type_error: 'Please enter a valid date' }),
  description: z.string().trim().max(200).optional().default(''),
  paymentMethod: z.enum(PAYMENT_METHODS).optional().default('Bank Transfer'),
  notes: z.string().trim().max(400).optional().default(''),
});

export const updateTransactionSchema = createTransactionSchema.partial();
