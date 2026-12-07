/**
 * routes/billing.js — Billing, usage, checkout (Stripe-ready)
 *
 * POST /notify-interest     — Pro/Team waitlist (pricing.html)
 * POST /product-waitlist    — Dashboard product waitlist
 * GET  /billing/plan        — auth: current plan
 * GET  /billing/summary     — auth: plan + usage + limits
 * POST /billing/checkout    — auth: start upgrade checkout
 * POST /billing/portal      — auth: Stripe customer portal
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');

const db = require('../lib/db');
const { requireAuth } = require('../middleware/auth');
const { getBillingSummary, normalizePlan } = require('../lib/planLimits');
const { handleStripeEvent, listInvoices } = require('../lib/stripeBilling');
const { requireFeature } = require('../lib/planFeatures');
const { isPaymentsDisabled, isPublicBeta } = require('../lib/billingBypass');

/** Read the current time for billing. Returns the transformed text. */
function now() {
  return new Date().toISOString().replace('T', ' ').replace('Z', '');
}

const VALID_CHECKOUT_PLANS = ['pro', 'team'];
const PRICE_ENV = {
  pro_monthly:  process.env.STRIPE_PRICE_PRO_MONTHLY,
  pro_annual:   process.env.STRIPE_PRICE_PRO_ANNUAL,
  team_monthly: process.env.STRIPE_PRICE_TEAM_MONTHLY,
  team_annual:  process.env.STRIPE_PRICE_TEAM_ANNUAL,
};

/** Record interest. Returns an object containing duplicate. Accesses database state. */
async function _recordInterest({ email, plan, billing, product, userId }) {
  const normalised = email.toLowerCase().trim();
  const planVal    = (plan || 'pro').toLowerCase();
  const billingVal = billing === 'monthly' ? 'monthly' : 'annual';
  const productVal = product || null;

  const existing = await db.get(
    `SELECT id FROM upgrade_interest
     WHERE email = ? AND plan = ? AND COALESCE(product, '') = COALESCE(?, '')`,
    [normalised, planVal, productVal]
  );
  if (existing) return { duplicate: true };

  await db.run(
    `INSERT INTO upgrade_interest (id, email, plan, billing, product, user_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuidv4(), normalised, planVal, billingVal, productVal, userId || null, now()]
  );
  return { duplicate: false };
}

/** Create stripe checkout. Returns url from data. Performs a network request and writes the HTTP response. */
async function _createStripeCheckout({ user, plan, billing }) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) return null;

  const priceKey = `${plan}_${billing === 'monthly' ? 'monthly' : 'annual'}`;
  const priceId = PRICE_ENV[priceKey];
  if (!priceId) {
    console.warn(`[billing] Stripe price not configured for ${priceKey}`);
    return null;
  }

  const origin = process.env.APP_ORIGIN || 'http://localhost:3001';
  const params = new URLSearchParams({
    'mode': 'subscription',
    'success_url': `${origin}/checkout-success.html?session_id={CHECKOUT_SESSION_ID}`,
    'cancel_url': `${origin}/checkout-cancel.html`,
    'client_reference_id': user.id,
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    'customer_email': user.email,
  });

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const data = await res.json().catch(/** Handle a rejected create stripe checkout operation. */ () => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Stripe checkout failed');
  }
  return data.url;
}

// ── Public routes (mounted at app root in server.js) ─────────────────────────

const publicRouter = express.Router();

publicRouter.post('/notify-interest', /** Handle POST /notify-interest requests. Writes the HTTP response. */ async (req, res) => {
  const { email, plan, billing } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  try {
    const result = await _recordInterest({ email, plan, billing, product: null });
    res.status(result.duplicate ? 200 : 201).json({ ok: true, ...result });
  } catch (err) {
    console.error('[billing] notify-interest', err.message);
    res.status(500).json({ error: 'Could not save interest' });
  }
});

publicRouter.post('/product-waitlist', /** Handle POST /product-waitlist requests. Writes the HTTP response. */ async (req, res) => {
  const { email, product } = req.body || {};
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email required' });
  }
  if (!product) return res.status(400).json({ error: 'product is required' });
  try {
    const result = await _recordInterest({
      email, plan: 'waitlist', billing: 'annual', product,
    });
    res.status(result.duplicate ? 200 : 201).json({ ok: true, ...result });
  } catch (err) {
    console.error('[billing] product-waitlist', err.message);
    res.status(500).json({ error: 'Could not save interest' });
  }
});

// ── Authed routes ─────────────────────────────────────────────────────────────

const authedRouter = express.Router();
authedRouter.use(requireAuth);

authedRouter.get('/plan', /** Handle GET /plan requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  const user = await db.get(`SELECT plan FROM users WHERE id = ?`, [req.user.id]);
  res.json({ plan: user?.plan || 'free' });
});

authedRouter.get('/summary', /** Handle GET /summary requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  try {
    const user = await db.get(
      `SELECT plan, email, billing_cycle, stripe_customer_id FROM users WHERE id = ?`,
      [req.user.id]
    );
    const summary = await getBillingSummary(req.user.id, user?.plan);
    res.json({
      ...summary,
      email: user?.email,
      billing_cycle: user?.billing_cycle || null,
      has_stripe_customer: !!user?.stripe_customer_id,
    });
  } catch (err) {
    console.error('[billing] summary', err.message);
    res.status(500).json({ error: 'Could not load billing summary' });
  }
});

authedRouter.post('/checkout', /** Handle POST /checkout requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (isPaymentsDisabled()) {
    return res.json({
      mode: 'disabled',
      billing_disabled: true,
      message: 'Payments are disabled. No subscription is needed to use available beta tools.',
    });
  }
  const plan = normalizePlan(req.body?.plan);
  const billing = req.body?.billing === 'monthly' ? 'monthly' : 'annual';

  if (!VALID_CHECKOUT_PLANS.includes(plan)) {
    return res.status(400).json({ error: 'Invalid plan. Choose pro or team.' });
  }

  try {
    const user = await db.get(`SELECT id, email, plan FROM users WHERE id = ?`, [req.user.id]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (normalizePlan(user.plan) === plan) {
      return res.status(400).json({ error: 'You are already on this plan.' });
    }

    const stripeUrl = await _createStripeCheckout({ user, plan, billing });
    if (stripeUrl) {
      return res.json({ mode: 'stripe', url: stripeUrl });
    }

    const origin = process.env.APP_ORIGIN || 'http://localhost:3001';
    res.json({
      mode: 'preview',
      url: `${origin}/checkout.html?plan=${plan}&billing=${billing}`,
      message: 'Payments are not live yet — checkout preview only.',
    });
  } catch (err) {
    console.error('[billing] checkout', err.message);
    const origin = process.env.APP_ORIGIN || 'http://localhost:3001';
    if (/not configured|Stripe price/i.test(err.message || '')) {
      return res.json({
        mode: 'preview',
        url: `${origin}/checkout.html?plan=${plan}&billing=${billing}`,
        message: 'Payments are not live yet — checkout preview only.',
      });
    }
    res.status(502).json({ error: err.message || 'Checkout failed' });
  }
});

authedRouter.get('/invoices', /** Handle GET /invoices requests. Accesses database state and writes the HTTP response. */ async (req, res) => {
  if (isPublicBeta()) return res.json({ invoices: [] });
  try {
    const user = await db.get(
      `SELECT stripe_customer_id FROM users WHERE id = ?`,
      [req.user.id]
    );
    if (!user?.stripe_customer_id) {
      return res.json({ invoices: [] });
    }
    const invoices = await listInvoices(user.stripe_customer_id);
    res.json({ invoices });
  } catch (err) {
    console.error('[billing] invoices', err.message);
    res.status(500).json({ error: 'Could not load invoices' });
  }
});

authedRouter.post('/portal', /** Handle POST /portal requests. Performs a network request and accesses database state and writes the HTTP response. */ async (req, res) => {
  if (isPaymentsDisabled()) {
    return res.json({
      mode: 'disabled',
      billing_disabled: true,
      message: 'Payments are disabled during testing.',
    });
  }
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey) {
    return res.status(503).json({
      error: 'Billing portal is not available yet.',
      fallback_url: '/billing.html',
    });
  }

  const user = await db.get(
    `SELECT stripe_customer_id FROM users WHERE id = ?`,
    [req.user.id]
  );
  if (!user?.stripe_customer_id) {
    return res.status(400).json({ error: 'No billing account on file.' });
  }

  try {
    const origin = process.env.APP_ORIGIN || 'http://localhost:3001';
    const params = new URLSearchParams({
      customer: user.stripe_customer_id,
      return_url: `${origin}/billing.html`,
    });
    const r = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const data = await r.json().catch(/** Handle a rejected billing operation. */ () => ({}));
    if (!r.ok) throw new Error(data?.error?.message || 'Portal session failed');
    res.json({ url: data.url });
  } catch (err) {
    console.error('[billing] portal', err.message);
    res.status(502).json({ error: err.message || 'Could not open billing portal' });
  }
});

/** Server-side gate for React ZIP export (client must call before generating). */
authedRouter.post('/export/react', requireFeature('react_export'), /** Handle POST /export/react requests. Writes the HTTP response. */ (req, res) => {
  res.json({ ok: true, feature: 'react_export' });
});

/** Handle stripe webhook. Returns the result of res.status.json. Writes the HTTP response. */
async function handleStripeWebhook(req, res) {
  if (isPaymentsDisabled()) return res.status(503).json({ error: 'Billing disabled' });
  const sig = req.headers['stripe-signature'];
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;

  try {
    if (!secret) {
      return res.status(503).json({ error: 'Stripe webhook secret not configured' });
    }
    if (!sig) {
      return res.status(400).json({ error: 'Missing stripe-signature header' });
    }
    const crypto = require('crypto');
    const parts = Object.fromEntries(sig.split(',').map(/** Build a result tuple. */ p => {
      const [k, v] = p.split('=');
      return [k, v];
    }));
    const payload = req.body;
    const signed = parts.t + '.' + (Buffer.isBuffer(payload) ? payload.toString('utf8') : payload);
    const expected = crypto.createHmac('sha256', secret).update(signed).digest('hex');
    if (expected !== parts.v1) {
      return res.status(400).json({ error: 'Invalid signature' });
    }
    const json = Buffer.isBuffer(payload) ? payload.toString('utf8') : payload;
    event = JSON.parse(json);
    await handleStripeEvent(event);
    res.json({ received: true });
  } catch (err) {
    console.error('[billing] webhook', err.message);
    res.status(400).json({ error: err.message });
  }
}

module.exports = { publicRouter, authedRouter, handleStripeWebhook };
