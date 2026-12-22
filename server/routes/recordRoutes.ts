import { Router } from 'express';
import {
  getRecords,
  getRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} from '../controllers/recordController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import {
  recordIdParamSchema,
  createRecordBodySchema,
  updateRecordBodySchema,
} from '../validators/abmwfValidators';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getRecords);
router.get('/:id', validateRequest({ params: recordIdParamSchema }), getRecordById);
router.post('/', validateRequest({ body: createRecordBodySchema }), createRecord);
router.put(
  '/:id',
  validateRequest({ params: recordIdParamSchema, body: updateRecordBodySchema }),
  updateRecord
);
router.delete('/:id', validateRequest({ params: recordIdParamSchema }), deleteRecord);

export default router;
