# BoraTreinar: regras do projeto

App de treino para **Personal** e **Aluno**, em português do Brasil, fuso `America/Sao_Paulo`.
Site Next.js (`src/`, na Vercel), app Android em Expo (`mobile/`), relógio Wear OS (`wear/`) e banco Supabase (`supabase/`).

## Sempre

- **Faça nos dois:** toda funcionalidade vai no site e no app. Regra de negócio pura fica em `src/lib/` e o app usa pelo atalho `@/`.
- Um PR por entrega, com descrição em português.
- Mudança de banco vira arquivo em `supabase/migrations/`, é aplicada em produção em partes pequenas e conferida depois.
- Funções `security definer` com `set search_path = ''`, `revoke` de `public, anon` e RLS em todas as tabelas.
- Mostre a saída dos testes antes de dizer que está pronto.
- **Mudança visual só com aprovação:** antes de alterar qualquer tela, imagem ou animação, mostre ao dono do projeto o **antes** (print de hoje) e o **depois** (prévia da proposta) e espere o "aprovado". Sem aprovação, nada visual vai para PR nem para produção.

## Nunca

- Segredo no repositório (chaves, senhas, keystore, `.env`). Chaves de API ficam só na Vercel.
- Cobrar pelo uso do app: ninguém paga o BoraTreinar, nem o aluno nem o Personal. O financeiro do app é só o aluno pagando o seu Personal. Nada de página de preços.
- Commitar páginas de prévia ou arquivos de teste temporários.
- Pular ou desligar teste para ficar verde.

## Comandos

- Testes: `npm run -s test:unit`
- Testes de ponta a ponta (navegador + Supabase local, nunca produção): `npm run test:e2e`. Como rodar em `e2e/README.md`. Fluxo novo ou mudado em cadastro, convite, ficha ou treino: atualize `e2e/`.
- Tipos do site: `node_modules/.bin/tsc --noEmit -p .` (se reclamar de `.next/types`, apague `.next/types` e `.next/dev`)
- Tipos do app: `cd mobile && node_modules/.bin/tsc --noEmit -p .`
- Lint do site: `npx eslint <arquivos>` (o ESLint ignora `mobile/`)
- App no navegador: `cd mobile && npx expo start --web`. O Expo altera `mobile/tsconfig.json`: desfaça com `git checkout mobile/tsconfig.json` antes de commitar.

## APK

O fluxo "App Android (APK)" roda no PR e na `main`. O push na `main` publica a Release assinada; o site e o aviso de versão nova do app leem dela.

## Metodologias

- **Código: ECC** → `.claude/rules/fluxo-ecc.md` e `.claude/rules/revisao.md`.
- **Design: UI UX Pro Max** → `design-system/boratreinar/MASTER.md` (+ `pages/`) e `.claude/rules/design-ui-ux.md`.

## Times de IA

Cinco agentes em `.claude/agents/`: `time-construcao`, `time-design`, `time-pesquisa`, `time-conteudo` e `time-escritorio`. Guia em `docs/times-de-ia.md`. Decisões em `docs/decisoes.md`.
