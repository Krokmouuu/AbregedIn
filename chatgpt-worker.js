/**
 * S'exécute sur chat.openai.com : envoie le prompt (pré-rempli via ?q=), attend la réponse, l'envoie au background.
 */
(function () {
  const params = new URLSearchParams(location.search);
  const q = params.get('q');
  if (!q) return;

  const MAX_WAIT_MS = 60000;
  const STABLE_MS = 2500;

  function findPromptInput() {
    const fallbackTa = document.querySelector('textarea.wcDTda_fallbackTextarea') || document.querySelector('form textarea');
    const proseMirror = document.querySelector('div#prompt-textarea.ProseMirror') || document.querySelector('div#prompt-textarea');
    if (fallbackTa) return { el: fallbackTa, isEditable: false };
    if (proseMirror) return { el: proseMirror, isEditable: true };
    return { el: document.querySelector('textarea') || document.querySelector('[contenteditable="true"]'), isEditable: !!document.querySelector('div#prompt-textarea') };
  }

  function findSendButton() {
    return document.querySelector('button[data-testid="send-button"]') ||
      document.querySelector('button[aria-label="Envoyer le prompt"]') ||
      document.querySelector('form button[type="submit"]');
  }

  function findForm() {
    const btn = findSendButton();
    return btn ? btn.closest('form') : document.querySelector('form');
  }

  function setPromptText(el, text, isEditable) {
    if (isEditable) {
      el.textContent = text;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      const proto = window.HTMLTextAreaElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (setter) {
        setter.call(el, text);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        el.value = text;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }

  function submitWithEnter(el) {
    ['keydown', 'keypress'].forEach(type => {
      el.dispatchEvent(new KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
    });
  }

  function getLastAssistantText() {
    const byRole = document.querySelectorAll('[data-message-author-role="assistant"]');
    if (byRole.length) {
      const last = byRole[byRole.length - 1];
      return (last.textContent || '').trim();
    }
    const articles = document.querySelectorAll('article');
    for (let i = articles.length - 1; i >= 0; i--) {
      const t = (articles[i].textContent || '').trim();
      if (t.length > 20) return t;
    }
    return '';
  }

  function waitForSendButton() {
    return new Promise((resolve) => {
      const btn = findSendButton();
      if (btn && !btn.disabled) return resolve(btn);
      const obs = new MutationObserver(() => {
        const b = findSendButton();
        if (b && !b.disabled) { obs.disconnect(); resolve(b); }
      });
      obs.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => { obs.disconnect(); resolve(findSendButton()); }, 15000);
    });
  }

  function waitForStableResponse() {
    return new Promise((resolve) => {
      let lastText = '';
      let stableSince = 0;
      const start = Date.now();
      const check = () => {
        if (Date.now() - start > MAX_WAIT_MS) return resolve(lastText || null);
        const text = getLastAssistantText();
        if (text.length > 10) {
          if (text === lastText) {
            if (stableSince === 0) stableSince = Date.now();
            else if (Date.now() - stableSince >= STABLE_MS) return resolve(text);
          } else {
            lastText = text;
            stableSince = 0;
          }
        }
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
    });
  }

  async function run() {
    await new Promise(r => setTimeout(r, 5000));
    let input = findPromptInput();
    for (let i = 0; i < 40 && !input.el; i++) {
      await new Promise(r => setTimeout(r, 250));
      input = findPromptInput();
    }
    if (!input.el) {
      chrome.runtime.sendMessage({ action: 'chatgptResult', summary: null, error: 'Zone de saisie introuvable.' });
      return;
    }
    const el = input.el;
    const current = (el.value !== undefined ? el.value : el.textContent || '').trim();
    if (current.length < 2) {
      setPromptText(el, q, input.isEditable);
    } else {
      const fallbackTa = document.querySelector('textarea.wcDTda_fallbackTextarea');
      if (fallbackTa && (fallbackTa.value || '').trim().length < 2) {
        const proto = window.HTMLTextAreaElement.prototype;
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
        if (setter) { setter.call(fallbackTa, q); fallbackTa.dispatchEvent(new Event('input', { bubbles: true })); }
        else { fallbackTa.value = q; fallbackTa.dispatchEvent(new Event('input', { bubbles: true })); }
      }
    }
    await new Promise(r => setTimeout(r, 800));

    const sendBtn = await waitForSendButton();
    const form = findForm();

    let sent = false;
    function doClick(btn) {
      if (!btn || btn.disabled) return false;
      try {
        btn.click();
        return true;
      } catch (_) {}
      try {
        btn.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        return true;
      } catch (_) {}
      return false;
    }
    if (form) {
      try {
        form.requestSubmit();
        sent = true;
      } catch (_) {}
    }
    if (!sent && sendBtn) {
      sent = doClick(sendBtn);
    }
    if (!sent) {
      await new Promise(r => setTimeout(r, 400));
      sent = doClick(findSendButton());
    }
    if (!sent) {
      submitWithEnter(el);
      await new Promise(r => setTimeout(r, 300));
      sent = doClick(findSendButton());
    }
    if (!sent) {
      chrome.runtime.sendMessage({ action: 'chatgptResult', summary: null, error: 'Impossible d\'envoyer le message.' });
      return;
    }

    const summary = await Promise.race([
      waitForStableResponse(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), MAX_WAIT_MS)),
    ]).catch(() => null);

    const err = !summary ? 'Réponse non reçue à temps.' : null;
    chrome.runtime.sendMessage({
      action: 'chatgptResult',
      summary: summary || null,
      error: err,
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
