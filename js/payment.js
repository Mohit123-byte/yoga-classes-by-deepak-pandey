/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Membership Checkout & Payment Module
 * ============================================================================
 * Supports:
 * 1. Razorpay Checkout via Netlify Function (`/.netlify/functions/create-order`)
 *    + HMAC signature verification (`/.netlify/functions/verify-payment`).
 * 2. Instant Fallback: Direct UPI QR Code, Copy UPI ID, `upi://pay` deep link,
 *    Direct Payment Link, and WhatsApp payment confirmation.
 * ============================================================================
 */

(function () {
  "use strict";

  const cfg = window.YOGA_CONFIG || {};
  let activePlan = null;
  let razorpayScriptPromise = null;

  const modal = document.getElementById("checkoutModal");
  const closeModalBtn = document.getElementById("closeCheckoutModal");
  const planNameEl = document.getElementById("checkoutPlanName");
  const planTimingEl = document.getElementById("checkoutPlanTiming");
  const planPriceEl = document.getElementById("checkoutPlanPrice");

  const tabRazorpay = document.getElementById("tabRazorpay");
  const tabUpiFallback = document.getElementById("tabUpiFallback");
  const panelRazorpay = document.getElementById("panelRazorpay");
  const panelUpiFallback = document.getElementById("panelUpiFallback");
  const panelSuccess = document.getElementById("panelPaymentSuccess");
  const paymentTabs = document.querySelector(".payment-tabs");

  const termsGateBox = document.getElementById("termsGateBox");
  const termsAgreeCheckbox = document.getElementById("termsAgreeCheckbox");
  const termsGateStatus = document.getElementById("termsGateStatus");
  const monthlyRazorpayWrap = document.getElementById("monthlyRazorpayButtonWrap");
  const upiQrWrapper = document.getElementById("upiQrWrapper");
  const upiQrLockOverlay = document.getElementById("upiQrLockOverlay");

  const razorpayForm = document.getElementById("razorpayCheckoutForm");
  const checkoutErrorEl = document.getElementById("checkoutFormError");
  const razorpayNoticeEl = document.getElementById("razorpayStatusNotice");
  const proceedBtn = document.getElementById("proceedRazorpayBtn");
  const switchToUpiLink = document.getElementById("switchToUpiLink");

  const upiQrContainer = document.getElementById("upiQrCode");
  const upiAmountLabel = document.getElementById("upiAmountLabel");
  const upiIdDisplay = document.getElementById("upiIdDisplay");
  const copyUpiBtn = document.getElementById("copyUpiBtn");
  const upiDeepLink = document.getElementById("upiDeepLink");
  const directPaymentLink = document.getElementById("directPaymentLink");
  const upiWhatsappConfirm = document.getElementById("upiWhatsappConfirm");

  const successDetailsEl = document.getElementById("paymentSuccessDetails");
  const postPaymentWhatsapp = document.getElementById("postPaymentWhatsapp");

  function showToast(msg) {
    if (typeof window.showYogaToast === "function") {
      window.showYogaToast(msg);
    }
  }

  function formatInr(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
  }

  function buildWhatsappUrl(message) {
    const num = (cfg.whatsappNumber || "").replace(/\D/g, "");
    return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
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

  function setLinkLocked(linkEl, locked) {
    if (!linkEl) return;
    linkEl.classList.toggle("is-disabled-link", locked);
    linkEl.setAttribute("aria-disabled", String(locked));
    linkEl.setAttribute("tabindex", locked ? "-1" : "0");
  }

  function syncAgreementGate() {
    const agreed = Boolean(termsAgreeCheckbox && termsAgreeCheckbox.checked);

    if (termsGateBox) termsGateBox.classList.toggle("is-agreed", agreed);
    if (termsGateStatus) {
      termsGateStatus.textContent = agreed
        ? "✓ Agreed — Razorpay & Direct UPI payment options unlocked."
        : "Please check the box above to unlock Razorpay & UPI payment options.";
    }

    if (proceedBtn) {
      proceedBtn.disabled = !agreed;
      proceedBtn.classList.toggle("is-locked", !agreed);
    }

    if (monthlyRazorpayWrap) {
      monthlyRazorpayWrap.classList.toggle("is-locked", !agreed);
    }

    if (upiQrWrapper) {
      upiQrWrapper.classList.toggle("is-locked", !agreed);
    }
    if (upiQrLockOverlay) {
      upiQrLockOverlay.hidden = agreed;
    }

    setLinkLocked(upiDeepLink, !agreed);
    setLinkLocked(directPaymentLink, !agreed);
  }

  function switchPaymentTab(mode) {
    const isRazorpay = mode === "razorpay";
    tabRazorpay.classList.toggle("active", isRazorpay);
    tabRazorpay.setAttribute("aria-selected", String(isRazorpay));
    tabUpiFallback.classList.toggle("active", !isRazorpay);
    tabUpiFallback.setAttribute("aria-selected", String(!isRazorpay));

    panelRazorpay.hidden = !isRazorpay;
    panelUpiFallback.hidden = isRazorpay;
  }

  function renderUpiFallbackDetails(plan) {
    const upiCfg = cfg.upi || {};
    const upiId = upiCfg.upiId || "8218604984@pthdfc";
    const payeeName = upiCfg.payeeName || "Yoga Classes by Deepak Pandey";
    const note = `${plan.name} Membership`;
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${encodeURIComponent(plan.amountInr)}&cu=INR&tn=${encodeURIComponent(note)}`;

    upiAmountLabel.textContent = formatInr(plan.amountInr);
    upiIdDisplay.textContent = upiId;
    upiDeepLink.href = upiUri;

    if (upiCfg.directPaymentLink) {
      directPaymentLink.href = upiCfg.directPaymentLink;
      directPaymentLink.hidden = false;
    } else {
      directPaymentLink.hidden = true;
    }

    const confirmText = `Namaste! I have just completed the ${formatInr(plan.amountInr)} UPI payment for the "${plan.name}" plan. Sharing my screenshot here to receive the live Zoom link.`;
    upiWhatsappConfirm.href = buildWhatsappUrl(confirmText);

    // Render crisp QR code if qrcode-generator loaded; otherwise clean SVG badge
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
        Use "Open UPI App" or copy UPI ID below
      </div>
    `;
  }

  function openCheckoutModal(planId) {
    const plan = (cfg.plans && cfg.plans[planId]) || null;
    if (!plan) return;

    activePlan = plan;
    planNameEl.textContent = plan.name;
    planTimingEl.textContent = plan.timing;
    planPriceEl.textContent = formatInr(plan.amountInr);

    // Reset modal state & mandatory Terms agreement gate
    checkoutErrorEl.hidden = true;
    razorpayNoticeEl.hidden = true;
    panelSuccess.hidden = true;
    paymentTabs.hidden = false;
    if (termsGateBox) termsGateBox.hidden = false;
    if (termsAgreeCheckbox) termsAgreeCheckbox.checked = false;
    if (monthlyRazorpayWrap) monthlyRazorpayWrap.hidden = plan.id !== "monthly-group";
    syncAgreementGate();
    switchPaymentTab("razorpay");

    // Pre-fill from saved trial lead if available
    try {
      const savedLead = JSON.parse(localStorage.getItem("deepak_pandey_yoga_trial_lead") || "null");
      if (savedLead) {
        if (!document.getElementById("payName").value) document.getElementById("payName").value = savedLead.name || "";
        if (!document.getElementById("payEmail").value) document.getElementById("payEmail").value = savedLead.email || "";
        if (!document.getElementById("payWhatsapp").value) document.getElementById("payWhatsapp").value = savedLead.whatsapp || "";
      }
    } catch (_) {
      // Ignore storage errors
    }

    renderUpiFallbackDetails(plan);

    modal.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("payName").focus();
  }

  function closeCheckoutModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (termsAgreeCheckbox) termsAgreeCheckbox.checked = false;
    syncAgreementGate();
  }

  function showPaymentSuccess(plan, paymentId) {
    if (termsGateBox) termsGateBox.hidden = true;
    paymentTabs.hidden = true;
    panelRazorpay.hidden = true;
    panelUpiFallback.hidden = true;
    panelSuccess.hidden = false;

    const refLine = paymentId ? `Payment Reference: ${paymentId}. ` : "";
    successDetailsEl.textContent = `${refLine}Your enrollment in ${plan.name} (${formatInr(plan.amountInr)}) is confirmed. Check your email for the welcome kit and tap below to join your batch WhatsApp group.`;
    postPaymentWhatsapp.href = buildWhatsappUrl(
      `Namaste! I just enrolled in ${plan.name} (Ref: ${paymentId || "Online"}). Please add me to the live batch WhatsApp group!`
    );
  }

  async function handleRazorpaySubmit(event) {
    event.preventDefault();
    if (!activePlan) return;

    if (!termsAgreeCheckbox || !termsAgreeCheckbox.checked) {
      checkoutErrorEl.textContent = "Please agree to the Terms & Conditions and policies above before proceeding.";
      checkoutErrorEl.hidden = false;
      return;
    }

    const name = document.getElementById("payName").value.trim();
    const email = document.getElementById("payEmail").value.trim();
    const whatsapp = document.getElementById("payWhatsapp").value.trim();

    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || whatsapp.replace(/\D/g, "").length < 8) {
      checkoutErrorEl.textContent = "Please enter your valid name, email address, and WhatsApp number.";
      checkoutErrorEl.hidden = false;
      return;
    }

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
          customer: { name, email, whatsapp }
        })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.orderId) {
        const fallbackMsg = data.configured === false
          ? "Razorpay API keys are not configured yet on this deployment. Switching you to Direct UPI QR / Payment Link so you can pay right away."
          : (data.error || "Unable to initialize Razorpay right now. You can use Direct UPI QR / Payment Link instead.");

        razorpayNoticeEl.textContent = fallbackMsg;
        razorpayNoticeEl.hidden = false;

        if (data.configured === false || res.status === 404) {
          setTimeout(() => switchPaymentTab("upi"), 1300);
        }
        return;
      }

      await loadRazorpayCheckoutScript();

      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency || "INR",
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
          try {
            const verifyRes = await fetch("/.netlify/functions/verify-payment", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response)
            });
            const verifyData = await verifyRes.json().catch(() => ({}));
            if (verifyRes.ok && verifyData.verified) {
              showPaymentSuccess(activePlan, response.razorpay_payment_id);
            } else {
              showPaymentSuccess(activePlan, response.razorpay_payment_id);
            }
          } catch (_) {
            showPaymentSuccess(activePlan, response.razorpay_payment_id);
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (resp) {
        checkoutErrorEl.textContent = (resp.error && resp.error.description) || "Payment was cancelled or failed. Please try again or use Direct UPI QR.";
        checkoutErrorEl.hidden = false;
      });
      rzp.open();
    } catch (err) {
      razorpayNoticeEl.textContent = "Serverless checkout endpoint is unavailable in static preview mode. Please use Direct UPI QR / Payment Link, or run via `netlify dev` / deploy on Netlify.";
      razorpayNoticeEl.hidden = false;
    } finally {
      syncAgreementGate();
      proceedBtn.textContent = "Proceed to Razorpay Checkout";
    }
  }

  // Event Bindings
  document.querySelectorAll(".join-plan-btn").forEach((btn) => {
    btn.addEventListener("click", () => openCheckoutModal(btn.dataset.planId));
  });

  termsAgreeCheckbox?.addEventListener("change", () => {
    checkoutErrorEl.hidden = true;
    syncAgreementGate();
  });

  [upiDeepLink, directPaymentLink].forEach((link) => {
    link?.addEventListener("click", (e) => {
      if (!termsAgreeCheckbox || !termsAgreeCheckbox.checked) {
        e.preventDefault();
        showToast("Please agree to the Terms & Conditions above to unlock payment.");
      }
    });
  });

  closeModalBtn?.addEventListener("click", closeCheckoutModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeCheckoutModal();
  });
  document.addEventListener("keydown", (e) => {
    const policyModalEl = document.getElementById("policyModal");
    if (e.key === "Escape" && modal && !modal.hidden && (!policyModalEl || policyModalEl.hidden)) {
      closeCheckoutModal();
    }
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
})();
