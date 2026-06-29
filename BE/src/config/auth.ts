export const JWT_SECRET = process.env.JWT_SECRET || 'feature-flag-system-jwt-secret-key-2024';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// Super Admin credentials (hardcoded / config-based as per requirement)
// These are static credentials - no DB lookup needed
export const SUPER_ADMIN_CREDENTIALS = {
  email: 'admin@super.com',
  password: 'Admin@123'
};
