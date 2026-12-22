import { Router } from 'express';
import { getStats } from '../controllers/dashboardController';
import { authenticateAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateAdmin);
router.get('/stats', getStats);

export default router;
