# Testes de ponta a ponta (e2e)

Simulam uma pessoa usando o site, no navegador:

| Arquivo | O que testa |
|---|---|
| `inicio.spec.ts` | Página inicial (os dois caminhos levam ao cadastro certo), área protegida manda para "Entrar", senha errada mostra aviso, imagem de prévia do link, robots e sitemap |
| `jornada.spec.ts` | Personal cria a conta → gera convite → aluno entra pelo link → Personal monta a ficha → aluno registra o peso, treina e finaliza → o treino aparece no histórico do aluno (com as calorias) e para o Personal (sem calorias, porque o peso não foi liberado) |
| `agenda.spec.ts` | Personal marca uma aula → aluno vê e pede troca de horário → Personal aceita → aluno vê o novo horário |

**Sempre contra um banco local e descartável.** O `playwright.config.ts` se recusa a rodar se o site não apontar para `http://127.0.0.1:54321`. Nunca rode contra o Supabase de produção.

## No GitHub

Rodam sozinhos em todo PR que mexe no site, no banco ou nos testes (fluxo "Testes de ponta a ponta"). Se falhar, o relatório com prints fica nos artefatos da execução.

## No computador

Precisa de Docker ligado.

```bash
npx supabase start -x realtime,storage-api,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta
eval "$(npx supabase status -o env | sed 's/^/export /')"
export NEXT_PUBLIC_SUPABASE_URL=$API_URL NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON_KEY SUPABASE_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY
npx playwright install chromium   # só na primeira vez
npm run test:e2e
npx supabase stop                 # quando terminar
```

As chaves acima são as de demonstração do Supabase local (iguais em toda instalação), não as de produção.

Cada execução cria contas novas com e-mail `@e2e.boratreinar.test`, então dá para rodar várias vezes seguidas.
