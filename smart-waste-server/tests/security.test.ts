import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Types } from 'mongoose';
import { createApp } from '../src/app';
import type { AuthUser } from '../src/types';
import { assertCustomerOwnsPayment } from '../src/utils/paymentAccess';
import { resolveSecret, validateProductionSecrets } from '../src/utils/envSecrets';
import { ApiError } from '../src/utils/apiError';
import {
  buildPaidPaymentClaim,
  validateFailedGatewayPayment,
  validateGatewayPayment,
} from '../src/utils/paymentValidation';
import { PaymentModel } from '../src/models/Payment';
import { UserModel } from '../src/models/User';
import { isValidImageBuffer } from '../src/utils/uploadValidation';

const customerA: AuthUser = {
  id: 'customer-a',
  name: 'Customer A',
  email: 'a@example.test',
  role: 'customer',
  isActive: true,
};

describe('payment ownership authorization', () => {
  const payment = { customerId: 'customer-a' };

  it('allows a customer to access their own payment for verify and fail actions', () => {
    assert.doesNotThrow(() => assertCustomerOwnsPayment(payment, customerA));
  });

  it('rejects cross-customer payment verify and fail access with not found', () => {
    const otherCustomer = { ...customerA, id: 'customer-b' };
    for (const action of ['verify', 'fail']) {
      assert.throws(
        () => assertCustomerOwnsPayment(payment, otherCustomer),
        (error: unknown) => error instanceof ApiError && error.statusCode === 404,
        `${action} must not expose or mutate another customer's payment`
      );
    }
  });

  it('does not allow non-customer callers through the customer payment guard', () => {
    const operator = { ...customerA, role: 'operator' as const };
    assert.throws(() => assertCustomerOwnsPayment(payment, operator), (error: unknown) =>
      error instanceof ApiError && error.statusCode === 404
    );
  });
});

describe('Better Auth MongoDB user identifiers', () => {
  it('casts string Better Auth IDs to BSON ObjectIds for role and profile lookups', () => {
    const id = new Types.ObjectId().toHexString();
    assert.equal(UserModel.schema.path('_id').instance, 'ObjectId');
    assert.equal(String(UserModel.findById(id).cast()._id), id);
    assert.equal(String(UserModel.findOne({ _id: id, role: 'operator' }).cast()._id), id);
  });
});

describe('authentication rate limiter placement', () => {
  it('limits requests before the Better Auth handler runs', async () => {
    let handlerCalls = 0;
    const app = createApp((_req, res) => {
      handlerCalls += 1;
      res.sendStatus(200);
    });
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once('listening', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');

    try {
      let lastStatus = 0;
      for (let i = 0; i < 101; i += 1) {
        const response = await fetch(`http://127.0.0.1:${address.port}/api/auth/test`);
        lastStatus = response.status;
        await response.arrayBuffer();
      }
      assert.equal(lastStatus, 429);
      assert.equal(handlerCalls, 100);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
  });
});

describe('signing secret validation', () => {
  it('fails when a signing secret is missing in any environment', () => {
    assert.throws(() => resolveSecret('JWT_SECRET', undefined, true), /Missing required environment variable/);
    assert.throws(() => resolveSecret('BETTER_AUTH_SECRET', undefined, false), /Missing required environment variable/);
  });

  it('rejects short and placeholder production secrets', () => {
    assert.throws(() => resolveSecret('JWT_SECRET', 'too-short', true), /at least 32 characters/);
    assert.throws(
      () => resolveSecret('BETTER_AUTH_SECRET', 'replace-with-a-32-char-random-secret', true),
      /non-placeholder secret/
    );
  });

  it('rejects reused production signing secrets', () => {
    const secret = 'a-secure-random-secret-that-is-at-least-32-chars';
    assert.throws(() => validateProductionSecrets(secret, secret), /must be different/);
  });

});

describe('SSLCommerz verification fields', () => {
  const payment = { transactionId: 'SWPAY-1', amount: 125.5, gateway: 'SSLCOMMERZ' as const };
  const validResponse = {
    status: 'VALID',
    tran_id: 'SWPAY-1',
    val_id: 'gateway-validation-1',
    store_id: 'configured-store',
    currency: 'BDT',
    amount: '125.50',
  };

  it('accepts a matching server-validated transaction', () => {
    assert.doesNotThrow(() => validateGatewayPayment(payment, validResponse, 'gateway-validation-1', 'configured-store'));
  });

  it('requires the transaction, validation ID, store, currency and amount to match', () => {
    const cases = [
      { ...validResponse, tran_id: '' },
      { ...validResponse, val_id: 'different-id' },
      { ...validResponse, store_id: 'different-store' },
      { ...validResponse, currency: '' },
      { ...validResponse, amount: '125.51' },
    ];
    for (const response of cases) {
      assert.throws(() => validateGatewayPayment(payment, response, 'gateway-validation-1', 'configured-store'), ApiError);
    }
  });

  it('claims only a pending payment and makes gateway validation IDs unique', () => {
    const claim = buildPaidPaymentClaim(new Types.ObjectId(), validResponse, new Date('2025-01-01T00:00:00.000Z'));
    assert.equal(claim.filter.status, 'PENDING');
    assert.equal(claim.update.$set.status, 'PAID');
    assert.equal(claim.update.$set.validatedValId, 'gateway-validation-1');

    const hasUniqueValidationId = PaymentModel.schema.indexes().some(([keys, options]) =>
      keys.validatedValId === 1 && options.unique === true && options.sparse === true
    );
    assert.equal(hasUniqueValidationId, true);

    const hasRequestHistoryIndex = PaymentModel.schema.indexes().some(([keys]) =>
      keys.requestId === 1 && keys.createdAt === -1
    );
    assert.equal(hasRequestHistoryIndex, true);
  });

  it('marks a payment failed only when the authenticated gateway query confirms a matching failed transaction', () => {
    const failed = { ...validResponse, status: 'FAILED' };
    assert.doesNotThrow(() => validateFailedGatewayPayment(payment, { APIConnect: 'DONE', element: [failed] }));

    const invalidQueries = [
      { APIConnect: 'FAILED', element: [failed] },
      { APIConnect: 'DONE', element: [{ ...failed, tran_id: 'other-transaction' }] },
      { APIConnect: 'DONE', element: [{ ...failed, amount: '125.49' }] },
      { APIConnect: 'DONE', element: [{ ...failed, currency: 'USD' }] },
      { APIConnect: 'DONE', element: [{ ...failed, status: 'PENDING' }] },
      { APIConnect: 'DONE', element: [failed, { ...failed, status: 'PENDING' }] },
    ];
    for (const query of invalidQueries) {
      assert.throws(() => validateFailedGatewayPayment(payment, query), ApiError);
    }
  });

  it('accepts gateway-confirmed cancellation and expiry as final retryable outcomes', () => {
    for (const status of ['CANCELLED', 'EXPIRED', 'UNATTEMPTED']) {
      const transaction = validateFailedGatewayPayment(payment, {
        APIConnect: 'DONE',
        element: [{ tran_id: payment.transactionId, status, amount: '125.50', currency: 'BDT' }],
      });
      assert.equal(transaction.status, status);
    }
  });

  it('does not accept a browser-reported failure when the gateway reports success', () => {
    assert.equal(
      validateFailedGatewayPayment(payment, { APIConnect: 'DONE', element: [validResponse] }).status,
      'VALID'
    );
  });
});

describe('uploaded image content validation', () => {
  it('accepts matching JPG, PNG and WEBP signatures', () => {
    assert.equal(isValidImageBuffer(Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg'), true);
    assert.equal(isValidImageBuffer(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), 'image/png'), true);
    assert.equal(isValidImageBuffer(Buffer.from('RIFF0000WEBP', 'ascii'), 'image/webp'), true);
  });

  it('rejects unsupported or MIME-mismatched file contents', () => {
    assert.equal(isValidImageBuffer(Buffer.from('<svg/>'), 'image/png'), false);
    assert.equal(isValidImageBuffer(Buffer.from([0xff, 0xd8, 0xff]), 'image/png'), false);
  });
});
