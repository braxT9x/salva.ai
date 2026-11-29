import { getConfig, saveLink } from "./api.js";

const $ = (id) => document.getElementById(id);
const status = (text, kind = "") => {
  $("status").textContent = text;
  $("status").className = `status ${kind}`;
};

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
$("title").textContent = tab?.title || "Página atual";
$("url").textContent = tab?.url || "";

const config = await getConfig();
if (!config.appUrl || !config.token) {
  status("Configure o endereço do app e o token para começar.", "err");
  $("save").disabled = true;
}

$("open-options").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});
$("open-app").addEventListener("click", (e) => {
  e.preventDefault();
  if (config.appUrl) chrome.tabs.create({ url: config.appUrl });
  else chrome.runtime.openOptionsPage();
});

$("save").addEventListener("click", async () => {
  $("save").disabled = true;
  status("Salvando…");
  try {
    await saveLink({ url: tab.url, tags: $("tags").value, note: $("note").value });
    status("Salvo ✓", "ok");
    setTimeout(() => window.close(), 900);
  } catch (err) {
    status(err.message, "err");
    $("save").disabled = false;
  }
});

$("tags").focus();
