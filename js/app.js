/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Main Application Logic
 * ============================================================================
 * Handles:
 * - Country/Region selector + auto-detected visitor timezone with UTC offset
 * - Dynamic WhatsApp scheduling CTAs with auto-filled Country & Timezone
 * - Interactive 4-question WhatsApp preference form
 * - Seasonal background theme & scroll-reveal / click-ripple animations
 * - News & Upcoming Workshops feed (`data/news.json`) with category filters
 * - Inquiry form, Legal Policy modals, and Instagram/LinkedIn native app links
 * ============================================================================
 */

(function () {
  "use strict";

  const cfg = window.YOGA_CONFIG || {};

  const FALLBACK_NEWS = {
    categories: ["All", "New Batch Announcements", "Wellness Tips", "Live Retreats"],
    items: [
      {
        id: "winter-sunrise-batch-jan",
        category: "New Batch Announcements",
        displayDate: "Zoom & Google Meet • Scheduled to Fit Your Local Timezone",
        badge: "Global Slots",
        title: "Flexible Global Online Classes with Deepak Pandey",
        summary: "Join RYT-500 & M.A. in Yoga instructor Deepak Pandey for live Ashtanga, Hatha, and Therapy Yoga from anywhere in the world.",
        details: "1-on-1 Private and Live Group slots scheduled across India, USA, UK, Europe, UAE, and Australia timezones.",
        ctaText: "Schedule on WhatsApp",
        ctaLink: "#free-trials"
      },
      {
        id: "cabo-serai-south-goa",
        category: "Live Retreats",
        displayDate: "Ongoing • Cabo Serai Eco Resort, South Goa",
        badge: "South Goa",
        title: "Ocean-View Yoga & Wellness at Cabo Serai Eco Resort, South Goa",
        summary: "Deepak Pandey serves as Resident Yoga Instructor at Cabo Serai Eco Resort in South Goa, teaching ocean-view Ashtanga, Hatha, and wellness sessions.",
        details: "Connect on WhatsApp to inquire about private sessions in South Goa or live online training worldwide.",
        ctaText: "Connect on WhatsApp",
        ctaLink: "#free-trials"
      },
      {
        id: "tip-478-nervous-system",
        category: "Wellness Tips",
        displayDate: "Wellness Guide • 4 min read",
        badge: "Pranayama",
        title: "5-Minute Evening Breathwork to Quiet Stress Before Sleep",
        summary: "Discover how lengthening your exhalation via Chandra Bhedana and gentle Bhramari humming activates the parasympathetic nervous system.",
        details: "Practice sitting upright in Sukhasana with softened shoulders: inhale for 4 counts, exhale slowly for 6–8 counts for 9 rounds.",
        ctaText: "Book Free Trial",
        ctaLink: "#free-trials"
      }
    ]
  };

  // --------------------------------------------------------------------------
  // Toast Utility
  // --------------------------------------------------------------------------
  const toastEl = document.getElementById("toastNotification");
  let toastTimer = null;

  window.showYogaToast = function (message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  };

  // --------------------------------------------------------------------------
  // Scroll Reveal & Breathing Cue Animations
  // --------------------------------------------------------------------------
  let revealObserver = null;

  function observeReveals(root = document) {
    const els = root.querySelectorAll(".reveal");
    if (!els.length) return;

    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
      );
    }

    els.forEach((el) => revealObserver.observe(el));
  }

  function initBreathCue() {
    const cueEl = document.getElementById("breathCueText");
    if (!cueEl) return;
    let inhaling = true;
    setInterval(() => {
      inhaling = !inhaling;
      cueEl.textContent = inhaling ? "Breathe In • Feel Fresh" : "Exhale Slowly • Release";
    }, 3000);
  }

  // --------------------------------------------------------------------------
  // Seasonal Background Theme
  // --------------------------------------------------------------------------
  function initSeasonalTheme() {
    const SEASONS = [
      { id: "spring", icon: "🌸", label: "Spring Bloom" },
      { id: "summer", icon: "☀️", label: "Summer Breeze" },
      { id: "autumn", icon: "🍂", label: "Autumn Glow" },
      { id: "winter", icon: "❄️", label: "Winter Calm" }
    ];

    function detectCalendarSeason() {
      const month = new Date().getMonth();
      if (month >= 2 && month <= 4) return "spring";
      if (month >= 5 && month <= 7) return "summer";
      if (month >= 8 && month <= 10) return "autumn";
      return "winter";
    }

    const iconEl = document.getElementById("seasonBadgeIcon");
    const labelEl = document.getElementById("seasonBadgeLabel");
    const toggleBtn = document.getElementById("seasonToggleBtn");

    function applySeason(seasonId) {
      const meta = SEASONS.find((s) => s.id === seasonId) || SEASONS[3];
      document.documentElement.setAttribute("data-season", meta.id);
      if (iconEl) iconEl.textContent = meta.icon;
      if (labelEl) labelEl.textContent = meta.label;
      return meta;
    }

    let currentSeason = detectCalendarSeason();
    applySeason(currentSeason);

    toggleBtn?.addEventListener("click", () => {
      const currentIdx = SEASONS.findIndex((s) => s.id === currentSeason);
      const next = SEASONS[(currentIdx + 1) % SEASONS.length];
      currentSeason = next.id;
      applySeason(currentSeason);
      window.showYogaToast(`${next.icon} Background shifted to ${next.label} theme`);
    });
  }

  // --------------------------------------------------------------------------
  // Country / Region Detection, Live UTC Timezone & WhatsApp Template Builder
  // --------------------------------------------------------------------------
  function getBrowserTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
    } catch (_) {
      return "Asia/Kolkata";
    }
  }

  function getUtcOffsetLabel(ianaTz) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: ianaTz,
        timeZoneName: "shortOffset"
      }).formatToParts(new Date());
      const tzPart = parts.find((p) => p.type === "timeZoneName")?.value || "UTC";
      if (tzPart === "GMT" || tzPart === "UTC") return "UTC+00:00";
      const match = tzPart.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
      if (!match) return tzPart;
      const sign = match[1];
      const hrs = match[2].padStart(2, "0");
      const mins = (match[3] || "00").padStart(2, "0");
      return `UTC${sign}${hrs}:${mins}`;
    } catch (_) {
      return "Local Time";
    }
  }

  function formatClockForTimezone(ianaTz) {
    try {
      return new Date().toLocaleTimeString([], {
        timeZone: ianaTz,
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "short"
      });
    } catch (_) {
      return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
  }

  function detectInitialRegionCode(browserTz) {
    if (/^Asia\/(Kolkata|Calcutta)$/i.test(browserTz)) return "IN";
    if (/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Indiana)/i.test(browserTz) || /^Pacific\/Honolulu$/i.test(browserTz)) {
      return "US";
    }
    if (/^Europe\/London$/i.test(browserTz)) return "GB";
    if (/^Europe\//i.test(browserTz)) return "EU";
    if (/^Asia\/(Dubai|Riyadh|Qatar|Muscat|Kuwait|Bahrain)$/i.test(browserTz)) return "AE";
    if (/^Australia\//i.test(browserTz)) return "AU";
    return "INTL";
  }

  function buildWhatsappUrl(message) {
    const cleanNum = (cfg.whatsappNumber || "919456109702").replace(/\D/g, "");
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`;
  }

  function buildScheduledWhatsappMessage(countryName, tzWithOffset) {
    return `Hi Deepak! I found your online yoga classes on your website and would love to know more about joining. My detected location & timezone is ${countryName} (${tzWithOffset}).`;
  }

  let activeRegionState = {
    code: "IN",
    name: "India",
    currency: "INR",
    timezone: "Asia/Kolkata",
    utcOffset: "UTC+05:30",
    isIndia: true
  };

  function initRegionAndTimezone() {
    const regions = cfg.regions || {};
    const currencies = cfg.currencies || {};
    const browserTz = getBrowserTimezone();

    const regionSelect = document.getElementById("countryRegionSelect");
    const modalCountrySelect = document.getElementById("modalCountrySelect");
    const regionTzText = document.getElementById("regionTimezoneText");
    const regionLangText = document.getElementById("regionLanguageText");
    const localTzNameEl = document.getElementById("localTimezoneName");
    const clockEl = document.getElementById("localClockDisplay");
    const heroTzEl = document.getElementById("heroTimezoneLabel");
    const prefTzInput = document.getElementById("prefTimezone");
    const inqBatchInput = document.getElementById("inqBatch");
    const floatingWa = document.getElementById("floatingWhatsapp");

    function resolveTimezoneForRegion(regionObj) {
      if (!regionObj) return browserTz;
      if (regionObj.timezone === "AUTO") return browserTz;
      if (regionObj.code === "US" && /^America\//i.test(browserTz)) return browserTz;
      return regionObj.timezone;
    }

    function updateLiveClocks() {
      const clockStr = formatClockForTimezone(activeRegionState.timezone);
      if (clockEl) clockEl.textContent = clockStr;
      if (heroTzEl) {
        heroTzEl.textContent = `${activeRegionState.name}: ${activeRegionState.timezone} (${activeRegionState.utcOffset}) • ${clockStr}`;
      }
    }

    function refreshAllWhatsappCtas() {
      const tzFormatted = `${activeRegionState.timezone} (${activeRegionState.utcOffset})`;
      const message = buildScheduledWhatsappMessage(activeRegionState.name, tzFormatted);
      const waUrl = buildWhatsappUrl(message);

      if (floatingWa) floatingWa.href = waUrl;
      document.querySelectorAll(".whatsapp-schedule-cta").forEach((el) => {
        el.setAttribute("href", waUrl);
      });
    }

    function applyRegion(regionCode, broadcast = true, syncCurrency = true) {
      const region = regions[regionCode] || regions.INTL || {
        code: "INTL",
        name: "International / Other",
        currency: "USD",
        timezone: "AUTO",
        language: "English",
        isIndia: false
      };

      const resolvedTz = resolveTimezoneForRegion(region);
      const utcOffset = getUtcOffsetLabel(resolvedTz);
      const curMeta = currencies[region.currency] || { code: region.currency, symbol: "$" };

      activeRegionState = {
        code: region.code,
        name: region.name,
        currency: region.currency,
        timezone: resolvedTz,
        utcOffset,
        language: region.language,
        isIndia: Boolean(region.isIndia),
        syncCurrency: Boolean(syncCurrency)
      };
      window.YOGA_APP_STATE = activeRegionState;

      if (regionSelect && regionSelect.value !== region.code) regionSelect.value = region.code;
      if (modalCountrySelect && modalCountrySelect.value !== region.code) modalCountrySelect.value = region.code;

      const tzDisplay = `Your Local Timezone: ${resolvedTz} (${utcOffset})`;
      if (regionTzText) regionTzText.textContent = tzDisplay;
      if (localTzNameEl) localTzNameEl.textContent = tzDisplay;
      if (regionLangText) {
        regionLangText.textContent = `${curMeta.code} (${curMeta.symbol.trim()}) • ${region.language}`;
      }

      const inqTimezoneEl = document.getElementById("inqTimezone");
      if (inqTimezoneEl) {
        inqTimezoneEl.value = `${region.name} — ${resolvedTz} (${utcOffset})`;
      }
      if (prefTzInput) {
        prefTzInput.value = `${region.name} — ${resolvedTz} (${utcOffset})`;
      }
      if (inqBatchInput && !inqBatchInput.value) {
        inqBatchInput.placeholder = `e.g., 7:00 AM (${resolvedTz})`;
      }

      updateLiveClocks();
      refreshAllWhatsappCtas();

      if (broadcast) {
        window.dispatchEvent(new CustomEvent("yoga:regionchange", { detail: activeRegionState }));
      }
    }

    const initialCode = detectInitialRegionCode(browserTz);
    // Detect visitor local timezone on load without overriding selectedCurrency's 'INR' default
    applyRegion(initialCode, true, false);

    regionSelect?.addEventListener("change", () => {
      applyRegion(regionSelect.value, true, true);
      window.showYogaToast(`Region set to ${activeRegionState.name} (${activeRegionState.currency})`);
    });

    modalCountrySelect?.addEventListener("change", () => {
      applyRegion(modalCountrySelect.value, true, true);
    });

    window.YOGA_SET_REGION = applyRegion;
    setInterval(updateLiveClocks, 15000);
  }

  // --------------------------------------------------------------------------
  // Contact Links & Interactive 4-Question WhatsApp Form
  // --------------------------------------------------------------------------
  function initContactLinks() {
    const directEmail = document.getElementById("directEmailLink");
    const yearEl = document.getElementById("currentYear");

    if (directEmail && cfg.studioEmail) {
      directEmail.href = `mailto:${cfg.studioEmail}`;
      directEmail.textContent = cfg.studioEmail;
    }
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // Wire 1-click Copy buttons for the WhatsApp Business Greeting Message
    document.querySelectorAll("[data-copy-greeting]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const greetingText = cfg.whatsappGreetingReply || "";
        if (!greetingText) return;
        try {
          await navigator.clipboard.writeText(greetingText);
          window.showYogaToast("Copied WhatsApp Business greeting message!");
        } catch (_) {
          window.showYogaToast("Select and copy the greeting message box.");
        }
      });
    });
  }

  function initWhatsappPreferencesForm() {
    const form = document.getElementById("whatsappPrefsForm");
    if (!form) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const format = document.getElementById("prefFormat")?.value || "Live Group Yoga Classes";
      const experience = document.getElementById("prefExperience")?.value || "Beginner";
      const timezone = (document.getElementById("prefTimezone")?.value || "").trim()
        || `${activeRegionState.name} — ${activeRegionState.timezone} (${activeRegionState.utcOffset})`;
      const localTime = (document.getElementById("prefLocalTime")?.value || "").trim() || "Flexible";

      const message = [
        "Hi Deepak! I found your online yoga classes on your website and would love to share my preferences:",
        "",
        `1. Class Format: ${format}`,
        `2. Yoga Experience Level: ${experience}`,
        `3. Country & Time Zone: ${timezone}`,
        `4. Preferred Session Time: ${localTime}`,
        "",
        "Looking forward to your available schedules and membership details!"
      ].join("\n");

      const waUrl = buildWhatsappUrl(message);
      window.open(waUrl, "_blank", "noopener,noreferrer");
      window.showYogaToast("Opening WhatsApp with your preferences...");
    });
  }

  // --------------------------------------------------------------------------
  // Mobile Drawer Navigation
  // --------------------------------------------------------------------------
  function initMobileNav() {
    const navToggle = document.getElementById("navToggle");
    const mobileDrawer = document.getElementById("mobileDrawer");
    if (!navToggle || !mobileDrawer) return;

    function setOpen(isOpen) {
      navToggle.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.hidden = !isOpen;
    }

    navToggle.addEventListener("click", () => {
      const currentlyOpen = navToggle.getAttribute("aria-expanded") === "true";
      setOpen(!currentlyOpen);
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setOpen(false));
    });
  }

  // --------------------------------------------------------------------------
  // News & Workshops Feed (`data/news.json`)
  // --------------------------------------------------------------------------
  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function initNewsFeed() {
    const filterBar = document.getElementById("newsFilterBar");
    const newsGrid = document.getElementById("newsGrid");
    if (!filterBar || !newsGrid) return;

    let feedData = FALLBACK_NEWS;
    try {
      const response = await fetch("data/news.json", { cache: "no-store" });
      if (response.ok) {
        feedData = await response.json();
      }
    } catch (err) {
      console.info("Using embedded news snapshot (fetch works over HTTP/Netlify):", err.message);
    }

    const categories = Array.isArray(feedData.categories) && feedData.categories.length
      ? feedData.categories
      : ["All", ...new Set((feedData.items || []).map((i) => i.category))];

    let activeCategory = "All";

    function renderFilters() {
      filterBar.innerHTML = categories
        .map((cat) => {
          const isActive = cat === activeCategory;
          return `
            <button
              type="button"
              class="filter-btn ${isActive ? "active" : ""}"
              role="tab"
              aria-selected="${isActive}"
              data-category="${escapeHtml(cat)}"
            >
              ${escapeHtml(cat)}
            </button>
          `;
        })
        .join("");

      filterBar.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCategory = btn.dataset.category;
          renderFilters();
          renderCards();
        });
      });
    }

    function renderCards() {
      const items = (feedData.items || []).filter(
        (item) => activeCategory === "All" || item.category === activeCategory
      );

      if (!items.length) {
        newsGrid.innerHTML = `<div class="news-loading">No announcements in "${escapeHtml(activeCategory)}" yet. Check back soon!</div>`;
        return;
      }

      newsGrid.innerHTML = items
        .map((item, idx) => {
          const pillClass = item.category === "Live Retreats" ? "pill-terracotta" : "pill-sage";
          const delayClass = `reveal-delay-${(idx % 3) + 1}`;
          return `
            <article class="news-card reveal ${delayClass}">
              <div class="news-card-meta">
                <span class="pill ${pillClass}">${escapeHtml(item.category)}</span>
                ${item.badge ? `<span class="news-date"><strong>${escapeHtml(item.badge)}</strong></span>` : ""}
              </div>
              <h3>${escapeHtml(item.title)}</h3>
              ${item.displayDate ? `<span class="news-date">${escapeHtml(item.displayDate)}</span>` : ""}
              <p>${escapeHtml(item.summary)}</p>
              ${item.details ? `<p class="news-details">${escapeHtml(item.details)}</p>` : ""}
              ${item.ctaText ? `<a href="${escapeHtml(item.ctaLink || "#connect")}" class="news-cta">${escapeHtml(item.ctaText)} →</a>` : ""}
            </article>
          `;
        })
        .join("");

      observeReveals(newsGrid);
    }

    renderFilters();
    renderCards();
  }

  // --------------------------------------------------------------------------
  // Inquiry & Booking Form
  // --------------------------------------------------------------------------
  function initInquiryForm() {
    const form = document.getElementById("inquiryForm");
    const errorEl = document.getElementById("inquiryFormError");
    const successBox = document.getElementById("inquirySuccess");
    const successNameEl = document.getElementById("inquirySuccessName");
    const successMsgEl = document.getElementById("inquirySuccessMessage");
    const waHandoff = document.getElementById("inquiryWhatsappHandoff");
    const resetBtn = document.getElementById("inquiryResetBtn");
    const submitBtn = document.getElementById("inquirySubmitBtn");

    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("inqName").value.trim();
      const email = document.getElementById("inqEmail").value.trim();
      const whatsapp = document.getElementById("inqWhatsapp").value.trim();
      const interest = document.getElementById("inqInterest").value;
      const timezoneDisplay = `${activeRegionState.name} — ${activeRegionState.timezone} (${activeRegionState.utcOffset})`;
      const preferredBatch = (document.getElementById("inqBatch").value || "").trim() || timezoneDisplay;
      const message = document.getElementById("inqMessage").value.trim();

      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || whatsapp.replace(/\D/g, "").length < 8) {
        errorEl.textContent = "Please fill in your name, valid email address, and WhatsApp number.";
        errorEl.hidden = false;
        return;
      }

      errorEl.hidden = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending Inquiry...";
      }

      const inqTimezoneEl = document.getElementById("inqTimezone");
      if (inqTimezoneEl) inqTimezoneEl.value = timezoneDisplay;

      const formData = new FormData(form);
      formData.set("form-name", "inquiry");
      formData.set("timezone", timezoneDisplay);
      formData.set("preferredBatch", preferredBatch);

      const waMessage = [
        "Namaste Deepak ji! New Studio Inquiry:",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `WhatsApp: ${whatsapp}`,
        `Country & Timezone: ${timezoneDisplay}`,
        `Class Interest: ${interest}`,
        `Preferred Time / Batch: ${preferredBatch}`,
        `Message: ${message || "Looking to get started"}`
      ].join("\n");
      const waUrl = buildWhatsappUrl(waMessage);

      try {
        const netlifyPromise = fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(formData).toString()
        }).then((res) => res.ok).catch(() => false);

        const saveInquiryFn = window.YOGA_MEMBER?.saveInquiry || window.YOGA_SAVE_INQUIRY;
        const firestorePromise = typeof saveInquiryFn === "function"
          ? saveInquiryFn({
              name,
              email,
              whatsapp,
              timezone: timezoneDisplay,
              country: activeRegionState.name,
              interest,
              preferredBatch,
              message
            })
          : Promise.resolve({ saved: false });

        const [netlifyOk, fsResult] = await Promise.all([netlifyPromise, firestorePromise]);

        successNameEl.textContent = name;
        waHandoff.href = waUrl;
        if (successMsgEl) {
          successMsgEl.textContent = fsResult?.saved || netlifyOk
            ? "Thank you for reaching out! Your inquiry has been recorded—tap Continue on WhatsApp below to connect with Deepak Pandey right away."
            : "Your WhatsApp inquiry is ready below. Tap Continue on WhatsApp to send your details directly to Deepak Pandey.";
        }

        form.hidden = true;
        successBox.hidden = false;
        window.showYogaToast("Inquiry ready! Opening WhatsApp handoff...");

        try {
          window.open(waUrl, "_blank", "noopener,noreferrer");
        } catch (_) {}
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Send Inquiry";
        }
      }
    });

    resetBtn?.addEventListener("click", () => {
      form.reset();
      successBox.hidden = true;
      form.hidden = false;
    });
  }

  // --------------------------------------------------------------------------
  // Tactile Button Click Ripple
  // --------------------------------------------------------------------------
  function initClickRipple() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".btn");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "btn-ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  }

  // --------------------------------------------------------------------------
  // Native App Deep-Linking for Instagram & LinkedIn (with web fallback)
  // --------------------------------------------------------------------------
  function initSocialAppLinks() {
    const social = cfg.social || {};
    const instagramUrl = social.instagramUrl || "https://www.instagram.com/yogideepak0/";
    const instagramUser = social.instagramUsername || "yogideepak0";
    const linkedinUrl = social.linkedinUrl || "https://www.linkedin.com/in/deepak-pandey-365912244/";
    const linkedinSlug = social.linkedinSlug || "deepak-pandey-365912244";

    const ua = navigator.userAgent || "";
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);

    document.querySelectorAll("[data-app-platform]").forEach((link) => {
      const platform = link.getAttribute("data-app-platform");
      const webUrl = platform === "instagram" ? instagramUrl : linkedinUrl;
      link.href = webUrl;

      link.addEventListener("click", (e) => {
        if (!isAndroid && !isIOS) return;

        e.preventDefault();

        if (isAndroid) {
          const intentUrl = platform === "instagram"
            ? `intent://www.instagram.com/_u/${encodeURIComponent(instagramUser)}/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
            : `intent://www.linkedin.com/in/${encodeURIComponent(linkedinSlug)}/#Intent;package=com.linkedin.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
          window.location.href = intentUrl;
          return;
        }

        const appScheme = platform === "instagram"
          ? `instagram://user?username=${encodeURIComponent(instagramUser)}`
          : `linkedin://in/${encodeURIComponent(linkedinSlug)}`;

        const startedAt = Date.now();
        window.location.href = appScheme;

        setTimeout(() => {
          if (!document.hidden && Date.now() - startedAt < 1400) {
            window.location.href = webUrl;
          }
        }, 700);
      });
    });
  }

  // --------------------------------------------------------------------------
  // Legal Policy & Support Modal (Footer & Checkout Policy Links)
  // --------------------------------------------------------------------------
  function initPolicyModals() {
    const policyModal = document.getElementById("policyModal");
    const checkoutModal = document.getElementById("checkoutModal");
    const closeBtn = document.getElementById("closePolicyModal");
    const closeFooterBtn = document.getElementById("closePolicyFooterBtn");
    const titleEl = document.getElementById("policyModalTitle");
    const scrollBody = document.getElementById("policyScrollBody");

    if (!policyModal) return;

    const POLICY_TITLES = {
      terms: "Terms & Conditions — Yoga Classes by Deepak Pandey",
      privacy: "Privacy Policy — Yoga Classes by Deepak Pandey",
      refund: "Refund & Cancellation Policy",
      delivery: "Service Delivery Policy",
      contact: "Contact & Support — Yoga Classes by Deepak Pandey"
    };

    function selectPolicyTab(policyKey) {
      const key = POLICY_TITLES[policyKey] ? policyKey : "terms";
      if (titleEl) titleEl.textContent = POLICY_TITLES[key];

      policyModal.querySelectorAll("[data-policy-tab]").forEach((tab) => {
        const active = tab.getAttribute("data-policy-tab") === key;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      policyModal.querySelectorAll("[data-policy-panel]").forEach((panel) => {
        panel.hidden = panel.getAttribute("data-policy-panel") !== key;
      });

      if (scrollBody) scrollBody.scrollTop = 0;
    }

    function openPolicyModal(policyKey) {
      selectPolicyTab(policyKey);
      policyModal.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn?.focus();
    }

    function closePolicyModal() {
      policyModal.hidden = true;
      if (!checkoutModal || checkoutModal.hidden) {
        document.body.style.overflow = "";
      }
    }

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-policy]");
      if (!trigger) return;
      e.preventDefault();
      openPolicyModal(trigger.getAttribute("data-policy"));
    });

    policyModal.querySelectorAll("[data-policy-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        selectPolicyTab(tab.getAttribute("data-policy-tab"));
      });
    });

    closeBtn?.addEventListener("click", closePolicyModal);
    closeFooterBtn?.addEventListener("click", closePolicyModal);
    policyModal.addEventListener("click", (e) => {
      if (e.target === policyModal) closePolicyModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !policyModal.hidden) {
        closePolicyModal();
      }
    });
  }

  // --------------------------------------------------------------------------
  // Clickable Credentials Modal & Certificate Click-to-Zoom Lightbox
  // --------------------------------------------------------------------------
  function initCredentialModals() {
    const credModal = document.getElementById("credentialModal");
    const closeCredBtn = document.getElementById("closeCredentialModal");
    const closeCredFooterBtn = document.getElementById("closeCredentialFooterBtn");
    const credTitleEl = document.getElementById("credentialModalTitle");
    const credBodyEl = document.getElementById("credentialModalBody");

    const lightbox = document.getElementById("certZoomLightbox");
    const closeLightboxBtn = document.getElementById("closeCertLightbox");
    const lightboxTitleEl = document.getElementById("certLightboxTitle");
    const lightboxMetaEl = document.getElementById("certLightboxMeta");
    const lightboxStageEl = document.getElementById("certLightboxStage");

    if (!credModal || !credBodyEl) return;

    const credentialsCfg = cfg.credentials || {};
    const cred500 = credentialsCfg["500hrs"] || {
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
    };

    const credMa = credentialsCfg.ma || {
      title: "M.A. Yogic Science (First Division • CGPA 7.79)",
      subtitle: "Master of Arts in Yogic Science — Academic Degree & Marksheet",
      university: "Kumaun University (D.S.B. Campus, Nainital)",
      enrolmentNo: "KU21321137",
      completionDate: "24-07-2026",
      divisionCgpa: "First Division • CGPA 7.79",
      pdfSrc: "/certificates/ma-yogic-science.pdf"
    };

    let activeCredType = "500hrs";

    function escapeHtml(str) {
      return String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    }

    async function checkPdfAvailable(pdfUrl) {
      if (!pdfUrl) return false;
      try {
        const res = await fetch(pdfUrl, { method: "HEAD" });
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        return res.ok && !ct.includes("text/html");
      } catch (_) {
        return false;
      }
    }

    async function openCertLightbox(certInfo) {
      if (!lightbox || !lightboxStageEl) return;
      if (lightboxTitleEl) lightboxTitleEl.textContent = certInfo.title || "Certificate Preview";
      if (lightboxMetaEl) lightboxMetaEl.textContent = certInfo.meta || "";
      lightboxStageEl.innerHTML = `<div class="cert-loading-state">Loading certificate preview...</div>`;

      lightbox.hidden = false;
      closeLightboxBtn?.focus();

      const pdfUrl = certInfo.pdfSrc;
      const pdfOk = await checkPdfAvailable(pdfUrl);

      if (pdfOk) {
        lightboxStageEl.innerHTML = `
          <iframe
            src="${escapeHtml(pdfUrl)}#view=FitH"
            title="${escapeHtml(certInfo.title || "Verified Certificate PDF")}"
            class="cert-lightbox-pdf"
          ></iframe>
          <div class="cert-lightbox-pdf-bar">
            <a href="${escapeHtml(pdfUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">
              Open / Download Full PDF →
            </a>
          </div>
        `;
      } else {
        lightboxStageEl.innerHTML = `
          <div class="cert-lightbox-fallback">
            <div class="cert-seal-badge">✓ Verified Credential Record</div>
            <h4>${escapeHtml(certInfo.title)}</h4>
            <p class="cert-meta-line">${escapeHtml(certInfo.meta)}</p>
            <p class="cert-institution">${escapeHtml(certInfo.institution || "")}</p>
            <p class="cert-upload-note">
              To display the embedded PDF here, deploy the file at
              <code>public${escapeHtml(pdfUrl || "/certificates/...")}</code>.
            </p>
          </div>
        `;
      }
    }

    function closeCertLightbox() {
      if (!lightbox) return;
      lightbox.hidden = true;
      if (lightboxStageEl) lightboxStageEl.innerHTML = "";
    }

    function bindCertCard(cardEl, certInfo) {
      const zoomBtn = cardEl.querySelector("[data-cert-zoom]");
      const previewFrame = cardEl.querySelector("[data-cert-pdf-frame]");
      const fallbackEl = cardEl.querySelector("[data-cert-fallback]");
      const pdfLink = cardEl.querySelector("[data-cert-pdf-link]");
      const statusEl = cardEl.querySelector("[data-cert-status]");

      if (previewFrame && certInfo.pdfSrc) {
        checkPdfAvailable(certInfo.pdfSrc).then((ok) => {
          if (ok) {
            previewFrame.src = `${certInfo.pdfSrc}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`;
            previewFrame.hidden = false;
            if (fallbackEl) fallbackEl.hidden = true;
          } else {
            previewFrame.hidden = true;
            if (fallbackEl) fallbackEl.hidden = false;
          }
        });
      }

      zoomBtn?.addEventListener("click", () => openCertLightbox(certInfo));

      pdfLink?.addEventListener("click", async (e) => {
        e.preventDefault();
        const ok = await checkPdfAvailable(certInfo.pdfSrc);
        if (ok) {
          window.open(certInfo.pdfSrc, "_blank", "noopener,noreferrer");
        } else {
          if (statusEl) {
            statusEl.textContent = `PDF not found at public${certInfo.pdfSrc}. Please deploy with the file in place.`;
            statusEl.hidden = false;
          }
          openCertLightbox(certInfo);
        }
      });
    }

    function renderCredentialView(type) {
      activeCredType = type === "ma" ? "ma" : "500hrs";

      credModal.querySelectorAll("[data-cred-tab]").forEach((tab) => {
        const isActive = tab.getAttribute("data-cred-tab") === activeCredType;
        tab.classList.toggle("active", isActive);
        tab.setAttribute("aria-selected", String(isActive));
      });

      if (activeCredType === "500hrs") {
        if (credTitleEl) credTitleEl.textContent = cred500.title;
        credBodyEl.innerHTML = `
          <p class="credential-modal-sub">${escapeHtml(cred500.subtitle)}</p>
          <div class="cert-grid">
            ${(cred500.certificates || []).map((cert) => `
              <article class="cert-card" data-cert-id="${escapeHtml(cert.id)}">
                <div class="cert-preview-shell">
                  <iframe class="cert-thumb-pdf" data-cert-pdf-frame title="${escapeHtml(cert.title)}" hidden></iframe>
                  <div class="cert-fallback-box" data-cert-fallback>
                    <span class="cert-seal-badge">✓ Verified Yoga Alliance PDF</span>
                    <strong>${escapeHtml(cert.title)}</strong>
                    <span>Reg. No: ${escapeHtml(cert.regNo)}</span>
                  </div>
                  <button type="button" class="cert-zoom-overlay-btn" data-cert-zoom aria-label="Zoom ${escapeHtml(cert.title)}">
                    <span class="cert-zoom-badge">🔍 Click to Zoom</span>
                  </button>
                </div>
                <div class="cert-card-meta">
                  <h4>${escapeHtml(cert.title)}</h4>
                  <p><strong>Registration No.:</strong> <code>${escapeHtml(cert.regNo)}</code></p>
                  <p><strong>Issue Date:</strong> ${escapeHtml(cert.issuedDate)}</p>
                  <p class="cert-inst">${escapeHtml(cert.institution)}</p>
                  <div class="cert-ma-actions">
                    <a
                      href="${escapeHtml(cert.pdfSrc)}"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="btn btn-primary btn-sm"
                      data-cert-pdf-link
                    >
                      Open PDF Certificate →
                    </a>
                  </div>
                  <p class="cert-viewer-status" data-cert-status hidden></p>
                </div>
              </article>
            `).join("")}
          </div>
        `;

        (cred500.certificates || []).forEach((cert) => {
          const cardEl = credBodyEl.querySelector(`[data-cert-id="${cert.id}"]`);
          if (cardEl) {
            bindCertCard(cardEl, {
              title: cert.title,
              meta: `Reg. No: ${cert.regNo} • Issued: ${cert.issuedDate}`,
              institution: cert.institution,
              pdfSrc: cert.pdfSrc
            });
          }
        });
      } else {
        if (credTitleEl) credTitleEl.textContent = credMa.title;
        credBodyEl.innerHTML = `
          <p class="credential-modal-sub">${escapeHtml(credMa.subtitle)}</p>
          <article class="cert-card cert-card-ma" data-cert-id="ma-yogic">
            <div class="cert-preview-shell">
              <iframe class="cert-thumb-pdf" data-cert-pdf-frame title="${escapeHtml(credMa.title)}" hidden></iframe>
              <div class="cert-fallback-box" data-cert-fallback>
                <span class="cert-seal-badge">✓ University Academic PDF</span>
                <strong>${escapeHtml(credMa.title)}</strong>
                <span>${escapeHtml(credMa.university)} • Enrolment ${escapeHtml(credMa.enrolmentNo)}</span>
              </div>
              <button type="button" class="cert-zoom-overlay-btn" data-cert-zoom aria-label="Zoom M.A. Yogic Science Marksheet">
                <span class="cert-zoom-badge">🔍 Click to Zoom</span>
              </button>
            </div>

            <div class="cert-card-meta">
              <h4>${escapeHtml(credMa.title)}</h4>
              <p><strong>University:</strong> ${escapeHtml(credMa.university)}</p>
              <p><strong>Enrolment No.:</strong> <code>${escapeHtml(credMa.enrolmentNo)}</code></p>
              <p><strong>Completion Date:</strong> ${escapeHtml(credMa.completionDate)}</p>

              <div class="cert-ma-actions">
                <a
                  href="${escapeHtml(credMa.pdfSrc)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="btn btn-primary btn-sm"
                  id="maCertPdfLink"
                  data-cert-pdf-link
                >
                  Open PDF / Marksheet Viewer →
                </a>
                <button type="button" class="btn btn-outline btn-sm" id="maCertZoomBtn" data-cert-zoom>
                  View Enlarged Preview
                </button>
              </div>
              <p class="cert-viewer-status" id="maCertViewerStatus" data-cert-status hidden></p>
            </div>
          </article>
        `;

        const maCardEl = credBodyEl.querySelector(`[data-cert-id="ma-yogic"]`);
        const maMetaStr = `Enrolment: ${credMa.enrolmentNo} • Completed: ${credMa.completionDate} • ${credMa.divisionCgpa}`;
        if (maCardEl) {
          const maInfo = {
            title: credMa.title,
            meta: maMetaStr,
            institution: credMa.university,
            pdfSrc: credMa.pdfSrc
          };
          bindCertCard(maCardEl, maInfo);
          document.getElementById("maCertZoomBtn")?.addEventListener("click", () => openCertLightbox(maInfo));
        }
      }
    }

    function openCredentialModal(type) {
      renderCredentialView(type);
      credModal.hidden = false;
      document.body.style.overflow = "hidden";
      closeCredBtn?.focus();
    }

    function closeCredentialModal() {
      closeCertLightbox();
      credModal.hidden = true;
      const checkoutModal = document.getElementById("checkoutModal");
      const policyModal = document.getElementById("policyModal");
      if ((!checkoutModal || checkoutModal.hidden) && (!policyModal || policyModal.hidden)) {
        document.body.style.overflow = "";
      }
    }

    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-credential-modal]");
      if (!trigger) return;
      e.preventDefault();
      openCredentialModal(trigger.getAttribute("data-credential-modal"));
    });

    credModal.querySelectorAll("[data-cred-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        renderCredentialView(tab.getAttribute("data-cred-tab"));
      });
    });

    closeCredBtn?.addEventListener("click", closeCredentialModal);
    closeCredFooterBtn?.addEventListener("click", closeCredentialModal);
    credModal.addEventListener("click", (e) => {
      if (e.target === credModal) closeCredentialModal();
    });

    closeLightboxBtn?.addEventListener("click", closeCertLightbox);
    lightbox?.addEventListener("click", (e) => {
      if (e.target === lightbox) closeCertLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (lightbox && !lightbox.hidden) {
        closeCertLightbox();
      } else if (!credModal.hidden) {
        closeCredentialModal();
      }
    });
  }

  // Initialize Everything
  document.addEventListener("DOMContentLoaded", () => {
    initSeasonalTheme();
    observeReveals(document);
    initBreathCue();
    initClickRipple();
    initRegionAndTimezone();
    initContactLinks();
    initWhatsappPreferencesForm();
    initSocialAppLinks();
    initPolicyModals();
    initCredentialModals();
    initMobileNav();
    initNewsFeed();
    initInquiryForm();
  });
})();
