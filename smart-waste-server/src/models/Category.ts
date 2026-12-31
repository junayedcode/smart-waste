import mongoose, { Schema, type Model } from 'mongoose';

export interface ICategory {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  active: boolean;
  acceptedItems: string[];
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
    slug: { type: String, required: true, trim: true, unique: true, lowercase: true },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    image: { type: String, required: true, trim: true },
    pricePerKg: { type: Number, required: true, min: 0, max: 100000 },
    active: { type: Boolean, default: true, index: true },
    acceptedItems: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const CategoryModel: Model<ICategory> =
  (mongoose.models.Category as Model<ICategory>) ||
  mongoose.model<ICategory>('Category', categorySchema);
