import mongoose, { Schema, type Model, type Types } from 'mongoose';
import type { PaymentStatus, RequestStatus, Role } from '../types';
import { PAYMENT_STATUSES, REQUEST_STATUSES } from '../utils/domain';

export interface IRequestItem {
  _id?: Types.ObjectId;
  categoryId: Types.ObjectId;
  categoryName: string;
  categorySlug: string;
  pricePerKg: number;
  estimatedKg: number;
  description?: string;
  imageUrl?: string;
  actualKg?: number | null;
  recyclableKg?: number | null;
  nonRecyclableKg?: number | null;
  recyclingCenterId?: Types.ObjectId | null;
  recyclingCenterName?: string | null;
  processingStatus?: 'PENDING' | 'PROCESSED';
  processed: boolean;
}

export interface IRequestTimelineEntry {
  status: RequestStatus;
  note: string;
  actorId?: string | null;
  actorRole?: Role | 'system';
  at: Date;
}

export interface IPickupRequest {
  _id: Types.ObjectId;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  areaId: Types.ObjectId;
  areaSnapshot: { name: string; city: string };
  address: { street: string; landmark?: string; city: string };
  items: IRequestItem[];
  preferredDate: Date;
  preferredTimeSlot: string;
  instructions?: string;
  wasteImageUrl?: string;
  estimatedFee: number;
  finalFee?: number | null;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  rejectionReason?: string;
  cancellationReason?: string;
  assignedOperatorId?: string | null;
  assignedOperatorName?: string | null;
  scheduledPickupAt?: Date | null;
  scheduledTimeSlot?: string | null;
  scheduleNotes?: string;
  collectionNotes?: string;
  proofImageUrl?: string;
  recyclingNotes?: string;
  collectedAt?: Date | null;
  paidAt?: Date | null;
  completedAt?: Date | null;
  cancelledAt?: Date | null;
  timeline: IRequestTimelineEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const requestItemSchema = new Schema<IRequestItem>(
  {
    categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, required: true },
    categorySlug: { type: String, required: true },
    pricePerKg: { type: Number, required: true, min: 0 },
    estimatedKg: { type: Number, required: true, min: 0.1 },
    description: { type: String, trim: true, maxlength: 500 },
    imageUrl: { type: String },
    actualKg: { type: Number, min: 0, default: null },
    recyclableKg: { type: Number, min: 0, default: null },
    nonRecyclableKg: { type: Number, min: 0, default: null },
    recyclingCenterId: { type: Schema.Types.ObjectId, ref: 'RecyclingCenter', default: null },
    recyclingCenterName: { type: String, default: null },
    processingStatus: { type: String, enum: ['PENDING', 'PROCESSED'] },
    processed: { type: Boolean, default: false },
  },
  { _id: true }
);

const timelineSchema = new Schema<IRequestTimelineEntry>(
  {
    status: { type: String, enum: REQUEST_STATUSES, required: true },
    note: { type: String, required: true },
    actorId: { type: String, default: null },
    actorRole: { type: String, enum: ['customer', 'operator', 'admin', 'system'], default: 'system' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const pickupRequestSchema = new Schema<IPickupRequest>(
  {
    requestNumber: { type: String, required: true, unique: true, index: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    areaId: { type: Schema.Types.ObjectId, ref: 'ServiceArea', required: true },
    areaSnapshot: {
      name: { type: String, required: true },
      city: { type: String, required: true },
    },
    address: {
      street: { type: String, required: true },
      landmark: String,
      city: { type: String, required: true },
    },
    items: { type: [requestItemSchema], required: true, validate: [(v: unknown[]) => v.length > 0, 'At least one waste category is required'] },
    preferredDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, required: true },
    instructions: { type: String, maxlength: 1000 },
    wasteImageUrl: String,
    estimatedFee: { type: Number, required: true, min: 0 },
    finalFee: { type: Number, min: 0, default: null },
    status: { type: String, enum: REQUEST_STATUSES, default: 'REQUESTED', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'UNPAID', index: true },
    rejectionReason: String,
    cancellationReason: String,
    assignedOperatorId: { type: String, default: null, index: true },
    assignedOperatorName: { type: String, default: null },
    scheduledPickupAt: { type: Date, default: null },
    scheduledTimeSlot: { type: String, default: null },
    scheduleNotes: String,
    collectionNotes: String,
    proofImageUrl: String,
    recyclingNotes: String,
    collectedAt: { type: Date, default: null },
    paidAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    timeline: { type: [timelineSchema], default: [] },
  },
  { timestamps: true }
);

pickupRequestSchema.index({ customerId: 1, status: 1, createdAt: -1 });
pickupRequestSchema.index({ assignedOperatorId: 1, status: 1, createdAt: -1 });
pickupRequestSchema.index({ status: 1, createdAt: -1 });
pickupRequestSchema.index({ requestNumber: 'text', customerName: 'text', 'areaSnapshot.name': 'text' });

export const PickupRequestModel: Model<IPickupRequest> =
  (mongoose.models.PickupRequest as Model<IPickupRequest>) ||
  mongoose.model<IPickupRequest>('PickupRequest', pickupRequestSchema);
