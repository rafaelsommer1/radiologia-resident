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
- Imagens em `img/`.
- Login por e-mail (link ou código, sem senha) pelo Supabase, o mesmo projeto do Neurorradio.
- Cada residente vê o próprio desempenho; o preceptor vê a aba **Residentes** com todos: capítulos concluídos e acerto por área.

## Configuração (uma vez)

1. **Supabase → SQL Editor**: rode `supabase/schema.sql`. Depois rode a última linha do arquivo com o seu e-mail, para liberar a aba Residentes para você.
2. **Supabase → Authentication → URL Configuration**: em *Redirect URLs*, adicione o endereço deste site no GitHub Pages (por exemplo `https://rafaelsommer1.github.io/radiologia-resident/`).
3. **GitHub → Settings → Pages**: *Deploy from a branch*, branch `main`, pasta `/ (root)`.

## Imagens

As imagens vêm do Wikimedia Commons, com licença livre (CC BY ou CC BY-SA, conferida no Commons). O autor, a licença e o link para a página original aparecem embaixo de cada imagem. Muitas são do radiologista Hellerhoff.

Os gráficos, esquemas e simulações da área de Física são próprios.

Ícones das áreas: [Healthicons](https://healthicons.org) (CC0).
