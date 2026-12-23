import { Router } from 'express';
import {
  getRecords,
  getRecordById,
  createRecord,
  updateRecord,
  bulkUpsertRecords,
  deleteRecord,
} from '../controllers/recordController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import {
  recordIdParamSchema,
  createRecordBodySchema,
  updateRecordBodySchema,
  bulkUpsertRecordsBodySchema,
} from '../validators/abmwfValidators';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getRecords);
router.post('/bulk', validateRequest({ body: bulkUpsertRecordsBodySchema }), bulkUpsertRecords);
router.get('/:id', validateRequest({ params: recordIdParamSchema }), getRecordById);
router.post('/', validateRequest({ body: createRecordBodySchema }), createRecord);
router.put(
  '/:id',
  validateRequest({ params: recordIdParamSchema, body: updateRecordBodySchema }),
  updateRecord
);
router.delete('/:id', validateRequest({ params: recordIdParamSchema }), deleteRecord);

export default router;
