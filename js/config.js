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
    INR: { code: "INR", symbol: "₹", locale: "en-IN", position: "before" },
    USD: { code: "USD", symbol: "$", locale: "en-US", position: "before" },
    GBP: { code: "GBP", symbol: "£", locale: "en-GB", position: "before" },
    EUR: { code: "EUR", symbol: "€", locale: "en-IE", position: "before" },
    AED: { code: "AED", symbol: "AED", locale: "en-AE", position: "after" },
    AUD: { code: "AUD", symbol: "A$", locale: "en-AU", position: "before" }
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
  // VERIFIED CREDENTIALS & CERTIFICATES (Fallback-safe when files aren't uploaded)
  // --------------------------------------------------------------------------
  credentials: {
    "500hrs": {
      title: "500 hrs Yoga Alliance Certification (RYT-500)",
      subtitle: "Completed 200-Hour + 300-Hour Residential Yoga Teacher Training in Rishikesh",
      certificates: [
        {
          id: "rys-200",
          title: "AYM RYS 200 — 200-Hour Yoga Teacher Training",
          regNo: "AYM/04/26/114",
          issuedDate: "27-Apr-2026",
          institution: "Association for Yoga and Meditation (AYM), Rishikesh",
          pdfSrc: "/certificates/aym-200hr-certificate.pdf"
        },
        {
          id: "rys-300",
          title: "AYM RYS 300 — 300-Hour Advanced Yoga Teacher Training",
          regNo: "AYM/05/26/93",
          issuedDate: "28-May-2026",
          institution: "Association for Yoga and Meditation (AYM), Rishikesh",
          pdfSrc: "/certificates/aym-300hr-certificate.pdf"
        }
      ]
    },
    ma: {
      title: "M.A. Yogic Science (First Division • CGPA 7.79)",
      subtitle: "Master of Arts in Yogic Science — Academic Degree & Marksheet",
      university: "Kumaun University (D.S.B. Campus, Nainital)",
      enrolmentNo: "KU21321137",
      completionDate: "24-07-2026",
      divisionCgpa: "First Division • CGPA 7.79",
      pdfSrc: "/certificates/ma-yogic-science.pdf"
    }
  },

  // --------------------------------------------------------------------------
  // SINGLE SOURCE OF TRUTH: MULTI-CURRENCY PLAN PRICES
  // Keys: trial, group1, group10, private1, quarterly, annual
  // (Keep prices in sync with netlify/functions/create-order.js)
  // --------------------------------------------------------------------------
  PLAN_PRICES: {
    trial:     { INR: 799,  USD: 11,  GBP: 11,   EUR: 11,  AED: 49,  AUD: 19  },
    group1:    { INR: 999,  USD: 12,  GBP: 9.40, EUR: 12,  AED: 18,  AUD: 19  },
    group10:   { INR: 1999, USD: 99,  GBP: 75,   EUR: 99,  AED: 152, AUD: 149 },
    private1:  { INR: 4999, USD: 23,  GBP: 18,   EUR: 22,  AED: 85,  AUD: 35  },
    quarterly: { INR: 5999, USD: 65,  GBP: 52,   EUR: 60,  AED: 240, AUD: 99  },
    annual:    { INR: 8999, USD: 199, GBP: 159,  EUR: 185, AED: 730, AUD: 305 }
  },

  // --------------------------------------------------------------------------
  // MEMBERSHIP PLAN METADATA (No hardcoded prices; values read from PLAN_PRICES)
  // --------------------------------------------------------------------------
  plans: {
    trial: {
      id: "trial",
      tag: "Paid Trial Class",
      name: "Paid Trial Class",
      desc: "Experience 1 full live yoga & breathwork class tailored to your goals before committing.",
      periodLabel: "/ trial session",
      ctaLabel: "Book Paid Trial",
      timingLabel: "Live Session (Zoom / Google Meet):",
      timing: "1 Live Trial Class (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      benefits: [
        "60-minute live interactive session with Deepak Pandey",
        "Posture & breathing assessment for your body type",
        "Flexible time slot matched to your local time zone",
        "Personalized recommendation for Group or 1-on-1 practice"
      ]
    },
    group1: {
      id: "group1",
      tag: "Group Drop-In",
      name: "Group Yoga — 1 Session",
      desc: "Drop into a single live group yoga session whenever your schedule opens up.",
      periodLabel: "/ 1 session",
      ctaLabel: "Select 1 Session",
      timingLabel: "Live Group Session (Zoom / Google Meet):",
      timing: "Live Group Session (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      benefits: [
        "1 live interactive Ashtanga, Hatha & Pranayama group class",
        "Small-group alignment guidance & safe modifications",
        "Pay-per-session flexibility with zero monthly lock-in",
        "Direct WhatsApp coordination for your preferred slot"
      ]
    },
    group10: {
      id: "group10",
      tag: "Monthly Group Plan",
      name: "Group Yoga — 10 Sessions / Monthly",
      featured: true,
      ribbon: "Most Popular • 10 Sessions / Monthly",
      desc: "Consistent live group yoga to cultivate strength, flexibility, and daily calm.",
      periodLabel: "/ 10 sessions · month",
      ctaLabel: "Join Membership",
      timingLabel: "Live Group Sessions (Zoom / Google Meet):",
      timing: "Live Group Sessions (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      benefits: [
        "10 live interactive Ashtanga, Hatha & Pranayama classes / month",
        "Flexible time slots coordinated via WhatsApp",
        "HD class recordings available when needed",
        "Direct WhatsApp community with Deepak Pandey"
      ]
    },
    private1: {
      id: "private1",
      tag: "Private 1-on-1",
      name: "Private 1-on-1 — 1 Session",
      desc: "One dedicated 60-minute private yoga & therapy session built around your exact needs.",
      periodLabel: "/ 1 session",
      ctaLabel: "Select 1 Session",
      timingLabel: "Private 1-on-1 Session (Zoom / Google Meet):",
      timing: "Private 1-on-1 Session (Zoom / Google Meet) — Scheduled to Fit Your Local Timezone",
      benefits: [
        "1 private 60-min live coaching session with Deepak Pandey",
        "Custom sequence for flexibility, back care, or stress relief",
        "Real-time posture correction & breathing cues",
        "Ideal for trying 1-on-1 therapy yoga or busy travel weeks"
      ]
    },
    quarterly: {
      id: "quarterly",
      tag: "90-Day Immersion",
      name: "Quarterly Transformation",
      desc: "A dedicated 3-month rhythm for lasting stamina, breath mastery, and posture care.",
      periodLabel: "/ 3 months",
      ctaLabel: "Join Membership",
      timingLabel: "Live Sessions (Zoom / Google Meet):",
      timing: "Scheduled to Fit Your Local Timezone + Restorative Workshops",
      benefits: [
        "Full group batch access for 90 days",
        "Guided Pranayama & deep restorative sessions",
        "Monthly 1-on-1 posture & progress check-in",
        "Custom home-practice routine sheet"
      ]
    },
    annual: {
      id: "annual",
      tag: "Best Annual Value",
      name: "Annual Wellness Pass",
      desc: "Year-round guidance across seasonal Ashtanga, Hatha, and holistic wellness practices.",
      periodLabel: "/ year",
      ctaLabel: "Join Membership",
      timingLabel: "Live Sessions (Zoom / Google Meet):",
      timing: "365-day flexible access scheduled in your local timezone",
      benefits: [
        "12 full months of live group yoga & breathwork",
        "Priority seat in all seasonal & therapy workshops",
        "Quarterly 1-on-1 alignment & therapy review",
        "Full on-demand practice recording vault"
      ]
    }
  }
};

window.PLAN_PRICES = window.YOGA_CONFIG.PLAN_PRICES;
