# Fluxo de trabalho (metodologia ECC, adaptada ao BoraTreinar)

Baseado nas regras `common/` do ECC (github.com/affaan-m/ECC, licença MIT). Vale para toda tarefa de código.

## 0. Pesquisar e reaproveitar (antes de escrever código novo)
- Procure no próprio projeto se já existe algo parecido (`src/lib/`, `src/components/`, `mobile/src/`). Reaproveite antes de criar.
- Confira a documentação oficial da biblioteca (Next.js, Expo, Supabase) para a versão instalada.
- Prefira biblioteca já instalada a código feito à mão. Dependência nova só com motivo claro.

## 1. Plano primeiro, e espere o "ok"
- Reescreva o pedido em poucas linhas, liste riscos e os passos (site, app, banco).
- Mudança visual: siga a regra do `CLAUDE.md` (antes e depois, e só com aprovação).
- Mudança grande ou arriscada (banco, pagamento, login, dados de aluno): mostre o plano e espere o "ok" antes de mexer.

## 2. Testes primeiro (TDD) onde há lógica
- Regra de negócio pura (`src/lib/`): escreva o teste que falha, implemente até passar, depois melhore.
- Nome do teste diz o comportamento ("não mostra ranking com menos de 5 alunos").
- Corrija o código, não o teste (a não ser que o teste esteja errado).
- Fluxos principais (cadastro, convite, ficha, treino) têm teste de ponta a ponta em `e2e/` (Playwright + Supabase local). Mudou um deles, atualize o teste.
- Meta do ECC: 80% de cobertura. No BoraTreinar ainda não medimos; todo código novo em `src/lib/` sai com teste.

## 3. Revisão logo depois de escrever
- Leia o próprio diff com o checklist de `.claude/rules/revisao.md`.
- Bloqueia: CRÍTICO (segurança, perda de dado). Corrija antes do PR: ALTO (bug). Se der: MÉDIO. Opcional: BAIXO.

## 4. Commit e PR
- Uma entrega por PR, descrição em português, mensagem de commit dizendo o porquê.
- Sem segredo, sem `console.log` de depuração, sem página de prévia.

## 5. Antes de pedir revisão
- CI verde (fluxo "App Android (APK)" e Vercel), sem conflito com a `main`.
