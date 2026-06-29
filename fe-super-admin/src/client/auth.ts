// Decode JWT without a library (base64url decode the payload)
export function decodeToken(token: string): any | null {
  try {
    const payload = token.split('.')[1];
    // base64url to base64
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = atob(base64);
    return JSON.parse(decoded);
  } catch {
    return null;
  }
}

export function getTokenData(): { token: string; role: string; userId: number; organizationId: number | null } | null {
  const token = localStorage.getItem('token');
  if (!token) return null;

  const decoded = decodeToken(token);
  if (!decoded) return null;

  // Check if token is expired
  if (decoded.exp && decoded.exp * 1000 < Date.now()) {
    localStorage.removeItem('token');
    return null;
  }

  return {
    token,
    role: decoded.role,
    userId: decoded.userId,
    organizationId: decoded.organizationId,
  };
}

export function getRoleFromToken(): string | null {
  const data = getTokenData();
  return data ? data.role : null;
}
