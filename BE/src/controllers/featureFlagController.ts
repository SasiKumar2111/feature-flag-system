import { Request, Response } from 'express';
import {
  createFeatureFlag,
  getFeatureFlagsByOrganization,
  updateFeatureFlag,
  deleteFeatureFlag,
  checkFeatureFlag,
  searchFeatureFlags,
  getAllFeatureFlagsForUser
} from '../services/featureFlagService';

export async function createFeatureFlagController(req: Request, res: Response) {
  const { featureKey, name, description } = req.body;
  const { organizationId, userId } = (req as any).user;

  if (!featureKey || !name) {
    return res.status(400).json({ error: 'Feature key and name are required' });
  }

  try {
    const featureFlag = await createFeatureFlag(featureKey, name, description || null, organizationId, userId);
    res.status(201).json({ featureFlag });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getFeatureFlagsController(req: Request, res: Response) {
  const organizationId = (req as any).user.organizationId;

  try {
    const featureFlags = await getFeatureFlagsByOrganization(organizationId);
    res.json({ featureFlags });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateFeatureFlagController(req: Request, res: Response) {
  const { id } = req.params;
  const { name, description, isEnabled } = req.body;
  const { organizationId, userId } = (req as any).user;

  try {
    const updatedFlag = await updateFeatureFlag(parseInt(id), name || null, description || null, isEnabled !== undefined ? isEnabled : true, organizationId, userId);
    if (!updatedFlag) return res.status(404).json({ error: 'Feature flag not found' });
    res.json({ featureFlag: updatedFlag });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteFeatureFlagController(req: Request, res: Response) {
  const { id } = req.params;
  const { organizationId, userId } = (req as any).user;

  try {
    const deleted = await deleteFeatureFlag(parseInt(id), organizationId, userId);
    if (!deleted) return res.status(404).json({ error: 'Feature flag not found' });
    res.json({ message: 'Feature flag deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function checkFeatureFlagController(req: Request, res: Response) {
  const { featureKey } = req.body;
  const organizationId = (req as any).user.organizationId;

  if (!featureKey) {
    return res.status(400).json({ error: 'Feature key is required' });
  }

  try {
    const flag = await checkFeatureFlag(featureKey, organizationId);
    if (!flag) {
      return res.status(404).json({ featureKey, isEnabled: false, message: 'Feature flag not found' });
    }
    res.json({ featureKey, isEnabled: flag.is_enabled, message: flag.is_enabled ? 'Feature is enabled' : 'Feature is disabled' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function searchFeatureFlagsController(req: Request, res: Response) {
  const { search } = req.query;
  const organizationId = (req as any).user.organizationId;

  try {
    const featureFlags = await searchFeatureFlags(String(search || ''), organizationId);
    res.json({ featureFlags });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAllFeatureFlagsForUserController(req: Request, res: Response) {
  const organizationId = (req as any).user.organizationId;

  try {
    const featureFlags = await getAllFeatureFlagsForUser(organizationId);
    res.json({ featureFlags });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
}
