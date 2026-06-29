import pool from '../config/database';

export async function createOrganization(name: string, domain?: string | null) {
  const [result] = await pool.execute(
    `INSERT INTO organizations (name, domain) VALUES (?, ?)`,
    [name, domain || null]
  );

  return {
    id: (result as any).insertId,
    name,
    domain: domain || null
  };
}

export async function getOrganizations() {
  const [rows] = await pool.execute(`SELECT * FROM organizations ORDER BY created_at DESC`);
  return rows;
}

export async function getOrganizationById(id: number) {
  const [rows]: any = await pool.execute(`SELECT * FROM organizations WHERE id = ?`, [id]);
  return rows.length > 0 ? rows[0] : null;
}
