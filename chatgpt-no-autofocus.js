/**
 * S'exécute au tout début sur chat.openai.com pour supprimer les autofocus
 * et éviter le message "Autofocus processing was blocked..."
 */
(function () {
  function removeAutofocus(el) {
    if (el && el.removeAttribute) el.removeAttribute('autofocus');
  }
  function stripAll() {
    try {
      document.querySelectorAll('[autofocus]').forEach(removeAutofocus);
    } catch (_) {}
  }
  const obs = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes' && m.attributeName === 'autofocus') removeAutofocus(m.target);
      if (m.type === 'childList' && m.addedNodes.length) stripAll();
    }
  });
  if (document.documentElement) {
    stripAll();
    obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['autofocus'] });
  } else {
    document.addEventListener('DOMContentLoaded', () => { stripAll(); obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['autofocus'] }); });
  }
})();
