/**
 * ============================================================================
 * Yoga Classes by Deepak Pandey — Student Reviews & Moderation Feed
 * ============================================================================
 * - Reads approved student reviews (`approved == true`, ordered by `createdAt` desc)
 *   from Cloud Firestore (`window.__FIREBASE_DB__`).
 * - Submits new reviews with `approved: false` and `createdAt: serverTimestamp()`
 *   to Firestore `reviews` collection AND Netlify Forms (`student-review`).
 * ============================================================================
 */

import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

function getDb() {
  if (window.__FIREBASE_DB__) return window.__FIREBASE_DB__;
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return getFirestore(existingApps[0]);
  }
  const cfg = window.YOGA_CONFIG?.firebaseConfig;
  if (!cfg) return null;
  const app = initializeApp(cfg);
  const db = getFirestore(app);
  window.__FIREBASE_DB__ = db;
  return db;
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "Y";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function toTimestampMs(createdAt, submittedAt) {
  if (createdAt && typeof createdAt.toMillis === "function") {
    return createdAt.toMillis();
  }
  if (createdAt && typeof createdAt.seconds === "number") {
    return createdAt.seconds * 1000;
  }
  if (submittedAt) {
    const ms = new Date(submittedAt).getTime();
    if (!Number.isNaN(ms)) return ms;
  }
  return 0;
}

function formatReviewDate(createdAt, submittedAt) {
  const ms = toTimestampMs(createdAt, submittedAt);
  if (!ms) return "Verified Student";
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  } catch (_) {
    return "Verified Student";
  }
}

function renderStarsHtml(rating) {
  const count = Math.max(1, Math.min(5, Math.round(Number(rating) || 5)));
  let html = "";
  for (let i = 1; i <= 5; i += 1) {
    html += i <= count
      ? `<span aria-hidden="true">★</span>`
      : `<span class="star-dim" aria-hidden="true">★</span>`;
  }
  return `<div class="review-stars" aria-label="${count} out of 5 stars">${html}</div>`;
}

function initStudentReviews() {
  const reviewsGrid = document.getElementById("reviewsGrid");
  const reviewsEmptyState = document.getElementById("reviewsEmptyState");
  const reviewsSummaryPill = document.getElementById("reviewsSummaryPill");
  const reviewsSummaryText = document.getElementById("reviewsSummaryText");

  const openModalBtns = document.querySelectorAll("[data-open-review-modal]");
  const reviewModal = document.getElementById("review-modal");
  const closeModalBtn = document.getElementById("closeReviewModal");
  const reviewForm = document.getElementById("reviewForm");
  const reviewSuccessBox = document.getElementById("reviewSuccessBox");
  const reviewDoneBtn = document.getElementById("reviewDoneBtn");
  const reviewErrorEl = document.getElementById("reviewFormError");
  const reviewSubmitBtn = document.getElementById("reviewSubmitBtn");

  const starButtons = document.querySelectorAll("[data-star-value]");
  const ratingInput = document.getElementById("reviewRatingInput");
  const ratingLabelEl = document.getElementById("reviewRatingLabel");

  if (!reviewsGrid || !reviewModal) return;

  const RATING_LABELS = {
    1: "1 / 5 — Needs work",
    2: "2 / 5 — Fair",
    3: "3 / 5 — Good",
    4: "4 / 5 — Very Good",
    5: "5 / 5 — Transformative"
  };

  function setSelectedRating(val) {
    const rating = Math.max(1, Math.min(5, Number(val) || 5));
    if (ratingInput) ratingInput.value = String(rating);
    if (ratingLabelEl) ratingLabelEl.textContent = RATING_LABELS[rating] || `${rating} / 5`;
    starButtons.forEach((btn) => {
      const btnVal = Number(btn.getAttribute("data-star-value"));
      const active = btnVal <= rating;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(btnVal === rating));
    });
  }

  function openReviewModal() {
    if (reviewForm) {
      reviewForm.hidden = false;
      reviewForm.reset();
    }
    if (reviewSuccessBox) reviewSuccessBox.hidden = true;
    if (reviewErrorEl) reviewErrorEl.hidden = true;
    setSelectedRating(5);

    reviewModal.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("reviewName")?.focus();
  }

  function closeReviewModal() {
    reviewModal.hidden = true;
    const checkoutModal = document.getElementById("checkoutModal");
    const authModal = document.getElementById("authModal");
    const memberModal = document.getElementById("memberModal");
    if (
      (!checkoutModal || checkoutModal.hidden) &&
      (!authModal || authModal.hidden) &&
      (!memberModal || memberModal.hidden)
    ) {
      document.body.style.overflow = "";
    }
  }

  function renderReviewsList(reviews) {
    if (!reviews || reviews.length === 0) {
      reviewsGrid.innerHTML = "";
      reviewsGrid.hidden = true;
      if (reviewsEmptyState) reviewsEmptyState.hidden = false;
      if (reviewsSummaryPill) reviewsSummaryPill.hidden = true;
      return;
    }

    const totalRating = reviews.reduce((sum, item) => sum + (Number(item.rating) || 5), 0);
    const avg = (totalRating / reviews.length).toFixed(1);
    if (reviewsSummaryText) {
      reviewsSummaryText.textContent = `${avg} / 5.0 (${reviews.length} Verified ${reviews.length === 1 ? "Review" : "Reviews"})`;
    }
    if (reviewsSummaryPill) reviewsSummaryPill.hidden = false;
    if (reviewsEmptyState) reviewsEmptyState.hidden = true;
    reviewsGrid.hidden = false;

    reviewsGrid.innerHTML = reviews.map((rev) => {
      const safeName = escapeHtml(rev.name || "Yoga Student");
      const initials = escapeHtml(rev.initials || getInitials(rev.name));
      const safeLocation = escapeHtml(rev.location || "");
      const safeTag = escapeHtml(rev.classTag || "Online Yoga Class");
      const safeComment = escapeHtml(rev.comment || "");
      const dateStr = escapeHtml(formatReviewDate(rev.createdAt, rev.submittedAt));

      return `
        <article class="review-card">
          <div>
            <div class="review-card-top">
              <div class="review-author">
                <div class="review-avatar" aria-hidden="true">${initials}</div>
                <div class="review-author-meta">
                  <strong>${safeName}</strong>
                  ${safeLocation ? `<span>${safeLocation}</span>` : ""}
                </div>
              </div>
              ${renderStarsHtml(rev.rating)}
            </div>
            <div style="margin-top:0.85rem;">
              <span class="review-class-tag">${safeTag}</span>
            </div>
            <p class="review-comment" style="margin-top:0.8rem;">&ldquo;${safeComment}&rdquo;</p>
          </div>
          <div class="review-card-footer">
            <span>✓ Verified Student</span>
            <span>${dateStr}</span>
          </div>
        </article>
      `;
    }).join("");
  }

  async function loadApprovedReviews() {
    const db = getDb();
    if (!db) {
      renderReviewsList([]);
      return;
    }

    try {
      let docsList = [];
      try {
        const orderedQ = query(
          collection(db, "reviews"),
          where("approved", "==", true),
          orderBy("createdAt", "desc")
        );
        const snap = await getDocs(orderedQ);
        docsList = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (indexErr) {
        // Fallback if Firestore composite index (approved + createdAt) is not yet created
        const filteredQ = query(
          collection(db, "reviews"),
          where("approved", "==", true)
        );
        const snap = await getDocs(filteredQ);
        docsList = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => toTimestampMs(b.createdAt, b.submittedAt) - toTimestampMs(a.createdAt, a.submittedAt));
      }

      renderReviewsList(docsList);
    } catch (err) {
      console.warn("Could not load approved reviews from Firestore:", err);
      renderReviewsList([]);
    }
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    if (!reviewForm) return;

    const botField = (reviewForm.querySelector('[name="bot-field"]')?.value || "").trim();
    if (botField) {
      reviewForm.hidden = true;
      if (reviewSuccessBox) reviewSuccessBox.hidden = false;
      return;
    }

    const name = (document.getElementById("reviewName")?.value || "").trim();
    const location = (document.getElementById("reviewLocation")?.value || "").trim();
    const classTag = (document.getElementById("reviewClassTag")?.value || "").trim() || "Group Yoga — 10 Sessions / Monthly";
    const rating = Math.max(1, Math.min(5, Number(ratingInput?.value) || 5));
    const comment = (document.getElementById("reviewComment")?.value || "").trim();

    if (name.length < 2) {
      reviewErrorEl.textContent = "Please enter your name (at least 2 characters).";
      reviewErrorEl.hidden = false;
      return;
    }
    if (comment.length < 10) {
      reviewErrorEl.textContent = "Please share a short review of at least 10 characters.";
      reviewErrorEl.hidden = false;
      return;
    }

    reviewErrorEl.hidden = true;
    if (reviewSubmitBtn) {
      reviewSubmitBtn.disabled = true;
      reviewSubmitBtn.textContent = "Submitting Review...";
    }

    const db = getDb();
    let firestoreOk = false;
    let netlifyOk = false;

    try {
      const firestorePromise = db
        ? addDoc(collection(db, "reviews"), {
            name,
            initials: getInitials(name),
            location,
            classTag,
            rating,
            comment,
            approved: false,
            createdAt: serverTimestamp(),
            submittedAt: new Date().toISOString()
          }).then(() => true).catch((err) => {
            console.warn("Firestore review save warning:", err);
            return false;
          })
        : Promise.resolve(false);

      const formData = new FormData(reviewForm);
      formData.set("form-name", "student-review");
      formData.set("rating", String(rating));

      const netlifyPromise = fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(formData).toString()
      }).then((res) => res.ok).catch(() => false);

      [firestoreOk, netlifyOk] = await Promise.all([firestorePromise, netlifyPromise]);

      if (!firestoreOk && !netlifyOk) {
        reviewErrorEl.textContent = "Unable to submit right now. Please try again in a moment.";
        reviewErrorEl.hidden = false;
        return;
      }

      reviewForm.hidden = true;
      if (reviewSuccessBox) reviewSuccessBox.hidden = false;
      if (typeof window.showYogaToast === "function") {
        window.showYogaToast("Thank you — your review has been submitted for approval.");
      }
    } finally {
      if (reviewSubmitBtn) {
        reviewSubmitBtn.disabled = false;
        reviewSubmitBtn.textContent = "Submit Review";
      }
    }
  }

  starButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setSelectedRating(btn.getAttribute("data-star-value"));
    });
  });

  openModalBtns.forEach((btn) => {
    btn.addEventListener("click", openReviewModal);
  });

  closeModalBtn?.addEventListener("click", closeReviewModal);
  reviewDoneBtn?.addEventListener("click", closeReviewModal);
  reviewModal.addEventListener("click", (e) => {
    if (e.target === reviewModal) closeReviewModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !reviewModal.hidden) {
      closeReviewModal();
    }
  });

  reviewForm?.addEventListener("submit", handleReviewSubmit);

  setSelectedRating(5);
  loadApprovedReviews();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStudentReviews);
} else {
  initStudentReviews();
}
