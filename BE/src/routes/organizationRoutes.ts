import { Router } from 'express';
import { 
  createOrganizationController,
  getOrganizationsController
} from '../controllers/organizationController';
import { 
  verifyTokenMiddleware,
  checkRole 
} from '../controllers/authController';
import { getOrganizations, getOrganizationById } from '../services/organizationService';
import { registerOrgAdmin } from '../services/authService';
import { Request, Response } from 'express';

const router = Router();

// Protected routes (Super Admin only)
router.post('/', verifyTokenMiddleware, checkRole('super_admin'), createOrganizationController);
router.get('/', verifyTokenMiddleware, checkRole('super_admin'), getOrganizationsController);

// Add additional admin to an org (Super Admin only)
router.post('/:orgId/admins', verifyTokenMiddleware, checkRole('super_admin'), async (req: Request, res: Response) => {
  const { orgId } = req.params;
  const { email, password, firstName, lastName } = req.body;

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'email, password, firstName, lastName are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const org = await getOrganizationById(parseInt(orgId));
    if (!org) return res.status(404).json({ error: 'Organization not found' });

    await registerOrgAdmin(email, password, firstName, lastName, parseInt(orgId));
    res.status(201).json({ message: `Admin ${email} added to organization ${org.name}` });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Public route - list orgs for signup dropdown (only returns id + name)
router.get('/public', async (req, res) => {
  try {
    const orgs = await getOrganizations();
    const publicOrgs = (orgs as any[]).map((o) => ({ id: o.id, name: o.name }));
    res.json({ organizations: publicOrgs });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user's organization name
router.get('/my-org', verifyTokenMiddleware, async (req, res) => {
  const organizationId = (req as any).user.organizationId;
  if (!organizationId) return res.json({ organization: null });

  try {
    const org = await getOrganizationById(organizationId);
    res.json({ organization: org ? { id: org.id, name: org.name } : null });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
