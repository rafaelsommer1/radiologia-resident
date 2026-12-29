# SpacedRad — revisão espaçada para a residência em radiologia

Revisão da residência capítulo por capítulo, em seis áreas, cada uma com um livro-texto base. Cada capítulo tem visão geral, novidades da literatura, questões no estilo da prova do CBR (com imagens reais quando há), flashcards, casos e esquemas. O residente abre qualquer capítulo do cronograma e marca como concluído.

| Área | Livro-base |
|---|---|
| Neuro | Osborn, *Encéfalo* |
| Tórax | Webb & Higgins, *Thoracic Imaging* (4ª ed., 2024) |
| Abdome | Gore & Levine, *Textbook of Gastrointestinal Radiology* |
| MSK | Helms, *Fundamentals of Skeletal Radiology* |
| US | Rumack, *Tratado de Ultrassonografia Diagnóstica* |
| Física | CBR e ABFM, *Bases Físicas e Tecnológicas em Diagnóstico por Imagem* (2022) |

> Material de estudo entre colegas, sem fins comerciais. As questões são textos próprios e não substituem os livros.

## Como funciona

- `index.html` e `app.js` são o app (site estático, GitHub Pages).
- `data/areas.json` é o cronograma: livros, partes e capítulos.
- `data/caps/<área>-<capítulo>.json` é o conteúdo de cada capítulo.
- Esses arquivos são gerados por `python3 scripts/build.py <pasta do neurorradio>`, a partir de:
  - Neuro: plano e sessões do repositório Neurorradio, agrupados por capítulo do Osborn;
  - `data/fonte/questoes_img.json`: questões com imagem (o capítulo de cada uma está em `scripts/livros.py`);
  - `data/fonte/caps/<área>-<capítulo>.json`: conteúdo escrito para os outros livros.
- Índices dos livros em `scripts/livros.py`.
- `scripts/finaliza.py` gera `data/indice.json` (índice leve das questões, usado para sortear) e atualiza a versão do `app.js` e do CSS no `index.html`. O `build.py` já chama; se mudar só o `app.js` ou o CSS, rode-o sozinho.
- CSS: `scripts/estilo-tailwind.css` compilado com Tailwind 4 e DaisyUI 5 em `css/app.css`.

## Simulado e questões aleatórias

- **Simulado CBR**: prova teórica e teórico-prática do título (60 questões, mínimo de 60%), avaliação anual de R1, R2 e R3 (50, 75 e 100 questões, sem voltar) ou uma prova oficial inteira. Formatos conforme as normativas do CBR de 2026; ficam em `MODELOS`, no `app.js`.
- **Questões aleatórias**: o residente escolhe quantidade, áreas e filtros, com gabarito a cada questão ou só no final.
- A prova em andamento fica no aparelho (`localStorage`). Na entrega, as questões respondidas entram no histórico e no FSRS; as em branco contam só na nota.
- Cada resultado é uma linha de `rev_respostas` com `qid` `sim.<início>` e o resumo em `ult`. Não precisa de tabela nova.
- Imagens em `img/`.
- Login por e-mail (link ou código, sem senha) pelo Supabase, o mesmo projeto do Neurorradio.
- Cada residente vê o próprio desempenho; o preceptor vê a aba **Residentes** com todos: capítulos concluídos e acerto por área.

## Questões sinalizadas

- Depois de responder, o residente pode marcar a questão como "estranha / possivelmente errada", com motivo e comentário. As questões oficiais do CBR ficam fora.
- Cada sinalização é uma linha de `rev_respostas` com `qid` `sin.<id da questão>` e os dados em `ult`. O preceptor vê a lista na aba **Residentes**.
- O resultado da revisão fica em `data/sinalizacoes.json`: `{"<id>": {"em": "<data e hora ISO>", "r": "corrigida" | "mantida" | "duvida", "nota": "..."}}`. O residente vê o resultado na própria questão e em **Desempenho**.
- A função `rev_sinalizadas` (bloco 5 do `supabase/schema.sql`) lista as sinalizações sem identificar o residente, só para quem tem a chave de leitura.

## Configuração (uma vez)

1. **Supabase → SQL Editor**: rode `supabase/schema.sql`. Depois rode a última linha do arquivo com o seu e-mail, para liberar a aba Residentes para você.
2. **Supabase → Authentication → URL Configuration**: em *Redirect URLs*, adicione o endereço deste site no GitHub Pages (por exemplo `https://rafaelsommer1.github.io/radiologia-resident/`).
3. **GitHub → Settings → Pages**: *Deploy from a branch*, branch `main`, pasta `/ (root)`.

## Imagens

As imagens vêm do Wikimedia Commons, com licença livre (CC BY ou CC BY-SA, conferida no Commons). O autor, a licença e o link para a página original aparecem embaixo de cada imagem. Muitas são do radiologista Hellerhoff.

Os gráficos, esquemas e simulações da área de Física são próprios.

Ícones das áreas: [Healthicons](https://healthicons.org) (CC0).
