import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateBundleSimulation, priceForExactPack } from '../src/portfolio/bundlePricing.ts';

test('only matches actual pack sizes; bundle tiers do not invent an abon mapping', () => {
 assert.equal(priceForExactPack([{label:'80g', price:39000}, {label:'125g', price:56000}], '125g'), 56000);
 assert.equal(priceForExactPack([{label:'50g', price:38000}, {label:'100g', price:68000}], '80g'), null);
 assert.equal(priceForExactPack([{label:'50g', price:38000}, {label:'100g', price:68000}], '100g'), 68000);
});

test('calculates contribution and break-even using totals and percentage fees', () => {
 const result = calculateBundleSimulation({ sellingPrices: [40000, 50000, 30000], hpp: [10000, 20000, 10000], map: [30000, 42000, 25000], discountPercent: 10, feePercent: 10, packaging: 3000, voucher: 2000, advertising: 1000 });
 assert.equal(result.normal, 120000); assert.equal(result.finalPrice, 108000); assert.equal(result.savings, 12000); assert.equal(result.fees, 10800); assert.equal(result.profit, 51200); assert.ok(Math.abs((result.breakEven ?? 0) - 46000 / .9) < 0.001);
 assert.deepEqual(result.mapChecks.map(x => x.belowInput), [false, false, false]);
});

test('missing values and zero denominators do not become verified zeroes', () => {
 const result = calculateBundleSimulation({ sellingPrices: [100, null], hpp: [null, 0], map: [null, 10], discountPercent: 10, feePercent: 100, packaging: 0, voucher: 0, advertising: 0 });
 assert.equal(result.normal, null); assert.equal(result.finalPrice, null); assert.equal(result.breakEven, null); assert.equal(result.mapChecks[0].belowInput, null); assert.equal(result.mapChecks[1].belowInput, null);
});

test('flags a below-floor allocation and a break-even deficit', () => {
 const result = calculateBundleSimulation({ sellingPrices: [100], hpp: [110], map: [95], discountPercent: 10, feePercent: 0, packaging: 0, voucher: 0, advertising: 0 });
 assert.equal(result.mapChecks[0].belowInput, true); assert.ok((result.maxDiscount ?? 0) < 0);
});
