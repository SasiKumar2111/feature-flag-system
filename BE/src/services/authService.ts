import pool from '../config/database';
import { hashPassword, comparePassword } from '../utils/hashPassword';
import { generateToken } from '../utils/jwt';
import { SUPER_ADMIN_CREDENTIALS } from '../config/auth';

// Role IDs matching the seeded roles table
const ROLE = { SUPER_ADMIN: 1, ORG_ADMIN: 2, END_USER: 3 };

export async function loginSuperAdmin(email: string, password: string) {
  if (email !== SUPER_ADMIN_CREDENTIALS.email || password !== SUPER_ADMIN_CREDENTIALS.password) {
    return null;
  }

  const token = generateToken({
    userId: 0,
    email,
    role: 'super_admin',
    organizationId: null
  });

  return { token };
}

export async function registerOrgAdmin(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  organizationId: number
) {
  const hashedPassword = await hashPassword(password);

  const [result] = await pool.execute(
    `INSERT INTO users (email, password, first_name, last_name, organization_id, role_id, is_active) 
     VALUES (?, ?, ?, ?, ?, ?, true)`,
    [email, hashedPassword, firstName, lastName, organizationId, ROLE.ORG_ADMIN]
  );

  const token = generateToken({
    userId: (result as any).insertId,
    email,
    role: 'org_admin',
    organizationId
  });

  return { token };
}

export async function loginOrgAdmin(email: string, password: string) {
  const [rows]: any = await pool.execute(
    `SELECT u.*, r.name as role_name FROM users u 
     JOIN roles r ON u.role_id = r.id 
     WHERE u.email = ? AND r.name = 'org_admin' AND u.is_active = true`,
    [email]
  );

  if (rows.length === 0) return null;

  const user = rows[0];
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) return null;

  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role_name,
    organizationId: user.organization_id
  });

  return { token };
}

export async function loginEndUser(email: string, password: string) {
  const [rows]: any = await pool.execute(
    `SELECT u.*, r.name as role_name FROM users u 
     JOIN roles r ON u.role_id = r.id 
     WHERE u.email = ? AND r.name = 'end_user' AND u.is_active = true`,
    [email]
  );

  if (rows.length === 0) return null;

  const user = rows[0];
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) return null;

  const token = generateToken({
    userId: user.id,
    email: user.email,
    role: user.role_name,
    organizationId: user.organization_id
  });

  return { token };
}

export async function registerEndUser(
  email: string,
  password: string,
  firstName: string,
  lastName: string,
  organizationId: number
) {
  const hashedPassword = await hashPassword(password);

  const [result] = await pool.execute(
    `INSERT INTO users (email, password, first_name, last_name, organization_id, role_id, is_active) 
     VALUES (?, ?, ?, ?, ?, ?, true)`,
    [email, hashedPassword, firstName, lastName, organizationId, ROLE.END_USER]
  );

  const token = generateToken({
    userId: (result as any).insertId,
    email,
    role: 'end_user',
    organizationId
  });

  return { token };
}
