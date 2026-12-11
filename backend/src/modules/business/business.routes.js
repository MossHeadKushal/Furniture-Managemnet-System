import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as businessController from './business.controller.js';
import { registerBusinessSchema } from './business.schema.js';

const router = Router();

router.use(authenticateToken);

router.post('/register', validateBody(registerBusinessSchema), businessController.register);
router.get('/profile', businessController.getProfile);
router.get('/status', businessController.getStatus);

export default router;
