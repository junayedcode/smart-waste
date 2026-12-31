import mongoose, { Schema, type Model } from 'mongoose';

export interface IRecyclingCenter {
  _id: mongoose.Types.ObjectId;
  name: string;
  city: string;
  address: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const recyclingCenterSchema = new Schema<IRecyclingCenter>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, required: true, trim: true, maxlength: 300 },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

recyclingCenterSchema.index({ city: 1, active: 1 });

export const RecyclingCenterModel: Model<IRecyclingCenter> =
  (mongoose.models.RecyclingCenter as Model<IRecyclingCenter>) ||
  mongoose.model<IRecyclingCenter>('RecyclingCenter', recyclingCenterSchema);
