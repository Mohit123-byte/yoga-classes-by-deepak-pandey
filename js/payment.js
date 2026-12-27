/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Multi-Currency Checkout & Payment Module
 * ============================================================================
 * Supports:
 * 1. 6 Currencies (INR, USD, GBP, EUR, AED, AUD) synced with Country Selector
 * 2. India vs International payment visibility:
 *    - India (INR): Shows both Razorpay (Card/NetBanking/UPI) & Direct UPI QR (deepak-091@ybl)
 *    - International (non-India): Defaults directly to International Card (Razorpay) and hides India-only UPI QR
 * 3. Required customer details (Name, Email, WhatsApp with country code) passed
 *    into Razorpay Checkout `prefill` (required for International Cards)
 * 4. Mandatory Terms & Conditions checkbox lock
 * ============================================================================
 */

(function () {
  "use strict";

  const cfg = window.YOGA_CONFIG || {};
  const PLAN_PRICES = cfg.PLAN_PRICES || window.PLAN_PRICES || {};
  const PLAN_ORDER = ["trial", "group1", "group10", "private1", "quarterly", "annual"];
  const SUPPORTED_CURRENCIES = ["INR", "USD", "GBP", "EUR", "AED", "AUD"];

  let selectedCurrency = "INR";
  let activePlan = null;
  let activeSelection = null;
  let currentCountryCode = "IN";
  let isIndiaRegion = true;
  let razorpayScriptPromise = null;

  const modal = document.getElementById("checkoutModal");
  const closeModalBtn = document.getElementById("closeCheckoutModal");
  const planNameEl = document.getElementById("checkoutPlanName");
  const planTimingEl = document.getElementById("checkoutPlanTiming");
  const planPriceEl = document.getElementById("checkoutPlanPrice");

  const payNameInput = document.getElementById("payName");
  const payEmailInput = document.getElementById("payEmail");
  const payWhatsappInput = document.getElementById("payWhatsapp");
  const customerFieldsWrap = document.getElementById("checkoutCustomerFields");

  const tabRazorpay = document.getElementById("tabRazorpay");
  const tabUpiFallback = document.getElementById("tabUpiFallback");
  const panelRazorpay = document.getElementById("panelRazorpay");
  const panelUpiFallback = document.getElementById("panelUpiFallback");
  const panelSuccess = document.getElementById("panelPaymentSuccess");
  const paymentTabs = document.querySelector(".payment-tabs");

  const termsGateBox = document.getElementById("termsGateBox");
  const termsAgreeCheckbox = document.getElementById("termsAgreeCheckbox");
  const termsGateStatus = document.getElementById("termsGateStatus");
  const upiQrWrapper = document.getElementById("upiQrWrapper");
  const upiQrLockOverlay = document.getElementById("upiQrLockOverlay");
  const checkoutCardHint = document.getElementById("checkoutCardHint");
  const switchToUpiLink = document.getElementById("switchToUpiLink");

  const razorpayForm = document.getElementById("razorpayCheckoutForm");
  const checkoutErrorEl = document.getElementById("checkoutFormError");
  const razorpayNoticeEl = document.getElementById("razorpayStatusNotice");
  const proceedBtn = document.getElementById("proceedRazorpayBtn");

  const upiQrContainer = document.getElementById("upiQrCode");
  const upiAmountLabel = document.getElementById("upiAmountLabel");
  const upiIdDisplay = document.getElementById("upiIdDisplay");
  const copyUpiBtn = document.getElementById("copyUpiBtn");
  const upiDeepLink = document.getElementById("upiDeepLink");
  const directPaymentLink = document.getElementById("directPaymentLink");
  const upiWhatsappConfirm = document.getElementById("upiWhatsappConfirm");

  const successDetailsEl = document.getElementById("paymentSuccessDetails");
  const postPaymentWhatsapp = document.getElementById("postPaymentWhatsapp");
  const postPaymentAuthBox = document.getElementById("postPaymentAuthBox");
  const postPaymentAuthBtn = document.getElementById("postPaymentAuthBtn");
  const postPaymentDashboardBtn = document.getElementById("postPaymentDashboardBtn");
  let lastVerifiedCustomer = null;

  const currencyButtons = document.querySelectorAll("[data-currency]");

  function showToast(msg) {
    if (typeof window.showYogaToast === "function") {
      window.showYogaToast(msg);
    }
  }

  function getCurrencyMeta(currencyCode) {
    return (cfg.currencies && cfg.currencies[currencyCode]) || { code: currencyCode, symbol: "$", locale: "en-US", position: "before" };
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getPlanAmount(planOrId, currencyCode = selectedCurrency) {
    const planId = typeof planOrId === "string" ? planOrId : planOrId?.id;
    if (!planId || !PLAN_PRICES[planId]) return 0;
    return PLAN_PRICES[planId][currencyCode] ?? PLAN_PRICES[planId].INR ?? 0;
  }

  function formatNumberDisplay(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode);
    const num = Number(amount);
    const decimals = Number.isInteger(num) ? 0 : 2;
    return num.toLocaleString(meta.locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  function formatPrice(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode);
    const formatted = formatNumberDisplay(amount, currencyCode);
    return meta.position === "after"
      ? `${formatted} ${meta.symbol}`
      : `${meta.symbol}${formatted}`;
  }

  function formatMoney(amount, currencyCode) {
    return formatPrice(amount, currencyCode);
  }

  function buildWhatsappUrl(message) {
    const num = (cfg.whatsappNumber || "919456109702").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
  }

  function syncPaymentMethodVisibility() {
    const showUpi = isIndiaRegion && selectedCurrency === "INR";

    if (tabRazorpay) {
      tabRazorpay.textContent = showUpi
        ? "Pay via Card / NetBanking / UPI (Razorpay)"
        : "International Credit / Debit Card (Razorpay)";
    }

    if (tabUpiFallback) {
      tabUpiFallback.hidden = !showUpi;
      tabUpiFallback.textContent = "Direct UPI QR (deepak-091@ybl)";
    }

    if (switchToUpiLink) {
      switchToUpiLink.hidden = !showUpi;
    }

    if (checkoutCardHint) {
      checkoutCardHint.firstChild.textContent = showUpi
        ? "Supports UPI apps, Visa/Mastercard/RuPay, and Indian NetBanking. "
        : "Supports International Credit & Debit Cards (Visa, Mastercard, Amex) in your selected currency.";
    }

    if (!showUpi) {
      switchPaymentTab("razorpay");
    }
  }

  function renderPricingGrid() {
    const pricingGrid = document.getElementById("pricingGrid");
    if (!pricingGrid) return;

    pricingGrid.innerHTML = PLAN_ORDER.map((planId) => {
      const plan = cfg.plans && cfg.plans[planId];
      const priceValue = PLAN_PRICES[planId]?.[selectedCurrency];
      if (!plan || typeof priceValue !== "number") return "";

      const formattedPrice = formatPrice(priceValue, selectedCurrency);
      const benefitsHtml = (plan.benefits || [])
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join("");
      const featuredClass = plan.featured ? " plan-card-featured" : "";
      const btnClass = plan.featured
        ? "btn btn-primary btn-block btn-shimmer join-plan-btn"
        : "btn btn-outline btn-block join-plan-btn";
      const ribbonHtml = plan.ribbon
        ? `<div class="featured-ribbon">${escapeHtml(plan.ribbon)}</div>`
        : "";

      return `
        <article class="plan-card${featuredClass}">
          ${ribbonHtml}
          <div class="plan-header">
            <span class="plan-tag">${escapeHtml(plan.tag)}</span>
            <h3>${escapeHtml(plan.name)}</h3>
            <p class="plan-desc">${escapeHtml(plan.desc)}</p>
          </div>
          <div class="plan-price" data-plan-price="${escapeHtml(plan.id)}">
            <span class="amount price-formatted">${escapeHtml(formattedPrice)}</span>
            <span class="period">${escapeHtml(plan.periodLabel)}</span>
          </div>
          <div class="plan-timings">
            <strong>${escapeHtml(plan.timingLabel)}</strong>
            <span>${escapeHtml(plan.timing)}</span>
          </div>
          <ul class="plan-benefits">
            ${benefitsHtml}
          </ul>
          <button
            type="button"
            class="${btnClass}"
            data-plan-id="${escapeHtml(plan.id)}"
          >
            ${escapeHtml(plan.ctaLabel)}
          </button>
        </article>
      `;
    }).join("");

    pricingGrid.querySelectorAll(".join-plan-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const planId = btn.dataset.planId;
        openCheckoutModal({
          planId,
          currency: selectedCurrency,
          amount: getPlanAmount(planId, selectedCurrency)
        });
      });
    });
  }

  function updateAllPricingDisplays() {
    currencyButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-currency") === selectedCurrency;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    renderPricingGrid();

    if (activePlan) {
      const currentAmount = getPlanAmount(activePlan.id, selectedCurrency);
      activeSelection = {
        planId: activePlan.id,
        currency: selectedCurrency,
        amount: currentAmount
      };
      if (planNameEl) planNameEl.textContent = activePlan.name;
      if (planTimingEl) planTimingEl.textContent = activePlan.timing;
      if (planPriceEl) planPriceEl.textContent = formatPrice(currentAmount, selectedCurrency);
      if (proceedBtn) {
        const prefix = isIndiaRegion && selectedCurrency === "INR"
          ? "Pay via Card / NetBanking / UPI (Razorpay)"
          : "Pay via International Card (Razorpay)";
        proceedBtn.textContent = `${prefix} — ${formatPrice(currentAmount, selectedCurrency)}`;
      }
      renderUpiFallbackDetails(activePlan);
    }

    syncPaymentMethodVisibility();
  }

  function setCurrencyFromQuickButton(nextCurrency) {
    if (!SUPPORTED_CURRENCIES.includes(nextCurrency)) return;
    selectedCurrency = nextCurrency;
    isIndiaRegion = nextCurrency === "INR";

    const currencyToRegion = {
      INR: "IN",
      USD: currentCountryCode === "US" ? "US" : "INTL",
      GBP: "GB",
      EUR: "EU",
      AED: "AE",
      AUD: "AU"
    };
    const targetRegion = currencyToRegion[nextCurrency] || "INTL";
    currentCountryCode = targetRegion;
    if (typeof window.YOGA_SET_REGION === "function") {
      window.YOGA_SET_REGION(targetRegion, false, false);
    }
    updateAllPricingDisplays();
  }

  function loadRazorpayCheckoutScript() {
    if (window.Razorpay) return Promise.resolve();
    if (razorpayScriptPromise) return razorpayScriptPromise;

    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load Razorpay Checkout SDK."));
      document.head.appendChild(script);
    });

    return razorpayScriptPromise;
  }

  function hasValidCustomerDetails() {
    const name = (payNameInput?.value || "").trim();
    const email = (payEmailInput?.value || "").trim();
    const whatsapp = (payWhatsappInput?.value || "").trim();
    return (
      name.length >= 2 &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
      whatsapp.replace(/\D/g, "").length >= 8
    );
  }

  function setLinkLocked(linkEl, locked) {
    if (!linkEl) return;
    linkEl.classList.toggle("is-disabled-link", locked);
    linkEl.setAttribute("aria-disabled", String(locked));
    linkEl.setAttribute("tabindex", locked ? "-1" : "0");
  }

  function syncAgreementGate() {
    const detailsReady = hasValidCustomerDetails();
    const agreed = Boolean(termsAgreeCheckbox && termsAgreeCheckbox.checked);
    const unlocked = detailsReady && agreed;

    if (termsGateBox) termsGateBox.classList.toggle("is-agreed", unlocked);
    if (termsGateStatus) {
      if (!agreed) {
        termsGateStatus.textContent = "Please check the Terms & Conditions agreement box above to unlock payment.";
      } else if (!detailsReady) {
        termsGateStatus.textContent = "✓ Policy agreed — now enter your Full Name, valid Email, and WhatsApp number above to unlock payment.";
      } else {
        termsGateStatus.textContent = "✓ Details & policy agreement verified — payment options unlocked below.";
      }
    }

    if (proceedBtn) {
      proceedBtn.disabled = !unlocked;
      proceedBtn.classList.toggle("is-locked", !unlocked);
    }

    if (upiQrWrapper) {
      upiQrWrapper.classList.toggle("is-locked", !unlocked);
    }
    if (upiQrLockOverlay) {
      upiQrLockOverlay.hidden = unlocked;
    }

    setLinkLocked(upiDeepLink, !unlocked);
    setLinkLocked(directPaymentLink, !unlocked);
  }

  function switchPaymentTab(mode) {
    const isRazorpay = mode === "razorpay" || !(isIndiaRegion && selectedCurrency === "INR");
    tabRazorpay.classList.toggle("active", isRazorpay);
    tabRazorpay.setAttribute("aria-selected", String(isRazorpay));
    tabUpiFallback.classList.toggle("active", !isRazorpay);
    tabUpiFallback.setAttribute("aria-selected", String(!isRazorpay));

    panelRazorpay.hidden = !isRazorpay;
    panelUpiFallback.hidden = isRazorpay;
  }

  function renderUpiFallbackDetails(plan) {
    const upiCfg = cfg.upi || {};
    const upiId = upiCfg.upiId || "deepak-091@ybl";
    const payeeName = upiCfg.payeeName || "Deepak Pandey";
    const inrAmount = getPlanAmount(plan, "INR");
    const note = `${plan.name} Membership`;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${encodeURIComponent(inrAmount)}&cu=INR&tn=${encodeURIComponent(note)}`;

    upiAmountLabel.textContent = formatMoney(inrAmount, "INR");
    upiIdDisplay.textContent = upiId;
    upiDeepLink.href = upiUri;

    if (upiCfg.directPaymentLink) {
      directPaymentLink.href = upiCfg.directPaymentLink;
      directPaymentLink.hidden = false;
    } else {
      directPaymentLink.hidden = true;
    }

    const confirmText = `Namaste Deepak ji! I have just completed the ${formatMoney(inrAmount, "INR")} UPI payment for the "${plan.name}" plan. Sharing my screenshot here to schedule my live Zoom / Google Meet link.`;
    upiWhatsappConfirm.href = buildWhatsappUrl(confirmText);

    upiQrContainer.innerHTML = "";
    if (typeof window.qrcode === "function") {
      try {
        const qr = window.qrcode(0, "M");
        qr.addData(upiUri);
        qr.make();
        upiQrContainer.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
        return;
      } catch (err) {
        console.warn("QR generation fallback triggered:", err);
      }
    }

    upiQrContainer.innerHTML = `
      <div style="text-align:center;font-size:0.78rem;color:#566258;padding:0.5rem;">
        <strong style="display:block;color:#3B5743;margin-bottom:0.25rem;">UPI Ready</strong>
        Use "Open UPI App" or copy ${upiId}
      </div>
    `;
  }

  function prefillCustomerFromMember() {
    const memberUser = window.YOGA_MEMBER?.getCurrentUser?.();
    if (!memberUser) return;
    if (payNameInput && !payNameInput.value && memberUser.displayName) {
      payNameInput.value = memberUser.displayName;
    }
    if (payEmailInput && !payEmailInput.value && memberUser.email) {
      payEmailInput.value = memberUser.email;
    }
  }

  function openCheckoutModal(planOrSelection) {
    const rawPlanId = typeof planOrSelection === "string" ? planOrSelection : planOrSelection?.planId;
    const plan = (cfg.plans && cfg.plans[rawPlanId]) || null;
    if (!plan) return;

    const requestedCurrency = typeof planOrSelection === "object" && planOrSelection?.currency && SUPPORTED_CURRENCIES.includes(planOrSelection.currency)
      ? planOrSelection.currency
      : selectedCurrency;

    if (requestedCurrency !== selectedCurrency) {
      selectedCurrency = requestedCurrency;
      isIndiaRegion = requestedCurrency === "INR";
    }

    const selection = {
      planId: plan.id,
      currency: selectedCurrency,
      amount: getPlanAmount(plan.id, selectedCurrency)
    };

    if (!window.YOGA_MEMBER?.getCurrentUser?.()) {
      window.YOGA_MEMBER?.requireLoginForPlan?.(selection, false);
      return;
    }

    activePlan = plan;
    activeSelection = selection;
    planNameEl.textContent = plan.name;
    planTimingEl.textContent = plan.timing;

    checkoutErrorEl.hidden = true;
    razorpayNoticeEl.hidden = true;
    panelSuccess.hidden = true;
    paymentTabs.hidden = false;
    if (customerFieldsWrap) customerFieldsWrap.hidden = false;
    if (termsGateBox) termsGateBox.hidden = false;
    if (termsAgreeCheckbox) termsAgreeCheckbox.checked = false;

    updateAllPricingDisplays();
    renderUpiFallbackDetails(plan);
    prefillCustomerFromMember();

    syncAgreementGate();
    switchPaymentTab("razorpay");

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    payNameInput?.focus();
  }

  function closeCheckoutModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (termsAgreeCheckbox) termsAgreeCheckbox.checked = false;
    syncAgreementGate();
  }

  function showPaymentSuccess(plan, paymentId, paidCurrency, customerInfo) {
    if (customerFieldsWrap) customerFieldsWrap.hidden = true;
    if (termsGateBox) termsGateBox.hidden = true;
    paymentTabs.hidden = true;
    panelRazorpay.hidden = true;
    panelUpiFallback.hidden = true;
    panelSuccess.hidden = false;

    lastVerifiedCustomer = customerInfo || null;
    const isLoggedIn = Boolean(window.YOGA_MEMBER?.getCurrentUser?.());
    if (postPaymentAuthBox) postPaymentAuthBox.hidden = isLoggedIn;
    if (postPaymentDashboardBtn) postPaymentDashboardBtn.hidden = !isLoggedIn;

    const amountPaid = formatPrice(getPlanAmount(plan.id, paidCurrency), paidCurrency);
    const refLine = paymentId ? `Payment Reference: ${paymentId}. ` : "";
    successDetailsEl.textContent = `${refLine}Your enrollment in ${plan.name} (${amountPaid} ${paidCurrency}) is confirmed. Check your email or tap below to coordinate your local timezone schedule on WhatsApp.`;
    postPaymentWhatsapp.href = buildWhatsappUrl(
      `Namaste Deepak ji! I just enrolled in ${plan.name} (${amountPaid} ${paidCurrency}, Ref: ${paymentId || "Online"}). Please share my Zoom / Google Meet schedule!`
    );
  }

  async function handleRazorpaySubmit(event) {
    event.preventDefault();
    if (!activePlan) return;

    const checkoutCurrency = activeSelection?.currency || selectedCurrency;
    const majorAmount = getPlanAmount(activePlan.id, checkoutCurrency);

    if (!window.YOGA_MEMBER?.getCurrentUser?.()) {
      window.YOGA_MEMBER?.requireLoginForPlan?.(
        { planId: activePlan.id, currency: checkoutCurrency, amount: majorAmount },
        true
      );
      return;
    }

    if (!hasValidCustomerDetails()) {
      checkoutErrorEl.textContent = "Please enter your Full Name, valid Email Address, and WhatsApp Number (with country code).";
      checkoutErrorEl.hidden = false;
      return;
    }

    if (!termsAgreeCheckbox || !termsAgreeCheckbox.checked) {
      checkoutErrorEl.textContent = "Please agree to the Terms & Conditions and policies above before proceeding.";
      checkoutErrorEl.hidden = false;
      return;
    }

    const name = payNameInput.value.trim();
    const email = payEmailInput.value.trim();
    const whatsapp = payWhatsappInput.value.trim();

    checkoutErrorEl.hidden = true;
    razorpayNoticeEl.hidden = true;
    proceedBtn.disabled = true;
    proceedBtn.textContent = "Creating Secure Order...";

    try {
      const res = await fetch("/.netlify/functions/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: activePlan.id,
          currency: checkoutCurrency,
          amount: majorAmount,
          country: currentCountryCode,
          customer: { name, email, whatsapp }
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.orderId) {
        const fallbackMsg = data.configured === false
          ? (isIndiaRegion && checkoutCurrency === "INR"
              ? "Razorpay API keys are not configured yet on this deployment. Switching you to Direct UPI QR (deepak-091@ybl) so you can pay right away."
              : `Razorpay API keys are not configured yet on this deployment. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Netlify to accept ${checkoutCurrency} International Card payments.`)
          : (data.error || "Unable to initialize Razorpay right now. Please try again or contact Deepak on WhatsApp.");

        razorpayNoticeEl.textContent = fallbackMsg;
        razorpayNoticeEl.hidden = false;

        if ((data.configured === false || res.status === 404) && isIndiaRegion && checkoutCurrency === "INR") {
          setTimeout(() => switchPaymentTab("upi"), 1300);
        }
        return;
      }

      await loadRazorpayCheckoutScript();

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || checkoutCurrency,
        name: cfg.brandName || "Yoga Classes by Deepak Pandey",
        description: `${activePlan.name} (${activePlan.periodLabel})`,
        order_id: data.orderId,
        prefill: {
          name,
          email,
          contact: whatsapp
        },
        theme: {
          color: "#3F6A4E"
        },
        handler: async function (response) {
          const memberUser = window.YOGA_MEMBER?.getCurrentUser?.();
          const customerPayload = {
            uid: memberUser?.uid || "",
            name,
            email,
            whatsapp
          };

          try {
            const verifyRes = await fetch("/.netlify/functions/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                planId: activePlan.id,
                planName: activePlan.name,
                amount: majorAmount,
                currency: checkoutCurrency,
                customer: customerPayload
              })
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (verifyRes.ok && verifyData.verified && verifyData.orderRecord && window.YOGA_MEMBER?.handleVerifiedOrder) {
              await window.YOGA_MEMBER.handleVerifiedOrder(verifyData.orderRecord, customerPayload);
            }
          } catch (_) {
            // Non-blocking fallback
          }
          showPaymentSuccess(activePlan, response.razorpay_payment_id, checkoutCurrency, customerPayload);
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        checkoutErrorEl.textContent = (resp.error && resp.error.description) || "Payment was cancelled or failed. Please try again.";
        checkoutErrorEl.hidden = false;
      });
      rzp.open();
    } catch (err) {
      razorpayNoticeEl.textContent = isIndiaRegion && checkoutCurrency === "INR"
        ? "Serverless checkout endpoint is unavailable in static preview mode. Use Direct UPI QR (deepak-091@ybl) or deploy on Netlify."
        : "Serverless checkout endpoint is unavailable in static preview mode. Deploy on Netlify with Razorpay keys for live international card checkout.";
      razorpayNoticeEl.hidden = false;
    } finally {
      syncAgreementGate();
      updateAllPricingDisplays();
    }
  }

  // Sync with Country/Region changes dispatched by app.js
  window.addEventListener("yoga:regionchange", (e) => {
    const detail = e.detail || {};
    currentCountryCode = detail.code || "IN";
    if (detail.syncCurrency && detail.currency && SUPPORTED_CURRENCIES.includes(detail.currency)) {
      selectedCurrency = detail.currency;
      isIndiaRegion = Boolean(detail.isIndia);
    }
    updateAllPricingDisplays();
  });

  currencyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setCurrencyFromQuickButton(btn.getAttribute("data-currency"));
    });
  });

  [payNameInput, payEmailInput, payWhatsappInput].forEach((inputEl) => {
    inputEl?.addEventListener("input", () => {
      checkoutErrorEl.hidden = true;
      syncAgreementGate();
    });
  });

  termsAgreeCheckbox?.addEventListener("change", () => {
    checkoutErrorEl.hidden = true;
    syncAgreementGate();
  });

  [upiDeepLink, directPaymentLink].forEach((link) => {
    link?.addEventListener("click", (e) => {
      if (!hasValidCustomerDetails() || !termsAgreeCheckbox || !termsAgreeCheckbox.checked) {
        e.preventDefault();
        showToast("Please enter your details and agree to the Terms & Conditions above to unlock payment.");
      }
    });
  });

  closeModalBtn?.addEventListener("click", closeCheckoutModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeCheckoutModal();
  });
  document.addEventListener("keydown", (e) => {
    const policyModalEl = document.getElementById("policyModal");
    const authModalEl = document.getElementById("authModal");
    if (
      e.key === "Escape" &&
      modal &&
      !modal.hidden &&
      (!policyModalEl || policyModalEl.hidden) &&
      (!authModalEl || authModalEl.hidden)
    ) {
      closeCheckoutModal();
    }
  });

  postPaymentAuthBtn?.addEventListener("click", () => {
    if (window.YOGA_MEMBER?.promptPostPaymentAccount) {
      window.YOGA_MEMBER.promptPostPaymentAccount(lastVerifiedCustomer);
    }
  });

  postPaymentDashboardBtn?.addEventListener("click", () => {
    closeCheckoutModal();
    window.YOGA_MEMBER?.openMemberDashboard?.();
  });

  tabRazorpay?.addEventListener("click", () => switchPaymentTab("razorpay"));
  tabUpiFallback?.addEventListener("click", () => switchPaymentTab("upi"));
  switchToUpiLink?.addEventListener("click", () => switchPaymentTab("upi"));
  razorpayForm?.addEventListener("submit", handleRazorpaySubmit);

  copyUpiBtn?.addEventListener("click", async () => {
    const upiText = upiIdDisplay.textContent.trim();
    try {
      await navigator.clipboard.writeText(upiText);
      showToast(`Copied UPI ID: ${upiText}`);
    } catch (_) {
      showToast(`UPI ID: ${upiText}`);
    }
  });

  // Initialize selectedCurrency to 'INR' and sync region metadata
  if (window.YOGA_APP_STATE) {
    currentCountryCode = window.YOGA_APP_STATE.code || "IN";
  }
  updateAllPricingDisplays();

  window.YOGA_CHECKOUT = {
    openCheckoutModal,
    /** Opens checkout for the selected plan & currency after authentication or resumes submission. */
    resumeAfterAuth: function (planOrSelection, autoSubmit = false) {
      const targetPlanId = typeof planOrSelection === "string" ? planOrSelection : planOrSelection?.planId;
      if (!modal.hidden && activePlan && activePlan.id === targetPlanId) {
        prefillCustomerFromMember();
        syncAgreementGate();
        if (autoSubmit && hasValidCustomerDetails() && termsAgreeCheckbox?.checked) {
          razorpayForm?.requestSubmit?.();
        }
        return;
      }
      openCheckoutModal(planOrSelection);
    }
  };
})();
