import { Request, Response } from 'express';
import { createOrganization, getOrganizations } from '../services/organizationService';
import { registerOrgAdmin } from '../services/authService';

export async function createOrganizationController(req: Request, res: Response) {
  const { name, domain, admins } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Organization name is required' });
  }

  if (!admins || !Array.isArray(admins) || admins.length === 0) {
    return res.status(400).json({ error: 'At least one admin is required' });
  }

  // Validate each admin
  for (const admin of admins) {
    if (!admin.email || !admin.password || !admin.firstName || !admin.lastName) {
      return res.status(400).json({ error: 'Each admin must have email, password, firstName, lastName' });
    }
    if (admin.password.length < 6) {
      return res.status(400).json({ error: `Password for ${admin.email} must be at least 6 characters` });
    }
  }

  try {
    const organization = await createOrganization(name, domain || null);

    const createdAdmins = [];
    for (const admin of admins) {
      await registerOrgAdmin(admin.email, admin.password, admin.firstName, admin.lastName, organization.id);
      createdAdmins.push({ email: admin.email, firstName: admin.firstName, lastName: admin.lastName });
    }

    res.status(201).json({ organization, admins: createdAdmins });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'One of the admin emails already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getOrganizationsController(req: Request, res: Response) {
  try {
    const organizations = await getOrganizations();
    res.json({ organizations });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}
