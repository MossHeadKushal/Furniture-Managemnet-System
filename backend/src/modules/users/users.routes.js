import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import * as usersController from './users.controller.js';
import { updateProfileSchema } from './users.schema.js';

const router = Router();

router.use(authenticateToken);

router.get('/profile', usersController.getProfile);
router.patch('/profile', validateBody(updateProfileSchema), usersController.updateProfile);

export default router;
