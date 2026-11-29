// Casca da extensão: carrega a janelinha do próprio app e passa para ela a aba atual e o token.
// Só conversa com a origem do app configurado.
import { getConfig } from "./api.js";

const DEFAULT_APP = "https://salvaai-three.vercel.app";
const $ = (id) => document.getElementById(id);

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const config = await getConfig();
const appUrl = config.appUrl || DEFAULT_APP;
const appOrigin = new URL(appUrl).origin;
const frame = $("app");

const fallback = setTimeout(() => {
  $("loading").hidden = true;
  $("offline").hidden = false;
}, 8000);

window.addEventListener("message", (e) => {
  if (e.origin !== appOrigin || e.source !== frame.contentWindow) return;
  const msg = e.data || {};
  if (msg.type === "salva:ready") {
    clearTimeout(fallback);
    $("loading").hidden = true;
    $("offline").hidden = true;
    frame.hidden = false;
    frame.contentWindow.postMessage(
      {
        type: "salva:init",
        tab: { url: tab?.url || "", title: tab?.title || "", favIconUrl: tab?.favIconUrl || "" },
        token: config.token || "",
        version: chrome.runtime.getManifest().version,
      },
      appOrigin,
    );
  } else if (msg.type === "salva:height") {
    frame.style.height = `${Math.min(Math.max(Number(msg.height) || 0, 120), 580)}px`;
  } else if (msg.type === "salva:close") {
    window.close();
  } else if (msg.type === "salva:open-app") {
    chrome.tabs.create({ url: appUrl });
  } else if (msg.type === "salva:open-options") {
    chrome.runtime.openOptionsPage();
  }
});

$("open-options").addEventListener("click", () => chrome.runtime.openOptionsPage());
frame.src = `${appUrl}/extensao`;
