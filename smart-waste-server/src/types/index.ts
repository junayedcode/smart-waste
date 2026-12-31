import type { Request } from 'express';

export type Role = 'customer' | 'operator' | 'admin';

export type RequestStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'SCHEDULED'
  | 'COLLECTED'
  | 'AWAITING_PAYMENT'
  | 'PAID'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentStatus = 'UNPAID' | 'PENDING' | 'PAID' | 'FAILED';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  image?: string | null;
  phone?: string | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  authMethod?: 'session' | 'jwt';
  file?: Express.Multer.File;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiListResponse<T> {
  success: true;
  data: T[];
  meta: PaginationMeta;
}
