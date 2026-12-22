import { Router } from 'express';
import * as savingsController from '../controllers/savingsController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSavingsGoalSchema,
  updateSavingsGoalSchema,
  contributionSchema,
} from '../validators/savingsValidators.js';

const router = Router();

router.use(protect);

router.get('/', savingsController.getSavingsGoals);
router.post('/', validate(createSavingsGoalSchema), savingsController.createSavingsGoal);
router.put('/:id', validate(updateSavingsGoalSchema), savingsController.updateSavingsGoal);
router.post('/:id/contributions', validate(contributionSchema), savingsController.addContribution);
router.delete('/:id', savingsController.deleteSavingsGoal);

export default router;
