export interface User {
  id: number;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  organizationId: number | null;
  role: 'super_admin' | 'org_admin' | 'end_user';
  createdAt: Date;
  updatedAt: Date;
}

export interface Organization {
  id: number;
  name: string;
  domain: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FeatureFlag {
  id: number;
  featureKey: string;
  name: string;
  description: string | null;
  isEnabled: boolean;
  organizationId: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthToken {
  token: string;
  expiresAt: Date;
}

export interface DecodedToken {
  userId: number;
  email: string;
  role: string;
  organizationId: number | null;
  iat: number;
  exp: number;
}
