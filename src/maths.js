// The café is invented. These are its assumptions, per order and per day.
const FIXED = 420;
const KIND = { dine: { price: 6, goods: 1.8, staff: 1, pack: 0 }, take: { price: 4, goods: 1.2, staff: .8, pack: .2 }, app: { price: 9, goods: 3.1, staff: 1.4, pack: .7, fee: .3, promo: .2 } };
export const PLAN = {
  now:   { n: { dine: 60, take: 70, app: 110 } },
  price: { n: { dine: 55, take: 64, app: 101 }, up: 1.1 },
  hire:  { n: { dine: 85, take: 90, app: 110 }, extra: 110 },
  fix:   { n: { dine: 80, take: 85, app: 55 }, app: { price: 11, promo: 0 } }
};
export function result(id) {
  const p = PLAN[id], each = {}; let total = -FIXED - (p.extra || 0), orders = 0;
  for (const k in KIND) {
    const c = { fee: 0, promo: 0, ...KIND[k], ...(k === 'app' ? p.app : {}) }, price = c.price * (p.up || 1);
    each[k] = price * (1 - c.fee - c.promo) - c.goods - c.staff - c.pack;
    total += each[k] * p.n[k]; orders += p.n[k];
  }
  return { each, total: Math.round(total), orders };
}
