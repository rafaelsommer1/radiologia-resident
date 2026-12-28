#!/usr/bin/env python3
"""Última etapa da geração do site. Roda no fim do build.py e também sozinho: python3 scripts/finaliza.py

- data/indice.json: índice leve das questões de múltipla escolha, para sortear o simulado e as
  questões aleatórias sem baixar todos os capítulos.
  {provas: {código: {nome, modelo}}, caps: {"abd.56": {q: [final do id, ...], img: [posições com imagem]}}}
- Versão (?v=) do app.js e do css no index.html.
"""
import glob, hashlib, json, os, re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def indice():
    provas = json.load(open(os.path.join(RAIZ, 'data', 'fonte', 'cbr', 'provas.json'), encoding='utf-8'))
    out = {'provas': {k: {'nome': p['nome'], 'modelo': p['modelo']} for k, p in provas.items()}, 'caps': {}}
    total = 0
    for f in sorted(glob.glob(os.path.join(RAIZ, 'data', 'caps', '*.json'))):
        with open(f, encoding='utf-8') as fh:
            c = json.load(fh)
        prefixo = f"{c['area']}.{c['n']}."
        qs = [q for q in c['questoes'] if q.get('opcoes')]  # casos abertos não entram: não têm alternativas
        if not qs:
            continue
        assert all(q['id'].startswith(prefixo) for q in qs), f
        out['caps'][prefixo[:-1]] = {'q': [q['id'][len(prefixo):] for q in qs], 'img': [i for i, q in enumerate(qs) if q.get('img')]}
        total += len(qs)
    with open(os.path.join(RAIZ, 'data', 'indice.json'), 'w', encoding='utf-8') as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
    print('índice:', total, 'questões')


def versao():
    # Cache-busting: o GitHub Pages guarda app.js por 10 min; sem isso o navegador
    # pode juntar app.js antigo com dados novos (ex.: linhas @img aparecendo como texto).
    def h(*p):
        with open(os.path.join(RAIZ, *p), 'rb') as fh:
            return hashlib.md5(fh.read()).hexdigest()[:8]
    idx = os.path.join(RAIZ, 'index.html')
    with open(idx, encoding='utf-8') as fh:
        s = fh.read()
    s2 = re.sub(r'<script src="app\.js(\?v=\w+)?"></script>', f'<script src="app.js?v={h("app.js")}"></script>', s)
    s2 = re.sub(r'href="css/app\.css(\?v=\w+)?"', f'href="css/app.css?v={h("css", "app.css")}"', s2)
    if s2 != s:
        with open(idx, 'w', encoding='utf-8') as fh:
            fh.write(s2)
    print('app.js versão', h('app.js'))


if __name__ == '__main__':
    indice()
    versao()
