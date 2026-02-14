/**
 * Ouvre ChatGPT au premier plan et envoie le message ; reçoit la réponse et la renvoie à l’onglet LinkedIn.
 */
let pendingTabId = null;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'summarize') {
    pendingTabId = sender.tab?.id ?? null;
    const prompt = msg.prompt;
    const url = 'https://chat.openai.com/?q=' + encodeURIComponent(prompt);
    chrome.tabs.create({ url, active: true }, (tab) => {
      if (chrome.runtime.lastError) {
        sendResponse({ error: chrome.runtime.lastError.message });
        return;
      }
      sendResponse({ ok: true, chatTabId: tab.id });
    });
    return true;
  }

  if (msg.action === 'chatgptResult') {
    const summary = msg.summary;
    const error = msg.error;
    const chatTabId = sender.tab?.id ?? msg.chatTabId;
    if (pendingTabId != null) {
      chrome.tabs.sendMessage(pendingTabId, { action: 'showSummary', summary, error }, () => {});
      pendingTabId = null;
    }
    if (chatTabId != null) chrome.tabs.remove(chatTabId);
    sendResponse({ ok: true });
    return true;
  }

  return false;
});
