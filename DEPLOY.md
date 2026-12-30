# Deploy — tuavaga.site (Netlify) + api.tuavaga.site (Vercel)

## Visão geral

| Peça | Serviço | Plano | Domínio |
|---|---|---|---|
| Frontend (React/Vite) | Netlify | Free | `tuavaga.site` |
| Backend (Express, função serverless) | Vercel (Hobby) | Free | `api.tuavaga.site` |
| PostgreSQL | Neon | Free | via `DATABASE_URL` |
| Imagens | Cloudinary | Free | via `CLOUDINARY_URL` |

> O backend deixou de estar no Render. Corre agora como função serverless Node
> na Vercel através de `api/index.ts` + `vercel.json` (todas as rotas da API,
> sitemap, robots e prerender de `/vagas/:slug` continuam a funcionar).

## 1. Pré-requisitos

1. O código tem de estar num repositório GitHub ligado à conta Vercel (e Netlify).
2. O domínio `tuavaga.site` com gestão de DNS acessível.
3. `DATABASE_URL` do Neon **obrigatório** — na Vercel não há disco persistente,
   pelo que o SQLite local não pode ser usado (a app recusa arrancar sem ele).

## 2. Backend na Vercel

1. Na Vercel: **Add New → Project** → importar o mesmo repo GitHub.
2. Framework Preset: **Other** (o `vercel.json` já define tudo):
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
3. Variáveis de ambiente (Settings → Environment Variables):

```
NODE_ENV=production
DATABASE_URL=postgresql://...@...neon.tech/neondb?sslmode=require
JWT_SECRET=(o valor do .env local — obrigatório, senão as sessões caem a cada cold start)
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
APP_URL=https://tuavaga.site
FRONTEND_URL=https://tuavaga.site
BACKEND_URL=https://api.tuavaga.site
COOKIE_DOMAIN=.tuavaga.site
ADMIN_NAME=Administrador Tuavaga
ADMIN_EMAIL=anselmotrade3@gmail.com
ADMIN_PASSWORD=(a tua password de admin)
GOOGLE_SITE_VERIFICATION=(token, se aplicável)
VAPID_PUBLIC_KEY=(gera com node scripts/generate-vapid-keys.mjs)
VAPID_PRIVATE_KEY_PEM=(do mesmo comando)
```

4. **Domínio:** Settings → Domains → adicionar `api.tuavaga.site`.
   A Vercel indica o destino do CNAME (normalmente `cname.vercel-dns.com`).
5. No DNS do domínio: registo `api` CNAME → `cname.vercel-dns.com`
   (apaga o antigo CNAME que apontava para o Render).

### Notas sobre serverless

- **Cold start:** a 1ª chamada após inatividade demora ~1–3s (bastante melhor
  que os ~30–60s do Render free). O `/api/v1/health` pode ser pingado por um
  cron externo (cron-job.org, de 5 em 5 min) para manter a função quente.
- **JWT_SECRET obrigatório:** sem ele, cada instância gera um segredo próprio e
  as sessões admin invalidam-se entre invocações.
- **Uploads:** obrigatório ter o Cloudinary configurado — o disco da função é
  efémero. Nota: a Vercel limita o corpo dos pedidos a ~4,5 MB; mantém as
  imagens de vaga abaixo desse valor (o limite interno de 5 MB já quase coincide).
- **Push:** o broadcast agora corre dentro do pedido de publicação, com
  orçamento de ~45s; se houver muitos subscritores, alguns ficam para o envio
  seguinte em vez de falhar o deploy/execução.
- **Rate limits:** os limitadores são em memória por instância — na Vercel são
  uma mitigação parcial, não um limite global estrito.

## 3. Frontend no Netlify

Inalterado — ver `netlify.toml`. Certifica-te apenas de que
`VITE_API_URL=https://api.tuavaga.site` continua definido no Netlify (o DNS do
`api` passa a apontar para a Vercel, o URL público não muda).

## 4. Verificação

1. `https://api.tuavaga.site/api/v1/health` → `{"ok":true}`
2. `https://api.tuavaga.site/api/v1/jobs` → lista de vagas
3. `https://tuavaga.site` carrega e mostra vagas (via Netlify → API Vercel)
4. Login em `https://tuavaga.site/admin` funciona (cookie `.tuavaga.site`
   partilhado entre subdomínios)
5. Publicar uma vaga no painel continua a disparar a notificação push

## 5. Problemas conhecidos

- **CORS:** o backend autoriza `tuavaga.site`, `www.tuavaga.site`,
  `api.tuavaga.site`, localhost:3000 e qualquer origem `*.vercel.app`
  (previews da Vercel).
- **Migrations:** o schema continua a ser criado no arranque
  (`CREATE TABLE IF NOT EXISTS`); o primeiro deploy inicializa a base Neon —
  os dados já existentes no Neon ficam intactos.
- **Rollback:** se algo falhar, reverter é apontar o CNAME `api` de volta ao
  serviço do Render enquanto a conta ainda existir.
