import { getConfig, saveLink } from "./api.js";

const $ = (id) => document.getElementById(id);
const status = (text, kind = "") => {
  $("status").textContent = text;
  $("status").className = `status ${kind}`;
};

const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
$("title").textContent = tab?.title || "Página atual";
let host = "";
try {
  host = new URL(tab.url).hostname.replace(/^www\./, "");
} catch {}
$("url").textContent = host || tab?.url || "";
$("url").title = tab?.url || "";
if (tab?.favIconUrl && /^https?:|^data:/.test(tab.favIconUrl)) {
  $("favicon").src = tab.favIconUrl;
  $("favicon").hidden = false;
  $("favicon").onerror = () => ($("favicon").hidden = true);
}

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

$("save").focus();
// Enter no campo de etiquetas também salva.
$("tags").addEventListener("keydown", (e) => e.key === "Enter" && $("save").click());
