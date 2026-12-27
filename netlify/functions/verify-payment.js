/**
 * Netlify Serverless Function: Verify Razorpay Payment Signature & Save to Firestore
 * ---------------------------------------------------------------------------
 * 1. Verifies the HMAC-SHA256 signature returned by Razorpay Checkout using
 *    `process.env.RAZORPAY_KEY_SECRET` (preserves Live Mode Razorpay payments).
 * 2. Computes membership validity (`purchasedAt`, `validUntil` — 30 / 90 / 365 days).
 * 3. Saves verified order records to Cloud Firestore via REST API when
 *    `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`
 *    are configured in Netlify environment variables (zero npm dependencies).
 *
 * Endpoint: POST /.netlify/functions/verify-payment
 */

const crypto = require("crypto");

const PLAN_DURATION_DAYS = {
  trial: 7,
  group1: 7,
  group10: 30,
  private1: 7,
  quarterly: 90,
  annual: 365,
  "paid-trial": 7,
  "group-single": 7,
  "monthly-group": 30,
  "private-single": 7,
  "personal-coaching": 30,
  "quarterly-transformation": 90,
  "annual-mastery": 365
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

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function toFirestoreValue(val) {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "boolean") return { booleanValue: val };
  return { stringValue: String(val) };
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [key, value] of Object.entries(obj)) {
    fields[key] = toFirestoreValue(value);
  }
  return fields;
}

async function getFirebaseAccessToken(clientEmail, privateKeyPem) {
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      exp: nowSec + 3600,
      iat: nowSec
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer
    .sign(privateKeyPem, "base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  const assertion = `${signingInput}.${signature}`;

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    }).toString()
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || "Failed to obtain Google OAuth2 token");
  }
  return tokenData.access_token;
}

async function saveOrderToFirestore(orderRecord) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

  if (
    !projectId ||
    !clientEmail ||
    !rawPrivateKey ||
    projectId.includes("your_firebase_project_id") ||
    rawPrivateKey.includes("YOUR_PRIVATE_KEY_HERE")
  ) {
    return { saved: false, reason: "firebase_env_not_configured" };
  }

  const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
  const accessToken = await getFirebaseAccessToken(clientEmail, privateKey);
  const fieldsPayload = JSON.stringify({ fields: toFirestoreFields(orderRecord) });

  const docId = String(orderRecord.orderId || orderRecord.paymentId);

  // 1. Write to top-level `orders/{orderId}` for guest-to-account email lookup
  const ordersUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/orders/${encodeURIComponent(docId)}`;
  const res = await fetch(ordersUrl, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: fieldsPayload
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Firestore orders write failed (${res.status}): ${errText}`);
  }

  // 2. Write under `users/{uid}/orders/{orderId}` and update `users/{uid}/profile/membership`
  if (orderRecord.uid) {
    const userOrderUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/users/${encodeURIComponent(orderRecord.uid)}/orders/${encodeURIComponent(docId)}`;
    await fetch(userOrderUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: fieldsPayload
    });

    const membershipUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/users/${encodeURIComponent(orderRecord.uid)}/profile/membership`;
    const membershipFields = toFirestoreFields({
      ...orderRecord,
      updatedAt: new Date().toISOString()
    });
    await fetch(membershipUrl, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ fields: membershipFields })
    });
  }

  return { saved: true };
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

  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    planId = "monthly-group",
    planName = "Membership Plan",
    amount = 0,
    currency = "INR",
    customer = {}
  } = body;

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

  const durationDays = PLAN_DURATION_DAYS[planId] || 30;
  const purchasedDate = new Date();
  const validUntilDate = new Date(purchasedDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

  const orderRecord = {
    uid: String(customer.uid || "").trim(),
    email: String(customer.email || "").trim().toLowerCase(),
    customerName: String(customer.name || "").trim(),
    whatsapp: String(customer.whatsapp || "").trim(),
    orderId: String(razorpay_order_id),
    paymentId: String(razorpay_payment_id),
    planId: String(planId),
    planName: String(planName),
    amount: Number(amount) || 0,
    currency: String(currency || "INR").toUpperCase(),
    status: "Paid",
    durationDays,
    purchasedAt: purchasedDate.toISOString(),
    validUntil: validUntilDate.toISOString()
  };

  let firestoreSaved = false;
  let firestoreWarning = null;

  try {
    const fsResult = await saveOrderToFirestore(orderRecord);
    firestoreSaved = Boolean(fsResult.saved);
  } catch (err) {
    firestoreWarning = err.message;
  }

  return jsonResponse(200, {
    verified: true,
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    orderRecord,
    firestoreSaved,
    firestoreWarning
  });
};
