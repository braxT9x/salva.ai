// Funções compartilhadas pelo popup, pela tela de opções e pelo background.

export async function getConfig() {
  const { appUrl = "", token = "" } = await chrome.storage.sync.get(["appUrl", "token"]);
  return { appUrl: appUrl.replace(/\/+$/, ""), token };
}

export async function saveLink({ url, tags = "", note = "" }) {
  const { appUrl, token } = await getConfig();
  if (!appUrl || !token) {
    const err = new Error("Configure o endereço do app e o token primeiro.");
    err.code = "not_configured";
    throw err;
  }
  const res = await fetch(`${appUrl}/api/save`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ url, tags, note }),
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    // resposta sem JSON
  }
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}
