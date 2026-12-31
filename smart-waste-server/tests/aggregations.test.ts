import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAreaCollectionPipeline,
  buildMonthlyCollectionPipeline,
  buildRecyclingCenterPerformancePipeline,
} from '../src/services/statsService';

describe('admin dashboard aggregation pipelines', () => {
  it('groups actual collection totals and request counts by saved area name', () => {
    const pipeline = buildAreaCollectionPipeline();
    assert.deepEqual(pipeline[1], {
      $group: {
        _id: '$areaSnapshot.name',
        requests: { $sum: 1 },
        collectedKg: { $sum: '$actualWeightKg' },
      },
    });
    assert.deepEqual(pipeline[0], {
      $addFields: { actualWeightKg: { $sum: { $ifNull: ['$items.actualKg', []] } } },
    });
  });

  it('groups real recyclable and non-recyclable weights by selected center', () => {
    const pipeline = buildRecyclingCenterPerformancePipeline();
    assert.deepEqual(pipeline[1], { $match: { 'items.recyclingCenterId': { $ne: null } } });
    assert.deepEqual(pipeline[2], {
      $group: {
        _id: '$items.recyclingCenterId',
        name: { $first: '$items.recyclingCenterName' },
        records: { $sum: 1 },
        processedRecords: { $sum: { $cond: [{ $eq: ['$items.processingStatus', 'PROCESSED'] }, 1, 0] } },
        collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
        recyclableKg: { $sum: { $ifNull: ['$items.recyclableKg', 0] } },
        nonRecyclableKg: { $sum: { $ifNull: ['$items.nonRecyclableKg', 0] } },
      },
    });
  });

  it('groups actual collected weight by the collection month', () => {
    const since = new Date('2025-01-01T00:00:00.000Z');
    const pipeline = buildMonthlyCollectionPipeline(since);
    assert.deepEqual(pipeline[0], { $match: { collectedAt: { $gte: since } } });
    assert.deepEqual(pipeline[2], {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$collectedAt' } },
        collectedKg: { $sum: { $ifNull: ['$items.actualKg', 0] } },
      },
    });
  });
});
