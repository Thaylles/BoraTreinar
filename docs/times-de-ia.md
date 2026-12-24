# Times de IA do BoraTreinar

Cinco agentes do Claude Code, um por área. Os arquivos ficam em `.claude/agents/` e valem em qualquer sessão do Claude Code aberta neste repositório (no computador ou na nuvem).

| Time | Agente | Para quê |
|---|---|---|
| 1 · Construção | `time-construcao` | Planejar, programar, revisar e testar (site, app e banco) |
| 2 · Design | `time-design` | Telas, direção de arte, animações, acessibilidade e diagramas |
| 3 · Pesquisa | `time-pesquisa` | Ler a web, mapear o código, concorrentes e tendências (só lê, não altera) |
| 4 · Conteúdo | `time-conteudo` | Textos do site e do app, copy, SEO, vídeos, slides e documentos |
| 5 · Escritório | `time-escritorio` | Regras (`CLAUDE.md`), decisões (`docs/decisoes.md`) e economia de tokens |

## Como chamar

Peça no chat, citando o time:

- "Usa o **time-design** para deixar a tela de início do aluno mais clara."
- "**time-pesquisa**: como os apps de Personal cobram? Compare 3 e recomende."
- "**time-conteudo**, escreve os textos da página inicial para o Personal."
- "**time-construcao**, faz o item 2 da lista de melhorias."
- "**time-escritorio**, anota: a partir de agora todo PR leva print do antes e depois."

Também dá para escrever `@time-design` no Claude Code para chamar direto. O comando `/agents` lista os cinco.

## Ferramentas de cada time (opcionais)

Os agentes funcionam sem instalar nada: as metodologias **ECC** (código) e **UI UX Pro Max** (design) já estão escritas no projeto, em `.claude/rules/` e `design-system/boratreinar/`. Se quiser turbinar, instale **uma por time**, só a que for usar, sempre pelo link oficial. Não instale vários sistemas de trabalho juntos (Superpowers, gstack, BMAD, GSD e ECC): as instruções deles brigam.

| Time | Comece por | Comando (dentro do Claude Code) |
|---|---|---|
| Construção | ECC (método já aplicado em `.claude/rules/`) | `/plugin marketplace add https://github.com/affaan-m/ECC` e `/plugin install ecc@ecc` |
| Design | UI UX Pro Max (método já aplicado em `design-system/`) | `/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill` e `/plugin install ui-ux-pro-max@ui-ux-pro-max-skill` |
| Pesquisa | Firecrawl | `npx -y firecrawl-cli@latest init --all --browser` (no terminal) |
| Conteúdo | Skills da Anthropic | `/plugin marketplace add anthropics/skills` e `/plugin install document-skills@anthropic-agent-skills` |
| Escritório | Caveman | `/plugin marketplace add JuliusBrussee/caveman` e `/plugin install caveman@caveman` |

Cuidado: plugin e skill de comunidade rodam com acesso ao seu computador e às suas contas. Leia o README antes de instalar.
