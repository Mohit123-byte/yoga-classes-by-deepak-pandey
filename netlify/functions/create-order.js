/**
 * Netlify Serverless Function: Create Razorpay Order
 * ---------------------------------------------------------------------------
 * Reads RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET strictly from `process.env`.
 * Never hardcode API secrets in frontend files.
 *
 * Endpoint: POST /.netlify/functions/create-order
 * Body:     { planId: "monthly-group" | "quarterly-transformation" | "personal-coaching", customer: { name, email, whatsapp } }
 */

const PLANS = {
  "monthly-group": {
    name: "Monthly Group Batch",
    amountPaise: 999 * 100
  },
  "quarterly-transformation": {
    name: "Quarterly Transformation",
    amountPaise: 2499 * 100
  },
  "personal-coaching": {
    name: "1-on-1 Personal Coaching",
    amountPaise: 4999 * 100
  }
};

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

  const { planId, customer = {} } = body;
  const plan = PLANS[planId];

  if (!plan) {
    return jsonResponse(400, { error: "Invalid membership plan selected." });
  }

  const customerName = String(customer.name || "").trim();
  const customerEmail = String(customer.email || "").trim();
  const customerWhatsapp = String(customer.whatsapp || "").trim();

  if (!customerName || !customerEmail || !customerWhatsapp) {
    return jsonResponse(400, { error: "Customer name, email, and WhatsApp number are required." });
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
        amount: plan.amountPaise,
        currency: "INR",
        receipt,
        notes: {
          studio: "Yoga Classes by Deepak Pandey",
          planId,
          planName: plan.name,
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
