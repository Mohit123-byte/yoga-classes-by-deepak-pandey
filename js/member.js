/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Member Auth & Firestore Dashboard (Modular v10)
 * ============================================================================
 * Uses Firebase v10+ Modular SDK:
 * - Auth: Email/Password Sign-In, Create Account & Google Sign-In
 * - Firestore: Saves & reads `users/{uid}/orders/{orderId}` and
 *   `users/{uid}/profile/membership` (plus email-linked orders for post-payment signup)
 * - Dashboard: Active plan badge, validity dates, Live Zoom / Google Meet link,
 *   Local Timezone schedule, Batch WhatsApp Group, and Order History table
 * ============================================================================
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  addDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = (window.YOGA_CONFIG && window.YOGA_CONFIG.firebaseConfig) || {
  apiKey: "AIzaSyBbPfTWT3_lNmc-Q3s5IaKdL9NYfU2ylNs",
  authDomain: "yoga-classes-deepak-pandey.firebaseapp.com",
  projectId: "yoga-classes-deepak-pandey",
  storageBucket: "yoga-classes-deepak-pandey.firebasestorage.app",
  messagingSenderId: "358632240727",
  appId: "1:358632240727:web:45c3c4e566ab5fead45512",
  measurementId: "G-VCBTMW7RBC"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
window.__FIREBASE_APP__ = app;
window.__FIREBASE_DB__ = db;

let currentUser = null;
let authMode = "login";
let pendingOrderToClaim = null;
let pendingCheckoutSelection = null;
let pendingAutoSubmitCheckout = false;
let cachedOrders = [];
let cachedProfileMembership = null;

function getCfg() {
  return window.YOGA_CONFIG || {};
}

function showToast(msg) {
  if (typeof window.showYogaToast === "function") {
    window.showYogaToast(msg);
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(isoStr) {
  if (!isoStr) return "—";
  try {
    return new Date(isoStr).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  } catch (_) {
    return isoStr;
  }
}

function formatOrderAmount(amount, currency) {
  const cfg = getCfg();
  const curMeta = (cfg.currencies && cfg.currencies[currency]) || { symbol: `${currency} `, locale: "en-US", position: "before" };
  const num = Number(amount || 0);
  const decimals = Number.isInteger(num) ? 0 : 2;
  const formatted = num.toLocaleString(curMeta.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  return curMeta.position === "after" ? `${formatted} ${curMeta.symbol}` : `${curMeta.symbol}${formatted}`;
}

/** Persists a studio inquiry submission into Firestore `inquiries` collection. */
async function saveInquiryToFirestore(inquiryData) {
  if (!db || !inquiryData) return { saved: false, reason: "no_db" };
  try {
    const docRef = await addDoc(collection(db, "inquiries"), {
      name: String(inquiryData.name || "").trim(),
      email: String(inquiryData.email || "").trim().toLowerCase(),
      phone: String(inquiryData.whatsapp || "").trim(),
      whatsapp: String(inquiryData.whatsapp || "").trim(),
      timezone: String(inquiryData.timezone || "").trim(),
      country: String(inquiryData.country || "").trim(),
      interest: String(inquiryData.interest || "").trim(),
      preferredBatch: String(inquiryData.preferredBatch || "").trim(),
      message: String(inquiryData.message || "").trim(),
      uid: currentUser?.uid || "",
      source: "inquiry-form",
      timestamp: serverTimestamp(),
      submittedAt: new Date().toISOString()
    });
    return { saved: true, id: docRef.id };
  } catch (err) {
    console.warn("Firestore inquiry save warning:", err);
    return { saved: false, error: err.message || "firestore_error" };
  }
}

window.YOGA_SAVE_INQUIRY = saveInquiryToFirestore;

async function persistOrderForUser(user, orderRecord) {
  if (!db || !user || !orderRecord) return;
  const docId = String(orderRecord.orderId || orderRecord.paymentId || `ord_${Date.now()}`);
  const record = {
    ...orderRecord,
    uid: user.uid,
    email: (user.email || orderRecord.email || "").toLowerCase(),
    updatedAt: new Date().toISOString()
  };

  try {
    // Save under users/{uid}/orders/{orderId}
    await setDoc(doc(db, "users", user.uid, "orders", docId), record, { merge: true });

    // Update users/{uid}/profile/membership
    await setDoc(doc(db, "users", user.uid, "profile", "membership"), record, { merge: true });

    // Keep top-level orders/{orderId} synced for audit/recovery
    await setDoc(doc(db, "orders", docId), record, { merge: true });
  } catch (err) {
    console.warn("Firestore order persistence warning:", err);
  }
}

async function fetchMemberData(user) {
  if (!db || !user) return { orders: [], profileMembership: null };
  const byOrderKey = new Map();
  let profileMembership = null;

  try {
    const profileSnap = await getDoc(doc(db, "users", user.uid, "profile", "membership"));
    if (profileSnap.exists()) {
      profileMembership = profileSnap.data();
    }
  } catch (err) {
    console.warn("Could not read membership profile:", err);
  }

  try {
    const userOrdersSnap = await getDocs(collection(db, "users", user.uid, "orders"));
    userOrdersSnap.forEach((snapDoc) => {
      const data = snapDoc.data();
      byOrderKey.set(data.orderId || data.paymentId || snapDoc.id, data);
    });
  } catch (err) {
    console.warn("Could not read user orders:", err);
  }

  if (user.email) {
    try {
      const emailQ = query(
        collection(db, "orders"),
        where("email", "==", user.email.toLowerCase())
      );
      const emailSnap = await getDocs(emailQ);
      for (const snapDoc of emailSnap.docs) {
        const data = snapDoc.data();
        const key = data.orderId || data.paymentId || snapDoc.id;
        if (!byOrderKey.has(key)) {
          byOrderKey.set(key, data);
          // Backfill into users/{uid}/orders/{orderId}
          await persistOrderForUser(user, data);
        }
      }
    } catch (err) {
      console.warn("Could not query email-matched orders:", err);
    }
  }

  const orders = Array.from(byOrderKey.values()).sort(
    (a, b) => new Date(b.purchasedAt || 0).getTime() - new Date(a.purchasedAt || 0).getTime()
  );

  if (!profileMembership && orders.length) {
    profileMembership = orders[0];
  }

  return { orders, profileMembership };
}

function initMemberUI() {
  const headerAuthBtn = document.getElementById("headerAuthBtn");
  const headerLogoutBtn = document.getElementById("headerLogoutBtn");
  const mobileAuthBtn = document.getElementById("mobileAuthBtn");
  const mobileLogoutBtn = document.getElementById("mobileLogoutBtn");

  const authModal = document.getElementById("authModal");
  const closeAuthModalBtn = document.getElementById("closeAuthModal");
  const authModalTitle = document.getElementById("authModalTitle");
  const authContextNote = document.getElementById("authContextNote");
  const authTabLogin = document.getElementById("authTabLogin");
  const authTabSignup = document.getElementById("authTabSignup");
  const authNameGroup = document.getElementById("authNameGroup");
  const authNameInput = document.getElementById("authName");
  const authEmailInput = document.getElementById("authEmail");
  const authPasswordInput = document.getElementById("authPassword");
  const authForm = document.getElementById("authForm");
  const authFormError = document.getElementById("authFormError");
  const authSubmitBtn = document.getElementById("authSubmitBtn");
  const googleSignInBtn = document.getElementById("googleSignInBtn");

  const memberModal = document.getElementById("memberModal");
  const closeMemberModalBtn = document.getElementById("closeMemberModal");
  const memberModalLogoutBtn = document.getElementById("memberModalLogoutBtn");
  const memberNameDisplay = document.getElementById("memberNameDisplay");
  const memberEmailDisplay = document.getElementById("memberEmailDisplay");
  const memberActiveCard = document.getElementById("memberActiveCard");
  const memberEmptyCard = document.getElementById("memberEmptyCard");
  const memberPlanBadge = document.getElementById("memberPlanBadge");
  const memberValidityText = document.getElementById("memberValidityText");
  const memberActivePlanName = document.getElementById("memberActivePlanName");
  const memberPurchasedAt = document.getElementById("memberPurchasedAt");
  const memberValidUntil = document.getElementById("memberValidUntil");
  const memberScheduleTz = document.getElementById("memberScheduleTz");
  const memberLiveClassLink = document.getElementById("memberLiveClassLink");
  const memberWhatsappGroupLink = document.getElementById("memberWhatsappGroupLink");
  const memberChoosePlanBtn = document.getElementById("memberChoosePlanBtn");
  const memberOrdersEmpty = document.getElementById("memberOrdersEmpty");
  const memberOrdersTableWrap = document.getElementById("memberOrdersTableWrap");
  const memberOrdersBody = document.getElementById("memberOrdersBody");

  function updateHeaderAuthUI() {
    const loggedIn = Boolean(currentUser);
    if (headerAuthBtn) headerAuthBtn.textContent = loggedIn ? "My Membership" : "Member Login";
    if (mobileAuthBtn) mobileAuthBtn.textContent = loggedIn ? "My Membership" : "Member Login";
    if (headerLogoutBtn) headerLogoutBtn.hidden = !loggedIn;
    if (mobileLogoutBtn) mobileLogoutBtn.hidden = !loggedIn;
  }

  function setAuthMode(mode) {
    authMode = mode === "signup" ? "signup" : "login";
    const isSignup = authMode === "signup";
    if (authTabLogin) {
      authTabLogin.classList.toggle("active", !isSignup);
      authTabLogin.setAttribute("aria-selected", String(!isSignup));
    }
    if (authTabSignup) {
      authTabSignup.classList.toggle("active", isSignup);
      authTabSignup.setAttribute("aria-selected", String(isSignup));
    }
    if (authNameGroup) authNameGroup.hidden = !isSignup;
    if (authModalTitle) authModalTitle.textContent = isSignup ? "Create Member Account" : "Member Login";
    if (authSubmitBtn) authSubmitBtn.textContent = isSignup ? "Create Account & Continue" : "Sign In";
    if (authPasswordInput) authPasswordInput.setAttribute("autocomplete", isSignup ? "new-password" : "current-password");
    if (authFormError) authFormError.hidden = true;
  }

  function openAuthModal(options = {}) {
    setAuthMode(options.mode || "login");
    if (options.email && authEmailInput) authEmailInput.value = options.email;
    if (options.name && authNameInput) authNameInput.value = options.name;

    if (authContextNote) {
      if (options.contextMessage) {
        authContextNote.textContent = options.contextMessage;
        authContextNote.hidden = false;
      } else {
        authContextNote.hidden = true;
      }
    }

    if (authModal) {
      authModal.hidden = false;
      document.body.style.overflow = "hidden";
      (authMode === "signup" && !authNameInput?.value ? authNameInput : authEmailInput)?.focus();
    }
  }

  function closeAuthModal(options = {}) {
    if (!authModal) return;
    const { clearPending = true } = options;
    if (clearPending) {
      pendingCheckoutSelection = null;
      pendingAutoSubmitCheckout = false;
    }
    authModal.hidden = true;
    const checkoutModal = document.getElementById("checkoutModal");
    if ((!checkoutModal || checkoutModal.hidden) && (!memberModal || memberModal.hidden)) {
      document.body.style.overflow = "";
    }
  }

  /** Completes login/signup UI transitions and resumes any pending checkout. */
  async function finishAuthSuccess(user, toastMessage) {
    currentUser = user || null;
    updateHeaderAuthUI();

    let claimedOrder = false;
    if (user && pendingOrderToClaim) {
      await persistOrderForUser(user, pendingOrderToClaim);
      pendingOrderToClaim = null;
      claimedOrder = true;
    }

    const selectionToResume = pendingCheckoutSelection;
    const autoSubmitToResume = pendingAutoSubmitCheckout;
    pendingCheckoutSelection = null;
    pendingAutoSubmitCheckout = false;

    closeAuthModal({ clearPending: false });
    showToast(toastMessage);

    const checkoutModal = document.getElementById("checkoutModal");
    if (claimedOrder && checkoutModal) {
      checkoutModal.hidden = true;
      openMemberDashboard();
    } else if (selectionToResume && window.YOGA_CHECKOUT?.resumeAfterAuth) {
      window.YOGA_CHECKOUT.resumeAfterAuth(selectionToResume, autoSubmitToResume);
    } else if (!checkoutModal || checkoutModal.hidden) {
      openMemberDashboard();
    }
  }

  function renderMemberDashboard(orders, profileMembership) {
    if (!currentUser) return;
    const cfg = getCfg();

    const displayName = currentUser.displayName || (currentUser.email ? currentUser.email.split("@")[0] : "Yogi");
    if (memberNameDisplay) memberNameDisplay.textContent = displayName;
    if (memberEmailDisplay) memberEmailDisplay.textContent = currentUser.email || "";

    const appState = window.YOGA_APP_STATE || {};
    if (memberScheduleTz && appState.timezone) {
      memberScheduleTz.textContent = `${appState.name || "Your Region"} — ${appState.timezone} (${appState.utcOffset || "Local Time"})`;
    }

    const links = cfg.memberLinks || {};
    if (memberLiveClassLink && links.liveClassUrl) memberLiveClassLink.href = links.liveClassUrl;
    if (memberWhatsappGroupLink) {
      memberWhatsappGroupLink.href = links.whatsappGroupUrl || `https://wa.me/${(cfg.whatsappNumber || "919456109702").replace(/\D/g, "")}`;
    }

    const nowMs = Date.now();
    const candidates = profileMembership ? [profileMembership, ...orders] : orders;
    const activeOrder = candidates.find(
      (o) => o && o.status === "Paid" && o.validUntil && new Date(o.validUntil).getTime() > nowMs
    );

    if (activeOrder) {
      if (memberActiveCard) memberActiveCard.hidden = false;
      if (memberEmptyCard) memberEmptyCard.hidden = true;
      if (memberPlanBadge) memberPlanBadge.textContent = `✓ Active • ${activeOrder.planName}`;
      if (memberActivePlanName) memberActivePlanName.textContent = activeOrder.planName;
      if (memberPurchasedAt) memberPurchasedAt.textContent = formatDate(activeOrder.purchasedAt);
      if (memberValidUntil) memberValidUntil.textContent = formatDate(activeOrder.validUntil);
      if (memberValidityText) memberValidityText.textContent = `Valid until ${formatDate(activeOrder.validUntil)}`;
    } else {
      if (memberActiveCard) memberActiveCard.hidden = true;
      if (memberEmptyCard) memberEmptyCard.hidden = false;
    }

    if (!orders.length) {
      if (memberOrdersEmpty) memberOrdersEmpty.hidden = false;
      if (memberOrdersTableWrap) memberOrdersTableWrap.hidden = true;
      if (memberOrdersBody) memberOrdersBody.innerHTML = "";
      return;
    }

    if (memberOrdersEmpty) memberOrdersEmpty.hidden = true;
    if (memberOrdersTableWrap) memberOrdersTableWrap.hidden = false;
    if (memberOrdersBody) {
      memberOrdersBody.innerHTML = orders
        .map((order) => {
          return `
            <tr>
              <td>${escapeHtml(formatDate(order.purchasedAt))}</td>
              <td><strong>${escapeHtml(order.planName || "Membership")}</strong></td>
              <td>${escapeHtml(formatOrderAmount(order.amount, order.currency || "INR"))} ${escapeHtml(order.currency || "INR")}</td>
              <td><code>${escapeHtml(order.paymentId || "—")}</code></td>
              <td><span class="pill pill-sage">${escapeHtml(order.status || "Paid")}</span></td>
            </tr>
          `;
        })
        .join("");
    }
  }

  async function openMemberDashboard() {
    if (!currentUser) {
      openAuthModal({ mode: "login" });
      return;
    }

    if (memberModal) {
      memberModal.hidden = false;
      document.body.style.overflow = "hidden";
    }
    renderMemberDashboard(cachedOrders, cachedProfileMembership);
    const fetched = await fetchMemberData(currentUser);
    cachedOrders = fetched.orders;
    cachedProfileMembership = fetched.profileMembership;
    renderMemberDashboard(cachedOrders, cachedProfileMembership);
  }

  function closeMemberModal() {
    if (!memberModal) return;
    memberModal.hidden = true;
    const checkoutModal = document.getElementById("checkoutModal");
    if ((!checkoutModal || checkoutModal.hidden) && (!authModal || authModal.hidden)) {
      document.body.style.overflow = "";
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
    } catch (_) {}
    currentUser = null;
    cachedOrders = [];
    cachedProfileMembership = null;
    updateHeaderAuthUI();
    closeMemberModal();
    showToast("You have logged out.");
  }

  async function handleEmailAuthSubmit(e) {
    e.preventDefault();
    const name = (authNameInput?.value || "").trim();
    const email = (authEmailInput?.value || "").trim();
    const password = authPasswordInput?.value || "";

    if (authMode === "signup" && name.length < 2) {
      authFormError.textContent = "Please enter your full name.";
      authFormError.hidden = false;
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      authFormError.textContent = "Please enter a valid email address.";
      authFormError.hidden = false;
      return;
    }
    if (password.length < 6) {
      authFormError.textContent = "Password must be at least 6 characters.";
      authFormError.hidden = false;
      return;
    }

    authFormError.hidden = true;
    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = authMode === "signup" ? "Creating Account..." : "Signing In...";

    try {
      let cred;
      if (authMode === "signup") {
        cred = await createUserWithEmailAndPassword(auth, email, password);
        if (cred.user && name) {
          await updateProfile(cred.user, { displayName: name });
        }
      } else {
        cred = await signInWithEmailAndPassword(auth, email, password);
      }

      await finishAuthSuccess(cred.user, `Welcome, ${cred.user?.displayName || name || email}!`);
    } catch (err) {
      authFormError.textContent = err.message || "Authentication failed. Please check your credentials.";
      authFormError.hidden = false;
    } finally {
      authSubmitBtn.disabled = false;
      setAuthMode(authMode);
    }
  }

  async function handleGoogleSignIn() {
    authFormError.hidden = true;
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      await finishAuthSuccess(result.user, `Signed in as ${result.user?.displayName || result.user?.email}`);
    } catch (err) {
      authFormError.textContent = err.message || "Google Sign-In was cancelled or failed.";
      authFormError.hidden = false;
    }
  }

  // Expose integration API for js/payment.js
  window.YOGA_MEMBER = {
    getCurrentUser: () => currentUser,
    openAuthModal,
    openMemberDashboard,
    saveInquiry: saveInquiryToFirestore,
    requireLoginForPlan: function (planOrSelection, autoSubmitRazorpay = false) {
      pendingCheckoutSelection = planOrSelection || null;
      pendingAutoSubmitCheckout = Boolean(autoSubmitRazorpay);
      openAuthModal({
        mode: "login",
        contextMessage: "Sign in or create an account to activate your membership and save your order history."
      });
    },
    handleVerifiedOrder: async function (orderRecord, customer) {
      if (currentUser && orderRecord) {
        await persistOrderForUser(currentUser, orderRecord);
        const fetched = await fetchMemberData(currentUser);
        cachedOrders = fetched.orders;
        cachedProfileMembership = fetched.profileMembership;
      } else if (orderRecord) {
        pendingOrderToClaim = orderRecord;
      }
      return { isLoggedIn: Boolean(currentUser), customer };
    },
    promptPostPaymentAccount: function (customer) {
      openAuthModal({
        mode: "signup",
        name: customer?.name || "",
        email: customer?.email || "",
        contextMessage: "Payment confirmed! Create a password or sign in with Google using your checkout email to unlock your Membership Dashboard & Live Class Link."
      });
    }
  };

  onAuthStateChanged(auth, async (user) => {
    currentUser = user || null;
    updateHeaderAuthUI();
    if (currentUser) {
      if (pendingOrderToClaim) {
        await persistOrderForUser(currentUser, pendingOrderToClaim);
        pendingOrderToClaim = null;
      }
      const fetched = await fetchMemberData(currentUser);
      cachedOrders = fetched.orders;
      cachedProfileMembership = fetched.profileMembership;
      if (memberModal && !memberModal.hidden) {
        renderMemberDashboard(cachedOrders, cachedProfileMembership);
      }
    } else {
      cachedOrders = [];
      cachedProfileMembership = null;
    }
  });

  const handleAuthButtonClick = () => {
    if (currentUser) openMemberDashboard();
    else openAuthModal({ mode: "login" });
  };

  headerAuthBtn?.addEventListener("click", handleAuthButtonClick);
  mobileAuthBtn?.addEventListener("click", handleAuthButtonClick);
  headerLogoutBtn?.addEventListener("click", handleLogout);
  mobileLogoutBtn?.addEventListener("click", handleLogout);
  memberModalLogoutBtn?.addEventListener("click", handleLogout);

  authTabLogin?.addEventListener("click", () => setAuthMode("login"));
  authTabSignup?.addEventListener("click", () => setAuthMode("signup"));
  authForm?.addEventListener("submit", handleEmailAuthSubmit);
  googleSignInBtn?.addEventListener("click", handleGoogleSignIn);

  closeAuthModalBtn?.addEventListener("click", closeAuthModal);
  authModal?.addEventListener("click", (e) => {
    if (e.target === authModal) closeAuthModal();
  });

  closeMemberModalBtn?.addEventListener("click", closeMemberModal);
  memberModal?.addEventListener("click", (e) => {
    if (e.target === memberModal) closeMemberModal();
  });
  memberChoosePlanBtn?.addEventListener("click", () => {
    closeMemberModal();
    document.getElementById("membership")?.scrollIntoView({ behavior: "smooth" });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (authModal && !authModal.hidden) closeAuthModal();
      else if (memberModal && !memberModal.hidden) closeMemberModal();
    }
  });

  updateHeaderAuthUI();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initMemberUI);
} else {
  initMemberUI();
}
