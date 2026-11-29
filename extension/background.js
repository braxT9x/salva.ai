import { saveLink } from "./api.js";

chrome.runtime.onInstalled.addListener((details) => {
  chrome.contextMenus.create({
    id: "salva-link",
    title: "Salvar link no Salva Aí",
    contexts: ["link"],
  });
  chrome.contextMenus.create({
    id: "salva-page",
    title: "Salvar esta página no Salva Aí",
    contexts: ["page", "selection", "image", "video"],
  });
  if (details.reason === "install") chrome.runtime.openOptionsPage();
});

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message,
  });
}

async function save(url) {
  if (!url || !/^https?:/i.test(url)) {
    notify("Não dá para salvar", "Esta página não tem um link que possa ser salvo.");
    return;
  }
  try {
    const data = await saveLink({ url });
    notify("Salvo ✓", data.title || url);
  } catch (err) {
    notify("Não consegui salvar", err.message);
    if (err.code === "not_configured") chrome.runtime.openOptionsPage();
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "salva-link") save(info.linkUrl);
  else save(info.pageUrl || tab?.url);
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "save-page") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  save(tab?.url);
});
