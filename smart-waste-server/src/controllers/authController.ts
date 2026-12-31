import type { Request } from 'express';
import { getAuth } from '../config/auth';
import { integrations } from '../config/env';
import { UserModel } from '../models/User';
import { signAuthToken } from '../middlewares/auth';
import { ApiError } from '../utils/apiError';
import { sendSuccess } from '../utils/apiResponse';
import { asyncHandler } from '../utils/asyncHandler';

function headersFromRequest(req: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else if (value !== undefined) headers.set(key, value);
  }
  return headers;
}

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, req.user);
});

export const getToken = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  sendSuccess(res, { token: signAuthToken(req.user), expiresIn: process.env.JWT_EXPIRES_IN ?? '1d' });
});

export const getAuthConfig = asyncHandler(async (_req, res) => {
  sendSuccess(res, {
    googleEnabled: integrations.google,
    cloudinaryEnabled: integrations.cloudinary,
    sslCommerzEnabled: integrations.sslcommerz,
    geminiEnabled: integrations.gemini,
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  if (!req.user) throw ApiError.unauthorized();
  const { name, phone, image } = req.body as { name?: string; phone?: string; image?: string };
  const body: Record<string, unknown> = {};
  if (name !== undefined) body.name = name;
  if (phone !== undefined) body.phone = phone || null;
  if (image !== undefined) body.image = image || null;

  const auth = await getAuth();
  await auth.api.updateUser({
    headers: headersFromRequest(req),
    body,
  });

  const updated = await UserModel.findById(req.user.id).lean();
  if (!updated) throw ApiError.notFound('User not found');
  sendSuccess(
    res,
    {
      id: String(updated._id),
      name: updated.name,
      email: updated.email,
      role: updated.role,
      isActive: updated.isActive,
      phone: updated.phone ?? null,
      image: updated.image ?? null,
    },
    'Profile updated successfully'
  );
});
