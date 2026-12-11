/**
 * Netlify Serverless Function: Create Multi-Currency Razorpay Order
 * ---------------------------------------------------------------------------
 * Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET strictly from `process.env`.
 * Never hardcode API secrets in frontend files.
 *
 * Endpoint: POST /.netlify/functions/create-order
 * Body:     { planId, currency: "INR"|"USD"|"GBP"|"EUR"|"AED"|"AUD", customer: { name, email, whatsapp } }
 */

const PLANS = {
  "monthly-group": {
    name: "Monthly Group Batch",
    amounts: { INR: 999, USD: 19, GBP: 15, EUR: 17, AED: 69, AUD: 29 }
  },
  "quarterly-transformation": {
    name: "Quarterly Transformation",
    amounts: { INR: 2499, USD: 49, GBP: 39, EUR: 45, AED: 179, AUD: 75 }
  },
  "annual-mastery": {
    name: "Annual Wellness Pass",
    amounts: { INR: 7999, USD: 149, GBP: 119, EUR: 139, AED: 549, AUD: 229 }
  },
  "personal-coaching": {
    name: "1-on-1 Personal Coaching",
    amounts: { INR: 4999, USD: 89, GBP: 75, EUR: 85, AED: 329, AUD: 139 }
  }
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
  const plan = PLANS[planId];

  if (!plan) {
    return jsonResponse(400, { error: "Invalid membership plan selected." });
  }

  const normalizedCurrency = String(currency || "INR").toUpperCase();
  if (!SUPPORTED_CURRENCIES.includes(normalizedCurrency)) {
    return jsonResponse(400, { error: `Unsupported currency: ${normalizedCurrency}` });
  }

  const majorAmount = plan.amounts[normalizedCurrency];
  const amountSubunits = Math.round(majorAmount * 100);

  const customerName = String(customer.name || "").trim();
  const customerEmail = String(customer.email || "").trim();
  const customerWhatsapp = String(customer.whatsapp || "").trim();

  if (!customerName || !customerEmail || !customerWhatsapp) {
    return jsonResponse(400, { error: "Full name, email address, and WhatsApp number are required." });
  }

  const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const receipt = `dp_${planId.slice(0, 8)}_${Date.now()}`;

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
          planId,
          planName: plan.name,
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
      planName: plan.name
    });
  } catch (err) {
    return jsonResponse(500, {
      configured: true,
      error: "Unexpected server error while contacting Razorpay."
    });
  }
};
