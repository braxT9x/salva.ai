import { getConfig } from "./api.js";

const $ = (id) => document.getElementById(id);
const status = (text, kind = "") => {
  $("status").textContent = text;
  $("status").className = `status ${kind}`;
};

const config = await getConfig();
$("appUrl").value = config.appUrl || "https://salvaai-three.vercel.app";
$("token").value = config.token;

$("save").addEventListener("click", async () => {
  const appUrl = $("appUrl").value.trim().replace(/\/+$/, "");
  const token = $("token").value.trim();
  if (!/^https?:\/\//.test(appUrl)) return status("O endereço precisa começar com https://", "err");
  if (!token) return status("Cole o token.", "err");

  await chrome.storage.sync.set({ appUrl, token });
  status("Testando…");
  try {
    // Manda um pedido sem link: com token válido a resposta é 400 ("Nenhum link"), com token errado é 401.
    const res = await fetch(`${appUrl}/api/save`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ url: "" }),
    });
    if (res.status === 401) status("Token inválido. Confira se copiou inteiro.", "err");
    else if (res.status === 400) status("Tudo certo ✓ Já pode salvar.", "ok");
    else status(`Resposta inesperada (${res.status}). Confira o endereço.`, "err");
  } catch {
    status("Não consegui falar com o app. Confira o endereço.", "err");
  }
});
