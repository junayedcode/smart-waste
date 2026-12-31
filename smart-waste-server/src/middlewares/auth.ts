import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';
import { getAuth } from '../config/auth';
import { getDb } from '../config/db';
import { env } from '../config/env';
import { UserModel, type IUser } from '../models/User';
import type { AuthUser, Role } from '../types';
import { ApiError } from '../utils/apiError';
import { asyncHandler } from '../utils/asyncHandler';

function toWebHeaders(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      value.forEach((v) => headers.append(key, v));
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }
  return headers;
}

async function findStoredUser(id: string): Promise<IUser | null> {
  // Better Auth's MongoDB adapter stores 24-character user IDs as BSON ObjectIds,
  // while this read-only Mongoose projection declares _id as a string.
  if (/^[\da-f]{24}$/i.test(id)) {
    const user = await getDb().collection('user').findOne({ _id: new Types.ObjectId(id) });
    if (user) return user as unknown as IUser;
  }

  return UserModel.findById(id).lean() as Promise<IUser | null>;
}

function mapUser(doc: { _id: string | Types.ObjectId; name: string; email: string; role: Role; isActive: boolean; image?: string | null; phone?: string | null }): AuthUser {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    isActive: doc.isActive,
    image: doc.image ?? null,
    phone: doc.phone ?? null,
  };
}

/** Issues a signed JWT for an authenticated Better Auth session. */
export function signAuthToken(user: AuthUser): string {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'], issuer: 'smart-waste-api' }
  );
}

/**
 * Authenticates via Bearer JWT (verified server-side, role reloaded from DB)
 * or via a Better Auth session cookie. Never trusts a role claim alone.
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (bearer) {
    let payload: jwt.JwtPayload;
    try {
      const verified = jwt.verify(bearer, env.jwtSecret, { issuer: 'smart-waste-api' });
      if (typeof verified === 'string') throw new Error('Invalid token payload');
      payload = verified;
    } catch {
      throw ApiError.unauthorized('Invalid or expired access token');
    }

    const user = await findStoredUser(String(payload.sub));
    if (!user || !user.isActive) throw ApiError.unauthorized('Account is inactive or no longer exists');
    req.user = mapUser(user);
    req.authMethod = 'jwt';
    return next();
  }

  const session = await getAuth().api.getSession({ headers: toWebHeaders(req) });
  const sessionUser = session?.user;
  if (!sessionUser) throw ApiError.unauthorized();

  const user = await findStoredUser(String(sessionUser.id));
  if (!user || !user.isActive) throw ApiError.unauthorized('Account is inactive or no longer exists');
  req.user = mapUser(user);
  req.authMethod = 'session';
  next();
});

export const requireRole =
  (...roles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`This action requires one of the following roles: ${roles.join(', ')}`));
    }
    next();
  };

/** Used for public endpoints where an authenticated user gets personalized data. */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  if (bearer || req.headers.cookie) {
    try {
      await requireAuth(req, _res, () => undefined);
    } catch {
      // Ignore invalid optional auth.
    }
  }
  next();
});
