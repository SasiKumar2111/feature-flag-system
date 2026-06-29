import { Router } from 'express';
import { 
  createFeatureFlagController,
  getFeatureFlagsController,
  updateFeatureFlagController,
  deleteFeatureFlagController,
  checkFeatureFlagController,
  searchFeatureFlagsController,
  getAllFeatureFlagsForUserController
} from '../controllers/featureFlagController';
import { 
  verifyTokenMiddleware,
  checkRole 
} from '../controllers/authController';

const router = Router();

// Org admin routes
router.post('/', verifyTokenMiddleware, checkRole('org_admin'), createFeatureFlagController);
router.get('/', verifyTokenMiddleware, checkRole('org_admin'), getFeatureFlagsController);
router.get('/search', verifyTokenMiddleware, checkRole('org_admin'), searchFeatureFlagsController);
router.put('/:id', verifyTokenMiddleware, checkRole('org_admin'), updateFeatureFlagController);
router.delete('/:id', verifyTokenMiddleware, checkRole('org_admin'), deleteFeatureFlagController);

// End user routes
router.get('/user/all', verifyTokenMiddleware, checkRole('end_user', 'org_admin'), getAllFeatureFlagsForUserController);
router.get('/user/search', verifyTokenMiddleware, checkRole('end_user', 'org_admin'), searchFeatureFlagsController);
router.post('/check', verifyTokenMiddleware, checkRole('org_admin', 'end_user'), checkFeatureFlagController);

export default router;
