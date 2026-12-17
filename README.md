# Revisões em Radiologia

Questões no estilo da prova do CBR, com imagens radiológicas reais, para residentes. Cinco áreas, cada uma com um livro-texto base:

| Área | Livro-base |
|---|---|
| Neuro | Osborn, *Encéfalo* |
| Tórax | Webb & Higgins, *Thoracic Imaging* |
| Abdome | Gore & Levine, *Textbook of Gastrointestinal Radiology* |
| MSK | Helms, *Fundamentals of Skeletal Radiology* |
| US | Rumack, *Tratado de Ultrassonografia Diagnóstica* |

Cada questão traz explicação, referência ao livro e um bloco de **atualização da literatura** (classificações e artigos recentes).

> Material de estudo entre colegas, sem fins comerciais. As questões são textos próprios e não substituem os livros.

## Como funciona

- `index.html` é o app inteiro (site estático, GitHub Pages).
- `data/questoes.json` é o banco de questões. Imagens em `img/`.
- Login por e-mail (link ou código, sem senha) pelo Supabase, o mesmo projeto do Neurorradio.
- Cada residente vê o próprio desempenho; o preceptor vê a aba **Residentes** com todos.

## Configuração (uma vez)

1. **Supabase → SQL Editor**: rode `supabase/schema.sql`. Depois rode a última linha do arquivo com o seu e-mail, para liberar a aba Residentes para você.
2. **Supabase → Authentication → URL Configuration**: em *Redirect URLs*, adicione o endereço deste site no GitHub Pages (por exemplo `https://SEU-USUARIO.github.io/revisoes-radiologia/`).
3. **GitHub → Settings → Pages**: *Deploy from a branch*, branch `main`, pasta `/ (root)`.

## Imagens

As imagens vêm do Wikimedia Commons, com licença livre (CC BY-SA na maioria). O autor, a licença e o link para a página original aparecem embaixo de cada imagem. Muitas são do radiologista Hellerhoff.
