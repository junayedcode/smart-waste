import mongoose, { Schema, type Model } from 'mongoose';
import type { Role } from '../types';

export interface IUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  image?: string | null;
  phone?: string | null;
  emailVerified?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Mirrors Better Auth's `user` collection (read-only projection used for RBAC,
 * operator management and aggregation). Never write roles through Mongoose from
 * public endpoints; only the admin operator service may change a user's role.
 */
const userSchema = new Schema<IUser>(
  {
    _id: { type: String, required: true },
    name: String,
    email: String,
    role: { type: String, enum: ['customer', 'operator', 'admin'], default: 'customer' },
    isActive: { type: Boolean, default: true },
    image: String,
    phone: String,
    emailVerified: Boolean,
  },
  { collection: 'user', timestamps: true, strict: false, versionKey: false }
);

userSchema.index({ role: 1, isActive: 1 });

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', userSchema);
