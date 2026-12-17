// Stage 8: the parish shop (repository): Bibles, missals, rosaries, scapulars, statues...
import crypto from 'node:crypto';
import { q, one, tx } from './db.js';
import { createNotification } from './push.js';
import { kickJobs } from './jobs.js';
import { naira } from './giving.js';

export const SHOP_ROLES = ['admin', 'finance', 'shop'];
export const ORDER_STATUS = { unpaid: 'Not paid', awaiting: 'Payment being confirmed', paid: 'Paid \u2013 being prepared', ready: 'Ready', completed: 'Completed', cancelled: 'Cancelled' };

const DEFAULTS = {
  on: true,
  pickup_note: 'Collect at the parish office or the repository after Mass.',
  delivery_on: false, delivery_fee_kobo: 150000, delivery_note: 'Delivery within Owerri only.',
  pay_at_office: true,
  unpaid_hours: 24,       // unpaid online/transfer orders are cancelled after this, and their items go back on the shelf
};
export const shopSettings = (parish) => ({ ...DEFAULTS, ...(parish?.shop_settings || {}) });

const CATEGORIES = [['\u{1F4D6}', 'Bibles & Missals'], ['\u{1F4FF}', 'Rosaries'], ['\u{1F3C5}', 'Scapulars & Medals'], ['\u271D', 'Crucifixes & Statues'], ['\u{1F4DA}', 'Books & Prayer books'], ['\u{1F56F}', 'Candles & Holy water'], ['\u{1F455}', 'Parish souvenirs']];
export async function ensureCategories(parishId) {
  const n = await one('SELECT COUNT(*)::int AS n FROM shop_categories WHERE parish_id = $1', [parishId]);
  if (n.n) return;
  for (const [i, [icon, name]] of CATEGORIES.entries()) await q('INSERT INTO shop_categories (parish_id, name, icon, sort_order) VALUES ($1,$2,$3,$4)', [parishId, name, icon, (i + 1) * 10]);
}

export class ShopError extends Error {}

/**
 * Turn a cart into an order. Stock is taken off the shelf immediately (in one transaction, so two
 * people can never buy the last rosary), and put back if the order is cancelled or never paid.
 * cart: [{ product_id, variant, qty }]
 */
export async function createOrder(ctx, cart, { fulfil, phone, address, note, payAtOffice }) {
  const s = shopSettings(ctx.parish);
  if (!Array.isArray(cart) || !cart.length) throw new ShopError('Your cart is empty.');
  if (cart.length > 30) throw new ShopError('Too many different items in one order.');
  if (fulfil === 'delivery' && !s.delivery_on) throw new ShopError('Delivery is not available. Please choose pickup.');
  if (fulfil === 'delivery' && String(address || '').trim().length < 8) throw new ShopError('Enter the delivery address.');
  if (payAtOffice && (!s.pay_at_office || fulfil === 'delivery')) throw new ShopError('Paying at the office is only for pickup orders.');
  const tel = String(phone || ctx.user.phone || '').trim().slice(0, 30);
  if (!tel) throw new ShopError('Enter a phone number so the parish can reach you.');

  return tx(async (t) => {
    const lines = [];
    for (const raw of cart) {
      const qty = Math.round(Number(raw.qty));
      if (!(qty >= 1 && qty <= 50)) throw new ShopError('Quantities must be between 1 and 50.');
      const p = await t.one('SELECT * FROM shop_products WHERE id = $1 AND parish_id = $2 AND active FOR UPDATE', [Number(raw.product_id) || 0, ctx.parish.id]);
      if (!p) throw new ShopError('An item in your cart is no longer available. Please remove it.');
      const variant = p.variants.length ? String(raw.variant || '') : null;
      if (p.variants.length && !p.variants.includes(variant)) throw new ShopError(`Choose the option for ${p.name}.`);
      if (p.stock !== null) {
        const already = lines.filter((l) => l.p.id === p.id).reduce((a, l) => a + l.qty, 0);
        if (p.stock < already + qty) throw new ShopError(p.stock - already > 0 ? `Only ${p.stock - already} ${p.name} left.` : `${p.name} is sold out.`);
      }
      lines.push({ p, variant, qty });
    }
    for (const l of lines) if (l.p.stock !== null) await t.q('UPDATE shop_products SET stock = stock - $2 WHERE id = $1', [l.p.id, l.qty]);
    const subtotal = lines.reduce((a, l) => a + Number(l.p.price_kobo) * l.qty, 0);
    const delivery = fulfil === 'delivery' ? Number(s.delivery_fee_kobo) || 0 : 0;
    const orderNo = `SH-${new Date(Date.now() + 3600e3).toISOString().slice(2, 10).replace(/-/g, '')}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const o = await t.one(`INSERT INTO shop_orders (parish_id, user_id, order_no, pay_at_office, fulfil, customer_name, phone, address, note, subtotal_kobo, delivery_kobo, total_kobo)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [ctx.parish.id, ctx.user.id, orderNo, Boolean(payAtOffice), fulfil === 'delivery' ? 'delivery' : 'pickup', ctx.user.name, tel,
        fulfil === 'delivery' ? String(address).trim().slice(0, 300) : null, String(note || '').trim().slice(0, 300) || null, subtotal, delivery, subtotal + delivery]);
    for (const l of lines) await t.q('INSERT INTO shop_order_items (order_id, product_id, name, variant, price_kobo, qty) VALUES ($1,$2,$3,$4,$5,$6)', [o.id, l.p.id, l.p.name, l.variant, l.p.price_kobo, l.qty]);
    return o;
  });
}

/** Cancel and put the items back on the shelf. Only orders not yet completed. */
export async function cancelOrder(orderId, reason = null) {
  const o = await tx(async (t) => {
    const o = await t.one(`UPDATE shop_orders SET status = 'cancelled', cancelled_at = now(), staff_note = COALESCE($2, staff_note)
      WHERE id = $1 AND status NOT IN ('completed','cancelled') RETURNING *`, [orderId, reason]);
    if (!o) return null;
    const items = await t.q('SELECT product_id, qty FROM shop_order_items WHERE order_id = $1', [o.id]);
    for (const i of items) if (i.product_id) await t.q('UPDATE shop_products SET stock = stock + $2 WHERE id = $1 AND stock IS NOT NULL', [i.product_id, i.qty]);
    return o;
  });
  return o;
}

export async function notifyOrder(o, title, body) {
  if (!o.user_id) return;
  await createNotification({ parishId: o.parish_id, userId: o.user_id, topic: 'general', title, body, url: `/app/shop/orders/${o.id}`, ref: `shop:${o.id}:${title}` }).then(() => kickJobs()).catch(() => {});
}
export async function notifyShopStaff(parishId, title, body, url, ref) {
  const staff = await q(`SELECT user_id FROM memberships WHERE parish_id = $1 AND status = 'active' AND role IN ('shop','finance','admin')`, [parishId]);
  for (const s of staff) await createNotification({ parishId, userId: s.user_id, topic: 'general', title, body, url, ref: `${ref}:${s.user_id}` }).catch(() => {});
  kickJobs();
}

/** Called from markPaid when a shop payment is received. */
export async function afterShopPaid(gift) {
  const o = await one(`UPDATE shop_orders SET status = 'paid', paid_at = now() WHERE id = $1 AND status IN ('unpaid','awaiting') RETURNING *`, [gift.purpose_id]);
  if (!o) return;
  // The member already gets the payment receipt notification (it opens the order), so only the shop team is told here.
  await notifyShopStaff(o.parish_id, `New paid order ${o.order_no}`, `${o.customer_name} \u00B7 ${naira(o.total_kobo)} \u00B7 ${o.fulfil}`, `/admin/shop/orders/${o.id}`, `shop-new:${o.id}`);
}
export async function afterShopRejected(gift) {
  await q(`UPDATE shop_orders SET status = 'unpaid' WHERE id = $1 AND status = 'awaiting'`, [gift.purpose_id]);
}

/** Worker job: cancel online/transfer orders left unpaid too long, and restock them. */
export async function expireUnpaidOrders() {
  const rows = await q(`SELECT o.id, o.parish_id, p.shop_settings FROM shop_orders o JOIN parishes p ON p.id = o.parish_id
    WHERE o.status = 'unpaid' AND NOT o.pay_at_office AND o.created_at < now() - make_interval(hours => COALESCE((p.shop_settings->>'unpaid_hours')::int, 24))
      AND NOT EXISTS (SELECT 1 FROM gifts g WHERE g.purpose = 'shop' AND g.purpose_id = o.id AND g.status IN ('reported','paid'))
    LIMIT 100`);
  for (const r of rows) {
    const o = await cancelOrder(r.id, 'Not paid in time.');
    if (o) await notifyOrder(o, `Order ${o.order_no} cancelled`, 'It was not paid in time, so the items went back on the shelf. You can order again any time.');
  }
  return rows.length;
}

export const orderItems = (orderId) => q('SELECT * FROM shop_order_items WHERE order_id = $1 ORDER BY id', [orderId]);
