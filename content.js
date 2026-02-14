/**
 * AbrègedIn - Détecte les posts longs, envoie à ChatGPT en arrière-plan, affiche le résumé en popup.
 */

const MIN_CHARS_FOR_LONG_POST = 200;
const MAX_TEXT_FOR_URL = 3500;
const CHATGPT_PROMPT_PREFIX = `Résume ce post LinkedIn en UNE SEULE phrase, très décontractée, dans la langue de l'auteur. Style « En gros il dit que… ». Pas de liste, pas d’intro, juste la phrase.

---

`;

const POST_SELECTORS = [
  '[data-urn^="urn:li:activity"]',
  ".feed-shared-update-v2",
  ".occludable-update",
  'div[data-id*="urn:li:activity"]',
];
const TEXT_SELECTORS = [
  '.feed-shared-update-v2__description span[dir="ltr"]',
  ".feed-shared-update-v2__description",
  ".feed-shared-inline-show-more-text",
  'div.feed-shared-text span[dir="ltr"]',
  ".update-components-text",
  '.break-words span[dir="ltr"]',
];

function getPostText(container) {
  for (const sel of TEXT_SELECTORS) {
    const el = container.querySelector(sel);
    if (el) {
      const text = (el.textContent || "").trim();
      if (text.length > 50) return text;
    }
  }
  const desc = container.querySelector(
    '[class*="description"], [class*="update-v2"]',
  );
  if (desc) return (desc.textContent || "").trim();
  return "";
}

function findPostContainers() {
  const main = document.querySelector('main, #main, [role="main"]');
  const root = main || document.body;
  const out = new Set();
  for (const sel of POST_SELECTORS) {
    root.querySelectorAll(sel).forEach((el) => {
      let container =
        el.closest(".feed-shared-update-v2") ||
        el.closest("[data-urn]")?.parentElement?.parentElement ||
        el;
      if (container && !out.has(container)) out.add(container);
    });
  }
  return Array.from(out);
}

function createButton() {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "abregedin-btn abregedin-btn-icon";
  btn.title = "Abréger";
  btn.setAttribute("aria-label", "Abréger");
  btn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm0-4H7v-2h7v2zm0-4H7V7h7v2z"/></svg>
  `;
  return btn;
}

function alreadyProcessed(container) {
  return container.querySelector(".abregedin-btn") != null;
}

function showPopup(anchor, summary, error) {
  const existing = document.querySelector(".abregedin-popup");
  if (existing) existing.remove();

  const popup = document.createElement("div");
  popup.className = "abregedin-popup";
  const msg = error || summary || "Aucun résumé.";
  popup.innerHTML = `<div class="abregedin-popup-inner"><strong>Résumé</strong><p>${escapeHtml(msg)}</p><button type="button" class="abregedin-popup-close">Fermer</button></div>`;

  document.body.appendChild(popup);

  const inner = popup.querySelector(".abregedin-popup-inner");
  if (anchor) {
    const rect = anchor.getBoundingClientRect();
    inner.style.left =
      Math.max(10, Math.min(rect.left, window.innerWidth - 340)) + "px";
    inner.style.top = rect.bottom + 8 + "px";
  } else {
    inner.style.left = "50%";
    inner.style.top = "50%";
    inner.style.transform = "translate(-50%, -50%)";
  }

  popup
    .querySelector(".abregedin-popup-close")
    .addEventListener("click", () => popup.remove());
  popup.addEventListener("click", (e) => {
    if (e.target === popup) popup.remove();
  });
  document.addEventListener("keydown", function esc(e) {
    if (e.key === "Escape") {
      popup.remove();
      document.removeEventListener("keydown", esc);
    }
  });
}

function escapeHtml(s) {
  const div = document.createElement("div");
  div.textContent = s;
  return div.innerHTML;
}

function processFeed() {
  const containers = findPostContainers();
  for (const container of containers) {
    if (alreadyProcessed(container)) continue;
    const text = getPostText(container);
    if (text.length < MIN_CHARS_FOR_LONG_POST) continue;

    const btn = createButton();
    const controlMenu = container.querySelector(
      ".feed-shared-control-menu, [class*='feed-shared-control-menu']"
    );
    const insertTarget = controlMenu || container.querySelector(".feed-shared-update-v2__description-wrapper, [class*='description']") || container;
    if (controlMenu) {
      controlMenu.insertBefore(btn, controlMenu.firstChild);
    } else {
      const wrap = document.createElement("div");
      wrap.style.marginTop = "8px";
      wrap.appendChild(btn);
      insertTarget.appendChild(wrap);
    }

    btn.addEventListener("click", () => {
      const existing = document.querySelector(".abregedin-popup");
      if (existing) existing.remove();

      const prompt = CHATGPT_PROMPT_PREFIX + text.slice(0, MAX_TEXT_FOR_URL);
      try {
        chrome.runtime.sendMessage({ action: "summarize", prompt }, (res) => {
          if (res?.error) showPopup(btn, null, res.error);
        });
      } catch (e) {
        showPopup(btn, null, e.message || "Erreur");
      }
    });
  }
}

function resetBtn(btn) {
  btn.disabled = false;
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm0-4H7v-2h7v2zm0-4H7V7h7v2z"/></svg>`;
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "showSummary") {
    showPopup(null, msg.summary, msg.error);
  }
});

processFeed();
const observer = new MutationObserver(() => processFeed());
observer.observe(document.body, { childList: true, subtree: true });
setInterval(processFeed, 3000);
