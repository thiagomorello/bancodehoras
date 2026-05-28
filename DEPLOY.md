# Guia de Deploy — horahora

Este projeto tem **duas partes** que precisam ser publicadas separadamente:

| Parte       | O que é                                    | Saída do build              |
| ----------- | ------------------------------------------ | --------------------------- |
| `web/`      | Frontend React (Vite) — site estático       | `web/dist/` (HTML/JS/CSS)   |
| `server/`   | Backend Node.js (Express + Prisma)         | `server/dist/` (Node app)   |

> **Atenção sobre o banco**: o projeto usa **SQLite** (`server/dev.db`). SQLite é um arquivo no disco, então **só funciona em hospedagens que mantêm disco persistente** (VPS, container com volume, cPanel com Node.js). **Não funciona em ambientes serverless** (Vercel, Netlify Functions, AWS Lambda). Se quiser ir 100% serverless, precisa migrar para Postgres/MySQL — veja a seção [Trocar SQLite por Postgres](#trocar-sqlite-por-postgres).

---

## Índice

1. [Antes de tudo — preparação comum](#1-antes-de-tudo--preparação-comum)
2. [Cenário A — Vercel (frontend) + Railway/Render (backend)](#2-cenário-a--vercel-frontend--railwayrender-backend)
3. [Cenário B — VPS (Hostinger VPS, DigitalOcean, Contabo, AWS EC2)](#3-cenário-b--vps-recomendado-para-projeto-completo)
4. [Cenário C — cPanel com Node.js (Hostinger Premium, KingHost, HostGator com Node)](#4-cenário-c--cpanel-com-nodejs)
5. [Cenário D — GoDaddy / hospedagem compartilhada tradicional (PHP)](#5-cenário-d--godaddy-e-hospedagem-compartilhada-tradicional)
6. [Trocar SQLite por Postgres](#trocar-sqlite-por-postgres)
7. [Checklist final de produção](#checklist-final-de-produção)

---

## 1. Antes de tudo — preparação comum

Independente de onde vai hospedar, esses passos são iguais.

### 1.1. Variáveis de ambiente do backend

Crie um `server/.env` de produção com:

```env
DATABASE_URL="file:./prod.db"          # ou postgres://... se trocar o banco
PORT=3001                              # a hospedagem pode sobrescrever
NODE_ENV=production
WEB_ORIGIN=https://seu-frontend.com    # domínio público do frontend
JWT_SECRET=<cole aqui um segredo forte>
TZ=America/Sao_Paulo

# usados só no primeiro seed
SEED_ADMIN_EMAIL=admin@empresa.com
SEED_ADMIN_PASSWORD=<senha forte>
SEED_ADMIN_NAME=Administrador
```

Para gerar o `JWT_SECRET` (rode local):

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 1.2. Build local (teste antes de subir)

Na raiz do projeto:

```bash
npm install
npm run setup            # instala server+web, roda migrate e seed
npm run build            # builda os dois (server/dist e web/dist)
```

Se der erro aqui, **conserte antes de mexer em hospedagem** — quase 100% dos problemas de deploy começam num build local que ninguém testou.

### 1.3. Decida a URL pública

Antes de configurar qualquer serviço, decida:

- URL do **frontend** (ex: `https://horas.minhaempresa.com.br`)
- URL do **backend/API** (ex: `https://api.horas.minhaempresa.com.br`)

Você vai usar essas URLs em:

- `WEB_ORIGIN` no `.env` do servidor (precisa bater com o domínio do frontend)
- `VITE_API_BASE_URL` no build do frontend (se a API estiver em domínio diferente — veja 1.4)

### 1.4. Fazer o frontend conversar com a API em outro domínio

Hoje o frontend chama `/api` (caminho relativo) — funciona se o frontend e a API estiverem no **mesmo domínio**, ou se você configurar um proxy/redirect.

Se forem domínios diferentes (ex: frontend no Vercel e API no Railway), edite [web/src/api/client.ts](web/src/api/client.ts):

```ts
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  withCredentials: true,
});
```

E no build do frontend, defina:

```env
VITE_API_BASE_URL=https://api.minhaempresa.com.br/api
```

> **Cookie cross-domain**: como o backend usa cookie `httpOnly`, se frontend e API estiverem em domínios totalmente diferentes (ex: `app.com` e `api.outracoisa.com`), você vai precisar ajustar o cookie para `sameSite: 'none'` + `secure: true` (já está `secure` em produção). O ideal é manter os dois em **subdomínios do mesmo domínio raiz** (ex: `app.empresa.com` + `api.empresa.com`) — aí `sameSite: 'lax'` funciona.

---

## 2. Cenário A — Vercel (frontend) + Railway/Render (backend)

**Quando usar**: você quer algo rápido, gratuito ou barato, sem mexer com servidor Linux.

**Por que separado**: Vercel é serverless — não roda Express com SQLite. Então só o **frontend** vai pra Vercel; o **backend** vai pra uma plataforma que mantém Node rodando 24/7 (Railway, Render, Fly.io).

### 2.1. Subir o backend no Railway (recomendado)

1. Crie conta em [railway.app](https://railway.app).
2. **New Project → Deploy from GitHub repo** (suba o projeto pro GitHub antes).
3. Em **Settings → Root Directory**, coloque `server`.
4. Em **Settings → Build Command**: `npm install && npx prisma migrate deploy && npm run build`
5. Em **Settings → Start Command**: `node dist/index.js`
6. Em **Variables**, cole todas as variáveis da seção [1.1](#11-variáveis-de-ambiente-do-backend). **Importante**: para SQLite persistir, adicione um **Volume** em `/app/server` (Railway → Storage → Add Volume), e em `DATABASE_URL` use `file:/app/server/prod.db`.
7. Em **Settings → Networking**, clique em **Generate Domain** — anote a URL (ex: `https://horahora-api.up.railway.app`).
8. Atualize `WEB_ORIGIN` nas variáveis depois que você souber a URL do frontend.
9. Rode o seed uma vez: **Railway → Open Shell** → `npx tsx prisma/seed.ts`.

> Alternativa: **Render.com** funciona quase igual (Web Service, root `server`, build/start iguais, Disks pro SQLite). Free tier do Render dorme depois de 15min sem acesso.

### 2.2. Subir o frontend na Vercel

1. Crie conta em [vercel.com](https://vercel.com).
2. **Add New → Project** → importe o repositório do GitHub.
3. Em **Root Directory**, coloque `web`.
4. **Framework Preset**: Vite (detecta sozinho).
5. **Build Command**: `npm run build` (padrão).
6. **Output Directory**: `dist` (padrão).
7. Em **Environment Variables**, adicione:
   ```
   VITE_API_BASE_URL=https://horahora-api.up.railway.app/api
   ```
8. Deploy. A Vercel te dá uma URL tipo `horahora.vercel.app`.
9. Volte no Railway e coloque essa URL em `WEB_ORIGIN`.
10. (Opcional) **Domínio próprio**: Vercel → Project → Settings → Domains → adicione `horas.empresa.com.br` e siga as instruções de DNS.

### 2.3. Ajuste necessário no código (uma vez)

Se ainda não fez, aplique o ajuste da seção [1.4](#14-fazer-o-frontend-conversar-com-a-api-em-outro-domínio) — sem isso o frontend na Vercel vai chamar `/api` no próprio domínio da Vercel e dar 404.

---

## 3. Cenário B — VPS (recomendado para projeto completo)

**Quando usar**: você quer controle total, hospedar frontend e backend juntos, ou tem dados sensíveis. Custa de R$ 20 a R$ 60/mês (Hostinger VPS, Contabo, DigitalOcean Droplet básico).

### 3.1. Provisionar o servidor

- Sistema: **Ubuntu 22.04 LTS** (qualquer provedor: Hostinger VPS, DigitalOcean, Contabo, Vultr, AWS EC2 Lightsail).
- Mínimo: 1 vCPU, 1 GB RAM, 20 GB disco.
- Acesse via SSH: `ssh root@SEU_IP`.

### 3.2. Instalar dependências no servidor

```bash
# Node 20 LTS
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs git nginx

# PM2 (mantém o Node rodando)
sudo npm install -g pm2

# Certbot (HTTPS grátis com Let's Encrypt)
sudo apt-get install -y certbot python3-certbot-nginx
```

### 3.3. Subir o código

```bash
cd /var/www
sudo git clone https://github.com/seu-usuario/bancodehoras.git horahora
sudo chown -R $USER:$USER horahora
cd horahora
npm install
cd server && npm install && cd ..
cd web && npm install && cd ..
```

### 3.4. Configurar e buildar

```bash
# .env do servidor (use seu editor preferido)
nano server/.env
# cole o conteúdo da seção 1.1, com WEB_ORIGIN=https://horas.empresa.com.br
```

```bash
# Migrate + seed
cd server
npx prisma migrate deploy
npx tsx prisma/seed.ts
cd ..

# Build dos dois
npm run build
```

### 3.5. Subir o backend com PM2

```bash
cd /var/www/horahora/server
pm2 start dist/index.js --name horahora-api
pm2 save
pm2 startup       # cole o comando que ele imprimir (auto-start no boot)
```

### 3.6. Nginx servindo frontend + proxy pra API

```bash
sudo nano /etc/nginx/sites-available/horahora
```

Cole:

```nginx
server {
    listen 80;
    server_name horas.empresa.com.br;

    # Frontend estático
    root /var/www/horahora/web/dist;
    index index.html;

    # SPA — qualquer rota cai no index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # API — proxy pro Node
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Ativa e testa:

```bash
sudo ln -s /etc/nginx/sites-available/horahora /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 3.7. HTTPS (obrigatório — cookie é `secure` em produção)

Aponte o DNS do seu domínio (`horas.empresa.com.br`) para o IP do VPS antes deste passo.

```bash
sudo certbot --nginx -d horas.empresa.com.br
# responde "redirect HTTP→HTTPS" → sim
```

Pronto. Acesse `https://horas.empresa.com.br`.

### 3.8. Atualizar o site depois (deploy de nova versão)

```bash
cd /var/www/horahora
git pull
cd server && npm install && npx prisma migrate deploy && cd ..
cd web && npm install && cd ..
npm run build
pm2 restart horahora-api
# o frontend é só estático — o reload do nginx não é necessário, mas pode rodar:
# sudo systemctl reload nginx
```

---

## 4. Cenário C — cPanel com Node.js

**Quando usar**: você já tem hospedagem cPanel com suporte a **Node.js Selector** (Hostinger Premium/Business, KingHost, HostGator plano específico, Locaweb com Node).

> **Confirme antes** com o suporte da sua hospedagem: "vocês têm Node.js 20+ via cPanel?". Se a resposta for "não, só PHP/MySQL", caia no [Cenário D](#5-cenário-d--godaddy-e-hospedagem-compartilhada-tradicional).

### 4.1. Subir os arquivos

Via **File Manager** ou **FTP** (FileZilla), suba a pasta inteira `bancodehoras/` para fora de `public_html` (ex: `/home/usuario/horahora`). Pode subir o `.zip` e descompactar pelo File Manager.

> **Não suba `node_modules/`** — o cPanel instala. Se subiu, delete.

### 4.2. Frontend estático no `public_html`

1. Local, rode `npm --prefix web run build`.
2. Copie **o conteúdo de `web/dist/`** (não a pasta, o conteúdo) para `public_html/`.
3. Crie um `public_html/.htaccess` com:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>

# Proxy /api para o app Node (ajuste a porta conforme o cPanel mostrar)
<IfModule mod_proxy.c>
  ProxyPass /api http://127.0.0.1:PORTA_DO_NODE/api
  ProxyPassReverse /api http://127.0.0.1:PORTA_DO_NODE/api
</IfModule>
```

> Se sua hospedagem não permite ProxyPass, configure `VITE_API_BASE_URL` apontando direto pro subdomínio que o Node Selector criar (ex: `https://api-horahora.seudominio.com/api`).

### 4.3. Backend via Node.js Selector

No cPanel:

1. **Setup Node.js App → Create Application**.
2. **Node version**: 20.x (ou superior).
3. **Application mode**: Production.
4. **Application root**: `horahora/server`.
5. **Application URL**: ex: `seudominio.com/api` ou um subdomínio dedicado.
6. **Application startup file**: `dist/index.js`.
7. Em **Environment variables**, cole todas as variáveis da seção [1.1](#11-variáveis-de-ambiente-do-backend).
8. **Create**.
9. Clique em **Run NPM Install**.
10. Abra o terminal do cPanel (ou SSH) e na pasta do server:
    ```bash
    npx prisma migrate deploy
    npx tsx prisma/seed.ts
    npm run build
    ```
11. **Restart** a aplicação.

### 4.4. HTTPS

cPanel normalmente já dá SSL grátis via **AutoSSL/Let's Encrypt** — ative em **SSL/TLS Status**.

---

## 5. Cenário D — GoDaddy e hospedagem compartilhada tradicional

**Verdade incômoda**: hospedagem compartilhada padrão da **GoDaddy, Hostinger plano básico, HostGator plano básico, Locaweb compartilhado, UOL Host** etc. só roda **PHP, MySQL e arquivos estáticos**. Elas **não rodam Node.js** — e este projeto é 100% Node.

### O que NÃO funciona

- Subir o `server/` pra GoDaddy compartilhado **não vai rodar**. Não tem Node.
- Tentar "converter" pra PHP é reescrever o sistema inteiro — não é deploy, é refazer.

### O que dá pra fazer

**Opção 1 — Usar a GoDaddy só pro domínio**

Compre o domínio na GoDaddy (ou onde quiser), mas hospede em outro lugar:

1. Frontend na Vercel + backend no Railway (Cenário A).
2. Na GoDaddy, vá em **My Products → DNS** do domínio.
3. Aponte um registro **CNAME**:
   - Nome: `horas` (ou `www`)
   - Valor: `cname.vercel-dns.com`
4. Na Vercel, adicione `horas.seudominio.com.br` em **Project → Settings → Domains**.

**Opção 2 — Upgrade pra VPS da própria GoDaddy**

A GoDaddy vende **VPS Linux** (planos a partir de ~R$ 50/mês). Com VPS você tem Ubuntu e roda exatamente o [Cenário B](#3-cenário-b--vps-recomendado-para-projeto-completo).

**Opção 3 — Trocar de hospedagem**

Hospedagens com Node.js incluído no plano básico:

- **Hostinger Premium/Business** — tem Node via cPanel.
- **Railway, Render, Fly.io** — específicas pra apps Node.
- **VPS** de qualquer provedor.

> Resumindo: **se sua hospedagem é GoDaddy compartilhado, HostGator P, Locaweb compartilhado etc. — você precisa migrar de plano ou de provedor**. Não há "truque" pra rodar Node onde só tem PHP.

---

## Trocar SQLite por Postgres

Se for usar Vercel Functions, Neon, Supabase, Railway Postgres, ou qualquer ambiente sem disco persistente:

1. Edite [server/prisma/schema.prisma](server/prisma/schema.prisma):
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Mude o `.env`:
   ```env
   DATABASE_URL="postgresql://user:pass@host:5432/horahora?schema=public"
   ```
3. Rode:
   ```bash
   cd server
   rm -rf prisma/migrations          # opcional, recria do zero
   npx prisma migrate dev --name init
   npx tsx prisma/seed.ts
   ```
4. Em produção: `npx prisma migrate deploy` (não `migrate dev`).

> Provedores gratuitos de Postgres: **Neon**, **Supabase**, **Railway Postgres** (free tier limitado), **Aiven** (trial).

---

## Checklist final de produção

Antes de chamar de "no ar":

- [ ] `JWT_SECRET` é único e foi gerado com `crypto.randomBytes(48)`. **Nunca** use o valor de exemplo.
- [ ] Senha do `SEED_ADMIN_PASSWORD` foi trocada (e o admin já trocou a senha pelo sistema).
- [ ] Site está em **HTTPS** (cadeado verde). Sem HTTPS o cookie `secure` não viaja e ninguém consegue logar.
- [ ] `WEB_ORIGIN` no backend bate **exatamente** com o domínio do frontend (com `https://`, sem barra no final).
- [ ] Frontend chama a API certa (`VITE_API_BASE_URL` aponta pro backend correto).
- [ ] Banco tem backup automático configurado (se SQLite: copiar `prod.db` pra storage externo; se Postgres: backup do provedor).
- [ ] `pm2 startup` rodado (VPS) ou app marcado como "always on" (cPanel/Railway) — pra reiniciar sozinho após reboot.
- [ ] Testou o fluxo: login admin → criar colaborador → login colaborador → lançar hora → aprovar → ver no relatório. Se isso funciona em produção, está no ar.
