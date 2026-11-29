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

1. Crie um projeto em [supabase.com](https://supabase.com) (região: São Paulo).
2. Em **SQL Editor → New query**, cole o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
3. Em **Authentication → Users → Add user → Create new user**, coloque seu e-mail e uma senha e marque **Auto Confirm User**.
4. Em **Authentication → Sign In / Providers**, desligue **Allow new users to sign up** (assim só você entra).

### 2. Hospedagem (Vercel, grátis)

1. Em [vercel.com](https://vercel.com), **Add New → Project** e escolha o repositório `salva.ai`.
2. Em **Environment Variables**, adicione as duas do [`.env.example`](.env.example) (URL e anon key do Supabase).
3. **Deploy**.

### Atalho do iPhone e extensão do Chrome

No app, abra **Configurações**: lá você gera o token pessoal e tem o passo a passo do Atalho
(menu Compartilhar do iPhone) e da extensão do Chrome (pasta [`extension/`](extension), também
disponível para baixar como `/salva-ai-chrome.zip`).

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
Authorization: Bearer <seu token pessoal>
Content-Type: application/json

{ "url": "https://x.com/...", "tags": "ideias, ler depois", "note": "opcional" }
```

O campo `url` também aceita um texto qualquer que contenha um link (o que o menu Compartilhar do iPhone costuma mandar).

## Próximos passos

1. ~~Base do app~~
2. ~~Atalho do iPhone no menu Compartilhar + extensão do Chrome~~
3. ~~Agente para buscar e resumir o que foi salvo~~ (Gemini, plano grátis: crie a chave em https://aistudio.google.com/apikey e coloque em `GEMINI_API_KEY` na Vercel)
