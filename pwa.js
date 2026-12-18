// SpacedRad: instalação como app (Android/Chrome: botão; iPhone/iPad Safari: guia com seta).
(function(){
 if('serviceWorker' in navigator) window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
 const instalado=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 if(instalado)return;
 const K='spacedrad-instalar-fechado';
 const fechadoRecente=()=>{const t=+localStorage.getItem(K)||0;return Date.now()-t<7*864e5;};
 const css=`#pwa{position:fixed;left:12px;right:12px;bottom:12px;z-index:50;max-width:480px;margin:0 auto;background:#16222b;color:#eef2f4;border:1px solid #2c3b47;border-radius:16px;box-shadow:0 10px 30px #0007;padding:14px 16px;font:15px/1.45 system-ui,sans-serif;display:flex;gap:12px;align-items:center}
#pwa img{width:44px;height:44px;border-radius:10px;flex:none}#pwa .t{flex:1}#pwa b{display:block;font-size:16px;margin-bottom:2px}
#pwa button{font:inherit;border:0;border-radius:10px;padding:9px 14px;cursor:pointer}#pwa .ins{background:#6d8cff;color:#0b1220;font-weight:700}#pwa .x{background:transparent;color:#9fb0bd;padding:6px 8px;font-size:20px;line-height:1}
#pwa svg.sh{display:inline-block;width:18px;height:18px;vertical-align:-3px;margin:0 2px}
#pwa.ios:after{content:"";position:absolute;left:50%;bottom:-11px;margin-left:-10px;border:10px solid transparent;border-bottom:0;border-top-color:#16222b}
#pwa.ipad{top:12px;bottom:auto;right:12px;left:auto}#pwa.ipad:after{display:none}`;
 const share='<svg class="sh" viewBox="0 0 24 24" fill="none" stroke="#6d8cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
 function mostrar(html,cls){
  if(document.getElementById('pwa'))return;
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  const d=document.createElement('div');d.id='pwa';if(cls)d.className=cls;
  d.innerHTML='<img src="icone-180.png" alt=""><div class="t">'+html+'</div><button class="x" aria-label="Fechar">×</button>';
  d.querySelector('.x').onclick=()=>{localStorage.setItem(K,Date.now());d.remove();};
  document.body.appendChild(d);return d;
 }
 // Android, Chrome e Edge no computador: o navegador avisa que dá para instalar.
 window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();if(fechadoRecente())return;
  const d=mostrar('<b>Instale o SpacedRad</b>Abra direto da tela inicial, como um app.');
  if(!d)return;
  const b=document.createElement('button');b.className='ins';b.textContent='Instalar app';
  d.insertBefore(b,d.querySelector('.x'));
  b.onclick=async()=>{e.prompt();try{await e.userChoice;}catch(_){}d.remove();};
 });
 window.addEventListener('appinstalled',()=>{const d=document.getElementById('pwa');if(d)d.remove();});
 // iPhone e iPad: a Apple não permite botão; mostra o passo a passo.
 const ua=navigator.userAgent;
 const ipad=/iPad/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const ios=/iPhone|iPod/.test(ua)||ipad;
 const safari=/Safari/.test(ua)&&!/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua);
 if(ios&&!fechadoRecente()){
  window.addEventListener('load',()=>setTimeout(()=>{
   if(safari) mostrar('<b>Instale o SpacedRad</b>Toque em '+share+' <b style="display:inline">Compartilhar</b> '+(ipad?'(no alto)':'(embaixo)')+' e depois em <b style="display:inline">Adicionar à Tela de Início</b>.',ipad?'ipad':'ios');
   else mostrar('<b>Instale o SpacedRad</b>Abra este site no <b style="display:inline">Safari</b> para adicioná-lo à Tela de Início.');
  },1500));
 }
})();
