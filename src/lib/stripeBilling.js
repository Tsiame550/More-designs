/**
 * stripeBilling.js — Stripe webhook + invoice helpers
 */

'use strict';

const db = require('./db');
const { normalizePlan } = require('./planLimits');

/** Compute stripe key. */
function stripeKey() {
  return process.env.STRIPE_SECRET_KEY || '';
}

/** Compute plan from price id. */
function planFromPriceId(priceId) {
  if (!priceId) return null;
  const map = {};
  if (process.env.STRIPE_PRICE_PRO_MONTHLY) map[process.env.STRIPE_PRICE_PRO_MONTHLY] = 'pro';
  if (process.env.STRIPE_PRICE_PRO_ANNUAL) map[process.env.STRIPE_PRICE_PRO_ANNUAL] = 'pro';
  if (process.env.STRIPE_PRICE_TEAM_MONTHLY) map[process.env.STRIPE_PRICE_TEAM_MONTHLY] = 'team';
  if (process.env.STRIPE_PRICE_TEAM_ANNUAL) map[process.env.STRIPE_PRICE_TEAM_ANNUAL] = 'team';
  return map[priceId] || null;
}

/** Compute stripe get. Returns data. Performs a network request and writes the HTTP response. */
async function stripeGet(path) {
  const key = stripeKey();
  if (!key) return null;
  const res = await fetch('https://api.stripe.com/v1' + path, {
    headers: { Authorization: 'Bearer ' + key },
  });
  const data = await res.json().catch(/** Handle a rejected stripe get operation. */ () => ({}));
  if (!res.ok) throw new Error(data?.error?.message || 'Stripe API error');
  return data;
}

/** Update user billing. Accesses database state. */
async function updateUserBilling(userId, { plan, stripeCustomerId, billingCycle, subscriptionId }) {
  const ts = new Date().toISOString().replace('T', ' ').replace('Z', '');
  await db.run(
    `UPDATE users SET
       plan = COALESCE(?, plan),
       stripe_customer_id = COALESCE(?, stripe_customer_id),
       billing_cycle = COALESCE(?, billing_cycle),
       stripe_subscription_id = COALESCE(?, stripe_subscription_id),
       updated_at = ?
     WHERE id = ?`,
    [
      plan || null,
      stripeCustomerId || null,
      billingCycle || null,
      subscriptionId || null,
      ts,
      userId,
    ]
  );
}

/** Handle stripe event. Accesses database state. */
async function handleStripeEvent(event) {
  const type = event?.type;
  const obj = event?.data?.object || {};

  if (type === 'checkout.session.completed') {
    const editionId = obj.metadata && obj.metadata.edition_id;
    if (obj.mode === 'payment' && editionId) {
      const { createGrantForEdition } = require('./entitlements');
      await createGrantForEdition({
        editionId,
        stripeSessionId: obj.id,
        purchaserEmail: obj.customer_details?.email || obj.customer_email || null,
      });
      return;
    }

    const userId = obj.client_reference_id;
    const customerId = obj.customer;
    const subscriptionId = obj.subscription;
    if (!userId) return;

    let plan = 'pro';
    let billingCycle = 'annual';
    if (subscriptionId) {
      try {
        const sub = await stripeGet('/subscriptions/' + subscriptionId);
        const priceId = sub?.items?.data?.[0]?.price?.id;
        plan = planFromPriceId(priceId) || 'pro';
        billingCycle = sub?.items?.data?.[0]?.price?.recurring?.interval === 'month' ? 'monthly' : 'annual';
      } catch (_) {}
    }
    await updateUserBilling(userId, {
      plan: normalizePlan(plan),
      stripeCustomerId: customerId,
      billingCycle,
      subscriptionId,
    });
    return;
  }

  if (type === 'customer.subscription.updated' || type === 'customer.subscription.created') {
    const customerId = obj.customer;
    const status = obj.status;
    const priceId = obj.items?.data?.[0]?.price?.id;
    const plan = planFromPriceId(priceId) || 'pro';
    const billingCycle = obj.items?.data?.[0]?.price?.recurring?.interval === 'month' ? 'monthly' : 'annual';
    const user = await db.get(`SELECT id FROM users WHERE stripe_customer_id = ?`, [customerId]);
    if (!user) return;
    if (status === 'active' || status === 'trialing') {
      await updateUserBilling(user.id, {
        plan: normalizePlan(plan),
        billingCycle,
        subscriptionId: obj.id,
      });
    } else if (status === 'past_due') {
      // Grace period — keep paid plan until Stripe cancels or marks unpaid
      await updateUserBilling(user.id, {
        plan: normalizePlan(plan),
        billingCycle,
        subscriptionId: obj.id,
      });
    } else if (status === 'canceled' || status === 'unpaid') {
      await updateUserBilling(user.id, { plan: 'free', billingCycle: null, subscriptionId: null });
    }
    return;
  }

  if (type === 'customer.subscription.deleted') {
    const customerId = obj.customer;
    const user = await db.get(`SELECT id FROM users WHERE stripe_customer_id = ?`, [customerId]);
    if (user) {
      await updateUserBilling(user.id, { plan: 'free', billingCycle: null, subscriptionId: null });
    }
  }
}

/** Compute list invoices. Returns the result of map. */
async function listInvoices(stripeCustomerId, limit = 12) {
  if (!stripeKey() || !stripeCustomerId) return [];
  const data = await stripeGet(
    `/invoices?customer=${encodeURIComponent(stripeCustomerId)}&limit=${limit}`
  );
  return (data?.data || []).map(/** Build a result with id, number, status, amount_due, currency, created. */ inv => ({
    id: inv.id,
    number: inv.number,
    status: inv.status,
    amount_due: inv.amount_due,
    currency: inv.currency,
    created: inv.created,
    hosted_invoice_url: inv.hosted_invoice_url,
    invoice_pdf: inv.invoice_pdf,
  }));
}

module.exports = {
  handleStripeEvent,
  listInvoices,
  updateUserBilling,
  planFromPriceId,
};
