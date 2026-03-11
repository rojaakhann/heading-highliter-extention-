const DEFAULTS = {
  enabled: true,
  color: "#fff1a8"
};

function setStatus(text) {
  const el = document.getElementById("status");
  el.textContent = text || "";
}

async function getActiveTabId() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs?.[0]?.id;
}

async function sendSettingsToActiveTab(settings) {
  const tabId = await getActiveTabId();
  if (!tabId) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: "HH_APPLY_SETTINGS", settings });
  } catch {
    // Likely not a supported page (chrome://, edge://, webstore) or no listener yet.
  }
}

async function loadSettings() {
  const stored = await chrome.storage.sync.get(DEFAULTS);
  return { ...DEFAULTS, ...stored };
}

async function saveSettings(settings) {
  await chrome.storage.sync.set(settings);
}

async function init() {
  const enabledEl = document.getElementById("enabled");
  const colorEl = document.getElementById("color");

  const settings = await loadSettings();
  enabledEl.checked = Boolean(settings.enabled);
  colorEl.value = settings.color || DEFAULTS.color;

  await sendSettingsToActiveTab(settings);
  setStatus("Applied to this tab.");

  enabledEl.addEventListener("change", async () => {
    const next = { ...(await loadSettings()), enabled: enabledEl.checked };
    await saveSettings(next);
    await sendSettingsToActiveTab(next);
    setStatus(next.enabled ? "Enabled." : "Disabled.");
  });

  colorEl.addEventListener("input", async () => {
    const next = { ...(await loadSettings()), color: colorEl.value };
    await saveSettings(next);
    await sendSettingsToActiveTab(next);
    setStatus("Color updated.");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  init().catch(() => setStatus("Could not load settings."));
});

