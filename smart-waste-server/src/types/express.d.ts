import type { AuthUser } from './index';

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      authMethod?: 'session' | 'jwt';
    }
  }
}

export {};
