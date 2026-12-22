import { Router } from 'express';
import {
  getDistricts,
  getAllDistrictCommittees,
  getDistrict,
  getDistrictCommitteeHandler,
  createDistrictCommitteeHandler,
  updateDistrictCommitteeHandler,
} from '../controllers/districtController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import {
  districtIdParamSchema,
  districtYearParamSchema,
  districtCommitteeBodySchema,
} from '../validators/abmwfValidators';

const router = Router();

router.use(authenticateAdmin);

router.get('/', getDistricts);
router.get('/committees', getAllDistrictCommittees);
router.get('/:id', validateRequest({ params: districtIdParamSchema }), getDistrict);
router.get(
  '/:id/committee',
  validateRequest({ params: districtIdParamSchema }),
  getDistrictCommitteeHandler
);
router.post(
  '/:id/committee',
  validateRequest({ params: districtIdParamSchema, body: districtCommitteeBodySchema }),
  createDistrictCommitteeHandler
);
router.put(
  '/:id/committee/:year',
  validateRequest({ params: districtYearParamSchema, body: districtCommitteeBodySchema }),
  updateDistrictCommitteeHandler
);

export default router;
