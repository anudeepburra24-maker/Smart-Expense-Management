import { Router } from 'express';
import * as txController from '../controllers/transactionController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTransactionSchema, updateTransactionSchema } from '../validators/transactionValidators.js';

const router = Router();

router.use(protect);

router.get('/', txController.getTransactions);
router.get('/:id', txController.getTransactionById);
router.post('/', validate(createTransactionSchema), txController.createTransaction);
router.put('/:id', validate(updateTransactionSchema), txController.updateTransaction);
router.delete('/:id', txController.deleteTransaction);

export default router;
