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

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta & { unreadCount?: number };
  error?: { message: string; code: string; details?: unknown };
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  phone?: string | null;
  image?: string | null;
}

export interface OperatorSummary extends Omit<User, 'id'> {
  _id: string;
  assignedRequests?: number;
  activeRequests?: number;
  completedRequests?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  active: boolean;
  acceptedItems: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceArea {
  _id: string;
  name: string;
  city: string;
  description: string;
  postalCodes: string[];
  active: boolean;
}

export interface RecyclingCenter {
  _id: string;
  name: string;
  city: string;
  address: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface RequestItem {
  _id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  pricePerKg: number;
  estimatedKg: number;
  description?: string;
  imageUrl?: string;
  actualKg?: number | null;
  recyclableKg?: number | null;
  nonRecyclableKg?: number | null;
  recyclingCenterId?: string | null;
  recyclingCenterName?: string | null;
  processingStatus?: 'PENDING' | 'PROCESSED';
  processed: boolean;
}

export interface TimelineEntry {
  status: RequestStatus;
  note: string;
  actorId?: string | null;
  actorRole?: Role | 'system';
  at: string;
}

export interface PickupRequest {
  _id: string;
  requestNumber: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  areaId: string;
  areaSnapshot: { name: string; city: string };
  address: { street: string; landmark?: string; city: string };
  items: RequestItem[];
  preferredDate: string;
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
  scheduledPickupAt?: string | null;
  scheduledTimeSlot?: string | null;
  scheduleNotes?: string;
  collectionNotes?: string;
  proofImageUrl?: string;
  recyclingNotes?: string;
  collectedAt?: string | null;
  paidAt?: string | null;
  completedAt?: string | null;
  cancelledAt?: string | null;
  timeline: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  _id: string;
  requestId: string;
  requestNumber: string;
  customerId: string;
  attemptNumber: number;
  amount: number;
  currency: 'BDT';
  status: PaymentStatus;
  gateway: 'SSLCOMMERZ';
  transactionId: string;
  sessionKey?: string;
  gatewayPageUrl?: string;
  failureReason?: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface AuthConfig {
  googleEnabled: boolean;
  cloudinaryEnabled: boolean;
  sslCommerzEnabled: boolean;
  geminiEnabled: boolean;
}

export interface PublicImpact {
  completedPickups: number;
  collectedKg: number;
  recycledKg: number;
  activeCategories: number;
  activeAreas: number;
}

export interface MonthlyPoint {
  month: string;
  requests: number;
  revenue?: number;
  weightKg?: number;
  collectedKg?: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface AdminStats {
  counts: {
    customers: number;
    operators: number;
    admins: number;
    requests: number;
    paidPayments: number;
    revenue: number;
    totalWasteKg: number;
    recycledWasteKg: number;
    nonRecyclableKg: number;
  };
  statusDistribution: StatusCount[];
  categoryDistribution: Array<{ name: string; count: number; weightKg: number }>;
  areaDistribution: Array<{ name: string; requests: number; collectedKg: number }>;
  recyclingCenterPerformance: Array<{
    name: string;
    records: number;
    processedRecords: number;
    collectedKg: number;
    recyclableKg: number;
    nonRecyclableKg: number;
  }>;
  monthlySeries: MonthlyPoint[];
  recentRequests: PickupRequest[];
  activeCategories: number;
  activeAreas: number;
}

export interface CustomerStats {
  counts: {
    total: number;
    pending: number;
    requested: number;
    approved: number;
    scheduled: number;
    collected: number;
    awaitingPayment: number;
    paid: number;
    completed: number;
    cancelled: number;
    rejected: number;
  };
  totalSpent: number;
  paymentCount: number;
  recycledKg: number;
  collectedKg: number;
  monthlySeries: MonthlyPoint[];
  recentRequests: PickupRequest[];
  recentActivities: Array<{
    requestId: string;
    requestNumber: string;
    status: RequestStatus;
    note: string;
    at: string;
  }>;
}

export interface OperatorStats {
  counts: {
    total: number;
    approved: number;
    scheduled: number;
    collected: number;
    awaitingPayment: number;
    paid: number;
    completed: number;
  };
  statusDistribution: StatusCount[];
  categoryDistribution: Array<{ name: string; count: number; weightKg: number }>;
  collectedKg: number;
  recyclableKg: number;
  nonRecyclableKg: number;
  monthlySeries: MonthlyPoint[];
  recentRequests: PickupRequest[];
}
