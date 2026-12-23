import { Router } from 'express';
import {
  getMunicipalities,
  getMunicipalityById,
  getMunicipalityHistoryHandler,
  createMunicipality,
  updateMunicipality,
  deleteMunicipality,
  getUnitCommitteeHandler,
  createUnitCommitteeHandler,
  updateUnitCommitteeHandler,
} from '../controllers/municipalityController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import {
  municipalityIdParamSchema,
  municipalityYearParamSchema,
  municipalityListQuerySchema,
  createMunicipalityBodySchema,
  updateMunicipalityBodySchema,
  unitCommitteeBodySchema,
} from '../validators/abmwfValidators';

const router = Router();

router.use(authenticateAdmin);

router.get('/', validateRequest({ query: municipalityListQuerySchema }), getMunicipalities);
router.get('/:id/history', validateRequest({ params: municipalityIdParamSchema }), getMunicipalityHistoryHandler);
router.get('/:id', validateRequest({ params: municipalityIdParamSchema }), getMunicipalityById);
router.post('/', validateRequest({ body: createMunicipalityBodySchema }), createMunicipality);
router.put(
  '/:id',
  validateRequest({ params: municipalityIdParamSchema, body: updateMunicipalityBodySchema }),
  updateMunicipality
);
router.delete('/:id', validateRequest({ params: municipalityIdParamSchema }), deleteMunicipality);

router.get(
  '/:id/committee',
  validateRequest({ params: municipalityIdParamSchema }),
  getUnitCommitteeHandler
);
router.post(
  '/:id/committee',
  validateRequest({ params: municipalityIdParamSchema, body: unitCommitteeBodySchema }),
  createUnitCommitteeHandler
);
router.put(
  '/:id/committee/:year',
  validateRequest({ params: municipalityYearParamSchema, body: unitCommitteeBodySchema }),
  updateUnitCommitteeHandler
);

export default router;
