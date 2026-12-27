# Sistema de design do BoraTreinar (MASTER)

Fonte da verdade visual do site e do app. Gerado com a metodologia **UI UX Pro Max** (busca `"fitness gym workout tracker personal trainer" --design-system`) e ajustado à marca que já existe. Regras de uma página específica ficam em `pages/<pagina>.md` e mandam sobre este arquivo naquela página.

> A ferramenta sugeriu laranja e a fonte Barlow (padrão genérico de academia). **Mantemos a marca**: as cores da bandeira e Baloo 2 + Inter. Do resultado aproveitamos o padrão de página, o estilo, os efeitos, o que evitar e o checklist.

## Produto
- **Tipo:** app de treino e de gestão de Personal (fitness, consumo + ferramenta de trabalho).
- **Públicos:** Personal (grátis, usa no trabalho, quer ganhar tempo) e Aluno (grátis, usa na academia, celular na mão, entre uma série e outra).
- **Contexto:** celular primeiro, uso rápido, às vezes com a mão suada e sem internet.

## Padrão de página (landing e páginas de venda)
**Feature-Rich Showcase:** proposta de valor no topo → 4 a 6 benefícios, uma mensagem por card → casos de uso (Personal e Aluno) → prova (vídeos do app) → chamada para ação. A chamada aparece no topo, depois dos benefícios e no fim.

## Estilo
**Vibrant & Block-based:** blocos de cor fortes, formas geométricas, alto contraste, energia, **gamificação à vista** (recordes, conquistas, sequência, retrospectiva). Claro e escuro.

## Cores (tokens em `src/app/globals.css`)
| Papel | Token | Hex |
|---|---|---|
| Primária (ação, sucesso, "série feita") | `bandeira-500` | `#009C3B` |
| Primária escura (hover) | `bandeira-600` / `bandeira-700` | `#008633` / `#006B29` |
| Destaque (recorde, timer, CTA do aluno) | `ipe-500` | `#FFC72C` (texto em cima: `anil-900`) |
| Texto forte, títulos | `anil-700` | `#002776` |
| Alerta, "não feita" | `pitanga-500` | `#FF5A36` |
| Fundo claro | `background` | `#FFF8E7` (areia) |
| Fundo escuro | `background` (dark) | `#0B1424` |
| Superfície (card) | `surface` | `#FFFFFF` / `#13203A` |
| Texto | `foreground` | `#10213F` / `#F4F1E8` |
| Texto secundário | `muted` | `#5B6577` / `#A5ADBD` |
| Borda | `border` | `#EADFC4` / `#22324F` |

Use sempre os tokens (`bg-bandeira-500`, `text-muted`…), nunca hex solto no componente. No app (NativeWind) valem os mesmos nomes.

## Tipografia
- **Títulos:** Baloo 2 (`font-display`), 700 a 800. Arredondada, "papo de academia".
- **Texto:** Inter, 16 px de base, entrelinha 1,5. Nada de texto de corpo abaixo de 12 px.
- Números grandes (cargas, recordes): Baloo 2 com `tabular-nums`.

## Efeitos
- Seções com respiro (48 px ou mais entre elas), tipografia grande (32 px ou mais nos títulos de seção).
- Hover com troca de cor, transições de 150 a 300 ms. Entradas animadas leves e com sentido.
- Padrão calçadão (`bg-calcadao`) com moderação.

## Evitar
- Visual estático e sem gamificação.
- "Cara de IA": gradiente roxo, card dentro de card, texto de enchimento.
- **Emoji como ícone estrutural** (navegação, botões, cards de recurso): use lucide (`lucide-react` / `lucide-react-native`). Emoji pode temperar texto e ilustrar momentos de festa (conquistas, retrospectiva).

## Checklist antes de entregar (UI UX Pro Max)
- [ ] Nenhum emoji como ícone estrutural (ícones em SVG/lucide)
- [ ] `cursor-pointer` em tudo que é clicável (site)
- [ ] Hover e toque com resposta visual (150 a 300 ms no hover; 80 a 150 ms no toque do app)
- [ ] Contraste de texto ≥ 4,5:1 no claro **e** no escuro; ícones com significado ≥ 3:1
- [ ] Foco visível no teclado; ordem de leitura igual à visual
- [ ] `prefers-reduced-motion` (site) e "reduzir movimento" (app) respeitados
- [ ] Textos, selos e chips quebram linha sem cortar
- [ ] Responsivo em 375, 768, 1024 e 1440 px; sem rolagem horizontal
- [ ] Imagens com tamanho reservado (sem pulo de layout), `lazy` abaixo da dobra
- [ ] Alvos de toque ≥ 44 px (iPhone) / 48 dp (Android), com 8 px entre eles
- [ ] App: área segura (notch e barra de gestos) respeitada
