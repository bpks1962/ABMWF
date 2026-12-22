import { Router } from 'express';
import { login, logout, getMe, changePassword } from '../controllers/authController';
import { authenticateAdmin } from '../middleware/auth';
import { validateRequest } from '../middleware/validate';
import { loginSchema, changePasswordSchema } from '../validators/authValidators';

const router = Router();

// Public registration is intentionally NOT exposed.
router.post('/login', validateRequest({ body: loginSchema }), login);
router.post('/logout', authenticateAdmin, logout);
router.get('/me', authenticateAdmin, getMe);
router.post(
  '/change-password',
  authenticateAdmin,
  validateRequest({ body: changePasswordSchema }),
  changePassword
);

export default router;
