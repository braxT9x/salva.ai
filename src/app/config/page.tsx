import Link from "next/link";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "../actions";
import { BackIcon, LogoutIcon } from "../ui/icons";
import { SubmitButton } from "../ui/submit-button";
import { TopBar } from "../ui/top-bar";
import { deleteToken } from "./actions";
import { CopyText } from "./copy-text";
import { OrganizeButton } from "./organize";
import { TokenForm } from "./token-form";

export const metadata = { title: "Configurações · Salva Aí" };

export default async function ConfigPage() {
  const supabase = await createClient();
  const { data: tokens } = await supabase
    .from("api_tokens")
    .select("id,label,created_at")
    .order("created_at", { ascending: false });

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const apiUrl = `${origin}/api/save`;

  return (
    <main className="screen config">
      <TopBar
        left={
          <Link href="/" className="pill-btn" aria-label="Voltar">
            <BackIcon />
          </Link>
        }
      />

      <h1 className="large-title">Ajustes</h1>

      <section>
        <h2>Organização automática</h2>
        <p className="muted">
          Tudo que você salva é organizado sozinho em alguns segundos: a IA escolhe a pasta (e cria uma nova se
          precisar), coloca etiquetas e escreve um resumo curto. Use o botão para organizar o que você salvou antes.
        </p>
        <OrganizeButton />
      </section>

      <section>
        <h2>1. Seu token pessoal</h2>
        <p className="muted">
          É a senha que o Atalho do iPhone e a extensão do Chrome usam para salvar na sua conta.
          Gere um para cada lugar; se perder um aparelho, é só apagar o token dele aqui.
        </p>
        <TokenForm />
        {tokens && tokens.length > 0 && (
          <ul className="token-list">
            {tokens.map((t) => (
              <li key={t.id}>
                <span>
                  <strong>{t.label}</strong>{" "}
                  <span className="muted">
                    · criado em {new Date(t.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Maceio" })}
                  </span>
                </span>
                <form action={deleteToken}>
                  <input type="hidden" name="id" value={t.id} />
                  <SubmitButton className="link-btn danger">Apagar</SubmitButton>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="muted">
          Endereço para salvar: <CopyText text={apiUrl} />
        </p>
      </section>

      <section>
        <h2>2. Atalho do iPhone (menu Compartilhar)</h2>
        <p className="muted">Gere um token chamado “iPhone” acima e depois, no app <strong>Atalhos</strong>:</p>
        <ol className="steps">
          <li>Toque em <strong>+</strong> para criar um atalho novo e dê o nome <strong>Salva Aí</strong>.</li>
          <li>
            Toque no ícone <strong>ⓘ</strong> (ou no nome, no topo) e ligue <strong>Mostrar na Folha de Compartilhamento</strong>.
            Em “Tipos”, deixe só <strong>URLs</strong> e <strong>Texto</strong>.
          </li>
          <li>
            Adicione a ação <strong>Obter Conteúdo do URL</strong>. No campo URL, cole: <CopyText text={apiUrl} />
          </li>
          <li>
            Toque em <strong>Mostrar Mais</strong> nessa ação e ajuste:
            <ul>
              <li><strong>Método:</strong> POST</li>
              <li>
                <strong>Cabeçalhos:</strong> adicione <code>Authorization</code> com o valor{" "}
                <code>Bearer SEU_TOKEN</code> (a palavra Bearer, um espaço e o token)
              </li>
              <li>
                <strong>Corpo da Solicitação:</strong> JSON, com o campo <code>url</code> (Texto) valendo a variável{" "}
                <strong>Entrada do Atalho</strong>
              </li>
            </ul>
          </li>
          <li>Adicione a ação <strong>Mostrar Notificação</strong> com o texto “Salvo no Salva Aí ✓”.</li>
        </ol>
        <p className="muted">
          Pronto: no X, Instagram, YouTube ou Safari, toque em <strong>Compartilhar → Salva Aí</strong>.
          Na primeira vez o iPhone pergunta se o atalho pode acessar o site; toque em <strong>Permitir Sempre</strong>.
        </p>
      </section>

      <section>
        <h2>3. Extensão do Chrome</h2>
        <ol className="steps">
          <li>
            Baixe a extensão: <a href="/salva-ai-chrome.zip" download>salva-ai-chrome.zip</a> e descompacte numa pasta que
            você não vá apagar.
          </li>
          <li>
            Abra <code>chrome://extensions</code>, ligue o <strong>Modo do desenvolvedor</strong> (canto superior direito) e
            clique em <strong>Carregar sem compactação</strong>. Escolha a pasta descompactada.
          </li>
          <li>
            Clique no ícone de quebra-cabeça do Chrome e fixe o <strong>Salva Aí</strong>. Na primeira vez, ele pede o
            endereço do app (<CopyText text={origin} />) e um token (gere um chamado “Chrome” acima).
          </li>
        </ol>
        <p className="muted">
          Para salvar: clique no ícone na barra, ou clique com o botão direito em qualquer link ou página e escolha
          <strong> Salvar no Salva Aí</strong>. Atalho de teclado: <strong>Alt+Shift+S</strong>.
        </p>
      </section>

      <form action={signOut}>
        <SubmitButton className="btn-secondary wide danger-text" pendingText="Saindo…">
          <LogoutIcon size={18} /> Sair da conta
        </SubmitButton>
      </form>
    </main>
  );
}
