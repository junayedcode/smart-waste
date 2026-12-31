import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertTransition,
  calculateFee,
  CANCELLABLE_STATUSES,
  generateRequestNumber,
  generateTransactionId,
  recyclingWeightsMatch,
  roundMoney,
  roundWeight,
  TIME_SLOTS,
} from '../src/utils/domain';

describe('domain fee calculation', () => {
  it('calculates estimated fee from saved price snapshots', () => {
    const fee = calculateFee(
      [
        { pricePerKg: 18, estimatedKg: 5, actualKg: null },
        { pricePerKg: 35, estimatedKg: 2.5, actualKg: null },
      ],
      'estimated'
    );
    assert.equal(fee, 177.5);
  });

  it('calculates final fee from actual weights using saved prices', () => {
    const fee = calculateFee(
      [
        { pricePerKg: 18, estimatedKg: 5, actualKg: 6.25 },
        { pricePerKg: 35, estimatedKg: 2.5, actualKg: 1.75 },
      ],
      'actual'
    );
    assert.equal(fee, 173.75);
  });

  it('uses zero for missing actual weights', () => {
    const fee = calculateFee([{ pricePerKg: 100, estimatedKg: 4, actualKg: null }], 'actual');
    assert.equal(fee, 0);
  });

  it('rounds money to 2 decimals and weight to 3 decimals', () => {
    assert.equal(roundMoney(10.005), 10.01);
    assert.equal(roundWeight(1.23456), 1.235);
  });

  it('accepts recycling weights only when both outcomes account for the actual weight', () => {
    assert.equal(recyclingWeightsMatch(4, 3.5, 0.5), true);
    assert.equal(recyclingWeightsMatch(4, 3, 0.5), false);
  });
});

describe('workflow transitions', () => {
  it('permits allowed transitions and rejects invalid ones', () => {
    assert.doesNotThrow(() => assertTransition('REQUESTED', ['REQUESTED'], 'approve'));
    assert.throws(() => assertTransition('COMPLETED', ['REQUESTED'], 'approve'), /Cannot approve/);
  });

  it('only allows cancellation before collection', () => {
    for (const status of ['REQUESTED', 'APPROVED', 'SCHEDULED']) {
      assert.ok(CANCELLABLE_STATUSES.includes(status as (typeof CANCELLABLE_STATUSES)[number]));
    }
    assert.ok(!CANCELLABLE_STATUSES.includes('COLLECTED' as (typeof CANCELLABLE_STATUSES)[number]));
    assert.ok(!CANCELLABLE_STATUSES.includes('PAID' as (typeof CANCELLABLE_STATUSES)[number]));
  });
});

describe('identifiers and constants', () => {
  it('generates unique request and transaction numbers', () => {
    const a = generateRequestNumber();
    const b = generateRequestNumber();
    assert.match(a, /^SW-\d{8}-[A-F0-9]{6}$/);
    assert.notEqual(a, b);

    const tran = generateTransactionId(a);
    assert.match(tran, /^SWPAY-\d{8}-[A-F0-9]{6}-[A-F0-9]{8}$/);
  });

  it('defines the three published pickup time slots', () => {
    assert.equal(TIME_SLOTS.length, 3);
    assert.ok(TIME_SLOTS[0].includes('Morning'));
  });
});
