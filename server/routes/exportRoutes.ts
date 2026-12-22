import { Router } from 'express';
import { exportExcel, exportPdf } from '../controllers/exportController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { municipalityListQuerySchema } from '../validators/abmwfValidators';

const router = Router();

router.use(authenticateAdmin);

router.get('/excel', validateRequest({ query: municipalityListQuerySchema }), exportExcel);
router.get('/pdf', validateRequest({ query: municipalityListQuerySchema }), exportPdf);

export default router;
