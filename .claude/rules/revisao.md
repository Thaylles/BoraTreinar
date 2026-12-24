# Checklist de revisão (ECC, adaptado)

Use depois de escrever código e antes de todo commit.

## Segurança primeiro (pare e revise com cuidado quando mexer em)
Login e permissões, dados de aluno, pagamento/Pix, consultas ao banco, upload de arquivo, chamadas a serviços de fora.
- Nenhuma chave, senha ou token no código (chaves ficam na Vercel).
- Toda tabela nova com RLS; função `security definer` com `set search_path = ''` e `revoke` de `public, anon`.
- Entrada do usuário validada no servidor (server actions e rotas `api/`). Nada de SQL montado com texto.
- Um aluno nunca vê dado de outro; o Personal só vê os alunos ligados a ele.

## Qualidade
- Nomes claros; funções curtas e com um propósito (até ~50 linhas como referência).
- Arquivo coeso (até ~800 linhas; acima disso, explique ou divida).
- Sem aninhamento profundo (mais de 4 níveis): use retorno antecipado.
- Erros tratados de forma explícita, com mensagem amigável em português para o usuário.
- Correção na função compartilhada, não remendo repetido em cada lugar que a chama.

## Desempenho
- Consultas sem N+1 (use `join`/`in`), com limite e paginação quando a lista pode crescer.
- Imagens com tamanho definido; nada pesado no carregamento inicial da página.

## Feito nos dois
- Site (`src/`) e app (`mobile/`) mudaram juntos? Tipos dos dois passam?

## Severidade
| Nível | Significa | Ação |
|---|---|---|
| CRÍTICO | Falha de segurança ou perda de dado | Bloqueia o PR |
| ALTO | Bug ou problema sério | Corrigir antes do merge |
| MÉDIO | Manutenção difícil | Corrigir se der |
| BAIXO | Estilo | Opcional |
