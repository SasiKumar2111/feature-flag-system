import { Router, Request, Response } from 'express';
import { loginSuperAdmin, loginOrgAdmin, loginEndUser, registerEndUser } from '../services/authService';

const router = Router();

// Unified login - returns only token (role is inside JWT payload)
router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  try {
    const superAdminResult = await loginSuperAdmin(email, password);
    if (superAdminResult) {
      return res.json({ token: superAdminResult.token });
    }

    const orgAdminResult = await loginOrgAdmin(email, password);
    if (orgAdminResult) {
      return res.json({ token: orgAdminResult.token });
    }

    const endUserResult = await loginEndUser(email, password);
    if (endUserResult) {
      return res.json({ token: endUserResult.token });
    }

    return res.status(401).json({ error: 'Invalid credentials' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// End User signup
router.post('/end-user/signup', async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, organizationId } = req.body;

  if (!email || !password || !firstName || !lastName || !organizationId) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  try {
    const result = await registerEndUser(email, password, firstName, lastName, organizationId);
    res.status(201).json({ token: result.token });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
