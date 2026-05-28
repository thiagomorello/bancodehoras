# horahora

Sistema de banco de horas com aprovação por administrador, ajustes manuais (positivos ou negativos), relatórios por período e visão detalhada por colaborador com gráficos.

## Stack

- **Frontend**: Vite + React + TypeScript + ChakraUI v2 + ApexCharts (`react-apexcharts`) + dayjs (com timezone)
- **Backend**: Node.js + Express + Prisma + SQLite, JWT (2h), bcrypt (12 rounds)
- **Identidade**: paleta preto + amarelo, tema light + dark
- **Timezone**: `America/Sao_Paulo` (GMT-3) **implícito em todo o stack**

## Setup rápido

```bash
# 1) Backend
cd server
cp .env.example .env       # ajuste JWT_SECRET para algo aleatório
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run dev                # http://localhost:3001

# 2) Frontend (em outro terminal)
cd web
npm install
npm run dev                # http://localhost:5173
```

Ou tudo de uma vez na raiz:

```bash
npm install
npm run setup              # instala server+web e roda migrate+seed
npm run dev                # sobe os dois em paralelo
```

## Credenciais do seed

| Papel        | E-mail                | Senha     |
| ------------ | --------------------- | --------- |
| Administrador | admin@empresa.com    | admin123  |
| Colaborador  | colab@empresa.com     | colab123  |

> Os clientes "Cliente A" e "Cliente B" também são criados no seed.

## Funcionalidades

### Colaborador
- Login com sessão JWT (cookie httpOnly, 2h)
- **Novo lançamento**: data + entrada + saída + cliente (cálculo automático)
- Lista dos próprios lançamentos com filtros (status, período)
- Visão pessoal `/colaborador/:id` com saldo, gráficos e histórico

### Administrador
- Tudo do colaborador, mais:
- **Aprovações** com 3 ações por lançamento: aprovar, editar+aprovar, reprovar (com motivo)
- **Lançar ajuste**: positivo ou negativo (ex: `-3h` "atraso"), descrição obrigatória, cliente opcional
- **CRUD de usuários** (criar admin/colaborador, ativar/desativar, redefinir senha)
- **CRUD de clientes**
- **Relatório resumido**: tabela com todos os colaboradores + saldo no período e histórico
- **View detalhada** de qualquer colaborador

### Relatórios
- **Detalhado** (`/relatorios/detalhado`): seleciona colaborador + período, lista todos os lançamentos, total no período e saldo histórico. Exporta CSV.
- **Resumido** (`/relatorios/resumido` — admin): tabela com cada colaborador, total no período e saldo acumulado. Exporta CSV.

### View do colaborador (`/colaborador/:id`)
- 4 infoboxes: saldo acumulado, este mês (com delta vs mês anterior), pendentes, ajustes negativos.
- Bar chart empilhado: horas dos últimos 6 meses (aprovadas / ajuste+ / ajuste−).
- Donut por cliente (top 8 + "outros").
- Donut por status (aprovado / pendente / reprovado).
- Tabela com últimos 10 lançamentos.
- Charts trocam de tema quando o usuário alterna light/dark.

## Segurança

- **JWT 2h** assinado com `JWT_SECRET` (HS256), em cookie `httpOnly` + `sameSite=lax`, `secure` em produção.
- **Sliding refresh**: a cada request, se o token tem <30min restantes, um cookie novo é emitido.
- **bcrypt 12 rounds** para senhas.
- **Rate limit** de 5 tentativas em 15min no `/api/auth/login` (por IP).
- **Helmet** para headers de segurança.
- **CORS** restrito ao `WEB_ORIGIN` configurado.
- **AuditLog** registra: login (success/fail), logout, criação/atualização de usuário/cliente, lançamento/aprovação/reprovação/ajuste/exclusão, com IP e user-agent.
- Middleware revalida `User.active` em cada request (revogação imediata ao desativar).

## Timezone — GMT-3 sem mistério

Todas as datas operam em `America/Sao_Paulo`:

- `process.env.TZ` é setado para `America/Sao_Paulo` no boot do servidor e do seed
- Helpers em [server/src/lib/tz.ts](server/src/lib/tz.ts) e [web/src/lib/tz.ts](web/src/lib/tz.ts) (dayjs + plugins `utc` + `timezone`)
- API recebe e devolve datas como `YYYY-MM-DD` (string) para evitar ambiguidade de fuso
- `HourEntry.date` é armazenado como meia-noite GMT-3 (`YYYY-MM-DDT03:00:00.000Z` em UTC)
- Cálculo `endTime − startTime` no fuso GMT-3 (sem virada de dia — atravessar meia-noite vira dois lançamentos)
- Filtros de período usam `startOfDayTZ(from)` / `endOfDayTZ(to)`
- Frontend nunca usa `new Date()` para formatação — sempre `dayjs.tz`

## Estrutura

```
bancodehoras/
├── server/
│   ├── prisma/{schema.prisma, seed.ts, migrations/}
│   └── src/
│       ├── index.ts                  # bootstrap Express
│       ├── lib/{prisma,auth,tz,hours,audit}.ts
│       ├── middleware/{requireAuth,requireAdmin}.ts
│       └── routes/{auth,users,clients,entries,reports}.ts
└── web/
    └── src/
        ├── main.tsx + App.tsx + theme.ts
        ├── lib/tz.ts
        ├── api/client.ts             # axios + 401 handler
        ├── auth/{AuthContext,ProtectedRoute}.tsx
        ├── components/{Layout,Logo,InfoBox,EntryStatusBadge}.tsx
        └── pages/
            ├── Login.tsx
            ├── Dashboard.tsx
            ├── Lancamentos.tsx
            ├── NovoLancamento.tsx
            ├── ColaboradorView.tsx   # ApexCharts
            ├── admin/{Aprovacoes,AjusteHoras,Usuarios,Clientes}.tsx
            └── relatorios/{Detalhado,Resumido}.tsx
```

## API (resumo)

| Rota                                         | Método | Quem        |
| -------------------------------------------- | ------ | ----------- |
| `/api/auth/login`                            | POST   | Público (rate-limited) |
| `/api/auth/logout`                           | POST   | Autenticado |
| `/api/auth/me`                               | GET    | Autenticado |
| `/api/users`                                 | GET/POST | Admin     |
| `/api/users/:id`                             | PATCH/DELETE | Admin |
| `/api/clients`                               | GET    | Autenticado |
| `/api/clients`, `/:id`                       | POST/PATCH/DELETE | Admin |
| `/api/entries?userId&status&from&to`         | GET    | Filtra por dono se não-admin |
| `/api/entries` (REGULAR)                     | POST   | Colaborador |
| `/api/entries` (ADJUSTMENT)                  | POST   | Admin (com `type: "ADJUSTMENT"`) |
| `/api/entries/:id`                           | PATCH/DELETE | Admin ou dono pendente |
| `/api/entries/:id/approve`                   | POST   | Admin (pode editar antes) |
| `/api/entries/:id/reject`                    | POST   | Admin (`rejectionReason`) |
| `/api/reports/detail?userId&from&to`         | GET    | Próprio ou admin |
| `/api/reports/summary?from&to`               | GET    | Admin |
| `/api/reports/collaborator/:id`              | GET    | Próprio ou admin |

## Deploy

- O servidor é `npm --prefix server run build` → `node server/dist/index.js`
- O frontend é `npm --prefix web run build` → estático em `web/dist/`
- Configure `NODE_ENV=production`, `JWT_SECRET`, `WEB_ORIGIN` apontando para o domínio do frontend, e mantenha `TZ=America/Sao_Paulo`.
- O cookie é `secure` em produção, então sirva atrás de HTTPS.

## Verificação manual sugerida

1. Login como admin → criar colaborador novo em `/admin/usuarios`.
2. Login como esse colaborador → lançar `2026-05-28` `08:00`–`17:00` em um cliente.
3. Voltar como admin → `/admin/aprovacoes` → editar+aprovar.
4. Admin → `/admin/ajuste` → lançar `-3h` com descrição "atraso" sem cliente.
5. Abrir `/colaborador/<id>` → confirmar saldo `7h`, infoboxes, e os 3 gráficos com tema acompanhando o toggle dark/light.
6. Relatório detalhado e resumido devem refletir os mesmos `7h`.
