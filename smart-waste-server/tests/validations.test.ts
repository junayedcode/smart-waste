import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { NextFunction, Request, Response } from 'express';
import { validate } from '../src/middlewares/validate';
import { imageUrlSchema, objectIdParamsSchema, objectIdSchema } from '../src/validations/common';
import { collectSchema, createRequestSchema, recyclingSchema } from '../src/validations/request';
import { recyclingCenterCreateSchema } from '../src/validations/recyclingCenter';
import { TIME_SLOTS } from '../src/utils/domain';

const idA = '507f1f77bcf86cd799439011';
const idB = '507f1f77bcf86cd799439012';

describe('shared validation schemas', () => {
  it('accepts 24-character hex identifiers and rejects invalid ones', () => {
    assert.equal(objectIdSchema.safeParse(idA).success, true);
    assert.equal(objectIdSchema.safeParse('not-an-id').success, false);
  });

  it('validates Express route params through the shared middleware', () => {
    const req = { params: { id: idA } } as Request;
    let validationError: unknown;
    validate(objectIdParamsSchema, 'params')(req, {} as Response, ((err?: unknown) => { validationError = err; }) as NextFunction);
    assert.equal(validationError, undefined);
    assert.equal(req.params.id, idA);

    const invalidReq = { params: { id: 'not-an-id' } } as Request;
    validate(objectIdParamsSchema, 'params')(invalidReq, {} as Response, ((err?: unknown) => { validationError = err; }) as NextFunction);
    assert.notEqual(validationError, undefined);
  });

  it('accepts http(s) URLs and local /images assets only', () => {
    assert.equal(imageUrlSchema.safeParse('https://res.cloudinary.com/demo/image/upload/x.jpg').success, true);
    assert.equal(imageUrlSchema.safeParse('/images/category-paper.svg').success, true);
    assert.equal(imageUrlSchema.safeParse('javascript:alert(1)').success, false);
    assert.equal(imageUrlSchema.safeParse('/etc/passwd').success, false);
  });
});

describe('pickup request validation', () => {
  const validInput = {
    areaId: idA,
    items: [{ categoryId: idB, estimatedKg: 5 }],
    address: { street: '12 Green Road', city: 'Dhaka' },
    preferredDate: new Date(Date.now() + 86400000).toISOString(),
    preferredTimeSlot: TIME_SLOTS[0],
  };

  it('accepts a well-formed request', () => {
    assert.equal(createRequestSchema.safeParse(validInput).success, true);
  });

  it('rejects duplicate categories', () => {
    const result = createRequestSchema.safeParse({
      ...validInput,
      items: [
        { categoryId: idB, estimatedKg: 2 },
        { categoryId: idB, estimatedKg: 3 },
      ],
    });
    assert.equal(result.success, false);
  });

  it('requires positive estimated weight and a valid time slot', () => {
    assert.equal(createRequestSchema.safeParse({ ...validInput, items: [{ categoryId: idB, estimatedKg: 0 }] }).success, false);
    assert.equal(createRequestSchema.safeParse({ ...validInput, preferredTimeSlot: 'Midnight' }).success, false);
  });
});

describe('operator workflow validation', () => {
  it('allows collection without proof image or notes', () => {
    const base = { items: [{ itemId: idA, actualKg: 4 }] };
    assert.equal(collectSchema.safeParse(base).success, true);
    assert.equal(
      collectSchema.safeParse({ ...base, proofImageUrl: 'https://res.cloudinary.com/demo/proof.jpg', notes: 'Weighed on site' }).success,
      true
    );
  });

  it('accepts recycling breakdown rows with processed flag', () => {
    const result = recyclingSchema.safeParse({
      items: [{ itemId: idA, recyclableKg: 3.5, nonRecyclableKg: 0.5, processed: true }],
      notes: 'Sorted and baled',
    });
    assert.equal(result.success, true);
  });

  it('rejects negative recycling weights', () => {
    const result = recyclingSchema.safeParse({
      items: [{ itemId: idA, recyclableKg: -1, nonRecyclableKg: 5, processed: true }],
      notes: 'Sorted',
    });
    assert.equal(result.success, false);
  });

  it('accepts an optional MongoDB recycling center ID and rejects invalid IDs', () => {
    const base = {
      items: [{ itemId: idA, recyclableKg: 3, nonRecyclableKg: 1, processed: false }],
      notes: 'Sorted for processing',
    };
    assert.equal(recyclingSchema.safeParse({
      ...base,
      items: [{ ...base.items[0], recyclingCenterId: idB }],
    }).success, true);
    assert.equal(recyclingSchema.safeParse({
      ...base,
      items: [{ ...base.items[0], recyclingCenterId: 'invalid' }],
    }).success, false);
  });
});

describe('recycling center validation', () => {
  it('requires a valid center name, city and address', () => {
    assert.equal(
      recyclingCenterCreateSchema.safeParse({ name: 'Green Recovery', city: 'Dhaka', address: '12 Recycling Road' }).success,
      true
    );
    assert.equal(
      recyclingCenterCreateSchema.safeParse({ name: 'x', city: 'Dhaka', address: '12 Recycling Road' }).success,
      false
    );
  });
});
