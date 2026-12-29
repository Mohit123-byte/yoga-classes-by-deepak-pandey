/**
 * Netlify Serverless Function: Create Multi-Currency Razorpay Order
 * ---------------------------------------------------------------------------
 * Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET strictly from `process.env`.
 * Never hardcode API secrets in frontend files.
 *
 * Endpoint: POST /.netlify/functions/create-order
 * Body:     { planId, currency: "INR"|"USD"|"GBP"|"EUR"|"AED"|"AUD", customer: { name, email, whatsapp } }
 */

const PLAN_PRICES = {
  trial:     { INR: 799,  USD: 11,  GBP: 11,   EUR: 11,  AED: 49,  AUD: 19  },
  group1:    { INR: 999,  USD: 12,  GBP: 9.40, EUR: 12,  AED: 18,  AUD: 19  },
  group10:   { INR: 1999, USD: 99,  GBP: 75,   EUR: 99,  AED: 152, AUD: 149 },
  private1:  { INR: 4999, USD: 23,  GBP: 18,   EUR: 22,  AED: 85,  AUD: 35  },
  quarterly: { INR: 5999, USD: 65,  GBP: 52,   EUR: 60,  AED: 240, AUD: 99  },
  annual:    { INR: 8999, USD: 199, GBP: 159,  EUR: 185, AED: 730, AUD: 305 }
};

const PLAN_NAMES = {
  trial: "Paid Trial Class",
  group1: "Group Yoga — 1 Session",
  group10: "Group Yoga — 10 Sessions / Monthly",
  private1: "Private 1-on-1 — 1 Session",
  quarterly: "Quarterly Transformation",
  annual: "Annual Wellness Pass"
};

const PLAN_ALIASES = {
  "paid-trial": "trial",
  "group-single": "group1",
  "monthly-group": "group10",
  "private-single": "private1",
  "quarterly-transformation": "quarterly",
  "annual-mastery": "annual"
};

const SUPPORTED_CURRENCIES = ["INR", "USD", "GBP", "EUR", "AED", "AUD"];

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    },
    body: JSON.stringify(payload)
  };
}

exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method Not Allowed. Use POST." });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  const isPlaceholder =
    !keyId ||
    !keySecret ||
    keyId.includes("your_key_id_here") ||
    keySecret.includes("your_razorpay_key_secret_here");

  if (isPlaceholder) {
    return jsonResponse(503, {
      configured: false,
      error: "Razorpay credentials are not configured in environment variables yet."
    });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (_) {
    return jsonResponse(400, { error: "Invalid JSON request body." });
  }

  const { planId, currency = "INR", country = "IN", customer = {} } = body;
  const resolvedPlanId = PLAN_PRICES[planId] ? planId : PLAN_ALIASES[planId];
  const priceMap = resolvedPlanId ? PLAN_PRICES[resolvedPlanId] : null;

  if (!priceMap) {
    return jsonResponse(400, { error: "Invalid membership plan selected." });
  }

  const normalizedCurrency = String(currency || "INR").toUpperCase();
  if (!SUPPORTED_CURRENCIES.includes(normalizedCurrency)) {
    return jsonResponse(400, { error: `Unsupported currency: ${normalizedCurrency}` });
  }

  const majorAmount = priceMap[normalizedCurrency];
  if (typeof majorAmount !== "number" || majorAmount <= 0) {
    return jsonResponse(400, { error: `Selected plan is not available in ${normalizedCurrency}.` });
  }
  const amountSubunits = Math.round(majorAmount * 100);
  const resolvedPlanName = PLAN_NAMES[resolvedPlanId] || resolvedPlanId;

  const customerName = String(customer.name || "").trim();
  const customerEmail = String(customer.email || "").trim();
  const customerWhatsapp = String(customer.whatsapp || "").trim();

  if (!customerName || !customerEmail || !customerWhatsapp) {
    return jsonResponse(400, { error: "Full name, email address, and WhatsApp number are required." });
  }

  const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const receipt = `dp_${resolvedPlanId.slice(0, 8)}_${Date.now()}`;

  try {
    const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: amountSubunits,
        currency: normalizedCurrency,
        receipt,
        notes: {
          studio: "Yoga Classes by Deepak Pandey",
          planId: resolvedPlanId,
          planName: resolvedPlanName,
          currency: normalizedCurrency,
          country: String(country || "IN"),
          studentName: customerName,
          studentEmail: customerEmail,
          studentWhatsapp: customerWhatsapp
        }
      })
    });

    const orderData = await razorpayRes.json();

    if (!razorpayRes.ok) {
      return jsonResponse(razorpayRes.status, {
        configured: true,
        error: (orderData.error && orderData.error.description) || "Razorpay order creation failed."
      });
    }

    // Only return public keyId + order details; never expose keySecret
    return jsonResponse(200, {
      configured: true,
      keyId,
      orderId: orderData.id,
      amount: orderData.amount,
      currency: orderData.currency,
      planName: resolvedPlanName
    });
  } catch (err) {
    return jsonResponse(500, {
      configured: true,
      error: "Unexpected server error while contacting Razorpay."
    });
  }
};
