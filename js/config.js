/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Studio, Region & Multi-Currency Config
 * ============================================================================
 * Edit ONLY this file and `data/news.json` to customize your contact details,
 * UPI settings, country presets, and membership tiers.
 *
 * SECURITY NOTE: Never put secret API keys (like RAZORPAY_KEY_SECRET) here.
 * Keep secrets in Netlify Environment Variables for `netlify/functions/`.
 * ============================================================================
 */

window.YOGA_CONFIG = {
  brandName: "Yoga Classes by Deepak Pandey",
  instructorName: "Deepak Pandey",
  studioEmail: "dp5818704@gmail.com",

  // Official WhatsApp queries number (91 + 10-digit Indian mobile)
  whatsappNumber: "919456109702",
  whatsappDisplay: "+91 9456109702",

  // Direct Phone Call number
  phoneNumber: "+918218604984",
  phoneDisplay: "+91 82186 04984",

  // Automated Greeting Message (for WhatsApp Business & Support FAQ)
  whatsappGreetingReply: [
    "Hi! Thank you for your interest in my online yoga classes.",
    "",
    "I'm Deepak Pandey, an RYT-500 registered Yoga Instructor from India.",
    "",
    "I offer both private one-to-one sessions and live group yoga classes through Zoom and Google Meet.",
    "",
    "I'd love to understand your preferences.",
    "",
    "1. Are you interested in private or group classes?",
    "2. What is your current yoga experience level?",
    "3. Which country and time zone are you in?",
    "4. What time would you prefer for your sessions?",
    "",
    "I'll share the available schedules and membership plans with you.",
    "",
    "Looking forward to practicing together!"
  ].join("\n"),

  // Social Profiles (mobile taps open directly in native Instagram / LinkedIn apps)
  social: {
    linkedinUrl: "https://www.linkedin.com/in/deepak-pandey-365912244/",
    linkedinSlug: "deepak-pandey-365912244",
    instagramUrl: "https://www.instagram.com/yogideepak0/",
    instagramUsername: "yogideepak0"
  },

  // --------------------------------------------------------------------------
  // MEMBER CLASSROOM & WHATSAPP GROUP LINKS (Unlocked for Active Members)
  // --------------------------------------------------------------------------
  memberLinks: {
    liveClassUrl: "https://meet.google.com/new",
    whatsappGroupUrl: "https://wa.me/919456109702?text=Namaste%20Deepak%20ji!%20I%20am%20an%20active%20member%20and%20would%20like%20to%20join%20the%20Batch%20WhatsApp%20Group."
  },

  // --------------------------------------------------------------------------
  // FIREBASE WEB CONFIG (v10+ Modular SDK — Auth + Firestore)
  // --------------------------------------------------------------------------
  firebaseConfig: {
    apiKey: "AIzaSyBbPfTWT3_lNmc-Q3s5IaKdL9NYfU2ylNs",
    authDomain: "yoga-classes-deepak-pandey.firebaseapp.com",
    projectId: "yoga-classes-deepak-pandey",
    storageBucket: "yoga-classes-deepak-pandey.firebasestorage.app",
    messagingSenderId: "358632240727",
    appId: "1:358632240727:web:45c3c4e566ab5fead45512",
    measurementId: "G-VCBTMW7RBC"
  },

  // --------------------------------------------------------------------------
  // FALLBACK DIRECT UPI QR SETTINGS (India INR Only)
  // --------------------------------------------------------------------------
  upi: {
    upiId: "deepak-091@ybl",
    payeeName: "Deepak Pandey",
    directPaymentLink: "https://rzp.io/l/deepak-pandey-yoga-demo"
  },

  // --------------------------------------------------------------------------
  // SUPPORTED CURRENCY FORMATTING
  // --------------------------------------------------------------------------
  currencies: {
    INR: { code: "INR", symbol: "₹", locale: "en-IN" },
    USD: { code: "USD", symbol: "$", locale: "en-US" },
    GBP: { code: "GBP", symbol: "£", locale: "en-GB" },
    EUR: { code: "EUR", symbol: "€", locale: "en-IE" },
    AED: { code: "AED", symbol: "AED ", locale: "en-AE" },
    AUD: { code: "AUD", symbol: "A$", locale: "en-AU" }
  },

  // --------------------------------------------------------------------------
  // COUNTRY / REGION PRESETS
  // --------------------------------------------------------------------------
  regions: {
    IN: {
      code: "IN",
      flag: "🇮🇳",
      name: "India",
      currency: "INR",
      timezone: "Asia/Kolkata",
      timezoneLabel: "IST (Asia/Kolkata)",
      language: "English / Hindi",
      isIndia: true
    },
    US: {
      code: "US",
      flag: "🇺🇸",
      name: "United States",
      currency: "USD",
      timezone: "America/New_York",
      timezoneLabel: "US Eastern / Pacific",
      language: "English",
      isIndia: false
    },
    GB: {
      code: "GB",
      flag: "🇬🇧",
      name: "United Kingdom",
      currency: "GBP",
      timezone: "Europe/London",
      timezoneLabel: "GMT / BST (Europe/London)",
      language: "English",
      isIndia: false
    },
    EU: {
      code: "EU",
      flag: "🇪🇺",
      name: "Europe",
      currency: "EUR",
      timezone: "Europe/Berlin",
      timezoneLabel: "CET (Europe/Berlin)",
      language: "English",
      isIndia: false
    },
    AE: {
      code: "AE",
      flag: "🇦🇪",
      name: "UAE / Middle East",
      currency: "AED",
      timezone: "Asia/Dubai",
      timezoneLabel: "GST (Asia/Dubai)",
      language: "English",
      isIndia: false
    },
    AU: {
      code: "AU",
      flag: "🇦🇺",
      name: "Australia",
      currency: "AUD",
      timezone: "Australia/Sydney",
      timezoneLabel: "AEST (Australia/Sydney)",
      language: "English",
      isIndia: false
    },
    INTL: {
      code: "INTL",
      flag: "🌍",
      name: "International / Other",
      currency: "USD",
      timezone: "AUTO",
      timezoneLabel: "Local Browser Timezone",
      language: "English",
      isIndia: false
    }
  },

  // --------------------------------------------------------------------------
  // MEMBERSHIP PLANS (Keep prices in sync with netlify/functions/create-order.js)
  // --------------------------------------------------------------------------
  plans: {
    "monthly-group": {
      id: "monthly-group",
      name: "Monthly Group Batch",
      periodLabel: "/ month",
      timing: "1-on-1 Private & Live Group Sessions (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      amounts: { INR: 999, USD: 19, GBP: 15, EUR: 17, AED: 69, AUD: 29 }
    },
    "quarterly-transformation": {
      id: "quarterly-transformation",
      name: "Quarterly Transformation",
      periodLabel: "/ 3 months",
      timing: "1-on-1 Private & Live Group Sessions (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      amounts: { INR: 2499, USD: 49, GBP: 39, EUR: 45, AED: 179, AUD: 75 }
    },
    "annual-mastery": {
      id: "annual-mastery",
      name: "Annual Wellness Pass",
      periodLabel: "/ year",
      timing: "1-on-1 Private & Live Group Sessions (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      amounts: { INR: 7999, USD: 149, GBP: 119, EUR: 139, AED: 549, AUD: 229 }
    },
    "personal-coaching": {
      id: "personal-coaching",
      name: "1-on-1 Personal Coaching",
      periodLabel: "/ month",
      timing: "Private 1-on-1 Sessions (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      amounts: { INR: 4999, USD: 89, GBP: 75, EUR: 85, AED: 329, AUD: 139 }
    }
  }
};
