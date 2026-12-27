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
  let activePlan = null;
  let currentCurrency = "INR";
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

  function getPlanDisplayName(plan, currencyCode) {
    if (!plan) return "";
    return currencyCode !== "INR" && plan.intlName ? plan.intlName : plan.name;
  }

  function getPlanPeriodLabel(plan, currencyCode) {
    if (!plan) return "";
    return currencyCode !== "INR" && plan.intlPeriodLabel ? plan.intlPeriodLabel : (plan.periodLabel || "");
  }

  function getPlanAmount(plan, currencyCode) {
    if (!plan || !plan.amounts) return 0;
    return plan.amounts[currencyCode] ?? plan.amounts.USD ?? plan.amounts.INR ?? 0;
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

  function formatMoney(amount, currencyCode) {
    const meta = getCurrencyMeta(currencyCode);
    const formatted = formatNumberDisplay(amount, currencyCode);
    if (meta.position === "after") {
      return `${formatted} ${meta.symbol}`;
    }
    return `${meta.symbol}${formatted}`;
  }

  function buildWhatsappUrl(message) {
    const num = (cfg.whatsappNumber || "919456109702").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
  }

  function syncPaymentMethodVisibility() {
    const showUpi = isIndiaRegion && currentCurrency === "INR";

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

  function resolveCompatiblePlan(plan, currencyCode) {
    if (!plan || !plan.amounts) return plan;
    if (typeof plan.amounts[currencyCode] === "number") return plan;
    if (plan.id === "private-single" && currencyCode === "INR") {
      return cfg.plans?.["personal-coaching"] || plan;
    }
    return cfg.plans?.["monthly-group"] || plan;
  }

  function updateAllPricingDisplays() {
    currencyButtons.forEach((btn) => {
      const isActive = btn.getAttribute("data-currency") === currentCurrency;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const isInr = currentCurrency === "INR";
    const pricingGrid = document.getElementById("pricingGrid");
    if (pricingGrid) {
      pricingGrid.classList.toggle("pricing-grid-4", isInr);
      pricingGrid.classList.toggle("pricing-grid-intl", !isInr);
    }

    document.querySelectorAll("[data-plan-scope]").forEach((cardEl) => {
      const scope = cardEl.getAttribute("data-plan-scope");
      if (scope === "inr") cardEl.hidden = !isInr;
      else if (scope === "intl") cardEl.hidden = isInr;
      else cardEl.hidden = false;
    });

    document.querySelectorAll("[data-plan-title]").forEach((titleEl) => {
      const planId = titleEl.getAttribute("data-plan-title");
      const plan = cfg.plans && cfg.plans[planId];
      if (plan) titleEl.textContent = getPlanDisplayName(plan, currentCurrency);
    });

    const curMeta = getCurrencyMeta(currentCurrency);
    document.querySelectorAll("[data-plan-price]").forEach((priceWrap) => {
      const planId = priceWrap.getAttribute("data-plan-price");
      const plan = cfg.plans && cfg.plans[planId];
      if (!plan || typeof plan.amounts?.[currentCurrency] !== "number") return;
      const amt = getPlanAmount(plan, currentCurrency);
      const curEl = priceWrap.querySelector(".currency");
      const amtEl = priceWrap.querySelector(".amount");
      const periodEl = priceWrap.querySelector(".period");
      if (curEl) {
        curEl.textContent = curMeta.symbol;
        curEl.classList.toggle("is-after", curMeta.position === "after");
      }
      if (amtEl) amtEl.textContent = formatNumberDisplay(amt, currentCurrency);
      if (periodEl) periodEl.textContent = getPlanPeriodLabel(plan, currentCurrency);
    });

    if (activePlan) {
      activePlan = resolveCompatiblePlan(activePlan, currentCurrency);
      const amount = getPlanAmount(activePlan, currentCurrency);
      if (planNameEl) planNameEl.textContent = getPlanDisplayName(activePlan, currentCurrency);
      if (planTimingEl) planTimingEl.textContent = activePlan.timing;
      if (planPriceEl) planPriceEl.textContent = formatMoney(amount, currentCurrency);
      if (proceedBtn) {
        const prefix = isIndiaRegion && currentCurrency === "INR"
          ? "Pay via Card / NetBanking / UPI (Razorpay)"
          : "Pay via International Card (Razorpay)";
        proceedBtn.textContent = `${prefix} — ${formatMoney(amount, currentCurrency)}`;
      }
    }

    syncPaymentMethodVisibility();
  }

  function setCurrencyFromQuickButton(nextCurrency) {
    const currencyToRegion = {
      INR: "IN",
      USD: currentCountryCode === "US" ? "US" : "INTL",
      GBP: "GB",
      EUR: "EU",
      AED: "AE",
      AUD: "AU"
    };
    const targetRegion = currencyToRegion[nextCurrency] || "INTL";
    if (typeof window.YOGA_SET_REGION === "function") {
      window.YOGA_SET_REGION(targetRegion, true);
    } else {
      currentCurrency = nextCurrency;
      isIndiaRegion = nextCurrency === "INR";
      updateAllPricingDisplays();
    }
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
    const isRazorpay = mode === "razorpay" || !(isIndiaRegion && currentCurrency === "INR");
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

  function openCheckoutModal(planId) {
    let plan = (cfg.plans && cfg.plans[planId]) || null;
    if (!plan) return;
    plan = resolveCompatiblePlan(plan, currentCurrency);

    if (!window.YOGA_MEMBER?.getCurrentUser?.()) {
      window.YOGA_MEMBER?.requireLoginForPlan?.(plan.id, false);
      return;
    }

    activePlan = plan;
    planNameEl.textContent = getPlanDisplayName(plan, currentCurrency);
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

    const amountPaid = formatMoney(getPlanAmount(plan, paidCurrency), paidCurrency);
    const displayPlanName = getPlanDisplayName(plan, paidCurrency);
    const refLine = paymentId ? `Payment Reference: ${paymentId}. ` : "";
    successDetailsEl.textContent = `${refLine}Your enrollment in ${displayPlanName} (${amountPaid} ${paidCurrency}) is confirmed. Check your email or tap below to coordinate your local timezone schedule on WhatsApp.`;
    postPaymentWhatsapp.href = buildWhatsappUrl(
      `Namaste Deepak ji! I just enrolled in ${displayPlanName} (${amountPaid} ${paidCurrency}, Ref: ${paymentId || "Online"}). Please share my Zoom / Google Meet schedule!`
    );
  }

  async function handleRazorpaySubmit(event) {
    event.preventDefault();
    if (!activePlan) return;

    if (!window.YOGA_MEMBER?.getCurrentUser?.()) {
      window.YOGA_MEMBER?.requireLoginForPlan?.(activePlan.id, true);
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
    const selectedCurrency = currentCurrency;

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
          currency: selectedCurrency,
          country: currentCountryCode,
          customer: { name, email, whatsapp }
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.orderId) {
        const fallbackMsg = data.configured === false
          ? (isIndiaRegion && selectedCurrency === "INR"
              ? "Razorpay API keys are not configured yet on this deployment. Switching you to Direct UPI QR (deepak-091@ybl) so you can pay right away."
              : `Razorpay API keys are not configured yet on this deployment. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Netlify to accept ${selectedCurrency} International Card payments.`)
          : (data.error || "Unable to initialize Razorpay right now. Please try again or contact Deepak on WhatsApp.");

        razorpayNoticeEl.textContent = fallbackMsg;
        razorpayNoticeEl.hidden = false;

        if ((data.configured === false || res.status === 404) && isIndiaRegion && selectedCurrency === "INR") {
          setTimeout(() => switchPaymentTab("upi"), 1300);
        }
        return;
      }

      await loadRazorpayCheckoutScript();

      const selectedPlanName = getPlanDisplayName(activePlan, selectedCurrency);
      const selectedPeriodLabel = getPlanPeriodLabel(activePlan, selectedCurrency);

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || selectedCurrency,
        name: cfg.brandName || "Yoga Classes by Deepak Pandey",
        description: `${selectedPlanName} (${selectedPeriodLabel})`,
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
          const majorAmount = getPlanAmount(activePlan, selectedCurrency);

          try {
            const verifyRes = await fetch("/.netlify/functions/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...response,
                planId: activePlan.id,
                planName: selectedPlanName,
                amount: majorAmount,
                currency: selectedCurrency,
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
          showPaymentSuccess(activePlan, response.razorpay_payment_id, selectedCurrency, customerPayload);
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        checkoutErrorEl.textContent = (resp.error && resp.error.description) || "Payment was cancelled or failed. Please try again.";
        checkoutErrorEl.hidden = false;
      });
      rzp.open();
    } catch (err) {
      razorpayNoticeEl.textContent = isIndiaRegion && selectedCurrency === "INR"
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
    currentCurrency = detail.currency || "INR";
    isIndiaRegion = Boolean(detail.isIndia);
    updateAllPricingDisplays();
  });

  // Event Bindings
  document.querySelectorAll(".join-plan-btn").forEach((btn) => {
    btn.addEventListener("click", () => openCheckoutModal(btn.dataset.planId));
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

  // Initialize from window.YOGA_APP_STATE if app.js ran first
  if (window.YOGA_APP_STATE) {
    currentCountryCode = window.YOGA_APP_STATE.code || "IN";
    currentCurrency = window.YOGA_APP_STATE.currency || "INR";
    isIndiaRegion = Boolean(window.YOGA_APP_STATE.isIndia);
  }
  updateAllPricingDisplays();

  window.YOGA_CHECKOUT = {
    openCheckoutModal,
    /** Opens checkout for the selected plan after authentication or resumes submission. */
    resumeAfterAuth: function (planId, autoSubmit = false) {
      if (!modal.hidden && activePlan && activePlan.id === planId) {
        prefillCustomerFromMember();
        syncAgreementGate();
        if (autoSubmit && hasValidCustomerDetails() && termsAgreeCheckbox?.checked) {
          razorpayForm?.requestSubmit?.();
        }
        return;
      }
      openCheckoutModal(planId);
    }
  };
})();
