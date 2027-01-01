import { getAuth } from '../config/auth';
import { PickupRequestModel } from '../models/PickupRequest';
import { UserModel, type IUser } from '../models/User';
import mongoose from 'mongoose';
import { ApiError } from '../utils/apiError';
import { buildPaginationMeta } from '../utils/apiResponse';

export async function createOperator(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  const email = input.email.toLowerCase();
  const exists = await UserModel.findOne({ email }).lean();
  if (exists) throw ApiError.conflict('An account with this email already exists');

  // Better Auth handles password hashing (scrypt) and creates the session/account records.
  // The admin endpoint does NOT return the created session token.
  const auth = await getAuth();
  const result = await auth.api.signUpEmail({
    body: { name: input.name, email, password: input.password },
  });
  if (!result?.user?.id) throw ApiError.badRequest('Could not create operator account');

  const operator = await UserModel.findByIdAndUpdate(
    String(result.user.id),
    { $set: { role: 'operator', isActive: true, ...(input.phone ? { phone: input.phone } : {}) } },
    { new: true }
  ).lean();
  if (!operator) throw ApiError.conflict('Could not assign the operator role to the new account');

  return operator;
}

export async function listOperators(query: {
  page?: number;
  limit?: number;
  active?: boolean;
  search?: string;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const filter: Record<string, unknown> = { role: 'operator' };
  if (query.active !== undefined) filter.isActive = query.active;
  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [operators, total, assignmentCounts] = await Promise.all([
    UserModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    UserModel.countDocuments(filter),
    PickupRequestModel.aggregate<{ _id: string; total: number; active: number }>([
      { $match: { assignedOperatorId: { $ne: null } } },
      {
        $group: {
          _id: '$assignedOperatorId',
          total: { $sum: 1 },
          active: {
            $sum: {
              $cond: [{ $in: ['$status', ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID']] }, 1, 0],
            },
          },
        },
      },
    ]),
  ]);

  const countMap = new Map(assignmentCounts.map((c) => [c._id, c]));
  const items = operators.map((op) => ({
    ...op,
    assignedRequests: countMap.get(String(op._id))?.total ?? 0,
    activeRequests: countMap.get(String(op._id))?.active ?? 0,
  }));
  return { items, meta: buildPaginationMeta(total, page, limit) };
}

export async function getOperator(id: string) {
  const operator = await UserModel.findOne({ _id: id, role: 'operator' }).lean();
  if (!operator) throw ApiError.notFound('Operator not found');
  const [assignedRequests, activeRequests, completedRequests] = await Promise.all([
    PickupRequestModel.countDocuments({ assignedOperatorId: id }),
    PickupRequestModel.countDocuments({
      assignedOperatorId: id,
      status: { $in: ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID'] },
    }),
    PickupRequestModel.countDocuments({ assignedOperatorId: id, status: 'COMPLETED' }),
  ]);
  return { ...operator, assignedRequests, activeRequests, completedRequests };
}

export async function updateOperator(
  id: string,
  input: { name?: string; phone?: string; isActive?: boolean }
) {
  const operator = await UserModel.findOne({ _id: id, role: 'operator' }).lean();
  if (!operator) throw ApiError.notFound('Operator not found');

  if (input.isActive === false) {
    const activeAssigned = await PickupRequestModel.exists({
      assignedOperatorId: id,
      status: { $in: ['APPROVED', 'SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID'] },
    });
    if (activeAssigned) {
      throw ApiError.conflict('Reassign or complete this operator’s active requests before deactivating them');
    }
  }

  const updated = await UserModel.findOneAndUpdate(
    { _id: id, role: 'operator' },
    { $set: input },
    { new: true }
  ).lean();
  return updated;
}

export async function listActiveOperators(): Promise<IUser[]> {
  return UserModel.find({ role: 'operator', isActive: true }).sort({ name: 1 }).lean();
}

export async function deleteOperator(id: string) {
  const operator = await UserModel.findOne({ _id: id, role: 'operator' }).lean();
  if (!operator) throw ApiError.notFound('Operator not found');

  const requestCount = await PickupRequestModel.countDocuments({ assignedOperatorId: id });
  if (requestCount > 0) {
    throw ApiError.conflict('Cannot delete an operator who has assigned pickup requests. Deactivate the account instead.');
  }

  const db = mongoose.connection.db;
  if (db) {
    await Promise.all([
      db.collection('session').deleteMany({ userId: id }),
      db.collection('account').deleteMany({ userId: id }),
      db.collection('user').deleteOne({ _id: new mongoose.Types.ObjectId(id) }).catch(async () => {
        await db.collection('user').deleteOne({ id });
      }),
    ]);
  } else {
    await UserModel.deleteOne({ _id: id, role: 'operator' });
  }
  return { deleted: true };
}

