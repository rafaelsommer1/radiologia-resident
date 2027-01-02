{
const CFG=window.NEURO_CONFIG||{};
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function hoje(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDias(iso,n){const [y,m,d]=iso.split('-').map(Number);const x=new Date(y,m-1,d+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function fmtData(iso){if(!iso)return '—';const [,m,d]=iso.slice(0,10).split('-');return d+'/'+m}
function md(t){
 const L=esc(t||'').split('\n');let h='',inl=false;
 const il=s=>s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\*(.+?)\*/g,'<i>$1</i>');
 let tb=null;const fechaT=()=>{if(tb){h+='<div class="scroll"><table>'+tb.map((r,i)=>'<tr>'+r.map(c=>i?'<td>'+il(c)+'</td>':'<th>'+il(c)+'</th>').join('')+'</tr>').join('')+'</table></div>';tb=null}};
 for(const l of L){
  if(/^\s*\|.*\|\s*$/.test(l)){if(inl){h+='</ul>';inl=false}if(/^\s*\|[\s:|-]+\|\s*$/.test(l))continue;(tb||(tb=[])).push(l.trim().slice(1,-1).split('|').map(c=>c.trim()));continue}
  fechaT();
  if(/^@img\s/.test(l)){if(inl){h+='</ul>';inl=false}h+=figImg(l.slice(5));continue}
  if(/^\s*[-•]\s+/.test(l)){if(!inl){h+='<ul>';inl=true}h+='<li>'+il(l.replace(/^\s*[-•]\s+/,''))+'</li>';continue}
  if(inl){h+='</ul>';inl=false}
  if(/^#{1,6}\s/.test(l))h+='<h4>'+il(l.replace(/^#+\s/,''))+'</h4>';
  else if(/^&gt;\s?/.test(l))h+='<div class="box">'+il(l.replace(/^&gt;\s?/,''))+'</div>';
  else if(l.trim())h+='<p>'+il(l)+'</p>';
 }
 if(inl)h+='</ul>';fechaT();return h;
}
function figImg(t){ // @img arquivo.jpg | legenda | autor | licença | Nome do arquivo no Commons
 const [arq,leg,aut,lic,com]=t.split('|').map(x=>(x||'').trim());
 if(!/^[\w.-]+$/.test(arq))return '';
 const f=com?'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(com.replace(/&amp;/g,'&').replace(/ /g,'_')):'';
 const il=s=>s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
 return `<figure class="rimg"><div class="img"><img src="img/${arq}" alt="${leg}" data-zoomsrc="1" loading="lazy"></div><figcaption>${il(leg)}<span class="cred">${aut}${lic?' · '+lic:''}${f?` · <a href="${f}" target="_blank" rel="noopener">fonte</a>`:''}</span></figcaption></figure>`;
}
function svgSeguro(src){
 try{const doc=new DOMParser().parseFromString(src,'image/svg+xml');const s=doc.documentElement;if(!s||s.nodeName!=='svg')return '';
  s.querySelectorAll('script,foreignObject,iframe,a,image,use,style').forEach(n=>n.remove());
  [s,...s.querySelectorAll('*')].forEach(n=>{for(const a of [...n.attributes]){if(/^on/i.test(a.name)||/href/i.test(a.name)||/javascript:/i.test(a.value))n.removeAttribute(a.name)}});
  s.removeAttribute('width');s.removeAttribute('height');s.setAttribute('style','width:100%;height:auto;max-height:420px');
  return new XMLSerializer().serializeToString(s)}catch(e){return ''}
}
function abreZoom(src,filtro){const i=$('#zoom img');$('#zoomfig').hidden=true;i.hidden=false;i.src=src;i.style.filter=filtro||'';$('#zoom').hidden=false}
function abreZoomFig(fig){ // esquemas são SVG no próprio HTML: copia o desenho para a tela cheia
 const s=fig.querySelector('svg');if(!s)return;
 const c=s.cloneNode(true),z=$('#zoomfig');c.removeAttribute('style');z.replaceChildren(c);z.hidden=false;$('#zoom img').hidden=true;$('#zoom').hidden=false;
}
function urlSegura(u){try{const x=new URL(u);return x.protocol==='https:'?x.href:''}catch(e){return ''}}
function imgSrc(im){return im&&im.src&&/^img\/[\w.-]+$/.test(im.src)?im.src:''}
function pct(a,e){return a+e?Math.round(100*a/(a+e)):null}
function aviso(m){let el=$('#aviso');if(!el){el=document.createElement('div');el.id='aviso';el.style.cssText='position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:var(--color-error);color:var(--color-error-content);padding:10px 14px;border-radius:10px;font-size:14px;z-index:30;max-width:90vw';document.body.appendChild(el)}el.textContent=m;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,6000)}

// ---------- dados ----------
let AREAS=[],AREA={},CAPI={}; // CAPI['neuro.8'] = {n,titulo,...,area,parte}
const caps={}; // cache de capítulos carregados
let sb=null,usuario=null,uid=null,dono=false,loaded=false,offline=false,authPronto=false,authFalhou=false,dadosOk=false;
let meu={},perfil=null,alunos={},alunoAberto=null;
let rota=lerRota();
let pratica=null; // {chave, tipo:'q'|'f', fila, pos, resp, certas}
let rev=null;
let sinais={},sinTodos=[],sinForm=null,sinVer=null,revisoes={}; // questões sinalizadas
const ckey=(a,n)=>a+'.'+n;
const partesId=id=>{const p=String(id).split('.');return {area:p[0],n:+p[1]}};
// Questões que mudaram de capítulo: o histórico gravado com o id antigo continua valendo.
const MOVIDAS={'abd.204.cbr-r22t-12':'fisica.1.cbr-r22t-12','abd.204.cbr-r22t-13':'fisica.9.cbr-r22t-13','abd.204.cbr-r22t-14':'fisica.4.cbr-r22t-14','abd.204.cbr-r22t-15':'fisica.9.cbr-r22t-15','abd.204.cbr-r22t-16':'fisica.7.cbr-r22t-16','abd.204.cbr-r24t-28':'fisica.1.cbr-r24t-28','abd.204.cbr-r24t-29':'fisica.1.cbr-r24t-29','abd.204.cbr-r24t-30':'fisica.1.cbr-r24t-30','abd.204.cbr-r24t-31':'fisica.9.cbr-r24t-31'};
function porQid(rows){const m={},at={};for(const r of rows){if(ehSim(r.qid)||ehSin(r.qid))continue;const id=MOVIDAS[r.qid]||r.qid;const t=r.atualizado||r.ultima||'';if(m[id]&&at[id]>=t)continue;m[id]=rowParaSRS(r);if(id!==r.qid)m[id].area=partesId(id).area;at[id]=t}return m}
function lerRota(){const h=decodeURIComponent(location.hash.slice(1)).split('/');const v=h[0]||'areas';
 if(v==='area'&&h[1])return {v,area:h[1]};
 if(v==='cap'&&h[1]==='abd'&&h[2]==='204')return {v:'area',area:'fisica'};
 if(v==='cap'&&h[1]&&h[2])return {v,area:h[1],n:+h[2],aba:h[3]||'resumo'};
 return {v:['areas','revisao','simulado','desempenho','painel'].includes(v)?v:'areas'}}
function hashDe(r){return r.v==='area'?'area/'+r.area:r.v==='cap'?`cap/${r.area}/${r.n}/${r.aba||'resumo'}`:r.v}
async function getJSON(p){const r=await fetch(p,{cache:'no-cache'});if(!r.ok)throw new Error(r.status);return r.json()}
async function carregaCap(a,n){const k=ckey(a,n);if(caps[k])return caps[k];const c=await getJSON(`data/caps/${a}-${n}.json`);caps[k]=c;return c}
const capsValidos=o=>Object.fromEntries(Object.entries(o||{}).filter(([k])=>CAPI[k])); // ignora capítulos que saíram do índice
function concluidos(){return capsValidos(perfil&&perfil.capitulos)}
function itemPorId(id){const {area,n}=partesId(id);const c=caps[ckey(area,n)];if(!c)return null;return c.questoes.find(q=>q.id===id)||c.flash.find(q=>q.id===id)||null}

// ---------- estatísticas ----------
function resumoDe(resp){
 const areas={},capsR={};let a=0,e=0,n=0;const dias={};
 for(const [qid,r] of Object.entries(resp)){
  const {area,n:cn}=partesId(qid);
  const x=areas[area]||(areas[area]={n:0,a:0,e:0});x.n++;x.a+=r.acertos||0;x.e+=r.erros||0;
  const y=capsR[ckey(area,cn)]||(capsR[ckey(area,cn)]={n:0,a:0,e:0});y.n++;y.a+=r.acertos||0;y.e+=r.erros||0;
  a+=r.acertos||0;e+=r.erros||0;n++;
  for(const [d,c] of Object.entries(r.hist||{}))dias[d]=(dias[d]||0)+c;
 }
 return {n,a,e,areas,caps:capsR,dias};
}
function devidasTodas(){const h=hoje();return Object.entries(meu).filter(([,r])=>r.proxima&&r.proxima<=h).map(([id,r])=>{const f=estadoF(r);return [id,f?retr(diasEntre(r.ultima,h),f.s):0]}).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
function revisadasHoje(){const h=hoje();return Object.values(meu).filter(r=>r.ult&&r.ult.data===h&&r.ult.rv).length}
function devidas(){const c=cfg();const d=devidasTodas();if(!c.revDia)return d;return d.slice(0,Math.max(0,c.revDia-revisadasHoje()))}
function capsDaArea(a){return (AREA[a]?AREA[a].partes:[]).flatMap(p=>p.caps)}

// ---------- gravar ----------
let fila=Promise.resolve();
// ---------- revisão espaçada: FSRS-5 (o algoritmo do Anki desde a versão 23.10) ----------
// Parâmetros padrão do FSRS-5 (open-spaced-repetition). Estado guardado em ult.f = {s: estabilidade (dias), d: dificuldade 1-10, n: revisões, l: lapsos}.
const W=[0.40255,1.18385,3.173,15.69105,7.1949,0.5345,1.4604,0.0046,1.54575,0.1192,1.01925,1.9395,0.11,0.29605,2.2698,0.2315,2.9898,0.51655,0.6621];
const DEC=-0.5,FAT=19/81;
const CFG_PADRAO={ret:0.9,revDia:100,sessao:30,max:365};
function cfg(){let c={};try{c=JSON.parse(localStorage.getItem('spacedrad-cfg')||'{}')}catch(e){}const m=(usuario&&usuario.user_metadata&&usuario.user_metadata.rev_cfg)||{};return {...CFG_PADRAO,...c,...m}}
const clampD=d=>Math.min(10,Math.max(1,d));
const dIni=g=>clampD(W[4]-Math.exp(W[5]*(g-1))+1);
const retr=(t,s)=>Math.pow(1+FAT*t/s,DEC);
function diasEntre(a,b){if(!a||!b)return 0;const [y1,m1,d1]=a.split('-').map(Number),[y2,m2,d2]=b.split('-').map(Number);return Math.round((new Date(y2,m2-1,d2)-new Date(y1,m1-1,d1))/864e5)}
function estadoF(x){
 if(!x)return null;if(x.ult&&x.ult.f)return {...x.ult.f};
 if(!((x.acertos||0)+(x.erros||0)))return null;
 // histórico antigo (SM-2): estabilidade ≈ intervalo atual; dificuldade a partir do fator de facilidade
 return {s:Math.max(1,x.int||1),d:clampD(9-((x.ef||2.5)-1.3)/1.7*6),n:(x.acertos||0)+(x.erros||0),l:x.erros||0};
}
function passoF(f,g,t){
 if(!f)return {s:W[g-1],d:dIni(g),n:1,l:g===1?1:0};
 let s;
 if(t<1){s=f.s*Math.exp(W[17]*(g-3+W[18]));if(g>=3)s=Math.max(s,f.s)}
 else{const R=retr(t,f.s);
  if(g===1)s=Math.min(f.s,W[11]*Math.pow(f.d,-W[12])*(Math.pow(f.s+1,W[13])-1)*Math.exp(W[14]*(1-R)));
  else s=f.s*(1+Math.exp(W[8])*(11-f.d)*Math.pow(f.s,-W[9])*(Math.exp(W[10]*(1-R))-1)*(g===2?W[15]:1)*(g===4?W[16]:1));}
 let d=f.d+(-W[6]*(g-3))*(10-f.d)/9;d=clampD(W[7]*dIni(4)+(1-W[7])*d);
 return {s:Math.max(0.1,s),d,n:(f.n||0)+1,l:(f.l||0)+(g===1?1:0)};
}
function intervaloF(f,g){if(g===1)return 1;const c=cfg();const i=f.s/FAT*(Math.pow(c.ret,1/DEC)-1);return Math.min(c.max,Math.max(1,Math.round(i)))}
function previaF(base,g){const h=hoje();const f=passoF(estadoF(base),g,base&&base.ultima?diasEntre(base.ultima,h):0);return intervaloF(f,g)}
const fmtInt=d=>d<30?d+' d':d<365?Math.round(d/30)+' m':(d/365).toFixed(1).replace('.',',')+' a';
const anterior={}; // estado antes da resposta, para trocar a nota (Difícil/Bom/Fácil) sem contar duas vezes
function salvar(qid,acertou,extra,nota){
 const row=registra(qid,acertou,extra,nota);atualizaBadge();
 if(!(sb&&uid))return;
 fila=fila.then(async()=>{try{const {error}=await sb.from('rev_respostas').upsert(row);if(error)throw error;await gravarPerfil()}catch(e){aviso('Não consegui salvar a resposta. Verifique a conexão.')}});
}
// Atualiza o histórico e o agendamento da questão na memória e devolve a linha para gravar.
function registra(qid,acertou,extra,nota){
 const g=nota||(acertou?3:1);
 if(!(qid in anterior)||!(extra&&extra.troca))anterior[qid]=meu[qid]||null;
 const base=anterior[qid];
 const h=hoje();const {area,n:cn}=partesId(qid);const ci=CAPI[ckey(area,cn)];
 const s=base||{int:0,ef:2.5,acertos:0,erros:0,hist:{}};const n={...s,hist:{...(s.hist||{})}};
 const f=passoF(estadoF(base),g,base&&base.ultima?diasEntre(base.ultima,h):0);
 if(g>1)n.acertos=(s.acertos||0)+1;else n.erros=(s.erros||0)+1;
 n.int=intervaloF(f,g);n.ef=Math.round(f.d*100)/100;
 const ex={...(extra||{})};delete ex.troca;
 n.area=area;n.tema=ci?`Cap. ${cn} · ${ci.titulo}`:'';n.proxima=addDias(h,n.int);n.ultima=h;n.ult={data:h,ok:g>1,g,f,...ex};
 n.hist[h]=(n.hist[h]||0)+1;const ks=Object.keys(n.hist).sort();while(ks.length>60)delete n.hist[ks.shift()];
 meu[qid]=n;
 return {user_id:uid,qid,area:n.area,tema:n.tema,acertos:n.acertos,erros:n.erros,intervalo:n.int,ef:n.ef,proxima:n.proxima,ultima:n.ultima,ult:n.ult,hist:n.hist,atualizado:new Date().toISOString()};
}
async function gravarPerfil(){
 if(!(sb&&uid&&usuario))return;
 perfil={capitulos:{},...(perfil||{}),nome:usuario.email||'',atualizado:new Date().toISOString()};
 const {error}=await sb.from('rev_perfis').upsert({user_id:uid,email:usuario.email||'',nome:perfil.nome,inicio:perfil.inicio||hoje(),capitulos:perfil.capitulos||{},atualizado:perfil.atualizado});
 if(error)throw error;
}
function marcarCap(k,v){
 if(!perfil)perfil={nome:'',capitulos:{}};
 const c={...(perfil.capitulos||{})};if(v)c[k]=hoje();else delete c[k];perfil={...perfil,capitulos:c};
 fila=fila.then(async()=>{try{await gravarPerfil()}catch(e){aviso('Não consegui salvar o capítulo.')}});render();
}
function rowParaSRS(r){return {area:r.area,tema:r.tema,acertos:r.acertos||0,erros:r.erros||0,int:r.intervalo||0,ef:r.ef||2.5,proxima:r.proxima,ultima:r.ultima,ult:r.ult,hist:r.hist||{}}}
async function tudo(q){const out=[];for(let p=0;p<100;p++){const {data,error}=await q().range(p*1000,p*1000+999);if(error)throw error;out.push(...data);if(data.length<1000)break}return out}
async function pull(){
 try{
  const rs=await tudo(()=>sb.from('rev_respostas').select('*').eq('user_id',uid));
  const enviadas=await enviaPendentes(rs);
  const todas=enviadas.length?rs.filter(x=>!enviadas.some(y=>y.qid===x.qid)).concat(enviadas):rs;
  meu=porQid(todas);sims=simsDe(todas);sinais=sinaisDe(todas);
  const {data:p}=await sb.from('rev_perfis').select('*').eq('user_id',uid).maybeSingle();perfil=p||null;
  if(!perfil||perfil.nome!==usuario.email){perfil={...(perfil||{}),inicio:(perfil&&perfil.inicio)||hoje(),capitulos:(perfil&&perfil.capitulos)||{}};try{await gravarPerfil()}catch(e){}}
  const {data:adm}=await sb.rpc('rev_is_admin');dono=!!adm;
  loaded=true;offline=false;abreRascunho();render();if(dono)carregaPainel();
 }catch(e){loaded=true;offline=true;render()}
}
async function carregaPainel(){
 try{
  const ps=await tudo(()=>sb.from('rev_perfis').select('*'));
  const rs=await tudo(()=>sb.from('rev_respostas').select('qid,user_id,area,tema,acertos,erros,hist,atualizado'));
  const ss=await tudo(()=>sb.from('rev_respostas').select('qid,user_id,ult').like('qid','sim.%'));
  const sn=await tudo(()=>sb.from('rev_respostas').select('qid,user_id,ult').like('qid','sin.%'));
  const simU={};for(const r of ss)(simU[r.user_id]||(simU[r.user_id]=[])).push(r);
  const porU={};for(const r of rs)(porU[r.user_id]||(porU[r.user_id]=[])).push(r);
  alunos={};
  for(const p of ps){const m=porQid(porU[p.user_id]||[]);const r=resumoDe(m);
   alunos[p.user_id]={nome:p.nome,email:p.email,inicio:p.inicio,atualizado:p.atualizado,capitulos:capsValidos(p.capitulos),resp:m,sims:simsDe(simU[p.user_id]||[]),...r}}
  sinTodos=sn.filter(x=>x.ult&&x.ult.on).map(x=>({...x.ult,qid:x.qid.slice(4),user:x.user_id}));
  render();
 }catch(e){aviso('Não consegui carregar o painel dos residentes.')}
}

// ---------- itens (questão, caso, flashcard) ----------
function imagemHTML(q,prova){
 const src=imgSrc(q.img);if(!src)return '';const f=urlSegura(q.img.fonte||'');
 return `<div class="img"><img src="${esc(src)}" alt="${esc(!prova&&q.img.alt||'Imagem do caso')}" data-zoom="1" id="qimg"></div>
 <div class="tools"><span>Brilho</span><input type="range" min="50" max="180" value="100" data-f="b" aria-label="Brilho"><span>Contraste</span><input type="range" min="50" max="220" value="100" data-f="c" aria-label="Contraste"><button class="btn" data-inv="1">Inverter</button><button class="btn" data-zoom="1">Ampliar</button></div>
 ${prova?'':`<div class="cred">${esc(q.img.credito||'')}${q.img.licenca?' · '+esc(q.img.licenca):''}${f?` · <a href="${esc(f)}" target="_blank" rel="noopener">fonte</a>`:''}</div>`}`;
}
function itemHTML(q,r){
 const tag=q.cbr?'🏛️ Questão oficial do CBR':({mc:'Múltipla escolha',caso:'Caso clínico',flash:'Flashcard'}[q.tipo]||'Questão');
 let h=`<div class="qtag${q.cbr?' cbr':''}">${tag}${q.tema?' · '+esc(q.tema):''}${q.modalidade?' · '+esc(q.modalidade):''}</div>`+imagemHTML(q);
 h+=`<div style="margin:10px 0 4px;font-weight:500">${md(q.enunciado)}</div>`;
 if(q.tipo==='mc'||!q.tipo){
  const ri=r&&typeof r.i==='number'?r.i:null;
  (q.opcoes||[]).forEach((o,i)=>{let c='opt';if(ri!==null){if(i===q.correta)c+=' ok';else if(i===ri)c+=' bad'}
   h+=`<button class="${c}" data-q="${esc(q.id)}" data-i="${i}" ${ri!==null?'disabled':''}>${String.fromCharCode(65+i)}) ${esc(o)}</button>`});
  if(ri!==null)h+=`<div class="exp"><b>${ri===q.correta?'✓ Correto.':ri<0?'Em branco.':'✗ Errado.'}</b> ${md(q.explicacao)}${q.novidade?`<div class="nov"><b>🆕 Atualização da literatura</b>${md(q.novidade)}</div>`:''}${q.ref?`<p class="mut">📖 ${esc(q.ref)}</p>`:''}${q.cbr&&urlSegura(q.cbr.url||'')?`<p class="mut"><a href="${esc(urlSegura(q.cbr.url))}" target="_blank" rel="noopener">Abrir a prova original no site do CBR</a></p>`:''}</div>`+(ri>=0&&!r.semSin?sinHTML(q,ri):'');
 }else{
  if(!r||!r.rev)h+=`<div class="row" style="justify-content:center;margin-top:10px"><button class="btn p" data-rev="${esc(q.id)}">Mostrar resposta</button></div>`;
  else{
   h+=`<div class="exp">${md(q.resposta||q.explicacao)}</div>`;
   if(!r.semSin)h+=sinHTML(q);
   if(r.semSin);else if(r.g===undefined)h+=botoesNota(q.id,meu[q.id]||null,[1,2,3,4],'grade');
   else h+=`<p class="mut" style="margin-top:8px">${r.g?'✓ Volta em '+fmtInt((meu[q.id]||{}).int||1)+'.':'✗ Volta amanhã na Revisão.'}</p>`;
  }
 }
 return h;
}
const NOTAS={1:['De novo','bad'],2:['Difícil',''],3:['Bom','p'],4:['Fácil','']};
function botoesNota(qid,base,gs,attr){return `<div class="notas"><span class="mut">Como foi?</span>${gs.map(g=>`<button class="btn ${NOTAS[g][1]}" data-${attr}="${g}" data-q="${esc(qid)}">${NOTAS[g][0]}<small>${fmtInt(previaF(base,g))}</small></button>`).join('')}</div>`}
function rodapeItem(q,r,ult){
 if(!r)return '';
 if(r.i!==undefined){
  if(r.i===q.correta&&r.n===undefined)return `<div style="margin-top:12px">${botoesNota(q.id,anterior[q.id]||null,[2,3,4],'nota')}<p class="mut" style="text-align:center;margin-top:4px">Escolha conforme a dificuldade (Bom é o padrão). O intervalo segue o algoritmo FSRS.</p></div>`;
  return `<div class="row" style="justify-content:space-between;margin-top:12px"><span class="mut">${r.i===q.correta?'':'Volta amanhã na Revisão.'}</span><button class="btn p" data-prox="1">${ult?'Ver resultado':'Próxima →'}</button></div>`;
 }
 if(r.g!==undefined)return `<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn p" data-prox="1">${ult?'Ver resultado':'Próxima →'}</button></div>`;
 return '';
}
function chaveResp(a,qid){return a&&a===rev?'p'+a.pos:qid}
function reaprender(a,qid,g){if(a===rev&&g===1&&!a.repetidos[qid]){a.repetidos[qid]=1;a.fila.push(qid)}}
function alvoAtual(){return rota.v==='revisao'?rev:rota.v==='simulado'?alea:pratica}

// ---------- views ----------
function telaSenha(){
 return `<div class="card"><div class="kicker">Acesso mais rápido</div><h2>Crie uma senha</h2><p class="mut">Com a senha você entra direto, sem precisar abrir o e-mail a cada acesso.</p>
 <form id="fSenha" class="row" style="flex-direction:column;align-items:stretch;max-width:420px"><input style="flex:none" type="password" id="senha1" placeholder="Nova senha (mín. 8 caracteres)" minlength="8" autocomplete="new-password"><input style="flex:none" type="password" id="senha2" placeholder="Repita a senha" minlength="8" autocomplete="new-password"><button class="btn p" type="submit">Salvar senha</button><button class="btn" type="button" data-semsenha="1">Agora não</button></form><p class="mut" id="smsg"></p></div>`;
}
let pularSenha=false;
function vAreas(){
 let h='';
 if(loaded&&uid&&!offline&&!pularSenha&&!(usuario.user_metadata&&usuario.user_metadata.rev_senha))h+=telaSenha();
 const cc=concluidos();
 h+=`<div class="card"><div class="kicker">Escolha a área</div><h2>Revisão Espaçada para Residentes de Radiologia, conforme FSRS (Free Spaced Repetition Scheduler)</h2><p class="mut">Cada capítulo tem visão geral, novidades da literatura, questões no estilo da prova de título com imagens, flashcards e casos para ver.</p><div class="areas" style="margin-top:12px">`;
 for(const a of AREAS){const cs=capsDaArea(a.id);const feitos=cs.filter(c=>cc[ckey(a.id,c.n)]).length;const prontos=cs.filter(c=>c.nq||c.nf).length;
  const s=resumoDe(Object.fromEntries(Object.entries(meu).filter(([id])=>id.startsWith(a.id+'.'))));const p=pct(s.a,s.e);
  h+=`<button class="area" data-area="${a.id}"><b>${esc(a.nome)}</b><span class="bk">📖 ${esc(a.livro)}${a.edicao?', '+esc(a.edicao):''}</span><span class="mut">${feitos} de ${cs.length} capítulos concluídos · ${prontos} com conteúdo${p!==null?' · '+p+'% de acerto':''}</span><span class="meter"><i style="width:${cs.length?100*feitos/cs.length:0}%"></i></span></button>`}
 h+=`</div>${dadosOk&&uid?`<div class="row" style="margin-top:16px"><button class="btn p" data-v="simulado">${prova?'Continuar o simulado':'Simulado CBR e questões aleatórias'}</button></div>`:''}${dadosOk?'':`<p class="mut">${offline?'Não consegui carregar o conteúdo. Verifique a conexão.':'Carregando…'}</p>`}</div>`;
 return h;
}
function vArea(){
 const a=AREA[rota.area];if(!a)return vAreas();
 const cc=concluidos();const cs=capsDaArea(a.id);const feitos=cs.filter(c=>cc[ckey(a.id,c.n)]).length;
 const s=resumoDe(Object.fromEntries(Object.entries(meu).filter(([id])=>id.startsWith(a.id+'.'))));
 let h=`<div class="row" style="margin-bottom:10px"><button class="btn" data-v="areas">← Áreas</button></div>`;
 h+=`<div class="card"><div class="kicker">Cronograma · ${esc(a.nome)}</div><h2>${esc(a.livro)}</h2><p class="mut">${a.edicao?esc(a.edicao)+' · ':''}${cs.length} capítulos · ${feitos} concluídos · ${s.n} itens respondidos</p><div class="prog"><i style="width:${cs.length?100*feitos/cs.length:0}%"></i></div>${a.nota?`<p class="mut">${esc(a.nota)}</p>`:''}<p class="mut">Abra qualquer capítulo, na ordem que quiser. Ao terminar, marque como concluído.</p>`;
 for(const p of a.partes){
  h+=`<div class="parte">${/^\d+$|^[IVX]+$/.test(p.id)?'Parte '+esc(p.id)+' · ':''}${esc(p.nome)}</div>`;
  for(const c of p.caps){const k=ckey(a.id,c.n);const tem=c.nq||c.nf;const r=s.caps[k];
   const info=tem?[c.resumo?'resumo':'',c.nq?c.nq+' questões':'',c.ni?c.ni+' com imagem':'',c.nf?c.nf+' flashcards':'',c.ncbr?c.ncbr+' do CBR':''].filter(Boolean).join(' · '):'em preparação';
   const datas=c.de?` · sugerido ${fmtData(c.de)}${c.ate&&c.ate!==c.de?'–'+fmtData(c.ate):''}`:'';
   h+=`<button class="caprow${cc[k]?' done':''}${tem?'':' vazio'}" ${tem?`data-cap="${a.id}/${c.n}"`:'disabled'}>${cc[k]?'<span class="ok-dot">✓</span>':'<span class="no-dot"></span>'}<span class="num">${c.n>200?'+':c.n}</span><span class="t">${esc(c.titulo)}<small>${esc(info)}${datas}</small></span><span class="st">${r?`${r.n} feitas · ${pct(r.a,r.e)}%`:''}</span></button>`}
 }
 return h+'</div>';
}
function vCap(){
 const k=ckey(rota.area,rota.n);const ci=CAPI[k];const a=AREA[rota.area];
 if(!ci||!a)return vAreas();
 const c=caps[k];
 let h=`<div class="row" style="margin-bottom:10px"><button class="btn" data-area="${a.id}">← ${esc(a.nome)}: cronograma</button></div>`;
 const feito=concluidos()[k];
 const resp=c?c.questoes.filter(q=>meu[q.id]).length:0,respF=c?c.flash.filter(q=>meu[q.id]).length:0;
 h+=`<div class="card"><div class="kicker">${esc(a.livro)} · capítulo ${ci.n>200?'complementar':ci.n}</div><h2>${esc(ci.titulo)}</h2>`;
 if(c)h+=`<p class="mut">${resp} de ${c.questoes.length} questões · ${respF} de ${c.flash.length} flashcards${ci.pagina?' · a partir da p. '+ci.pagina:''}</p><div class="prog"><i style="width:${(c.questoes.length+c.flash.length)?100*(resp+respF)/(c.questoes.length+c.flash.length):0}%"></i></div>`;
 h+=`<div class="row" style="margin-top:8px"><button class="btn ${feito?'ok':'p'}" data-concluir="${k}">${feito?'✓ Concluído em '+fmtData(feito)+' (desfazer)':'Marcar capítulo como concluído'}</button></div></div>`;
 if(!c)return h+`<div class="card"><p class="mut">Carregando capítulo…</p></div>`;
 const abas=[['resumo','Visão geral',c.secoes.length],['novidades','Novidades',!!c.novidades],['questoes','Questões',c.questoes.length],['flash','Flashcards',c.flash.length],['casos','Casos e esquemas',c.links.length+c.figuras.length],['refs','Referências',!!c.referencias]].filter(x=>x[2]);
 if(!abas.some(x=>x[0]===rota.aba))rota.aba=abas[0]?abas[0][0]:'resumo';
 h+=`<div class="tabs">${abas.map(([id,nome,n])=>`<button class="${rota.aba===id?'on':''}" data-aba="${id}">${nome}${typeof n==='number'&&id!=='resumo'?' ('+n+')':''}</button>`).join('')}</div>`;
 if(rota.aba==='resumo'){
  if(c.roteiro&&c.roteiro.length>1)h+=`<div class="card"><div class="kicker">Roteiro do capítulo</div>${c.roteiro.map((r,i)=>`<div class="mut" style="margin:4px 0">${i+1}. ${esc(r.titulo)}${r.paginas?' <span class="pill">'+esc(r.paginas)+'</span>':''}</div>`).join('')}</div>`;
  h+=c.secoes.map(s=>`<div class="card resumo"><div class="kicker">${esc(s.titulo)}</div>${md(s.md)}</div>`).join('');
 }else if(rota.aba==='novidades')h+=`<div class="card resumo"><div class="kicker">🆕 Novidades da literatura</div>${md(c.novidades)}</div>`;
 else if(rota.aba==='refs')h+=`<div class="card resumo"><div class="kicker">Referências</div>${md(c.referencias)}</div>`;
 else if(rota.aba==='casos'){
  if(c.links.length)h+=`<div class="card"><div class="kicker">Casos reais para ver</div>${c.links.map(l=>{const u=urlSegura(l.url);return u?`<a class="lk" href="${esc(u)}" target="_blank" rel="noopener">🖼 ${esc(l.titulo)}<span class="mut">${l.nota?esc(l.nota)+', ':''}${esc(new URL(u).hostname.replace('www.',''))}</span></a>`:''}).join('')}</div>`;
  if(c.figuras.length)h+=`<div class="card"><div class="kicker">Esquemas</div>${c.figuras.map(f=>`<figure style="margin:14px 0">${f.titulo?`<div style="font-weight:600;margin-bottom:6px">${esc(f.titulo)}</div>`:''}<div class="fig" data-zoomfig="1" role="button" tabindex="0" aria-label="Ampliar esquema${f.titulo?': '+esc(f.titulo):''}">${svgSeguro(f.svg||'')}</div>${f.legenda?`<figcaption class="mut" style="margin-top:6px">${md(f.legenda)}</figcaption>`:''}</figure>`).join('')}</div>`;
 }else h+=vPratica(k,rota.aba==='flash'?'f':'q',c);
 return h;
}
const filtraLst=(lst,soImg,soCbr)=>lst.filter(q=>(!soImg||imgSrc(q.img))&&(!soCbr||q.cbr));
function montaPratica(k,tipo,c,soImg,soCbr){
 let lst=filtraLst(tipo==='f'?c.flash:c.questoes,soImg,soCbr);
 const novas=lst.filter(q=>!meu[q.id]).map(q=>q.id);
 const erradas=lst.filter(q=>meu[q.id]&&meu[q.id].erros>meu[q.id].acertos).map(q=>q.id);
 return {chave:k,tipo,soImg:!!soImg,soCbr:!!soCbr,fila:novas.concat(erradas),pos:0,resp:{},certas:0,total:lst.length};
}
function vPratica(k,tipo,c){
 if(!pratica||pratica.chave!==k||pratica.tipo!==tipo)pratica=montaPratica(k,tipo,c,false);
 const p=pratica;const nome=tipo==='f'?'flashcards':'questões';
 const temImg=tipo==='q'&&c.questoes.some(q=>imgSrc(q.img)),temCbr=tipo==='q'&&c.questoes.some(q=>q.cbr);
 let h=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="mut">${p.fila.length?`${Math.min(p.pos+1,p.fila.length)} de ${p.fila.length} · ${p.certas} certas`:''}</span><span class="row" style="gap:12px">${temImg?`<label class="mut row"><input type="checkbox" class="chk" data-soimg="1" ${p.soImg?'checked':''}> só com imagem</label>`:''}${temCbr?`<label class="mut row"><input type="checkbox" class="chk" data-socbr="1" ${p.soCbr?'checked':''}> só provas do CBR</label>`:''}</span></div>`;
 if(!p.fila.length)return h+`<div class="card"><h2>Tudo feito por aqui</h2><p class="mut">Você já respondeu todos os ${nome} deste capítulo${p.soImg?' com imagem':''}${p.soCbr?' das provas do CBR':''} sem pendências. Eles voltam na aba Revisão, em intervalos crescentes.</p><button class="btn" data-refazer="1">Refazer todos</button></div>`;
 if(p.pos>=p.fila.length)return h+`<div class="card"><h2>${p.certas} de ${p.fila.length} certas</h2><p class="mut">As erradas voltam amanhã na Revisão; as certas, em alguns dias.</p><div class="row"><button class="btn p" data-refazer="0">Continuar</button>${concluidos()[k]?'':`<button class="btn" data-concluir="${k}">Marcar capítulo como concluído</button>`}</div></div>`;
 const q=itemPorId(p.fila[p.pos]);const r=p.resp[q.id]||null;
 h+=`<div class="card${q.tipo==='flash'?' flash':''}">${itemHTML(q,r)}`;
 h+=rodapeItem(q,r,p.pos+1>=p.fila.length);
 return h+'</div>';
}
function vAjustes(){const c=cfg();const op=(v,l,a)=>`<option value="${v}" ${a==v?'selected':''}>${l}</option>`;
 return `<div class="card"><div class="kicker">Ajustes da revisão</div><form id="fCfg" style="display:grid;gap:10px;max-width:420px">
 <label>Retenção desejada<br><select name="ret">${[[0.8,'80% (menos revisões)'],[0.85,'85%'],[0.9,'90% (recomendado)'],[0.95,'95% (mais revisões)']].map(([v,l])=>op(v,l,c.ret)).join('')}</select></label>
 <label>Máximo de revisões por dia (0 = sem limite)<br><input type="text" inputmode="numeric" name="revDia" value="${c.revDia}" style="flex:none"></label>
 <label>Itens por sessão<br><input type="text" inputmode="numeric" name="sessao" value="${c.sessao}" style="flex:none"></label>
 <label>Intervalo máximo<br><select name="max">${[[90,'3 meses'],[180,'6 meses'],[365,'1 ano'],[730,'2 anos']].map(([v,l])=>op(v,l,c.max)).join('')}</select></label>
 <div class="row"><button class="btn p">Salvar</button><button type="button" class="btn" data-ajustes="0">Fechar</button></div>
 <p class="mut">A retenção desejada é a chance de você lembrar de cada item no dia em que ele volta. Mais alta = intervalos menores e mais revisões. O agendamento usa o FSRS, o mesmo algoritmo do Anki.</p></form></div>`}
let verAjustes=false;
function vRevisao(){
 const c=cfg();
 const topo=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="mut">${devidasTodas().length} pendentes · ${revisadasHoje()} revisadas hoje${c.revDia?' · limite '+c.revDia+'/dia':''}</span><button class="btn" data-ajustes="1">⚙ Ajustes</button></div>`+(verAjustes?vAjustes():'');
 if(!rev){const d=devidas().slice(0,Math.max(1,+c.sessao||30));rev={fila:d,pos:0,resp:{},certas:0,pronto:false,repetidos:{}};
  Promise.all([...new Set(d.map(id=>{const p=partesId(id);return p.area+'|'+p.n}))].map(x=>{const [a,n]=x.split('|');return carregaCap(a,+n).catch(()=>null)})).then(()=>{rev.fila=rev.fila.filter(id=>itemPorId(id));rev.pronto=true;render()})}
 if(!rev.pronto)return topo+`<div class="card"><p class="mut">Carregando a revisão…</p></div>`;
 if(!rev.fila.length){const resto=devidasTodas().length;return topo+`<div class="card"><h2>${resto?'Limite de hoje atingido':'Nada para revisar hoje'}</h2><p class="mut">${resto?`Você já fez ${revisadasHoje()} revisões hoje. Ainda há ${resto} pendentes; aumente o limite em Ajustes se quiser continuar.`:'O que você responde nos capítulos volta aqui no momento certo para não esquecer: o que você erra volta no dia seguinte, e o que acerta volta em intervalos cada vez maiores.'}</p></div>`}
 if(rev.pos>=rev.fila.length){const mais=devidas().length;return topo+`<div class="card"><h2>Sessão concluída</h2><p class="mut">${rev.certas} acertos em ${rev.fila.length} respostas.${mais?` Ainda há ${mais} para hoje.`:''}</p><button class="btn p" data-novarev="1">${mais?'Próxima sessão':'Atualizar'}</button></div>`}
 const q=itemPorId(rev.fila[rev.pos]);const r=rev.resp[chaveResp(rev,q.id)]||null;const {area,n}=partesId(q.id);const ci=CAPI[ckey(area,n)];
 let h=topo+`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="kicker">Revisão espaçada · ${esc(AREA[area]?AREA[area].nome:area)}${ci?', cap. '+(n>200?'compl.':n):''}</span><span class="mut">${rev.pos+1} de ${rev.fila.length}</span></div><div class="card${q.tipo==='flash'?' flash':''}">${itemHTML(q,r)}`;
 h+=rodapeItem(q,r,false);
 return h+'</div>';
}
function barrasAreas(areas,capsFeitos){
 return AREAS.map(a=>{const x=areas[a.id];const cs=capsDaArea(a.id).length;const f=capsFeitos?Object.keys(capsFeitos).filter(k=>k.startsWith(a.id+'.')).length:0;
  const p=x?pct(x.a,x.e):null;
  return `<div class="bar"><span class="n">${esc(a.nome)}</span><span class="b"><i class="${p===null?'':p<50?'lo':p<70?'md':''}" style="width:${p||0}%"></i></span><span class="v">${p===null?'—':p+'%'} · ${x?x.n:0} itens · ${f}/${cs} caps</span></div>`}).join('');
}
function miniDias(dias){const out=[];const h=hoje();let mx=1;for(let i=13;i>=0;i--){const d=addDias(h,-i);out.push([d,dias[d]||0]);mx=Math.max(mx,dias[d]||0)}
 return `<div class="mini" title="Respostas nos últimos 14 dias">${out.map(([d,v])=>`<i style="height:${v?Math.max(8,100*v/mx):2}%" title="${fmtData(d)}: ${v}"></i>`).join('')}</div>`}
function capsFracos(rc){
 return Object.entries(rc).filter(([,t])=>t.e>0).sort((a,b)=>pct(a[1].a,a[1].e)-pct(b[1].a,b[1].e)).slice(0,8)
  .map(([k,t])=>{const ci=CAPI[k];const a=AREA[k.split('.')[0]];return `<div class="bar"><span style="flex:1">${esc(a?a.nome:'')} · ${ci?esc(ci.titulo):k}</span><span class="v">${pct(t.a,t.e)}% · ${t.a+t.e} resp.</span></div>`}).join('');
}
function vDesempenho(){
 const r=resumoDe(meu);const p=pct(r.a,r.e);const cc=concluidos();
 let h=`<div class="stat"><div><b>${Object.keys(cc).length}</b><span>capítulos concluídos</span></div><div><b>${p===null?'—':p+'%'}</b><span>acerto (${r.n} itens)</span></div><div><b>${devidas().length}</b><span>para revisar hoje</span></div></div>`;
 h+=`<div class="card"><div class="kicker">Por área</div>${barrasAreas(r.areas,cc)}</div>`;
 const fr=capsFracos(r.caps);
 h+=`<div class="card"><div class="kicker">Capítulos para reforçar</div>${fr||'<p class="mut">Aparece depois das primeiras respostas erradas.</p>'}</div>`;
 if(sims.length)h+=`<div class="card"><div class="kicker">Simulados</div>${listaSims(sims.slice(0,8),true)}</div>`;
 h+=`<div class="card"><div class="kicker">Ritmo · últimos 14 dias</div>${miniDias(r.dias)}</div>`;
 return h+minhasSin();
}
function vPainel(){
 if(!dono)return `<div class="card"><p class="mut">Só o preceptor vê este painel.</p></div>`;
 const lista=Object.entries(alunos).filter(([id])=>id!==uid).map(([id,a])=>({id,...a}));
 const h7=addDias(hoje(),-6);const semana=a=>Object.entries(a.dias||{}).filter(([d])=>d>=h7).reduce((s,[,v])=>s+v,0);
 const ta=lista.reduce((s,x)=>s+(x.a||0),0),te=lista.reduce((s,x)=>s+(x.e||0),0);
 let h=`<div class="stat"><div><b>${lista.length}</b><span>residentes</span></div><div><b>${ta+te}</b><span>respostas no total</span></div><div><b>${pct(ta,te)===null?'—':pct(ta,te)+'%'}</b><span>acerto médio</span></div></div>`;
 h+=painelSin();
 if(!lista.length)return h+`<div class="card"><h2>Nenhum residente ainda</h2><p class="mut">Mande o link desta página para os residentes. Eles entram com o e-mail e aparecem aqui no primeiro acesso.</p></div>`;
 lista.sort((x,y)=>(y.atualizado||'').localeCompare(x.atualizado||''));
 h+=`<div class="card"><div class="kicker">Residentes · toque num nome para ver o detalhe</div><div class="scroll"><table><thead><tr><th>Residente</th><th>Itens</th><th>Acerto</th><th class="hide-sm">7 dias</th>${AREAS.map(a=>`<th class="hide-sm">${esc(a.nome)}<br><span style="font-weight:400">caps · acerto</span></th>`).join('')}<th>Último acesso</th></tr></thead><tbody>`;
 for(const a of lista){const p=pct(a.a||0,a.e||0),ps=provasDe(a.sims);
  h+=`<tr class="al" data-aluno="${esc(a.id)}"><td><b>${esc(a.email||a.nome||'')}</b>${ps.length?`<br><span class="mut">${ps.length} ${ps.length===1?'simulado':'simulados'} · último ${pctSim(ps[0])}%</span>`:''}</td><td class="num">${a.n||0}</td><td class="num">${p===null?'—':p+'%'}</td><td class="num hide-sm">${semana(a)}</td>${AREAS.map(ar=>{const x=(a.areas||{})[ar.id];const f=Object.keys(a.capitulos||{}).filter(k=>k.startsWith(ar.id+'.')).length;const pp=x?pct(x.a,x.e):null;return `<td class="num hide-sm">${f}/${capsDaArea(ar.id).length}${pp!==null?` <span class="mut">· ${pp}%</span>`:''}</td>`}).join('')}<td class="num">${fmtData(a.atualizado)}</td></tr>`;
  if(alunoAberto===a.id)h+=`<tr><td colspan="${5+AREAS.length}">${detalheAluno(a)}</td></tr>`;
 }
 return h+`</tbody></table></div></div>`;
}
function detalheAluno(a){
 const ult=Object.entries(a.capitulos||{}).sort((x,y)=>y[1].localeCompare(x[1])).slice(0,8);
 let h=`<div style="padding:6px 0"><div class="kicker">Por área</div>${barrasAreas(a.areas||{},a.capitulos)}<div class="kicker" style="margin-top:10px">Ritmo · 14 dias</div>${miniDias(a.dias||{})}`;
 if((a.sims||[]).length)h+=`<div class="kicker" style="margin-top:10px">Simulados</div>${listaSims(a.sims.slice(0,8),false)}`;
 h+=`<div class="kicker" style="margin-top:10px">Últimos capítulos concluídos</div>${ult.length?ult.map(([k,d])=>{const ci=CAPI[k];const ar=AREA[k.split('.')[0]];return `<div class="mut">${fmtData(d)} · ${esc(ar?ar.nome:'')}: ${ci?esc(ci.titulo):k}</div>`}).join(''):'<p class="mut">Nenhum ainda.</p>'}`;
 const fr=capsFracos(a.caps||{});
 h+=`<div class="kicker" style="margin-top:10px">Capítulos com mais erros</div>${fr||'<p class="mut">Nenhum erro ainda.</p>'}`;
 return h+`<p class="mut">Desde ${fmtData(a.inicio)}</p></div>`;
}
// ---------- questões sinalizadas ("estranha / possivelmente errada") ----------
// Cada sinalização é uma linha de rev_respostas com qid "sin.<id da questão>" e os dados em ult; não muda o schema.
// O resultado da revisão fica em data/sinalizacoes.json: {"<id>": {em: ISO, r: 'corrigida'|'mantida'|'duvida', nota}}.
// As questões oficiais do CBR não podem ser sinalizadas.
const ehSin=id=>String(id).startsWith('sin.');
const MOTIVOS={gabarito:'O gabarito parece errado',duas:'Há mais de uma alternativa certa',imagem:'A imagem não combina com a questão',enunciado:'O enunciado está confuso ou incompleto',explicacao:'A explicação está errada ou desatualizada',outro:'Outro motivo'};
const MOTIVOS_F=['explicacao','imagem','enunciado','outro']; // flashcards e casos não têm alternativas
const RESULT={corrigida:'Corrigida',mantida:'Revisada e mantida',duvida:'Em análise pelo preceptor'};
const sinaisDe=rows=>Object.fromEntries(rows.filter(r=>ehSin(r.qid)&&r.ult&&r.ult.on).map(r=>[r.qid.slice(4),r.ult]));
// Revisão que responde a esta sinalização (uma sinalização posterior à revisão abre de novo).
const revisaoDe=(id,em)=>{const x=revisoes[id];return x&&Date.parse(x.em)>=Date.parse(em)?x:null};
const nomeItem=q=>q.tipo==='flash'?'Flashcard estranho':'Questão estranha';
const statusSin=(id,s)=>{const x=revisaoDe(id,s.em);return x?RESULT[x.r]||'Revisada':'Aguardando revisão'};
function sinHTML(q,escolha){
 if(q.cbr||!uid)return '';
 const s=sinais[q.id],x=s&&revisaoDe(q.id,s.em),f=sinForm&&sinForm.id===q.id?sinForm:null,fim=x&&x.r!=='duvida';
 let h='<div class="sin">';
 if(f){const ms=q.opcoes?Object.keys(MOTIVOS):MOTIVOS_F;
  return h+`<label>O que está estranho?<br><select data-sinc="motivo"><option value="">Escolha o motivo</option>${ms.map(k=>`<option value="${k}" ${f.motivo===k?'selected':''}>${MOTIVOS[k]}</option>`).join('')}</select></label>
  <label>Explique, se puder (opcional)<br><textarea data-sinc="txt" rows="3" maxlength="600" placeholder="Por exemplo: o que você esperava e a fonte">${esc(f.txt)}</textarea></label>
  <div class="row"><button class="btn p" data-sin="enviar" data-q="${esc(q.id)}" ${f.motivo&&!f.envia?'':'disabled'}>${f.envia?'Enviando…':'Enviar para revisão'}</button><button class="btn" data-sin="cancelar">Cancelar</button></div>
  <p class="mut">O preceptor vê quem sinalizou. Não inclua dados de pacientes.</p></div>`}
 if(s)h+=`<p class="mut"><b>⚑ Você sinalizou em ${fmtData(s.data)}.</b> ${esc(statusSin(q.id,s))}${fim?' em '+fmtData(x.em):''}.${fim&&x.nota?' '+esc(x.nota):''}</p>`;
 if(!s||fim)h+=`<button class="btn" data-sin="abrir" data-q="${esc(q.id)}" data-x="${escolha===undefined?'':escolha}">⚑ ${s?'Sinalizar de novo':nomeItem(q)+' / possivelmente '+(q.tipo==='flash'?'errado':'errada')}</button>`;
 else h+=`<button class="btn" data-sin="desfazer" data-q="${esc(q.id)}">Desfazer</button>`;
 return h+'</div>';
}
async function gravaSin(id,ult){
 const {area,n}=partesId(id),ci=CAPI[ckey(area,n)];
 const {error}=await sb.from('rev_respostas').upsert({user_id:uid,qid:'sin.'+id,area:'sinalizacao',tema:ci?`Cap. ${n} · ${ci.titulo}`:'',acertos:0,erros:0,intervalo:0,ef:2.5,proxima:null,ultima:ult.data,ult,hist:{},atualizado:ult.em});
 if(error)throw error;
}
async function cliqueSin(ac,d){
 const u=uid,id=d.q;
 if(ac==='abrir')sinForm={id,motivo:'',txt:'',i:d.x===''?null:+d.x};
 else if(ac==='cancelar')sinForm=null;
 else if(ac==='ver'){sinVer=sinVer===id?null:id;if(sinVer&&!itemPorId(id))carregaCapsDe([id]).then(render).catch(()=>aviso('Não consegui carregar a questão.'))}
 else if(ac==='enviar'||ac==='desfazer'){
  const f=sinForm,q=itemPorId(id);if(!sb||!u||!q||(ac==='enviar'&&(!f||!f.motivo||f.envia)))return;
  const base=ac==='enviar'?{motivo:f.motivo,txt:f.txt.trim(),i:f.i}:sinais[id];
  const ult={...base,on:ac==='enviar',data:hoje(),em:new Date().toISOString(),v:hashQ(q)};
  if(f){f.envia=true;render()}
  try{await gravaSin(id,ult);if(uid!==u)return;if(ult.on)sinais[id]=ult;else delete sinais[id];if(sinForm===f)sinForm=null}
  catch(e){if(f)f.envia=false;aviso('Não consegui enviar. Verifique a conexão e tente de novo.')}
 }
 render();
}
const tituloCap=id=>{const {area,n}=partesId(id),ci=CAPI[ckey(area,n)],a=AREA[area];return `${a?a.nome:area}${ci?', '+(n>200?'compl.':'cap. '+n)+' · '+ci.titulo:''}`};
function minhasSin(){
 const l=Object.entries(sinais).sort((a,b)=>b[1].em.localeCompare(a[1].em)).slice(0,20);if(!l.length)return '';
 return `<div class="card"><div class="kicker">Questões que você sinalizou</div>${l.map(([id,s])=>{const x=revisaoDe(id,s.em);return `<div class="caprow" style="cursor:default"><span class="t">${esc(tituloCap(id))}<small>${fmtData(s.data)} · ${esc(MOTIVOS[s.motivo]||'')}${x&&x.r!=='duvida'&&x.nota?' · '+esc(x.nota):''}</small></span><span class="st">${esc(statusSin(id,s))}</span></div>`}).join('')}</div>`;
}
function painelSin(){
 const g={};for(const s of sinTodos)(g[s.qid]||(g[s.qid]=[])).push(s);
 const l=Object.entries(g).map(([id,v])=>{v.sort((a,b)=>b.em.localeCompare(a.em));const x=revisaoDe(id,v[0].em);return {id,v,x,o:x?(x.r==='duvida'?0:2):1}}).sort((a,b)=>a.o-b.o||b.v[0].em.localeCompare(a.v[0].em));
 if(!l.length)return '';
 const ab=l.filter(q=>q.o<2).length;
 let h=`<div class="card"><div class="kicker">Questões sinalizadas · ${ab} em aberto · toque para ver</div>`;
 for(const {id,v,x,o} of l.slice(0,ab+10)){
  h+=`<button class="caprow" data-sin="ver" data-q="${esc(id)}"><span class="t">${esc(tituloCap(id))}<small>${esc([...new Set(v.map(s=>MOTIVOS[s.motivo]||''))].join(' · '))}</small></span><span class="st">${v.length>1?v.length+' residentes · ':''}${o===0?'<b>Preciso da sua opinião</b>':esc(statusSin(id,v[0]))}</span></button>`;
  if(sinVer!==id)continue;
  const q=itemPorId(id);
  h+=`<div class="box">${x&&x.nota?`<p><b>Revisão:</b> ${esc(x.nota)}</p>`:''}${v.map(s=>`<p><b>${esc((alunos[s.user]||{}).email||'Residente')}</b> · ${fmtData(s.data)} · ${esc(MOTIVOS[s.motivo]||'')}${typeof s.i==='number'?' · marcou '+String.fromCharCode(65+s.i):''}${s.txt?'<br>'+esc(s.txt):''}</p>`).join('')}</div>${q?itemHTML(q,q.opcoes?{i:q.correta,semSin:1}:{rev:true,semSin:1}).replace('<b>✓ Correto.</b>','<b>Gabarito atual.</b>'):'<p class="mut">Carregando…</p>'}<p class="mut">Id: ${esc(id)}</p>`;
 }
 return h+'</div>';
}
// ---------- simulado e questões aleatórias ----------
// O resultado de cada simulado é uma linha de rev_respostas com qid "sim.<início>" e o resumo em ult; não muda o schema.
// As respostas entram no histórico e no FSRS só na entrega. Questão em branco vale zero na nota e não entra no histórico.
// Formatos: Normativa do Título de Especialista (2ª edição de 2026, itens 9.2 a 9.9) e Normativa da XXVIII Avaliação Anual dos Residentes (itens 1.3 e 1.4, parte D).
const MODELOS={
 teorica:{nome:'Título de especialista: prova teórica',n:60,min:180,livre:true,corte:60,info:'60 questões · 3 h · mínimo de 60%'},
 pratica:{nome:'Título de especialista: prova teórico-prática',n:60,min:210,livre:true,corte:60,info:'60 questões com imagem · 3 h 30 · mínimo de 60%'},
 r1:{nome:'Avaliação anual: R1',n:50,min:150,livre:false,info:'50 questões · 2 h 30 · sem voltar à questão anterior'},
 r2:{nome:'Avaliação anual: R2',n:75,min:180,livre:false,info:'75 questões · 3 h · sem voltar à questão anterior'},
 r3:{nome:'Avaliação anual: R3',n:100,min:210,livre:false,info:'100 questões · 3 h 30 · sem voltar à questão anterior'},
 oficial:{nome:'Prova oficial na íntegra',livre:true,info:'Uma prova já aplicada, na ordem original'}};
const ehSim=id=>String(id).startsWith('sim.');
let indice=null,indiceErro=false,todasQ=[],sims=[],prova=null,alea=null,simVer=null,simOcupado=false;
const guarda=(k,v)=>{try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const le=(k,p)=>{try{return JSON.parse(localStorage.getItem(k))||p}catch(e){return p}};
const kRasc=()=>'spacedrad-sim-'+uid,kPend=()=>'spacedrad-simpend-'+uid;
let opSim={modelo:'teorica',fonte:'cbr',crono:true,oficial:'r22t',n:20,areas:null,cbr:false,img:false,quais:'todas',gab:'ja',...le('spacedrad-simop',{})};
const hashQ=q=>{let h=5381;for(const c of q.enunciado+'|'+(q.opcoes||[]).join('|')+'|'+q.correta)h=(h*33^c.codePointAt(0))>>>0;return h.toString(36)};
const simsDe=rows=>rows.filter(r=>ehSim(r.qid)&&r.ult&&r.ult.total).map(r=>({...r.ult,id:r.qid})).sort((a,b)=>b.ini-a.ini);
const provasDe=l=>(l||[]).filter(s=>s.tipo!=='aleatorio');
const pctSim=s=>Math.round(100*s.certas/s.total);
const fmtDur=ms=>{const m=Math.round(ms/6e4);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const fmtCrono=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/3600)+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const embaralha=l=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

async function carregaIndice(){
 try{const d=await getJSON('data/indice.json');todasQ=[];
  for(const [k,c] of Object.entries(d.caps)){const im=new Set(c.img),area=k.split('.')[0];
   c.q.forEach((s,i)=>{const m=/^cbr-(.+)-(\d+)$/.exec(s);todasQ.push({id:k+'.'+s,area,img:im.has(i),p:m?m[1]:'',num:m?+m[2]:0})})}
  indice=d;indiceErro=false}catch(e){indiceErro=true}
 render();
}
// Reparte n entre as áreas conforme os pesos (maiores restos).
function cotas(n,pesos){
 const tot=Object.values(pesos).reduce((s,v)=>s+v,0);if(!tot)return {};
 const l=Object.entries(pesos).map(([a,p])=>({a,x:n*p/tot}));const out=Object.fromEntries(l.map(o=>[o.a,Math.floor(o.x)]));
 let falta=n-Object.values(out).reduce((s,v)=>s+v,0);
 for(const o of embaralha(l).sort((p,q)=>(q.x%1)-(p.x%1))){if(falta--<=0)break;out[o.a]++}
 return out;
}
// Tira n questões da lista respeitando as cotas; o que faltar numa área sai das outras.
function sorteia(lst,n,pesos){
 const c=cotas(n,pesos),usadas=[],resto=[];
 for(const q of lst){if((c[q.area]||0)>0){c[q.area]--;usadas.push(q)}else resto.push(q)}
 return usadas.concat(resto.slice(0,Math.max(0,n-usadas.length)));
}
const contaAreas=l=>{const o={};for(const q of l)o[q.area]=(o[q.area]||0)+1;return o};
function sorteiaSimulado(k,fonte){
 const M=MODELOS[k],mod=q=>q.p?indice.provas[q.p].modelo:'';
 const serve=q=>k==='teorica'?!q.img:k==='pratica'?q.img:true;
 const titulo=todasQ.filter(q=>k==='teorica'||k==='pratica'?mod(q)===k:['teorica','pratica'].includes(mod(q)));
 const pesos=contaAreas(titulo); // mesma proporção de áreas das provas de título já aplicadas
 // primeiro as que o residente nunca viu, depois as respondidas há mais tempo
 const ordem=l=>embaralha(l).sort((a,b)=>((meu[a.id]||{}).ultima||'').localeCompare((meu[b.id]||{}).ultima||''));
 const oficiais=ordem(todasQ.filter(q=>['teorica','pratica','us'].includes(mod(q))&&serve(q)));
 if(fonte==='cbr')return embaralha(sorteia(oficiais,M.n,pesos));
 const a=sorteia(oficiais,Math.floor(M.n/2),pesos);
 return embaralha(a.concat(sorteia(ordem(todasQ.filter(q=>!q.p&&serve(q))),M.n-a.length,pesos)));
}
const areasSel=()=>opSim.areas&&opSim.areas.length?opSim.areas:AREAS.map(a=>a.id);
function candidatasAlea(){
 const ar=new Set(areasSel());
 return todasQ.filter(q=>{const m=meu[q.id];return ar.has(q.area)&&(!opSim.cbr||q.p)&&(!opSim.img||q.img)&&(opSim.quais==='novas'?!m:opSim.quais==='erradas'?!!(m&&m.erros):true)});
}
async function carregaCapsDe(ids){await Promise.all([...new Set(ids.map(id=>{const p=partesId(id);return p.area+'|'+p.n}))].map(x=>{const [a,n]=x.split('|');return carregaCap(a,+n)}))}

async function comecaSim(){
 if(simOcupado||prova)return;
 const k=opSim.modelo,M=MODELOS[k];let nome=M.nome,min=M.min,qs;
 if(k==='oficial'){qs=todasQ.filter(q=>q.p===opSim.oficial).sort((a,b)=>a.num-b.num);const p=indice.provas[opSim.oficial];nome=p.nome;
  min=p.modelo==='teorica'?180:p.modelo==='pratica'?210:qs.length*3}
 else qs=sorteiaSimulado(k,opSim.fonte);
 const corte=k==='oficial'?(['teorica','pratica'].includes(indice.provas[opSim.oficial].modelo)?60:0):M.corte||0;
 await abreProva(qs.map(q=>q.id),{tipo:k,nome,min:opSim.crono?min:0,livre:M.livre,corte});
}
async function comecaAlea(){
 if(simOcupado||prova)return;
 leOpSim();const c=embaralha(candidatasAlea());if(!c.length){aviso('Nenhuma questão com esses filtros.');return}
 const ids=embaralha(sorteia(c,Math.min(opSim.n,c.length),Object.fromEntries(areasSel().map(a=>[a,1])))).map(q=>q.id);
 if(opSim.gab==='fim'){await abreProva(ids,{tipo:'aleatorio',nome:'Questões aleatórias',min:0,livre:true,corte:0});return}
 const val=await preparaIds(ids);if(val)alea={chave:'alea',fila:val,pos:0,resp:{},certas:0};
 render();window.scrollTo(0,0);
}
async function preparaIds(ids){
 simOcupado=true;render();
 try{await carregaCapsDe(ids);return ids.filter(id=>itemPorId(id))}catch(e){aviso('Não consegui carregar as questões. Verifique a conexão e tente de novo.');return null}finally{simOcupado=false}
}
async function abreProva(ids,o){
 const u=uid,val=await preparaIds(ids);
 if(val&&val.length&&uid===u){const ini=Date.now();resetFiltro();simVer=null;
  prova={id:'sim.'+ini,...o,fila:val,resp:{},marc:{},pos:0,ini,fim:o.min?ini+o.min*6e4:0,pronta:true};guardaProva()}
 render();window.scrollTo(0,0);
}
function guardaProva(){if(!prova||!uid)return;const {pronta,entregar,erro,...p}=prova;guarda(kRasc(),p)}
// Prova em andamento neste aparelho: continua de onde parou. Se o tempo acabou com o app fechado, entrega o que foi respondido.
function abreRascunho(){
 if(prova||!uid)return;const p=le(kRasc(),null);if(!p||!p.fila)return;
 if(sims.some(s=>s.id===p.id)){guarda(kRasc(),null);return}
 prova=p;if(p.fim&&Date.now()>=p.fim)preparaProva();
}
async function preparaProva(){
 const p=prova;if(!p||p.pronta||p.carregando)return;p.carregando=true;p.erro=false;
 try{await carregaCapsDe(p.fila);if(prova!==p)return;const atual=p.fila[p.pos];p.fila=p.fila.filter(id=>itemPorId(id));p.pos=Math.max(0,p.fila.indexOf(atual));p.pronta=true}catch(e){p.erro=true}finally{p.carregando=false}
 if(prova===p)render();
}
function entregaProva(porTempo){
 const p=prova;if(!p||!p.pronta)return;prova=null;
 const rows=[],itens=[],areas={};let certas=0,brancos=0;
 for(const id of p.fila){const q=itemPorId(id),i=p.resp[id],a=partesId(id).area;const x=areas[a]||(areas[a]=[0,0]);x[1]++;
  if(i===undefined){brancos++;itens.push([id,-1,0,hashQ(q)]);continue}
  const ok=i===q.correta;if(ok){certas++;x[0]++}
  itens.push([id,i,ok?1:0,hashQ(q)]);rows.push(registra(id,ok,{i,sim:1}))}
 const agora=Date.now();
 const ult={tipo:p.tipo,nome:p.nome,ini:p.ini,data:hoje(),ms:(p.fim?Math.min(agora,p.fim):agora)-p.ini,min:p.min,total:p.fila.length,certas,brancos,corte:p.corte,areas,itens};
 rows.push({user_id:uid,qid:p.id,area:'simulado',tema:p.nome,acertos:0,erros:0,intervalo:0,ef:2.5,proxima:null,ultima:hoje(),ult,hist:{},atualizado:new Date().toISOString()});
 sims=[{...ult,id:p.id},...sims];simVer={id:p.id,q:null};resetFiltro();
 // fica guardado no aparelho até o servidor confirmar
 guarda(kPend(),semRepetir(le(kPend(),[]).concat(rows)));guarda(kRasc(),null);
 const u=uid;fila=fila.then(async()=>{if(uid!==u)return;try{await mandaLinhas(rows);await gravarPerfil()}catch(e){aviso('Sem conexão com o servidor. O resultado ficou guardado neste aparelho e será enviado na próxima vez que você abrir o app.')}});
 if(porTempo)aviso('O tempo do simulado acabou. As respostas dadas foram entregues.');
 render();window.scrollTo(0,0);
}
const semRepetir=rows=>[...new Map(rows.map(r=>[r.qid,r])).values()];
async function mandaLinhas(rows){
 const k=kPend();const {error}=await sb.from('rev_respostas').upsert(rows);if(error)throw error;
 const foi=new Set(rows.map(r=>r.qid+r.atualizado));const resta=le(k,[]).filter(r=>!foi.has(r.qid+r.atualizado));guarda(k,resta.length?resta:null);
}
// Ao abrir o app: envia o que ficou sem conexão, menos o que já tem resposta mais nova no servidor.
async function enviaPendentes(rs){
 const pend=le(kPend(),[]);if(!pend.length)return [];
 const srv=new Map(rs.map(r=>[r.qid,Date.parse(r.atualizado)]));
 const novas=pend.filter(r=>r.user_id===uid&&!(srv.get(r.qid)>=Date.parse(r.atualizado)));
 if(!novas.length){guarda(kPend(),null);return []}
 try{await mandaLinhas(novas);guarda(kPend(),null)}catch(e){}
 return novas;
}
let crono=null;
function ligaCrono(){
 const liga=!!(prova&&prova.fim);if(!liga){clearInterval(crono);crono=null;return}
 if(!crono)crono=setInterval(()=>{if(!prova||!prova.fim)return;const falta=prova.fim-Date.now();
  if(falta<=0){if(prova.pronta)entregaProva(true);else if(!prova.erro)preparaProva();return}
  const el=$('#crono');if(el){el.textContent=fmtCrono(falta);el.classList.toggle('fim',falta<3e5)}},1000);
}

function leOpSim(){
 const f=$('#fSim');if(!f)return;const d=new FormData(f);
 if(d.has('n')){opSim.n=Math.min(200,Math.max(1,parseInt(d.get('n'),10)||20));opSim.quais=d.get('quais');opSim.gab=d.get('gab');opSim.cbr=d.has('cbr');opSim.img=d.has('img');
  const el=$('#simDisp');if(el)el.textContent=textoDisp()}
 else{if(d.has('fonte'))opSim.fonte=d.get('fonte');if(d.has('oficial'))opSim.oficial=d.get('oficial');opSim.crono=d.has('crono')}
 guarda('spacedrad-simop',opSim);
}
function textoDisp(){const n=candidatasAlea().length;return n?`${n.toLocaleString('pt-BR')} ${n===1?'questão disponível':'questões disponíveis'} com esses filtros.`:'Nenhuma questão com esses filtros.'}
function listaSims(l,abre){return l.map(s=>{const t=`<span class="t">${esc(s.nome)}<small>${fmtData(s.data)} · ${s.certas} de ${s.total}${s.brancos?` · ${s.brancos} em branco`:''} · ${fmtDur(s.ms)}</small></span><span class="st"><b>${pctSim(s)}%</b></span>`;
 return abre?`<button class="caprow" data-sim="ver" data-x="${esc(s.id)}">${t}</button>`:`<div class="caprow" style="cursor:default">${t}</div>`}).join('')}

function vSimulado(){
 if(!loaded||!dadosOk)return `<div class="card"><p class="mut">${offline?'Não consegui carregar os dados. Verifique a conexão.':'Carregando…'}</p></div>`;
 if(simOcupado)return `<div class="card"><p class="mut">Montando a prova…</p></div>`;
 if(prova)return vProva();
 if(simVer){const s=sims.find(x=>x.id===simVer.id);if(s)return vResultado(s);simVer=null}
 if(alea)return vAlea();
 if(offline)return `<div class="card"><p class="mut">Sem conexão. Recarregue a página quando a internet voltar para fazer um simulado.</p></div>`;
 if(!indice){if(!indiceErro)carregaIndice();return `<div class="card">${indiceErro?'<p>Não consegui carregar a lista de questões.</p><button class="btn p" data-sim="indice">Tentar de novo</button>':'<p class="mut">Carregando…</p>'}</div>`}
 const o=opSim,aba=o.aba==='alea'?'alea':'cbr';const op=(v,l,a)=>`<option value="${v}" ${a===v?'selected':''}>${esc(l)}</option>`;
 const chk=(n,v,l)=>`<label class="row"><input type="checkbox" class="chk" name="${n}" ${v?'checked':''}> ${l}</label>`;
 let h=`<div class="tabs"><button class="${aba==='cbr'?'on':''}" data-sim="aba" data-x="cbr">Simulado CBR</button><button class="${aba==='alea'?'on':''}" data-sim="aba" data-x="alea">Questões aleatórias</button></div>`;
 if(aba==='cbr'){
  if(!indice.provas[o.oficial])o.oficial='r22t';
  h+=`<div class="card"><div class="kicker">Escolha a prova</div>${Object.entries(MODELOS).map(([k,m])=>`<button class="opt${o.modelo===k?' sel':''}" aria-pressed="${o.modelo===k}" data-sim="modelo" data-x="${k}"><b>${m.nome}</b><br><span class="mut">${m.info}</span></button>`).join('')}
  <form id="fSim" class="simform">`;
  if(o.modelo==='oficial'){const n=contaPor(q=>q.p);h+=`<label>Prova<br><select name="oficial">${Object.entries(indice.provas).map(([k,p])=>op(k,`${p.nome} (${n[k]||0} questões)`,o.oficial)).join('')}</select></label><p class="mut">As questões anuladas ficam de fora. Nas provas de Neurorradiologia e de Ultrassonografia Geral, o tempo é de 3 minutos por questão.</p>`}
  else h+=`<label>Questões<br><select name="fonte">${op('cbr','Só questões oficiais do CBR',o.fonte)}${op('mista','Metade oficiais, metade próprias do SpacedRad',o.fonte)}</select></label><p class="mut">As áreas entram na proporção das provas de título já aplicadas. As questões que você ainda não respondeu vêm primeiro.</p>`;
  h+=`${chk('crono',o.crono,'Com cronômetro, como na prova')}<button type="button" class="btn p" data-sim="comecar">Começar simulado</button><p class="mut">O gabarito aparece só depois da entrega. O cronômetro continua correndo se você fechar o app.</p></form></div>`;
 }else{
  const ar=areasSel();
  h+=`<div class="card"><div class="kicker">Monte a sua lista</div><form id="fSim" class="simform"><div>Áreas<div class="row" style="margin-top:6px">${AREAS.map(a=>`<button type="button" class="btn${ar.includes(a.id)?' p':''}" aria-pressed="${ar.includes(a.id)}" data-sim="area" data-x="${a.id}">${esc(a.nome)}</button>`).join('')}</div></div>
  <label>Quantas questões (até 200)<br><input type="text" inputmode="numeric" name="n" value="${o.n}" style="flex:none"></label>
  <label>Quais<br><select name="quais">${op('todas','Todas',o.quais)}${op('novas','Só as que ainda não respondi',o.quais)}${op('erradas','Só as que já errei',o.quais)}</select></label>
  <label>Gabarito<br><select name="gab">${op('ja','A cada questão',o.gab)}${op('fim','Só no final',o.gab)}</select></label>
  ${chk('cbr',o.cbr,'Só provas do CBR')}${chk('img',o.img,'Só com imagem')}
  <p class="mut" id="simDisp">${textoDisp()}</p><button type="button" class="btn p" data-sim="sortear">Sortear questões</button><p class="mut">As áreas escolhidas entram em partes iguais.</p></form></div>`;
 }
 if(sims.length)h+=`<div class="card"><div class="kicker">Seus resultados</div>${listaSims(sims.slice(0,20),true)}</div>`;
 return h;
}
const contaPor=f=>{const o={};for(const q of todasQ){const k=f(q);if(k)o[k]=(o[k]||0)+1}return o};
const classeNum=(p,i)=>{const id=p.fila[i];return (p.resp[id]!==undefined?' feita':'')+(p.marc[id]?' marc':'')+(i===p.pos?' atual':'')};
function vProva(){
 const p=prova;
 if(!p.pronta){if(!p.erro)preparaProva();return `<div class="card"><div class="kicker">${esc(p.nome)}</div>${p.erro?'<p>Não consegui carregar as questões. Suas respostas estão guardadas neste aparelho.</p><button class="btn p" data-sim="recarregar">Tentar de novo</button>':'<p class="mut">Retomando a prova…</p>'}</div>`}
 const n=p.fila.length,feitas=p.fila.filter(id=>p.resp[id]!==undefined).length;
 let h=`<div class="provabar"><span class="t">${esc(p.nome)}</span>${p.fim?`<b id="crono" role="timer">${fmtCrono(p.fim-Date.now())}</b>`:''}<button class="btn" data-sim="entregar">Entregar</button></div>`;
 if(p.entregar){const m=p.fila.filter(id=>p.marc[id]).length;
  return h+`<div class="card"><h2>Entregar a prova?</h2><p>${feitas} de ${n} respondidas.${n-feitas?` ${n-feitas} em branco, que contam como erro na nota.`:''}${m?` ${m} ${m===1?'marcada':'marcadas'} para rever.`:''}</p><div class="row" style="margin-top:14px"><button class="btn p" data-sim="confirmar">Entregar e ver o resultado</button><button class="btn" data-sim="voltar">Voltar à prova</button><button class="btn" data-sim="descartar">Descartar sem gravar</button></div></div>`}
 const id=p.fila[p.pos],q=itemPorId(id),sel=p.livre?p.resp[id]:p.sel;
 h+=`<div class="card"><div class="row" style="justify-content:space-between"><span class="kicker">Questão ${p.pos+1} de ${n}</span>${p.livre?`<button class="btn" data-sim="marcar" aria-pressed="${!!p.marc[id]}">${p.marc[id]?'★ Marcada':'☆ Marcar para rever'}</button>`:''}</div>${imagemHTML(q,true)}<div style="margin:10px 0 4px;font-weight:500">${md(q.enunciado)}</div>
 ${q.opcoes.map((o,i)=>`<button class="opt${sel===i?' sel':''}" aria-pressed="${sel===i}" data-sim="resp" data-x="${i}">${String.fromCharCode(65+i)}) ${esc(o)}</button>`).join('')}`;
 if(p.livre)h+=`<div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn" data-sim="ir" data-x="${p.pos-1}" ${p.pos?'':'disabled'}>← Anterior</button>${p.pos+1<n?`<button class="btn p" data-sim="ir" data-x="${p.pos+1}">Próxima →</button>`:'<button class="btn p" data-sim="entregar">Entregar</button>'}</div></div>
 <div class="card"><div class="kicker">Questões</div><div class="nums">${p.fila.map((_,i)=>`<button class="num1${classeNum(p,i)}" data-sim="ir" data-x="${i}" aria-label="Questão ${i+1}${p.resp[p.fila[i]]!==undefined?', respondida':', em branco'}">${i+1}</button>`).join('')}</div></div>`;
 else h+=`<div class="row" style="justify-content:space-between;margin-top:12px"><span class="mut">Depois de salvar, não dá para voltar.</span><button class="btn p" id="simSalvar" data-sim="salvar" ${sel===undefined?'disabled':''}>${p.pos+1<n?'Salvar e avançar →':'Salvar e entregar'}</button></div></div>`;
 return h;
}
function vResultado(s){
 const st=x=>x[1]<0?'branco':x[2]?'certa':'errada';
 const nums=`<div class="nums">${s.itens.map((x,i)=>`<button class="num1 ${st(x)}${simVer.q===i?' atual':''}" data-sim="rever" data-x="${i}" aria-label="Questão ${i+1}, ${st(x)==='branco'?'em branco':st(x)}">${i+1}</button>`).join('')}</div>`;
 if(simVer.q!==null){
  const i=simVer.q,x=s.itens[i],q=itemPorId(x[0]);const {area,n}=partesId(x[0]);const ci=CAPI[ckey(area,n)];
  let h=`<div class="row" style="justify-content:space-between;margin-bottom:10px"><button class="btn" data-sim="ver" data-x="${esc(s.id)}">← Resultado</button><span class="mut">Questão ${i+1} de ${s.itens.length}${AREA[area]?' · '+esc(AREA[area].nome):''}</span></div><div class="card">`;
  if(!q)h+=simVer.falta?'<p>Não consegui carregar esta questão.</p>':'<p class="mut">Carregando…</p>';
  else if(hashQ(q)!==x[3])h+=`<p class="box">Esta questão foi reescrita depois do simulado (sua resposta na época: ${st(x)==='branco'?'em branco':st(x)}). Abaixo está a versão atual.</p>`+itemHTML(q,{i:q.correta,semSin:1}).replace('<b>✓ Correto.</b>','<b>Gabarito atual.</b>');
  else h+=itemHTML(q,{i:x[1]});
  return h+`<div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn" data-sim="rever" data-x="${i-1}" ${i?'':'disabled'}>← Anterior</button>${ci?`<button class="btn" data-cap="${area}/${n}">Abrir o capítulo</button>`:''}<button class="btn p" data-sim="rever" data-x="${i+1}" ${i+1<s.itens.length?'':'disabled'}>Próxima →</button></div></div><div class="card">${nums}</div>`;
 }
 const p=pctSim(s);const passou=100*s.certas/s.total>=s.corte;
 let h=`<div class="row" style="margin-bottom:10px"><button class="btn" data-v="simulado">← Simulados</button></div><div class="card"><div class="kicker">${esc(s.nome)} · ${fmtData(s.data)}</div><h2>${p}% de acerto</h2>`;
 if(s.corte)h+=`<p>${passou?`Acima do mínimo de ${s.corte}% exigido pelo CBR nesta prova.`:`Abaixo do mínimo de ${s.corte}% exigido pelo CBR nesta prova.`}</p>`;
 else if(/^r\d$/.test(s.tipo))h+=`<p class="mut">Na avaliação anual não há mínimo por prova. O CBR pede média de 70% nas três avaliações (R1, R2 e R3).</p>`;
 h+=`<p class="mut">Tempo: ${fmtDur(s.ms)}${s.min?' de '+fmtDur(s.min*6e4):''}</p></div>
 <div class="stat"><div><b>${s.certas}</b><span>certas</span></div><div><b>${s.total-s.certas-s.brancos}</b><span>erradas</span></div><div><b>${s.brancos}</b><span>em branco</span></div></div>
 <div class="card"><div class="kicker">Por área</div>${AREAS.filter(a=>s.areas[a.id]).map(a=>{const [c,t]=s.areas[a.id],v=Math.round(100*c/t);return `<div class="bar"><span class="n">${esc(a.nome)}</span><span class="b"><i class="${v<50?'lo':v<70?'md':''}" style="width:${v}%"></i></span><span class="v">${v}% · ${c} de ${t}</span></div>`}).join('')}</div>
 <div class="card"><div class="kicker">Gabarito comentado · toque no número</div>${nums}<p class="mut" style="margin-top:10px">Verde: certa. Vermelho: errada. Cinza: em branco. As respondidas entraram na sua Revisão: as erradas voltam amanhã.</p></div>`;
 return h;
}
function vAlea(){
 const p=alea;
 if(p.pos>=p.fila.length)return `<div class="card"><h2>${p.certas} de ${p.fila.length} certas</h2><p class="mut">As erradas voltam amanhã na Revisão; as certas, em alguns dias.</p><div class="row"><button class="btn p" data-sim="sortear">Sortear outras ${opSim.n}</button><button class="btn" data-sim="sair">Mudar os filtros</button></div></div>`;
 const q=itemPorId(p.fila[p.pos]),r=p.resp[q.id]||null,a=AREA[partesId(q.id).area];
 return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="mut">${p.pos+1} de ${p.fila.length} · ${p.certas} certas${a?' · '+esc(a.nome):''}</span><button class="btn" data-sim="sair">Encerrar</button></div><div class="card">${itemHTML(q,r)}${rodapeItem(q,r,p.pos+1>=p.fila.length)}</div>`;
}
function abreRevisaoSim(i){
 const s=sims.find(x=>x.id===simVer.id);if(!s||i<0||i>=s.itens.length)return;
 simVer={id:s.id,q:i};const v=simVer,id=s.itens[i][0];resetFiltro();
 if(!itemPorId(id))carregaCapsDe([id]).catch(()=>{}).then(()=>{if(simVer===v){v.falta=!itemPorId(id);render()}});
}
function cliqueSim(ac,d){
 const p=prova,x=d.x;let topo=true;
 if(ac==='aba'){leOpSim();opSim.aba=x;guarda('spacedrad-simop',opSim)}
 else if(ac==='modelo'){leOpSim();opSim.modelo=x;guarda('spacedrad-simop',opSim);topo=false}
 else if(ac==='area'){leOpSim();const s=new Set(areasSel());if(s.has(x)&&s.size>1)s.delete(x);else s.add(x);opSim.areas=s.size===AREAS.length?null:[...s];guarda('spacedrad-simop',opSim);topo=false}
 else if(ac==='indice'){indiceErro=false}
 else if(ac==='comecar'){leOpSim();comecaSim();return}
 else if(ac==='sortear'){comecaAlea();return}
 else if(ac==='sair'){alea=null}
 else if(ac==='ver'){simVer={id:x,q:null};if(rota.v!=='simulado'){ir({v:'simulado'});return}}
 else if(ac==='rever')abreRevisaoSim(+x);
 else if(!p)return;
 else if(ac==='recarregar')p.erro=false;
 else if(ac==='resp'){ // só troca as classes, para a página não pular
  const i=+x;if(p.livre)p.resp[p.fila[p.pos]]=i;else p.sel=i;guardaProva();
  document.querySelectorAll('[data-sim=resp]').forEach(b=>{const on=+b.dataset.x===i;b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)});
  const c=document.querySelector('.num1.atual');if(c)c.classList.add('feita');const s=$('#simSalvar');if(s)s.disabled=false;return}
 else if(ac==='marcar'){const id=p.fila[p.pos];if(p.marc[id])delete p.marc[id];else p.marc[id]=1;guardaProva();topo=false}
 else if(ac==='ir'){const i=+x;if(!p.livre||i<0||i>=p.fila.length)return;p.pos=i;guardaProva();resetFiltro()}
 else if(ac==='salvar'){if(p.livre||p.sel===undefined)return;p.resp[p.fila[p.pos]]=p.sel;delete p.sel;if(p.pos+1>=p.fila.length){guardaProva();entregaProva();return}p.pos++;guardaProva();resetFiltro()}
 else if(ac==='entregar')p.entregar=true;
 else if(ac==='voltar')p.entregar=false;
 else if(ac==='confirmar'){entregaProva();return}
 else if(ac==='descartar'){prova=null;guarda(kRasc(),null)}
 render();if(topo)window.scrollTo(0,0);
}

function atualizaBadge(){const n=devidas().length,b=$('#due');if(!b)return;b.hidden=!n;b.textContent=n}
function medeHdr(){const h=document.querySelector('header');if(h)document.documentElement.style.setProperty('--hdr',h.offsetHeight+'px')}
window.addEventListener('resize',medeHdr);
function render(){
 if(!usuario){$('#nav').hidden=true;$('#main').innerHTML=vPortao();const fl=$('#flogin');if(fl)fl.onsubmit=entrar;return}
 $('#nav').hidden=false;
 if(rota.v==='painel'&&!dono)rota={v:'areas'};
 const nv=rota.v==='area'||rota.v==='cap'?'areas':rota.v;
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===nv));
 $('#navPainel').hidden=!dono;
 $('#sub').innerHTML=`${esc(usuario.email||'')} · ${Object.keys(concluidos()).length} capítulos concluídos · <button class="lnk" data-senha="1">${usuario.user_metadata&&usuario.user_metadata.rev_senha?'Trocar senha':'Criar senha'}</button> · <button class="lnk" data-logout="1">Sair</button>`;
 if(rota.v==='cap'&&!caps[ckey(rota.area,rota.n)]&&CAPI[ckey(rota.area,rota.n)])carregaCap(rota.area,rota.n).then(render).catch(()=>aviso('Não consegui abrir o capítulo.'));
 document.documentElement.dataset.area=rota.area||'';$('#main').innerHTML=({areas:vAreas,area:vArea,cap:vCap,revisao:vRevisao,simulado:vSimulado,desempenho:vDesempenho,painel:vPainel}[rota.v]||vAreas)();
 aplicaFiltro();atualizaBadge();medeHdr();ligaCrono();
}
function ir(r){rota=r;pratica=r.v==='cap'?pratica:null;try{history.replaceState(null,'','#'+hashDe(r))}catch(e){}render();window.scrollTo(0,0)}

// ---------- eventos ----------
const filtro={b:100,c:100,inv:false};
function aplicaFiltro(){const i=$('#qimg');if(i)i.style.filter=`brightness(${filtro.b}%) contrast(${filtro.c}%)${filtro.inv?' invert(1)':''}`}
function resetFiltro(){filtro.b=100;filtro.c=100;filtro.inv=false}
document.addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.f;if(f){filtro[f]=+e.target.value;aplicaFiltro()}
 const c=e.target.dataset&&e.target.dataset.sinc;if(c&&sinForm){sinForm[c]=e.target.value;const b=document.querySelector('[data-sin=enviar]');if(b)b.disabled=!sinForm.motivo||!!sinForm.envia}});
document.addEventListener('change',e=>{const d=e.target.dataset||{};if(e.target.closest('#fSim')){leOpSim();return}if(d.soimg||d.socbr){const c=caps[pratica.chave];pratica=montaPratica(pratica.chave,'q',c,d.soimg?e.target.checked:pratica.soImg,d.socbr?e.target.checked:pratica.soCbr);render()}});
document.addEventListener('submit',async e=>{
 if(e.target.id==='fCfg'){e.preventDefault();const f=new FormData(e.target);const num=(v,lo,hi,d)=>{v=parseInt(v,10);return isNaN(v)?d:Math.min(hi,Math.max(lo,v))};
  const c={ret:+f.get('ret')||0.9,revDia:num(f.get('revDia'),0,2000,100),sessao:num(f.get('sessao'),5,200,30),max:+f.get('max')||365};
  try{localStorage.setItem('spacedrad-cfg',JSON.stringify(c))}catch(_){}
  if(usuario)usuario={...usuario,user_metadata:{...(usuario.user_metadata||{}),rev_cfg:c}};
  if(sb&&uid){const {error}=await sb.auth.updateUser({data:{rev_cfg:c}});if(error)aviso('Ajustes salvos só neste aparelho.')}
  verAjustes=false;rev=null;render();return}
 if(e.target.id!=='fSenha')return;e.preventDefault();
 const a=$('#senha1').value,b=$('#senha2').value,m=$('#smsg');
 if(a.length<8){m.textContent='Use pelo menos 8 caracteres.';return}
 if(a!==b){m.textContent='As senhas não conferem.';return}
 m.textContent='Salvando…';
 const {data,error}=await sb.auth.updateUser({password:a,data:{rev_senha:true}});
 if(error){m.textContent='Não consegui salvar: '+error.message;return}
 if(data&&data.user)usuario=data.user;pularSenha=true;aviso('Senha criada. Da próxima vez, entre com e-mail e senha.');render();
});
document.addEventListener('click',e=>{
 if(e.target.closest('#zoom')){$('#zoom').hidden=true;return}
 if(e.target.dataset&&e.target.dataset.semsenha){pularSenha=true;render();return}
 if(e.target.dataset&&e.target.dataset.senha){pularSenha=false;if(usuario.user_metadata)usuario={...usuario,user_metadata:{...usuario.user_metadata,rev_senha:false}};ir({v:'areas'});return}
 if(e.target.dataset&&e.target.dataset.modo){modoLogin=e.target.dataset.modo;render();return}
 const fig=e.target.closest('[data-zoomfig]');if(fig){abreZoomFig(fig);return}
 const t=e.target.closest('button,img,tr.al');if(!t)return;
 const d=t.dataset;
 if(d.logout){sair();return}
 if(d.zoomsrc){abreZoom(t.src);return}
 if(d.zoom){const i=$('#qimg');if(i)abreZoom(i.src,i.style.filter);return}
 if(d.inv){filtro.inv=!filtro.inv;aplicaFiltro();return}
 if(d.sin!==undefined){cliqueSin(d.sin,d);return}
 if(d.sim!==undefined){cliqueSim(d.sim,d);return}
 if(d.v){if(d.v==='revisao')rev=null;if(d.v==='simulado'){simVer=null;if(alea&&alea.pos>=alea.fila.length)alea=null}if(d.v==='painel'&&dono)carregaPainel();ir({v:d.v});return}
 if(d.area){ir({v:'area',area:d.area});return}
 if(d.cap){const [a,n]=d.cap.split('/');pratica=null;ir({v:'cap',area:a,n:+n,aba:'resumo'});return}
 if(d.aba){ir({...rota,aba:d.aba});return}
 if(d.concluir){marcarCap(d.concluir,!concluidos()[d.concluir]);return}
 if(d.refazer!==undefined){const c=caps[pratica.chave];if(d.refazer==='1'){const lst=pratica.tipo==='f'?c.flash:c.questoes;pratica={...montaPratica(pratica.chave,pratica.tipo,c,pratica.soImg,pratica.soCbr),fila:filtraLst(lst,pratica.soImg,pratica.soCbr).map(q=>q.id)}}else pratica=montaPratica(pratica.chave,pratica.tipo,c,pratica.soImg,pratica.soCbr);render();return}
 if(d.prox){const a=alvoAtual();if(a){a.pos++;resetFiltro();render();window.scrollTo(0,0)}return}
 if(d.novarev){rev=null;render();return}
 if(d.aluno){alunoAberto=alunoAberto===d.aluno?null:d.aluno;render();return}
 if(d.ajustes!==undefined){verAjustes=d.ajustes==='1';render();return}
 if(d.rev){const a=alvoAtual();if(a){a.resp[chaveResp(a,d.rev)]={rev:true};render()}return}
 if(d.nota!==undefined){const a=alvoAtual();const q=itemPorId(d.q);if(!a||!q)return;const k=chaveResp(a,q.id);const r=a.resp[k];if(!r||r.n!==undefined)return;const g=+d.nota;r.n=g;if(g!==3)salvar(q.id,true,{i:r.i,troca:1,...(a===rev?{rv:1}:{})},g);a.pos++;resetFiltro();render();window.scrollTo(0,0);return}
 if(d.grade!==undefined){const a=alvoAtual();const q=itemPorId(d.q);if(!a||!q)return;const k=chaveResp(a,q.id);const r=a.resp[k]||{rev:true};if(r.g!==undefined)return;const g=+d.grade;r.g=g>1?1:0;r.n=g;a.resp[k]=r;if(r.g)a.certas++;salvar(q.id,g>1,a===rev?{rv:1}:{},g);reaprender(a,q.id,g);a.pos++;resetFiltro();render();window.scrollTo(0,0);return}
 if(t.classList.contains('opt')){
  const a=alvoAtual();const q=itemPorId(d.q);if(!a||!q)return;const k=chaveResp(a,q.id);if(a.resp[k])return;const i=+d.i;
  a.resp[k]={i};const ok=i===q.correta;if(ok)a.certas++;salvar(q.id,ok,{i,...(a===rev?{rv:1}:{})});reaprender(a,q.id,ok?3:1);render();
 }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#zoom').hidden=true;
 else if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.zoomfig){e.preventDefault();abreZoomFig(e.target)}});
window.addEventListener('hashchange',()=>{const r=lerRota();if(hashDe(r)!==hashDe(rota)){rota=r;if(r.v==='revisao')rev=null;render()}});
let modoLogin='senha';
async function entrar(ev){
 ev.preventDefault();if(!sb)return;const email=$('#email').value.trim(),msg=$('#lmsg');if(!email)return;
 if(modoLogin==='senha'){
  const senha=$('#senha').value;if(!senha)return;msg.textContent='Entrando…';
  const {error}=await sb.auth.signInWithPassword({email,password:senha});
  msg.textContent=error?(/invalid/i.test(error.message)?'E-mail ou senha incorretos. Se ainda não criou senha, use "Primeiro acesso ou esqueci a senha".':'Não consegui entrar: '+error.message):'';
  return}
 msg.textContent='Enviando…';
 const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});
 if(error){msg.textContent='Não consegui enviar: '+error.message;return}
 msg.innerHTML=`Enviamos um e-mail para <b>${esc(email)}</b>. Toque no link ou digite aqui o código que veio nele. Depois de entrar, você cria a senha nova.<form id="fcod" style="margin-top:10px"><input id="cod" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Código do e-mail" style="width:100%;letter-spacing:.2em"><div class="row" style="margin-top:10px"><button class="btn p" type="submit" style="width:100%">Entrar</button></div></form><span id="cmsg"></span>`;
 $('#fcod').onsubmit=async e=>{e.preventDefault();const token=$('#cod').value.replace(/\D/g,''),cm=$('#cmsg');if(token.length<6){cm.textContent='Digite o código completo.';return}
  cm.textContent='Verificando…';const {error:er}=await sb.auth.verifyOtp({email,token,type:'email'});
  cm.textContent=er?'Código inválido ou expirado. Peça um novo.':'';if(!er)pularSenha=false};
}
async function sair(){await fila;await sb.auth.signOut();usuario=null;uid=null;meu={};perfil=null;dono=false;alunos={};pratica=null;rev=null;sims=[];sinais={};sinTodos=[];sinForm=null;sinVer=null;prova=null;alea=null;simVer=null;rota={v:'areas'};render()}
function vPortao(){
 if(authFalhou)return `<div class="card"><h2>Não foi possível carregar o login</h2><p class="mut">Verifique a conexão e recarregue a página.</p></div>`;
 if(!authPronto)return `<div class="card"><p class="mut">Carregando…</p></div>`;
 const s=modoLogin==='senha';
 return `<div class="card"><div class="kicker">SpacedRad</div><h2>${s?'Entrar':'Primeiro acesso ou esqueci a senha'}</h2><p class="mut">${s?'Entre com seu e-mail e senha. É o mesmo login do Neurorradio.':'Enviamos um código para o seu e-mail. Depois de entrar, você cria ou troca a senha.'}</p>
 <form id="flogin" class="row" style="flex-direction:column;align-items:stretch;max-width:420px"><input style="flex:none" type="email" id="email" required placeholder="seu@email.com" autocomplete="email">${s?'<input style="flex:none" type="password" id="senha" required placeholder="Senha" autocomplete="current-password">':''}<button class="btn p" type="submit">${s?'Entrar':'Enviar código'}</button></form><p class="mut" id="lmsg"></p>
 <p style="margin-top:6px"><button class="lnk" data-modo="${s?'codigo':'senha'}">${s?'Primeiro acesso ou esqueci a senha':'Já tenho senha: entrar com senha'}</button></p>
 <p class="mut" style="font-size:13px">Você é identificado pelo e-mail. Guardamos o e-mail, os capítulos concluídos e suas respostas; o preceptor vê o seu desempenho para acompanhar a residência.</p></div>`;
}

render();
(async()=>{
 try{AREAS=await getJSON('data/areas.json');AREA=Object.fromEntries(AREAS.map(a=>[a.id,a]));
  for(const a of AREAS)for(const p of a.partes)for(const c of p.caps)CAPI[ckey(a.id,c.n)]={...c,area:a.id,parte:p.id};dadosOk=true}catch(e){offline=true}
 try{revisoes=await getJSON('data/sinalizacoes.json')}catch(e){}
 if(!(CFG.supabaseUrl&&CFG.supabaseAnonKey)){authFalhou=true;render();return}
 try{
  await new Promise((ok,err)=>{const x=document.createElement('script');x.src='vendor/supabase.js';x.onload=ok;x.onerror=err;document.head.appendChild(x)});
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey);
  const {data}=await sb.auth.getSession();usuario=data.session&&data.session.user||null;uid=usuario&&usuario.id;
  sb.auth.onAuthStateChange((_ev,sess)=>{const u=sess&&sess.user||null;const novo=u&&(!usuario||u.id!==usuario.id);usuario=u;uid=u&&u.id;if(novo)pull();else render()});
  authPronto=true;if(usuario)pull();else render();
 }catch(e){sb=null;authFalhou=true;render()}
})();
}
