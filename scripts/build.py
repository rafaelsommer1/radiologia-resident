#!/usr/bin/env python3
"""Gera data/areas.json e data/caps/<area>-<n>.json.

Uso: python3 scripts/build.py [caminho do repositório neurorradio]

Fontes:
- Neuro: plano e sessões do Neurorradio (Osborn), agrupados por capítulo.
- Questões com imagem: data/fonte/questoes_img.json (mapa em livros.py).
- Conteúdo escrito à mão: data/fonte/caps/<area>-<n>.json
  {visao, novidades, referencias, figuras, links, questoes, flash}
"""
import json, os, sys, glob, random
sys.path.insert(0, os.path.dirname(__file__))
from livros import RUMACK, HELMS, GORE, WEBB, FISICA, MAPA_Q

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NEURO = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, '..', 'rafaelsommer1', 'neurorradio')
OUT = os.path.join(RAIZ, 'data', 'caps')
os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(OUT, '*.json')):
    os.remove(f)

def ler(p):
    with open(p, encoding='utf-8') as f:
        return json.load(f)

caps = {}  # (area, n) -> conteúdo

def cap(area, n):
    return caps.setdefault((area, n), {'secoes': [], 'novidades': [], 'referencias': [], 'figuras': [], 'links': [], 'questoes': [], 'flash': [], 'roteiro': []})

# ---------- Neuro (Osborn) a partir do Neurorradio ----------
plano = ler(os.path.join(NEURO, 'data', 'plano.json'))
neuro_partes = {}
for c in plano['capitulos']:
    neuro_partes.setdefault(c['parte'], []).append((c['n'], c['titulo'], c.get('pagina')))
neuro_partes.setdefault('C', []).append((101, 'Neuroanatomia e técnicas de imagem', None))
neuro_partes['C'].append((102, 'Coluna vertebral e medula (questões do CBR)', None))
neuro_partes['C'].append((103, 'Cabeça e pescoço (questões do CBR)', None))
NOMES_PARTE = {'C': 'Complementar (fora do Osborn)', 'I': 'Trauma', 'II': 'Hemorragias não traumáticas e lesões vasculares', 'III': 'Infecção, inflamação e doenças desmielinizantes',
               'IV': 'Neoplasias, cistos e lesões pseudotumorais', 'V': 'Distúrbios tóxicos, metabólicos, degenerativos e do LCS',
               'VI': 'Malformações congênitas do crânio e do encéfalo'}
sess = {}
for f in glob.glob(os.path.join(NEURO, 'data', 'sessoes', '*.json')):
    s = ler(f)
    sess[s['data']] = s
# Correções de texto feitas aqui sobre as sessões do Neurorradio (data -> trocas [campo, antes, depois], referências a somar).
for data, t in ler(os.path.join(RAIZ, 'data', 'fonte', 'neuro_textos.json')).items():
    s = sess[data]
    for campo, antes, depois in t['trocas']:
        assert s[campo].count(antes) == 1, (data, campo, antes)
        s[campo] = s[campo].replace(antes, depois)
    if t.get('referencias'):
        s['referencias'] = '\n'.join([s.get('referencias') or ''] + t['referencias']).strip()
for d in plano['dias']:
    s = sess.get(d['data'])
    if not s or d['tipo'] not in ('leitura', 'anatomia'):
        continue
    for n in d.get('caps') or []:
        c = cap('neuro', n)
        c['roteiro'].append({'data': d['data'], 'titulo': d['titulo'], 'paginas': d.get('paginas', '')})
        if s.get('resumo'):
            c['secoes'].append({'titulo': d['titulo'] + (' · ' + d['paginas'] if d.get('paginas') else ''), 'md': s['resumo']})
        if s.get('atualizacoes'):
            c['novidades'].append(s['atualizacoes'])
        if s.get('referencias'):
            c['referencias'].append(s['referencias'])
        c['figuras'] += s.get('figuras') or []
        c['links'] += s.get('links') or []
# Alternativas revistas das questões do Neurorradio (id -> opcoes, correta, enunciado, explicacao).
# Só valem enquanto o enunciado de origem for o mesmo da revisão ('base').
ajustes = ler(os.path.join(RAIZ, 'data', 'fonte', 'neuro_ajustes.json'))
for s in sess.values():
    for q in s.get('questoes') or []:
        n = q.get('cap')
        if not n:
            continue
        x = {k: v for k, v in q.items() if k not in ('data', 'cap')}
        aj = ajustes.get(q['id'])
        if aj and aj['base'] == q['enunciado']:
            x.update({k: v for k, v in aj.items() if k != 'base'})
        x['id'] = f"neuro.{n}.{q['id']}"
        (cap('neuro', n)['flash'] if q.get('tipo') == 'flash' else cap('neuro', n)['questoes']).append(x)

# ---------- questões com imagem ----------
qimg = ler(os.path.join(RAIZ, 'data', 'fonte', 'questoes_img.json'))
for q in qimg:
    area, n = MAPA_Q[q['id']]
    x = {k: v for k, v in q.items() if k not in ('area', 'estilo')}
    x['id'] = f"{area}.{n}.{q['id']}"
    x['tipo'] = 'mc'
    cap(area, n)['questoes'].insert(0, x)

# ---------- conteúdo escrito à mão ----------
for f in glob.glob(os.path.join(RAIZ, 'data', 'fonte', 'caps', '*.json')):
    area, n = os.path.basename(f)[:-5].rsplit('-', 1)
    n = int(n)
    m = ler(f)
    c = cap(area, n)
    if m.get('visao'):
        c['secoes'].insert(0, {'titulo': 'Visão geral do capítulo', 'md': m['visao']})
    for k in ('secoes', 'figuras', 'links'):
        c[k] += m.get(k) or []
    for k in ('novidades', 'referencias'):
        if m.get(k):
            c[k].append(m[k])
    for k in ('questoes', 'flash'):
        for i, q in enumerate(m.get(k) or []):
            q = dict(q)
            q['id'] = f"{area}.{n}.{q.get('id') or k[0] + str(i + 1)}"
            q.setdefault('tipo', 'flash' if k == 'flash' else 'mc')
            if q.get('opcoes') and q.get('embaralhar', True):
                # alternativas escritas com a certa em primeiro: embaralha de forma fixa pelo id
                rnd = random.Random(q['id'])
                ordem = list(range(len(q['opcoes'])))
                rnd.shuffle(ordem)
                q['correta'] = ordem.index(q['correta'])
                q['opcoes'] = [q['opcoes'][i] for i in ordem]
            c[k].append(q)

# ---------- questões oficiais das provas do CBR (texto integral, com crédito) ----------
_cbr_provas = ler(os.path.join(RAIZ, 'data', 'fonte', 'cbr', 'provas.json'))
for q in ler(os.path.join(RAIZ, 'data', 'fonte', 'cbr', 'questoes.json')):
    if q['g'] == 'anulada':
        continue
    pr = _cbr_provas[q['p']]
    letra = q['g']
    origem = f"{pr['nome']}, questão {q['n']}"
    x = {'id': f"{q['a']}.{q['cap']}.cbr-{q['p']}-{q['n']}", 'tipo': 'mc', 'cbr': {'p': q['p'], 'n': q['n'], 'url': pr['url']},
         'tema': origem,
         'enunciado': q['enunciado'], 'opcoes': q['opcoes'], 'correta': 'ABCDE'.index(letra),
         'explicacao': f"Gabarito oficial do CBR: **letra {letra}**." + (f" ({pr['obs']})" if pr.get('obs') else '') + f" Tema: {q['tema']}.",
         'ref': f"Fonte: Colégio Brasileiro de Radiologia e Diagnóstico por Imagem (CBR), {origem}. Reproduzida para fins acadêmicos."}
    if q.get('img'):
        x['img'] = {'src': q['img'], 'fonte': pr['url'], 'credito': 'CBR · ' + origem, 'licenca': 'reprodução para fins acadêmicos', 'alt': 'Imagens do caso: ' + origem}
    cap(q['a'], q['cap'])['questoes'].append(x)

# questões com imagem primeiro
for c in caps.values():
    c['questoes'].sort(key=lambda q: 0 if q.get('img') else 1)

# ---------- índice ----------
def area_de(id_, nome, livro, edicao, nota, partes):
    out = {'id': id_, 'nome': nome, 'livro': livro, 'edicao': edicao, 'nota': nota, 'partes': []}
    for pid, pnome, lst in partes:
        p = {'id': pid, 'nome': pnome, 'caps': []}
        for item in lst:
            n, titulo = item[0], item[1]
            c = caps.get((id_, n))
            e = {'n': n, 'titulo': titulo}
            if len(item) > 2 and item[2]:
                e['pagina'] = item[2]
            if c:
                e['nq'] = len(c['questoes']); e['nf'] = len(c['flash'])
                e['ni'] = sum(1 for q in c['questoes'] if q.get('img'))
                e['ncbr'] = sum(1 for q in c['questoes'] if q.get('cbr'))
                e['resumo'] = bool(c['secoes'])
                if c['roteiro']:
                    e['de'] = min(r['data'] for r in c['roteiro']); e['ate'] = max(r['data'] for r in c['roteiro'])
                doc = {'area': id_, 'n': n, 'titulo': titulo, **c}
                doc['novidades'] = '\n\n'.join(c['novidades'])
                refs = []
                for bloco in c['referencias']:
                    for l in bloco.split('\n'):
                        if l.strip() and l not in refs:
                            refs.append(l)
                doc['referencias'] = '\n'.join(refs)
                with open(os.path.join(OUT, f'{id_}-{n}.json'), 'w', encoding='utf-8') as f:
                    json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
            p['caps'].append(e)
        out['partes'].append(p)
    return out

neuro_lista = [(p, NOMES_PARTE.get(p, 'Parte ' + p), neuro_partes[p]) for p in sorted(neuro_partes, key=lambda r: ['C','I','II','III','IV','V','VI','VII','VIII'].index(r))]
areas = [
    area_de('neuro', 'Neuro', 'Osborn — Encéfalo', '', 'Conteúdo do Neurorradio, organizado por capítulo. As datas são as do cronograma original.', neuro_lista),
    area_de('torax', 'Tórax', WEBB['livro'], WEBB['edicao'], WEBB['nota'], WEBB['partes']),
    area_de('abd', 'Abdome', GORE['livro'], GORE['edicao'], GORE['nota'], GORE['partes']),
    area_de('msk', 'MSK', HELMS['livro'], HELMS['edicao'], HELMS['nota'], HELMS['partes']),
    area_de('us', 'US', RUMACK['livro'], RUMACK['edicao'], RUMACK['nota'], RUMACK['partes']),
    area_de('fisica', 'Física', FISICA['livro'], FISICA['edicao'], FISICA['nota'], FISICA['partes']),
]
with open(os.path.join(RAIZ, 'data', 'areas.json'), 'w', encoding='utf-8') as f:
    json.dump(areas, f, ensure_ascii=False, separators=(',', ':'))
for a in areas:
    cs = [c for p in a['partes'] for c in p['caps']]
    print(a['id'], len(cs), 'capítulos,', sum(1 for c in cs if 'nq' in c), 'com conteúdo,', sum(c.get('nq', 0) for c in cs), 'questões,', sum(c.get('nf', 0) for c in cs), 'flashcards')

# índice das questões (simulado e questões aleatórias) e versão do app.js e do css
import finaliza
finaliza.indice()
finaliza.versao()
