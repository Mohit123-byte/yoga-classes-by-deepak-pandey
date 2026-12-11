/**
 * Netlify Serverless Function: Verify Razorpay Payment Signature
 * ---------------------------------------------------------------------------
 * Verifies the HMAC-SHA256 signature returned by Razorpay Checkout using
 * `process.env.RAZORPAY_KEY_SECRET`.
 *
 * Endpoint: POST /.netlify/functions/verify-payment
 */

const crypto = require("crypto");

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

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret || keySecret.includes("your_razorpay_key_secret_here")) {
    return jsonResponse(503, { verified: false, error: "Razorpay secret not configured." });
  }

  let body;
  try {
    body = JSON.parse(event.body || "{}");
  } catch (_) {
    return jsonResponse(400, { verified: false, error: "Invalid JSON body." });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return jsonResponse(400, { verified: false, error: "Missing Razorpay verification fields." });
  }

  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expectedSignature, "utf8");
  const actualBuf = Buffer.from(String(razorpay_signature), "utf8");

  const isValid =
    expectedBuf.length === actualBuf.length &&
    crypto.timingSafeEqual(expectedBuf, actualBuf);

  if (!isValid) {
    return jsonResponse(400, { verified: false, error: "Signature verification failed." });
  }

  return jsonResponse(200, {
    verified: true,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id
  });
};
