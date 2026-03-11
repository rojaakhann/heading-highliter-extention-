const STORAGE_DEFAULTS = {
  enabled: true,
  color: "#fff1a8"
};

const STYLE_ID = "heading-highlighter-style";
const HIGHLIGHT_CLASS = "heading-highlighter--highlighted";

let currentSettings = { ...STORAGE_DEFAULTS };
let observer = null;

function ensureStyleElement(color) {
  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement("style");
    style.id = STYLE_ID;
    document.documentElement.appendChild(style);
  }

  style.textContent = `
    .${HIGHLIGHT_CLASS} {
      background: ${color} !important;
      outline: 2px solid rgba(0, 0, 0, 0.35) !important;
      outline-offset: 2px !important;
      border-radius: 4px !important;
      box-decoration-break: clone;
      -webkit-box-decoration-break: clone;
    }
  `;
}

function highlightAllHeadings() {
  const headings = document.querySelectorAll("h1,h2,h3,h4,h5,h6");
  for (const el of headings) el.classList.add(HIGHLIGHT_CLASS);
}

function unhighlightAllHeadings() {
  const headings = document.querySelectorAll("h1,h2,h3,h4,h5,h6");
  for (const el of headings) el.classList.remove(HIGHLIGHT_CLASS);
}

function startObserving() {
  if (observer) return;
  observer = new MutationObserver((mutations) => {
    if (!currentSettings.enabled) return;
    for (const m of mutations) {
      for (const node of m.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (node.matches?.("h1,h2,h3,h4,h5,h6")) node.classList.add(HIGHLIGHT_CLASS);
        const nested = node.querySelectorAll?.("h1,h2,h3,h4,h5,h6");
        if (nested?.length) {
          for (const el of nested) el.classList.add(HIGHLIGHT_CLASS);
        }
      }
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
}

function stopObserving() {
  if (!observer) return;
  observer.disconnect();
  observer = null;
}

function applySettings(settings) {
  currentSettings = { ...STORAGE_DEFAULTS, ...(settings || {}) };

  if (currentSettings.enabled) {
    ensureStyleElement(currentSettings.color);
    highlightAllHeadings();
    startObserving();
  } else {
    unhighlightAllHeadings();
    stopObserving();
  }
}

async function boot() {
  const stored = await chrome.storage.sync.get(STORAGE_DEFAULTS);
  applySettings(stored);
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === "HH_APPLY_SETTINGS") applySettings(msg.settings);
});

boot().catch(() => {
  // ignore
});

