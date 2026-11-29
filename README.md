# Salva Aí

Um lugar só para tudo o que você salva da internet: tweets, vídeos, posts e sites.
Esta é a primeira versão (MVP): salvar links, ver tudo numa lista, buscar, filtrar por rede e por etiqueta.
Funciona no computador e no iPhone (instalado na tela de início).

## O que ele faz

- **Salva um link** e descobre sozinho o título, a imagem, o autor e o texto.
  - X/Twitter: puxa o texto completo do post e o autor.
  - YouTube: título, canal e miniatura.
  - Outros sites: título, descrição, imagem e o texto principal da página.
- **Busca** em tudo: título, texto, autor, link e as suas notas.
- **Filtros** por rede (X, YouTube, Instagram...) e por etiqueta.
- **Nota e etiquetas** opcionais em cada item.
- **API `/api/save`** para o Atalho do iPhone e a extensão do Chrome (próximo passo).

## Como colocar no ar (uma vez só, ~15 minutos)

### 1. Banco de dados e login (Supabase, grátis)

1. Crie uma conta em [supabase.com](https://supabase.com) e um projeto novo (região: São Paulo).
2. Vá em **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
3. Vá em **Authentication → Users → Add user → Create new user**, coloque seu e-mail e uma senha, e marque **Auto Confirm User**.
4. Ainda em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up** (assim só você entra).
5. Anote:
   - Em **Project Settings → API**: a `Project URL`, a `anon public` key e a `service_role` key.
   - Em **Authentication → Users**: o `User UID` do seu usuário.

### 2. Hospedagem (Vercel, grátis)

1. Entre em [vercel.com](https://vercel.com) com sua conta do GitHub e clique em **Add New → Project**.
2. Escolha o repositório `salva.ai`.
3. Em **Environment Variables**, adicione as variáveis do arquivo [`.env.example`](.env.example):

   | Variável | Valor |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon public key |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
   | `SALVA_OWNER_ID` | seu User UID |
   | `SALVA_API_TOKEN` | um texto longo e aleatório (ex.: gere em [1password.com/password-generator](https://1password.com/password-generator), 40+ caracteres) |

4. Clique em **Deploy**. No fim você ganha um endereço tipo `salva-ai.vercel.app`.

### 3. Instalar no iPhone

1. Abra o endereço no **Safari** e faça login.
2. Toque em **Compartilhar → Adicionar à Tela de Início**.

Pronto: o Salva Aí aparece como um app no seu iPhone.

## Rodar no computador (opcional, para desenvolver)

```bash
cp .env.example .env.local   # e preencha os valores
npm install
npm run dev                  # abre em http://localhost:3000
```

## API para salvar de fora do app

```
POST /api/save
Authorization: Bearer <SALVA_API_TOKEN>
Content-Type: application/json

{ "url": "https://x.com/...", "tags": "ideias, ler depois", "note": "opcional" }
```

O campo `url` também aceita um texto qualquer que contenha um link (o que o menu Compartilhar do iPhone costuma mandar).

## Próximos passos

1. ~~Base do app~~
2. Atalho do iPhone no menu Compartilhar + extensão do Chrome
3. Agente (Claude) para buscar e resumir o que foi salvo
