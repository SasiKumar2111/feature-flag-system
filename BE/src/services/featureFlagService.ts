import pool from '../config/database';

export async function createFeatureFlag(
  featureKey: string,
  name: string,
  description: string | null,
  organizationId: number,
  createdBy?: number
) {
  const [result] = await pool.execute(
    `INSERT INTO feature_flags (feature_key, name, description, organization_id, is_enabled, created_by, updated_by) 
     VALUES (?, ?, ?, ?, true, ?, ?)`,
    [featureKey, name, description || null, organizationId, createdBy || null, createdBy || null]
  );

  const flagId = (result as any).insertId;

  // Audit log
  await pool.execute(
    `INSERT INTO feature_flag_audit_log (feature_flag_id, action, changed_by, new_value) VALUES (?, 'created', ?, ?)`,
    [flagId, createdBy || 0, JSON.stringify({ featureKey, name, description, isEnabled: true })]
  );

  return { id: flagId, featureKey, name, description: description || null, organizationId, isEnabled: true };
}

export async function getFeatureFlagsByOrganization(organizationId: number) {
  const [rows] = await pool.execute(
    `SELECT * FROM feature_flags WHERE organization_id = ? ORDER BY created_at DESC`,
    [organizationId]
  );
  return rows;
}

export async function updateFeatureFlag(
  id: number,
  name: string | null,
  description: string | null,
  isEnabled: boolean,
  organizationId: number,
  updatedBy?: number
) {
  // Get old value for audit
  const [oldRows]: any = await pool.execute(`SELECT * FROM feature_flags WHERE id = ? AND organization_id = ?`, [id, organizationId]);
  if (oldRows.length === 0) return null;

  const oldFlag = oldRows[0];

  const [result]: any = await pool.execute(
    `UPDATE feature_flags SET name = COALESCE(?, name), description = ?, is_enabled = ?, updated_by = ? WHERE id = ? AND organization_id = ?`,
    [name, description, isEnabled, updatedBy || null, id, organizationId]
  );

  if (result.affectedRows === 0) return null;

  // Audit log
  const action = oldFlag.is_enabled !== isEnabled ? (isEnabled ? 'enabled' : 'disabled') : 'updated';
  await pool.execute(
    `INSERT INTO feature_flag_audit_log (feature_flag_id, action, changed_by, old_value, new_value) VALUES (?, ?, ?, ?, ?)`,
    [id, action, updatedBy || 0, JSON.stringify({ name: oldFlag.name, description: oldFlag.description, isEnabled: oldFlag.is_enabled }), JSON.stringify({ name, description, isEnabled })]
  );

  return { id, name, description, isEnabled };
}

export async function deleteFeatureFlag(id: number, organizationId: number, deletedBy?: number) {
  // Audit before delete
  const [oldRows]: any = await pool.execute(`SELECT * FROM feature_flags WHERE id = ? AND organization_id = ?`, [id, organizationId]);
  if (oldRows.length === 0) return false;

  await pool.execute(
    `INSERT INTO feature_flag_audit_log (feature_flag_id, action, changed_by, old_value) VALUES (?, 'deleted', ?, ?)`,
    [id, deletedBy || 0, JSON.stringify(oldRows[0])]
  );

  const [result]: any = await pool.execute(`DELETE FROM feature_flags WHERE id = ? AND organization_id = ?`, [id, organizationId]);
  return result.affectedRows > 0;
}

export async function checkFeatureFlag(featureKey: string, organizationId: number) {
  const [rows]: any = await pool.execute(
    `SELECT is_enabled FROM feature_flags WHERE feature_key = ? AND organization_id = ?`,
    [featureKey, organizationId]
  );
  return rows.length > 0 ? rows[0] : null;
}

export async function searchFeatureFlags(search: string, organizationId: number) {
  const [rows] = await pool.execute(
    `SELECT * FROM feature_flags WHERE organization_id = ? AND (feature_key LIKE ? OR name LIKE ?) ORDER BY created_at DESC`,
    [organizationId, `%${search}%`, `%${search}%`]
  );
  return rows;
}

export async function getAllFeatureFlagsForUser(organizationId: number) {
  const [rows] = await pool.execute(
    `SELECT id, feature_key, name, description, is_enabled FROM feature_flags WHERE organization_id = ? ORDER BY created_at DESC`,
    [organizationId]
  );
  return rows;
}
