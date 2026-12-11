/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Easy Studio Configuration
 * ============================================================================
 * Edit ONLY this file and `data/news.json` to customize your contact details,
 * UPI fallback, and membership tiers.
 *
 * SECURITY NOTE: Never put secret API keys (like RAZORPAY_KEY_SECRET) here.
 * Keep secrets in Netlify Environment Variables for `netlify/functions/`.
 * ============================================================================
 */

window.YOGA_CONFIG = {
  brandName: "Yoga Classes by Deepak Pandey",
  instructorName: "Deepak Pandey",
  studioEmail: "dp5818704@gmail.com",

  // WhatsApp number with country code, digits only (91 + 10-digit Indian mobile)
  whatsappNumber: "918218604984",
  defaultWhatsappGreeting: "Namaste Deepak ji! I visited Yoga Classes by Deepak Pandey and would love to join a trial / live batch.",

  // Social Profiles (mobile taps open directly in native Instagram / LinkedIn apps)
  social: {
    linkedinUrl: "https://www.linkedin.com/in/deepak-pandey-365912244/",
    linkedinSlug: "deepak-pandey-365912244",
    instagramUrl: "https://www.instagram.com/yogideepak0/",
    instagramUsername: "yogideepak0"
  },

  // --------------------------------------------------------------------------
  // FALLBACK DIRECT PAYMENT LINK & UPI QR SETTINGS
  // Used immediately if Razorpay API keys are not yet configured in Netlify,
  // or when a student chooses "Direct UPI QR / Payment Link".
  // --------------------------------------------------------------------------
  upi: {
    upiId: "8218604984@pthdfc",
    payeeName: "Yoga Classes by Deepak Pandey",
    // Optional: Paste a Razorpay Payment Link (https://rzp.io/l/...) or PayTM/Instamojo link
    directPaymentLink: "https://rzp.io/l/deepak-pandey-yoga-demo"
  },

  // --------------------------------------------------------------------------
  // MEMBERSHIP PLANS (Keep prices in sync with netlify/functions/create-order.js)
  // --------------------------------------------------------------------------
  plans: {
    "monthly-group": {
      id: "monthly-group",
      name: "Monthly Group Batch",
      amountInr: 999,
      periodLabel: "/ month",
      timing: "Morning (6:00 AM / 7:15 AM) & Evening (6:00 PM / 7:30 PM IST)"
    },
    "quarterly-transformation": {
      id: "quarterly-transformation",
      name: "Quarterly Transformation",
      amountInr: 2499,
      periodLabel: "/ 3 months",
      timing: "Mon–Sat Morning & Evening Batches + Sunday Restorative IST"
    },
    "personal-coaching": {
      id: "personal-coaching",
      name: "1-on-1 Personal Coaching",
      amountInr: 4999,
      periodLabel: "/ month",
      timing: "12 Private Live Sessions / month • Flexible Morning/Evening IST"
    }
  }
};
