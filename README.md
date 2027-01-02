# Yoga Classes by Deepak Pandey — Online Studio & Membership Website

A fresh, mobile-responsive yoga business and online membership website built with clean HTML5, CSS3, vanilla JavaScript, and Netlify serverless functions—ready to publish on Netlify (`yoga-classes-by-deepak-pandey.netlify.app`).

---

## Instructor & Credentials

- **Deepak Pandey** — 500 hrs Yoga Alliance Certified (**RYT-500**), **M.A. Yogic Science (First Division • CGPA 7.79)**, 5+ Years Experience
- Expert in **Ashtanga, Hatha & Therapy Yoga** • **Transformed 100+ Lives**

---

## Live Membership Pricing (INR, USD, GBP, EUR, AED, AUD)

All 6 plans (`trial`, `group1`, `group10`, `private1`, `quarterly`, `annual`) are managed centrally via `PLAN_PRICES` in `js/config.js` and `netlify/functions/create-order.js`, including **Paid Trial Class** (`₹799` / `$11` / `£11` / `€11` / `49 AED` / `A$19`).

All sessions are scheduled flexibly around the visitor's auto-detected local time zone via **Zoom** or **Google Meet**, with WhatsApp queries on `+91 9456109702` and direct phone calls on `+91 82186 04984`.

---

## Direct UPI & Razorpay International Checkout

- **UPI ID:** `deepak-091@ybl` (India INR Direct UPI QR tab)
- **International Cards & Domestic Checkout:** Razorpay Checkout (`/.netlify/functions/create-order`) supports both **INR** and **USD** with real customer prefill (`name`, `email`, `whatsapp`) and mandatory legal policy agreement before payment.
- **Netlify Environment Variables:** Add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in **Netlify Dashboard → Site configuration → Environment variables**.
