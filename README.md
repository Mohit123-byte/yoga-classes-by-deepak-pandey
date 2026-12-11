# Yoga Classes by Deepak Pandey — Online Studio & Membership Website

A fresh, mobile-responsive yoga business and online membership website built with clean HTML5, CSS3, vanilla JavaScript, and Netlify serverless functions—ready to publish on Netlify (`yoga-classes-by-deepak-pandey.netlify.app`).

---

## Folder Structure

```text
yoga-membership-site/
├── index.html                        # Main responsive landing & membership page
├── netlify.toml                      # Netlify publish, functions & security headers config
├── .env.example                      # Template for Razorpay environment variables
├── README.md                         # Setup, customization & Netlify publish guide
├── assets/
│   ├── hero-sanctuary.jpg            # Hero studio visual
│   └── beginner-yoga-routine.html    # Printable 20-minute beginner routine (included with trial pass)
├── data/
│   └── news.json                     # Filterable Yoga News & Upcoming Workshops feed
├── js/
│   ├── config.js                     # Central place for WhatsApp, UPI & plan details
│   ├── payment.js                    # Razorpay Checkout + Direct UPI QR / Payment Link modal
│   └── app.js                        # Scroll reveal animations, 2 Free Trial Pass, News feed & Inquiry form
├── styles/
│   └── main.css                      # Light, fresh morning-sage & ivory animated design system
└── netlify/
    └── functions/
        ├── create-order.js           # Creates Razorpay INR orders safely using process.env
        └── verify-payment.js         # Verifies Razorpay HMAC-SHA256 payment signatures
```

---

## 1. Live Membership Pricing & Morning / Evening Batch Timings

- **Monthly Group Batch:** `₹999 / month`
- **Quarterly Transformation:** `₹2,499 / 3 months` (`₹833/month` — Save ₹498)
- **1-on-1 Personal Coaching:** `₹4,999 / month`

**Daily Batch Timings (Mon – Sat):**
- **Morning Batches:** `6:00 AM – 7:00 AM IST` & `7:15 AM – 8:15 AM IST`
- **Evening Batches:** `6:00 PM – 7:00 PM IST` & `7:30 PM – 8:30 PM IST`

---

## 2. 2 Free Trial Classes Pass

Visitors can claim a **2 Free Trial Classes Pass** by entering their Name, Email, WhatsApp number, and preferred batch timing. On submission, an on-screen pass confirmation appears with their details, batch timings, and a pre-filled **"Claim 2 Free Classes on WhatsApp"** button.

---

## 3. How to Update WhatsApp & Direct UPI Fallback Details

Open **`js/config.js`**:

1. **WhatsApp Number:** Configured as `"918218604984"` (country code + 10-digit Indian mobile).
2. **Direct UPI QR & Payment Link:** Configured under `upi`:
   ```js
   upi: {
     upiId: "8218604984@pthdfc",
     payeeName: "Yoga Classes by Deepak Pandey",
     directPaymentLink: "https://rzp.io/l/deepak-pandey-yoga-demo"
   }
   ```
   A scannable UPI QR code is generated dynamically for each plan (`₹999`, `₹2,499`, `₹4,999`).

---

## 4. How to Update News, Batches & Workshops (`data/news.json`)

Open **`data/news.json`** and edit or append items inside `"items"`. Supported categories:
- `"New Batch Announcements"`
- `"Wellness Tips"`
- `"Live Retreats"`

---

## 5. Environment Variables to Add in Netlify (Razorpay Setup)

Keep secret keys out of frontend code. In **Netlify Dashboard → Site configuration → Environment variables**, add:

| Variable Name | Description |
| :--- | :--- |
| `RAZORPAY_KEY_ID` | Your Razorpay Key ID (`rzp_test_...` or `rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | Your Razorpay Key Secret (used only inside `netlify/functions/`) |

Plan prices (`₹999`, `₹2,499`, `₹4,999`) are verified server-side in `netlify/functions/create-order.js`.
