/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Main Application Logic
 * ============================================================================
 * Handles:
 * - Scroll-reveal animations & subtle breathing cue rotation
 * - Mobile responsive drawer navigation
 * - WhatsApp & studio contact link wiring
 * - 2 Free Trial Classes Pass form & on-screen pass confirmation
 * - News & Upcoming Workshops feed from `data/news.json` with category filters
 * - Inquiry & Trial Booking form submission + WhatsApp handoff
 * ============================================================================
 */

(function () {
  "use strict";

  const cfg = window.YOGA_CONFIG || {};
  const TRIAL_STORAGE_KEY = "deepak_pandey_yoga_trial_lead";

  // Fallback snapshot used only if `fetch('data/news.json')` fails (e.g., file:// preview)
  const FALLBACK_NEWS = {
    categories: ["All", "New Batch Announcements", "Wellness Tips", "Live Retreats"],
    items: [
      {
        id: "winter-sunrise-batch-jan",
        category: "New Batch Announcements",
        displayDate: "Starts Jan 5, 2027 • 6:00 AM & 6:00 PM IST",
        badge: "₹999 / month",
        title: "January Morning & Evening Batches by Deepak Pandey",
        summary: "Join Deepak Pandey for a refreshing 6-day-a-week live sadhana focusing on spinal mobility, core stability, and Nadi Shodhana breathwork.",
        details: "Choose Morning (6:00 AM / 7:15 AM) or Evening (6:00 PM / 7:30 PM IST). Live on Zoom with HD class recordings included.",
        ctaText: "Join ₹999 Batch",
        ctaLink: "#membership"
      },
      {
        id: "rishikesh-spring-retreat",
        category: "Live Retreats",
        displayDate: "Mar 19 – 22, 2027 • Tapovan, Rishikesh",
        badge: "Early Bird Open",
        title: "4-Day Himalayan Stillness & Breath Retreat — Rishikesh",
        summary: "An intimate riverside immersion led by Deepak Pandey combining dawn Hatha flows, guided Pranayama, and sattvic meals.",
        details: "Limited to 16 participants. Shared or private serene eco-stay included.",
        ctaText: "Inquire for Retreat",
        ctaLink: "#connect"
      },
      {
        id: "tip-478-nervous-system",
        category: "Wellness Tips",
        displayDate: "Wellness Guide • 4 min read",
        badge: "Pranayama",
        title: "5-Minute Evening Breathwork to Quiet Stress Before Sleep",
        summary: "Discover how lengthening your exhalation via Chandra Bhedana and gentle Bhramari humming activates calm before bed.",
        details: "Practice sitting upright in Sukhasana: inhale 4 counts, exhale 6–8 counts for 9 rounds.",
        ctaText: "Claim 2 Free Classes",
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
  // Seasonal Background Theme (Auto-detects Spring/Summer/Autumn/Winter)
  // --------------------------------------------------------------------------
  function initSeasonalTheme() {
    const SEASONS = [
      { id: "spring", icon: "🌸", label: "Spring Bloom" },
      { id: "summer", icon: "☀️", label: "Summer Breeze" },
      { id: "autumn", icon: "🍂", label: "Autumn Glow" },
      { id: "winter", icon: "❄️", label: "Winter Calm" }
    ];

    function detectCalendarSeason() {
      const month = new Date().getMonth(); // 0 = Jan ... 11 = Dec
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
  // WhatsApp & Contact Wiring
  // --------------------------------------------------------------------------
  function buildWhatsappUrl(message) {
    const cleanNum = (cfg.whatsappNumber || "918218604984").replace(/\D/g, "");
    const text = message || cfg.defaultWhatsappGreeting || "Namaste Deepak ji!";
    return `https://wa.me/${cleanNum}?text=${encodeURIComponent(text)}`;
  }

  function initContactLinks() {
    const floatingWa = document.getElementById("floatingWhatsapp");
    const directWa = document.getElementById("directWhatsappLink");
    const directEmail = document.getElementById("directEmailLink");
    const yearEl = document.getElementById("currentYear");

    if (floatingWa) floatingWa.href = buildWhatsappUrl();
    if (directWa) directWa.href = buildWhatsappUrl("Namaste Deepak ji! I have a question about joining a Morning or Evening yoga batch.");
    if (directEmail && cfg.studioEmail) {
      directEmail.href = `mailto:${cfg.studioEmail}`;
      directEmail.textContent = cfg.studioEmail;
    }
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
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
  // 2 Free Trial Classes Pass (Form -> Pass Confirmation -> WhatsApp)
  // --------------------------------------------------------------------------
  function initFreeTrials() {
    const formWrap = document.getElementById("trialPassFormWrap");
    const passConfirmation = document.getElementById("trialPassConfirmation");
    const unlockForm = document.getElementById("trialUnlockForm");
    const errorEl = document.getElementById("trialFormError");
    const badgeEl = document.getElementById("trial2Badge");
    const relockBtn = document.getElementById("relockDemoBtn");

    const passVisitorNameEl = document.getElementById("passVisitorName");
    const passBatchInfoEl = document.getElementById("passBatchInfo");
    const passContactInfoEl = document.getElementById("passContactInfo");
    const claimPassWhatsappBtn = document.getElementById("claimPassWhatsappBtn");

    if (!unlockForm || !formWrap || !passConfirmation) return;

    function showPassConfirmation(lead) {
      const batch = lead.batch || "Morning: 6:00 AM – 7:00 AM IST";
      passVisitorNameEl.textContent = lead.name;
      passBatchInfoEl.textContent = batch;
      passContactInfoEl.textContent = `${lead.email} • ${lead.whatsapp}`;

      const waMsg = `Namaste Deepak ji! I just claimed my 2 Free Trial Classes Pass.\nName: ${lead.name}\nEmail: ${lead.email}\nWhatsApp: ${lead.whatsapp}\nPreferred Batch: ${batch}\nPlease share my free trial Zoom class link!`;
      claimPassWhatsappBtn.href = buildWhatsappUrl(waMsg);

      formWrap.hidden = true;
      passConfirmation.hidden = false;
      badgeEl.textContent = "Pass Confirmed";
      badgeEl.classList.remove("pill-terracotta");
      badgeEl.classList.add("pill-sage");
    }

    function showPassForm() {
      passConfirmation.hidden = true;
      formWrap.hidden = false;
      badgeEl.textContent = "Claim Your Free Pass";
      badgeEl.classList.remove("pill-sage");
      badgeEl.classList.add("pill-terracotta");
    }

    try {
      const saved = JSON.parse(localStorage.getItem(TRIAL_STORAGE_KEY) || "null");
      if (saved && saved.name && saved.email && saved.whatsapp) {
        showPassConfirmation(saved);
      }
    } catch (_) {}

    unlockForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("leadName").value.trim();
      const email = document.getElementById("leadEmail").value.trim();
      const whatsapp = document.getElementById("leadWhatsapp").value.trim();
      const batch = document.getElementById("leadBatch").value;

      if (name.length < 2) {
        errorEl.textContent = "Please enter your name.";
        errorEl.hidden = false;
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errorEl.textContent = "Please enter a valid email address.";
        errorEl.hidden = false;
        return;
      }
      if (whatsapp.replace(/\D/g, "").length < 8) {
        errorEl.textContent = "Please enter a valid WhatsApp number.";
        errorEl.hidden = false;
        return;
      }

      errorEl.hidden = true;

      const leadData = {
        name,
        email,
        whatsapp,
        batch,
        claimedAt: new Date().toISOString()
      };

      try {
        localStorage.setItem(TRIAL_STORAGE_KEY, JSON.stringify(leadData));
      } catch (_) {}

      try {
        const body = new URLSearchParams({
          "form-name": "free-trial-unlock",
          name,
          email,
          whatsapp,
          batch
        });
        await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        });
      } catch (_) {}

      showPassConfirmation(leadData);
      window.showYogaToast(`Namaste ${name}! Your 2 Free Trial Classes Pass is ready.`);
    });

    relockBtn?.addEventListener("click", () => {
      try {
        localStorage.removeItem(TRIAL_STORAGE_KEY);
      } catch (_) {}
      showPassForm();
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
    const waHandoff = document.getElementById("inquiryWhatsappHandoff");
    const resetBtn = document.getElementById("inquiryResetBtn");

    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("inqName").value.trim();
      const email = document.getElementById("inqEmail").value.trim();
      const whatsapp = document.getElementById("inqWhatsapp").value.trim();
      const interest = document.getElementById("inqInterest").value;
      const preferredBatch = document.getElementById("inqBatch").value;
      const message = document.getElementById("inqMessage").value.trim();

      if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || whatsapp.replace(/\D/g, "").length < 8) {
        errorEl.textContent = "Please fill in your name, valid email address, and WhatsApp number.";
        errorEl.hidden = false;
        return;
      }

      errorEl.hidden = true;

      try {
        const body = new URLSearchParams({
          "form-name": "studio-inquiry",
          name,
          email,
          whatsapp,
          interest,
          preferredBatch,
          message
        });
        await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: body.toString()
        });
      } catch (_) {}

      successNameEl.textContent = name;
      waHandoff.href = buildWhatsappUrl(
        `Namaste Deepak ji! I'm ${name}. I just submitted an inquiry for "${interest}" (${preferredBatch}). ${message ? "Note: " + message : ""}`
      );

      form.hidden = true;
      successBox.hidden = false;
      window.showYogaToast("Inquiry sent! Deepak Pandey will connect with you shortly.");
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
        if (!isAndroid && !isIOS) {
          // Desktop browsers open web URL cleanly in a new tab
          return;
        }

        e.preventDefault();

        if (isAndroid) {
          const intentUrl = platform === "instagram"
            ? `intent://www.instagram.com/_u/${encodeURIComponent(instagramUser)}/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`
            : `intent://www.linkedin.com/in/${encodeURIComponent(linkedinSlug)}/#Intent;package=com.linkedin.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
          window.location.href = intentUrl;
          return;
        }

        // iOS: try native app scheme first, then fall back to web URL if app didn't open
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
      // Preserve overflow lock if checkout modal is still open underneath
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

  // Initialize Everything
  document.addEventListener("DOMContentLoaded", () => {
    initSeasonalTheme();
    observeReveals(document);
    initBreathCue();
    initClickRipple();
    initContactLinks();
    initSocialAppLinks();
    initPolicyModals();
    initMobileNav();
    initFreeTrials();
    initNewsFeed();
    initInquiryForm();
  });
})();
