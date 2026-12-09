# Deploy — tuavaga.site (Netlify) + api.tuavaga.site (Render) — plano grátis

## Visão geral

| Peça | Serviço | Plano | Domínio |
|---|---|---|---|
| Frontend (React/Vite) | Netlify | Free | `tuavaga.site` |
| Backend (Express/tsx) | Render | Free | `api.tuavaga.site` |
| PostgreSQL | Neon | Free | via `DATABASE_URL` |
| Imagens (S3) | Neon Storage | Free | via credenciais `AWS_*` |

## 1. Pré-requisitos

1. O código tem de estar num repositório GitHub (público ou privado ligado às contas Netlify/Render).
2. O domínio `tuavaga.site` tem de estar comprado e com gestão de DNS acessível.

## 2. Backend no Render

1. No Render: **New → Web Service** → ligar o repo.
   - (Opcional) Usar o ficheiro `render.yaml` do repo via **Blueprints** — ele já define build/start/env.
2. Configuração manual (se não usar Blueprint):
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
   - **Node version:** variável de ambiente `NODE_VERSION=22` (o `node:sqlite` usado pelo código exige Node ≥ 22.5)
3. Variáveis de ambiente (Environment, no dashboard do Render):

```
NODE_ENV=production
NODE_VERSION=22
DATABASE_URL=postgresql://neondb_owner:...@ep-holy-leaf-bd4diyta-pooler.c-8.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require
JWT_SECRET=(o valor do .env local)
AWS_ENDPOINT_URL_S3=https://br-long-union-bdeimfm9.storage.c-8.us-east-2.aws.neon.tech
AWS_ACCESS_KEY_ID=nak_live_...
AWS_SECRET_ACCESS_KEY=nsk_live_...
AWS_REGION=us-east-2
AWS_S3_BUCKET=tuavaga-media
APP_URL=https://tuavaga.site
FRONTEND_URL=https://tuavaga.site
BACKEND_URL=https://api.tuavaga.site
COOKIE_DOMAIN=.tuavaga.site
ADMIN_NAME=Administrador Tuavaga
ADMIN_EMAIL=anselmotrade3@gmail.com
ADMIN_PASSWORD=(a tua password de admin)
```

4. **Domínio:** no serviço Render → Settings → Custom Domains → adicionar `api.tuavaga.site`.
   O Render mostra um CNAME de destino (ex.: `tuavaga-api.onrender.com`).
5. No DNS do domínio, criar:
   - `api` CNAME → `tuavaga-api.onrender.com` (o valor exato indicado pelo Render)

Notas sobre o plano grátis do Render:
- O serviço "adormece" após 15 min sem tráfego; a primeira visita depois demora ~30–60s a acordar (cold start). Aceitável para começar.
- Disco é efémero — uploads locais seriam perdidos, mas com o Neon Storage (S3) configurado as imagens ficam no S3, portanto não há problema.

## 3. Frontend no Netlify

1. No Netlify: **Add new site → Import an existing project** → ligar o mesmo repo.
2. O `netlify.toml` já define:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - `VITE_API_URL=https://api.tuavaga.site`
   - Redirect SPA (`/*` → `/index.html`)
3. **Domínio:** Site configuration → Domain management → Add custom domain → `tuavaga.site` (e `www`).
4. DNS (mesmo sítio onde criaste o CNAME do api):
   - `tuavaga.site` A / ALIAS → aponta para o Netlify (o Netlify indica os valores; normalmente `75.2.60.5` ou ALIAS/flatten para `apex.netlify.com` via Netlify DNS)
   - `www` CNAME → `tuavaga.site`
   - Sugestão: usar o Netlify DNS como nameservers do domínio — ele configura os A/CNAME automaticamente e depois adicionas o CNAME `api` para o Render lá.

## 4. Verificação

1. `https://api.tuavaga.site/api/v1/health` → `{"ok":true}`
2. `https://api.tuavaga.site/api/v1/jobs` → lista (pode demorar na 1ª chamada — cold start)
3. `https://tuavaga.site` carrega e o site mostra vagas
4. Login admin em `https://tuavaga.site/admin` funciona (cookie `.tuavaga.site` partilhado entre os dois subdomínios)

## 5. Problemas conhecidos

- **CORS:** o backend já autoriza `tuavaga.site`, `www.tuavaga.site` e `api.tuavaga.site`.
- **Render free adormece:** primeira chamada após inatividade é lenta. Podes mitigar com um ping periódico (ex.: cron-job.org a chamar `/api/v1/health` a cada 10 min), mas isso consome as 750 h/mês grátis de instância — com 1 serviço está dentro do limite.
- **Bucket S3:** o bucket `tuavaga-media` tem de existir na Neon Storage (console Neon → Storage → criar bucket). Se usares outro nome, ajusta `AWS_S3_BUCKET`.
- **Migrations:** o schema é criado automaticamente no arranque (`CREATE TABLE IF NOT EXISTS`) — ao primeiro deploy o Render inicializa a base Neon.
