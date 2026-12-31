import mongoose, { Schema, type Model } from 'mongoose';

export interface IServiceArea {
  _id: mongoose.Types.ObjectId;
  name: string;
  city: string;
  description: string;
  postalCodes: string[];
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const serviceAreaSchema = new Schema<IServiceArea>(
  {
    name: { type: String, required: true, trim: true, unique: true, maxlength: 100 },
    city: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, required: true, trim: true, maxlength: 500 },
    postalCodes: { type: [String], default: [] },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

serviceAreaSchema.index({ city: 1, active: 1 });

export const ServiceAreaModel: Model<IServiceArea> =
  (mongoose.models.ServiceArea as Model<IServiceArea>) ||
  mongoose.model<IServiceArea>('ServiceArea', serviceAreaSchema);
