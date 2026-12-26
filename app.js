// STRUIX POS Public Portal (GitHub Pages)
// Zero external dependencies; connects to Supabase public.app_ratings with RLS.

const STRUIX_CONFIG = {
  // Update these URLs whenever you publish a new GitHub Release or hosted web build:
  webAppUrl: "https://khanae1.github.io/struix-pos/app/",
  releasesUrl: "https://github.com/khanae1/struix-pos/releases/latest",
  androidApkUrl: "https://github.com/khanae1/struix-pos/releases/latest",
  windowsExeUrl: "https://github.com/khanae1/struix-pos/releases/latest",

  // Public Supabase project URL & publishable key (RLS allows public SELECT + INSERT 1..5)
  supabaseUrl: "https://fgknateiqwvgsvnqtzms.supabase.co",
  supabaseAnonKey: "sb_publishable_BogwrfxT0hxFDY21A_aZtQ_EoIT_wuh",
};

const LOCAL_FALLBACK_KEY = "struix_portal_ratings_v1";

// ── Theme toggle ─────────────────────────────────────────────────────────────
(function initTheme() {
  const saved = localStorage.getItem("struix_portal_theme");
  const prefersLight =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: light)").matches;
  const theme = saved || (prefersLight ? "light" : "dark");
  document.documentElement.setAttribute("data-theme", theme);

  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const syncLabel = (t) => {
    btn.textContent = t === "dark" ? "☀" : "☾";
    btn.setAttribute(
      "aria-label",
      t === "dark" ? "Switch to light theme" : "Switch to dark theme"
    );
  };
  syncLabel(theme);
  btn.addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("struix_portal_theme", next);
    syncLabel(next);
  });
})();

// ── Wire download & launch links ─────────────────────────────────────────────
(function initLinks() {
  document.querySelectorAll("[data-link='webapp']").forEach((el) => {
    el.setAttribute("href", STRUIX_CONFIG.webAppUrl);
  });
  document.querySelectorAll("[data-link='releases']").forEach((el) => {
    el.setAttribute("href", STRUIX_CONFIG.releasesUrl);
  });
  document.querySelectorAll("[data-link='apk']").forEach((el) => {
    el.setAttribute("href", STRUIX_CONFIG.androidApkUrl);
  });
  document.querySelectorAll("[data-link='exe']").forEach((el) => {
    el.setAttribute("href", STRUIX_CONFIG.windowsExeUrl);
  });
})();

// ── Role tutorial tabs ───────────────────────────────────────────────────────
(function initTutorialTabs() {
  const buttons = document.querySelectorAll(".tab-btn[data-tab]");
  const panels = document.querySelectorAll(".tutorial-panel[data-panel]");
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      buttons.forEach((b) => {
        const active = b.getAttribute("data-tab") === target;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      panels.forEach((p) => {
        p.classList.toggle("active", p.getAttribute("data-panel") === target);
      });
    });
  });
})();

// ── Live Ratings & Reviews ───────────────────────────────────────────────────
(function initRatings() {
  let selectedRating = 5;
  const starButtons = document.querySelectorAll(".star-btn[data-star]");
  const form = document.getElementById("ratingForm");
  const msgEl = document.getElementById("ratingMsg");
  const listEl = document.getElementById("reviewsList");
  const avgEl = document.getElementById("ratingAvg");
  const countEl = document.getElementById("ratingCount");
  const starsDisplayEl = document.getElementById("ratingAvgStars");

  const paintStars = (n) => {
    starButtons.forEach((b) => {
      const v = Number(b.getAttribute("data-star"));
      b.classList.toggle("lit", v <= n);
    });
  };
  paintStars(selectedRating);

  starButtons.forEach((b) => {
    b.addEventListener("click", () => {
      selectedRating = Number(b.getAttribute("data-star")) || 5;
      paintStars(selectedRating);
    });
  });

  function readLocalRatings() {
    try {
      const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function saveLocalRating(item) {
    try {
      const list = readLocalRatings();
      list.unshift(item);
      localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(list.slice(0, 30)));
    } catch (_) {}
  }

  function formatDate(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "Recently";
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }

  function starsText(n) {
    const safe = Math.max(1, Math.min(5, Math.round(Number(n) || 5)));
    return "★".repeat(safe) + "☆".repeat(5 - safe);
  }

  function renderReviews(rows) {
    const total = rows.length;
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;

    rows.forEach((r) => {
      const v = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0)));
      if (v >= 1 && v <= 5) {
        counts[v] += 1;
        sum += v;
      }
    });

    const avg = total > 0 ? sum / total : 0;
    if (avgEl) avgEl.textContent = total > 0 ? avg.toFixed(1) : "—";
    if (countEl) {
      countEl.textContent =
        total === 0
          ? "Be the first to rate STRUIX POS"
          : `${total} ${total === 1 ? "rating" : "ratings"}`;
    }
    if (starsDisplayEl) {
      starsDisplayEl.textContent = total > 0 ? starsText(avg) : "☆☆☆☆☆";
    }

    for (let s = 5; s >= 1; s--) {
      const pct = total > 0 ? Math.round((counts[s] / total) * 100) : 0;
      const bar = document.getElementById(`bar-${s}`);
      const cnt = document.getElementById(`cnt-${s}`);
      if (bar) bar.style.width = `${pct}%`;
      if (cnt) cnt.textContent = String(counts[s]);
    }

    if (!listEl) return;
    listEl.replaceChildren();

    if (total === 0) {
      const empty = document.createElement("div");
      empty.className = "info-panel";
      empty.textContent =
        "No reviews submitted yet. Share your experience with STRUIX POS using the form on the left.";
      listEl.appendChild(empty);
      return;
    }

    rows.slice(0, 12).forEach((r) => {
      const card = document.createElement("article");
      card.className = "review-item";

      const top = document.createElement("div");
      top.className = "review-top";

      const left = document.createElement("div");
      const author = document.createElement("div");
      author.className = "review-author";
      author.textContent = (r.reviewer_name || "Anonymous").toString().trim();

      const meta = document.createElement("div");
      meta.className = "review-meta";
      const role = (r.reviewer_role || "User").toString().trim();
      const plat = (r.platform || "Web").toString().trim();
      meta.textContent = `${role} · ${plat} · ${formatDate(r.created_at)}`;

      left.appendChild(author);
      left.appendChild(meta);

      const stars = document.createElement("div");
      stars.className = "stars-row";
      stars.setAttribute("aria-label", `${r.rating} out of 5 stars`);
      stars.textContent = starsText(r.rating);

      top.appendChild(left);
      top.appendChild(stars);
      card.appendChild(top);

      const commentText = (r.comment || "").toString().trim();
      if (commentText) {
        const body = document.createElement("p");
        body.className = "review-body";
        body.textContent = commentText;
        card.appendChild(body);
      }

      listEl.appendChild(card);
    });
  }

  async function loadRatings() {
    try {
      const res = await fetch(
        `${STRUIX_CONFIG.supabaseUrl}/rest/v1/app_ratings?select=id,reviewer_name,reviewer_role,platform,rating,comment,created_at&order=created_at.desc&limit=50`,
        {
          headers: {
            apikey: STRUIX_CONFIG.supabaseAnonKey,
            Authorization: `Bearer ${STRUIX_CONFIG.supabaseAnonKey}`,
          },
        }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      renderReviews(Array.isArray(rows) ? rows : []);
    } catch (_) {
      renderReviews(readLocalRatings());
    }
  }

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (msgEl) {
        msgEl.textContent = "";
        msgEl.className = "form-msg";
      }
      const nameInput = document.getElementById("revName");
      const roleInput = document.getElementById("revRole");
      const platInput = document.getElementById("revPlatform");
      const commentInput = document.getElementById("revComment");
      const submitBtn = document.getElementById("revSubmit");

      const reviewer_name = (nameInput?.value || "").trim();
      const reviewer_role = (roleInput?.value || "Evaluator").trim();
      const platform = (platInput?.value || "Web").trim();
      const comment = (commentInput?.value || "").trim();

      if (!reviewer_name) {
        if (msgEl) {
          msgEl.textContent = "Please enter your name before submitting.";
          msgEl.className = "form-msg err";
        }
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      const payload = {
        reviewer_name,
        reviewer_role,
        platform,
        rating: selectedRating,
        comment,
      };

      try {
        const res = await fetch(
          `${STRUIX_CONFIG.supabaseUrl}/rest/v1/app_ratings`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: STRUIX_CONFIG.supabaseAnonKey,
              Authorization: `Bearer ${STRUIX_CONFIG.supabaseAnonKey}`,
              Prefer: "return=minimal",
            },
            body: JSON.stringify(payload),
          }
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        if (nameInput) nameInput.value = "";
        if (commentInput) commentInput.value = "";
        selectedRating = 5;
        paintStars(5);
        if (msgEl) {
          msgEl.textContent = "Thanks! Your rating has been published.";
          msgEl.className = "form-msg ok";
        }
        await loadRatings();
      } catch (_) {
        saveLocalRating({
          ...payload,
          created_at: new Date().toISOString(),
        });
        if (nameInput) nameInput.value = "";
        if (commentInput) commentInput.value = "";
        if (msgEl) {
          msgEl.textContent =
            "Saved locally (offline mode). It will display in this browser.";
          msgEl.className = "form-msg ok";
        }
        renderReviews(readLocalRatings());
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  loadRatings();
})();
