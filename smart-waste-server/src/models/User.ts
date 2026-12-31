import mongoose, { Schema, Types, type Model } from 'mongoose';
import type { Role } from '../types';

export interface IUser {
  _id: Types.ObjectId;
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
 * operator management and aggregation). Better Auth stores these IDs as BSON
 * ObjectIds. Never write roles through public endpoints; only admin services may.
 */
const userSchema = new Schema<IUser>(
  {
    _id: { type: Schema.Types.ObjectId, required: true },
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
