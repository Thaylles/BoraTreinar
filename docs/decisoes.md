# Decisões

Uma linha por decisão: data, o que foi decidido e por quê. Mantido pelo `time-escritorio`.

- 2026-12-23 · A retrospectiva do ano abre em 28/12 e o aviso fica na tela de início até 31/01. Fica para todos os alunos e Personais.
- 2026-12-23 · "Tempo no aparelho" da retrospectiva é estimado (duração do treino dividida pelas séries), porque as séries não guardam horário.
- 2026-12-24 · O ranking da retrospectiva só aparece com 5 ou mais alunos treinando no ano e para quem passou de 25% da galera.
- 2026-12-24 · Criados os 5 times de IA (Construção, Design, Pesquisa, Conteúdo e Escritório) como agentes do projeto.
- 2026-12-24 · Regra: toda alteração visual mostra antes e depois e só é feita com aprovação do dono do projeto.
- 2026-12-24 · Metodologias adotadas: ECC para código (no lugar do Superpowers, para não misturar sistemas) e UI UX Pro Max para design, com a marca atual mantida.
- 2026-12-26 · Calorias no fim do treino: estimativa do gasto ativo (MET × peso × tempo; esteira pela equação do ACSM), mostrada como "≈" e "estimativa", só para o próprio aluno e sem gravar (com as calorias daria para descobrir o peso). Comparação de esforço (minutos de caminhada), não de comida.
- 2026-12-26 · Roleta compacta: 3 números visíveis com 44 px (site) / 48 dp (app) de toque, e só a roleta do exercício atual abre sozinha.
- 2026-12-27 · Proposta 2 aprovada com as 4 recomendações: calorias gravadas pelo banco (tabela à parte, leitura pela regra do peso); Health Connect como ActiveCaloriesBurned; treinos antigos preenchidos; slide da retrospectiva só com 5+ treinos com estimativa; importados sem calorias. O cálculo nunca impede o treino de ser salvo.
- 2026-12-27 · Ninguém paga o BoraTreinar, nem o Personal: sem página de preços. O financeiro do app é só o aluno pagando o Personal.
- 2026-12-27 · Imagem do link no WhatsApp e nas redes: opção 2, verde "Bora treinar?". Textos dos e-mails de boas-vindas aprovados (Personal ao confirmar, Personal sem aluno após 2 dias, aluno ao entrar).
- 2026-12-27 · Retrospectiva: story de calorias do ano (total com "(estimativa)", só com 5+ treinos com estimativa), comparado com cargas de celular, não com comida. Em tela baixa o story encolhe por igual (site, app e imagem de compartilhar).
- 2026-12-27 · Sem "Premium": saíram o selo e o aviso "Teste grátis por tempo limitado" da marca do Personal (início e perfil, site e app). O envio do logo continua igual e é de todos os Personais.
- 2026-12-27 · Visual dos e-mails de boas-vindas aprovado. Cada conta recebe cada e-mail uma vez só (tabela `onboarding_emails`, lida e gravada só pelo servidor) e só contas criadas a partir de 27/12/2026. Falha no envio nunca impede cadastro nem entrada.
- 2026-12-27 · Calorias também no histórico, no detalhe do treino, no resumo do mês e na Evolução (site e app), sempre com "≈" e "estimativa". O Personal só vê se o aluno liberou o peso. Imagem e texto de compartilhar o mês ficam sem calorias. Só compara períodos em que todos os treinos têm estimativa.
- 2026-12-27 · Página inicial: "O BoraTreinar é de graça para o aluno e para o Personal" no lugar de "Quem assina é o Personal".
- 2026-12-27 · Fontes do site guardadas no projeto (`src/fonts/`, os mesmos arquivos do Google Fonts): uma resposta estranha do Google derrubou um build. O visual não muda.
- 2026-12-27 · Relógio: "Treino salvo!" mostra "≈ 240 kcal (estimativa)" quando há pesagem recente; sem ela, fica só o número de séries.
- 2026-12-27 · Health Connect: os treinos vão com as calorias (ActiveCaloriesBurned). Se outro app cobre metade ou mais do horário, vale o registro dele e a nossa estimativa sai. Sem permissão para ler os outros apps, não grava calorias.
- 2026-12-27 · Site no Next.js 16.5.3. O 15 tinha um defeito que deixava botões presos em "Gerando…"/"Salvando…" nas áreas com tela de carregando (`loading.tsx`), embora o servidor já tivesse salvado, e falhas de segurança conhecidas. Os testes e2e não recarregam mais a página para contornar: se a trava voltar, eles acusam. O `eslint-config-next` fica na 15.5.27 porque o 16 traz regras novas que pedem uma revisão à parte.
