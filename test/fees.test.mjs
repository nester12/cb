import test from 'node:test';
import assert from 'node:assert/strict';
import { PLATFORMS, calculate, compare } from '../docs/assets/fees.js';
const base = { mode: 'price', amount: 20, postage: 0, buyerPaysPostage: true, cost: 0, trade: false, ads: false, category: 'clothes' };

test("eBay buyer fee matches eBay's own published examples", () => {
  for (const [price, total] of [[5, 5.45], [20, 21.5], [500, 516.7], [1500, 1536.7], [7500, 7586.7]])
    assert.equal(calculate('ebay', { ...base, amount: price }).buyerTotal, total);
});
test('private sellers keep everything on eBay and Vinted', () => {
  assert.equal(calculate('ebay', base).keep, 20);
  assert.equal(calculate('vinted', base).keep, 20);
});
test('Depop £10 sale costs 59p, matching Which?', () => assert.equal(calculate('depop', { ...base, amount: 10 }).feeTotal, 0.59));
test('Etsy £20 sale, worked by hand', () => {
  // .16 + 1.30 + 1.00 + .10 = 2.56, VAT .51
  assert.equal(calculate('etsy', base).feeTotal, 3.07);
});
test('eBay business £20 clothes sale, worked by hand', () => {
  // 2.38 + .40 + .07 = 2.85, VAT .57
  assert.equal(calculate('ebay', { ...base, trade: true }).feeTotal, 3.42);
});
test('eBay business per-order fee and trainers threshold', () => {
  const f = (amount, category) => PLATFORMS.ebay.fees(amount, 0, { trade: true, category });
  assert.equal(f(10, 'clothes')[1][1], 0.3);
  assert.equal(f(10.01, 'clothes')[1][1], 0.4);
  assert.equal(f(99, 'trainers')[0][1], 11.78);
  assert.equal(f(100, 'trainers')[0][1], 7);
});
test('tiered categories charge the lower rate only above the threshold', () =>
  assert.equal(PLATFORMS.ebay.fees(1000, 0, { trade: true, category: 'home' })[0][1], 99));
test('postage: neutral if buyer pays, deducted if seller pays, never on Vinted', () => {
  assert.equal(calculate('ebay', { ...base, postage: 3 }).keep, 20);
  assert.equal(calculate('ebay', { ...base, postage: 3, buyerPaysPostage: false }).keep, 17);
  assert.equal(calculate('vinted', { ...base, postage: 3, buyerPaysPostage: false }).keep, 20);
});
test('same-total mode never exceeds the budget and is within 2p of it', () => {
  for (const amount of [5, 12.34, 25, 80, 350, 5000]) for (const trade of [true, false])
    for (const r of compare({ ...base, mode: 'total', amount, postage: 3, trade })) {
      assert.ok(r.buyerTotal <= amount && r.buyerTotal > amount - 0.02, `${r.id} ${amount} ${r.buyerTotal}`);
    }
});
test('impossible budgets are flagged and sorted last', () => {
  const r = compare({ ...base, mode: 'total', amount: 3.5, postage: 3 });
  assert.equal(r.at(-1).possible, false);
});
