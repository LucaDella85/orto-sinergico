/* ---------- lavagna: orto in scala, misure in cm ----------
 prose/{id}.geo      {x,y,w,h,r}  angolo in alto a sinistra, lati, rotazione in gradi attorno a quell'angolo
 prose/{id}.impianti [{id,c,anno,st:[stagioni],a:{x,y,w,h}|null,df,dp,gira,sf,p:[x,y,x,y…]|null,data,note}]
   a presente = piante a file, calcolate da df (tra le file) e dp (sulla fila); p presente = posizioni segnate a mano
   coordinate relative alla prosa, così le piante la seguono quando si sposta
 prose/{id}.lavAgg   voci del piano aggiunte dalla lavagna ("anno|stagione|coltura")
 config/lavagna      {largo,lungo}
 Gli oggetti non si modificano mai sul posto: si sostituiscono, così "Annulla" può tenere i riferimenti. */
const TINTE={aglio:'#8d7bb5',agretti:'#3f9c6a',barbabietole:'#9b1f4f',basilico:'#2f9e44',biete:'#c2255c',calendula:'#f08c00',carote:'#e8590c','cavoletto-bruxel':'#5c940d',cavolfiori:'#a08c5b','cavolo-broccolo':'#2b8a3e','cavolo-cappuccio':'#66a80f','cavolo-fioraro':'#4c8c4a','cavolo-nero':'#23634a','cavolo-pachoi':'#74a33a','cavolo-riccio':'#37795a','cavolo-verza':'#0b8f6a',ceci:'#b58a3c',cetrioli:'#1f8f4e',cicoria:'#4a7fb5','cime-di-rapa':'#8a9a1b',cipolle:'#b0527c',fagioli:'#8c4a2f',fagiolini:'#4f9d2f',fave:'#6b8e23',finocchi:'#5aa9a0',fragole:'#e03131',lattuga:'#6fbf2a',mais:'#d9a400',melanzane:'#5f3dc4',meloni:'#d98324',nasturzio:'#f4511e',patate:'#a9743a',peperoni:'#d6336c',piselli:'#37b24d',pomodori:'#d62828',porri:'#4d908e',prezzemolo:'#1b7f3b',radicchio:'#86203f',rape:'#a64ca6',ravanelli:'#e64980',rucola:'#4b8b1d',sedano:'#6aa84f',senape:'#c9a800',spinaci:'#1f7a4d',tagete:'#e67700',topinambur:'#c99700',zucca:'#e8740c',zucchina:'#2e7d32'};
const tinta=c=>TINTE[c]||'#6b7280';
const CAMM=45,VICINE={p1:'p0',p4b:'p4a',p7:'p6'}; // nel file di Luca queste coppie non hanno camminamento in mezzo
const MODI={muovi:'Muovi',prosa:'Prosa',file:'File',punti:'Piante',gomma:'Gomma'};
const ICO={muovi:'<path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',prosa:'<rect x="6" y="3" width="8" height="18" rx="1.5"/><path d="M19 9v6M16 12h6"/>',file:'<path d="M7 4v.01M7 9.300v.01M7 14.600v.01M7 20v.01M17 4v.01M17 9.300v.01M17 14.600v.01M17 20v.01" stroke-width="4"/>',punti:'<path d="M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 10c0-3 2.500-5 7-5 0 4-3 6-7 6"/>',gomma:'<path d="M4 15L14 5l6 6-9 9H8zM9 10l6 6M11 20h9"/>'};
const L={modo:'muovi',st:(m=>m<5||m>8?'primavera':m<7?'estate':'autunno')(today.getMonth()),sel:null,c:null,df:30,dp:30,v:null,g:null,punt:new Map,undo:[],pend:{},coda:{},tim:{},info:''};
const cm=v=>String(Math.round(v*10)/10).replace('.',',');
const metri=v=>String(Math.round(v)/100).replace('.',',')+' m';
const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
const media=s=>{const m=String(s??'').match(/\d+(?:[.,]\d+)?/g);return m?m.map(x=>+x.replace(',','.')).reduce((a,b)=>a+b)/m.length:null};
const numero=s=>{const v=parseFloat(String(s).replace(',','.'));return Number.isFinite(v)?v:null};
const sesto=c=>{const m=(byId[c]?.dist||'').split('x').map(Number);return m[0]>0&&m[1]>0?m:null};
const nuovoId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const ordinate=()=>[...S.prose].sort((a,b)=>(a.ordine??99)-(b.ordine??99));
const prosaDi=id=>S.prose.find(p=>p.id===id);

/* disposizione: finché una prosa non è stata posata, la metto accanto alle altre con le misure registrate */
function posa(){const G={},l=ordinate();let x=50,prima=null;
 l.forEach(p=>{if(p.geo){G[p.id]=p.geo;x=Math.max(x,p.geo.x+(p.geo.r?Math.max(p.geo.w,p.geo.h):p.geo.w)+CAMM)}});
 l.forEach(p=>{if(p.geo)return;if(prima&&VICINE[p.id]===prima)x-=CAMM;const w=media(p.larghezza)||90,h=media(p.lunghezza)||950;G[p.id]={x,y:50,w,h,r:0};x+=w+CAMM;prima=p.id});return G}
const geo=p=>p.geo||posa()[p.id];
function orto(){if(S.lav?.largo)return S.lav;let a=400,b=400;const G=posa();Object.values(G).forEach(g=>[[0,0],[g.w,0],[0,g.h],[g.w,g.h]].forEach(([x,y])=>{const[X,Y]=fuori(g,x,y);a=Math.max(a,X);b=Math.max(b,Y)}));return{largo:Math.ceil((a+50)/50)*50,lungo:Math.ceil((b+50)/50)*50}}
function fuori(g,x,y){const t=(g.r||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return[g.x+x*c-y*s,g.y+x*s+y*c]}
function dentro(g,X,Y){const t=(g.r||0)*Math.PI/180,c=Math.cos(t),s=Math.sin(t),dx=X-g.x,dy=Y-g.y;return[dx*c+dy*s,-dx*s+dy*c]}

/* salvataggio: le modifiche si vedono subito e si scrivono raggruppate, una scrittura per volta per prosa */
function vivo(pid,o){const p=prosaDi(pid);if(!p)return;Object.assign(p,o);L.pend[pid]={...L.pend[pid],...o}}
function salva(pid){clearTimeout(L.tim[pid]);L.tim[pid]=setTimeout(()=>spedisci(pid),350)}
function spedisci(pid){clearTimeout(L.tim[pid]);return L.coda[pid]=(L.coda[pid]||Promise.resolve()).then(async()=>{const d=L.pend[pid];if(!d||!S.db)return;
 try{await S.db.doc('prose/'+pid).update(d);const r=L.pend[pid];if(r){for(const k in d)if(r[k]===d[k])delete r[k];if(!Object.keys(r).length)delete L.pend[pid];else salva(pid)}if(L.err){L.err=0;flash('')}}
 catch(x){if(!prosaDi(pid)){delete L.pend[pid];return}L.err=1;flash('Lavagna non salvata, riprovo tra poco');clearTimeout(L.tim[pid]);L.tim[pid]=setTimeout(()=>spedisci(pid),8000)}})}
const tutto=()=>Object.keys(L.pend).forEach(spedisci);
addEventListener('pagehide',tutto);document.addEventListener('visibilitychange',()=>{if(document.hidden)tutto()});
function puo(){if(S.db)return true;dico('Archivio non raggiungibile: la lavagna si può solo guardare.');return false}
const foto=p=>({geo:geo(p),impianti:p.impianti||[],piano:p.piano||{},lavAgg:p.lavAgg||[],larghezza:p.larghezza||'',lunghezza:p.lunghezza||''});
/* alla prima modifica fisso la posizione di tutte, così spostarne una non trascina le altre */
function fissa(){const G=posa(),o=orto();S.prose.forEach(p=>{if(!p.geo){vivo(p.id,{geo:G[p.id]});salva(p.id)}});if(!S.lav?.largo)salvaOrto(o)}
function salvaOrto(o){S.lav={largo:o.largo,lungo:o.lungo};S.db?.doc('config/lavagna').set({...S.lav}).catch(()=>flash('Misure dell’orto non salvate'))}
function segna(x){L.undo.push(x);if(L.undo.length>60)L.undo.shift()}
/* cambia una prosa registrando il passo per Annulla */
function cambia(pid,o){const p=prosaDi(pid);if(!p||!puo())return;fissa();segna({pid,f:foto(p)});vivo(pid,o);salva(pid)}
const misure=g=>({geo:g,larghezza:String(Math.round(Math.min(g.w,g.h))),lunghezza:String(Math.round(Math.max(g.w,g.h)))});
async function annulla(){const u=L.undo.pop();if(!u)return dico('Niente da annullare.');
 if(u.lav)salvaOrto(u.lav);
 else if(u.crea){S.prose=S.prose.filter(p=>p.id!==u.crea);clearTimeout(L.tim[u.crea]);delete L.pend[u.crea];L.coda[u.crea]=(L.coda[u.crea]||Promise.resolve()).then(()=>S.db.doc('prose/'+u.crea).delete()).catch(()=>flash('Annullamento non salvato'));L.sel=null}
 else if(prosaDi(u.pid)){vivo(u.pid,u.f);salva(u.pid)}
 dico('Annullato.');lavAgg()}

/* impianti: il piano delle prose resta allineato, così consociazioni e rotazioni contano anche ciò che si disegna */
function conImpianti(p,nuovi){const K=l=>new Set(l.flatMap(i=>i.st.map(s=>i.anno+'|'+s+'|'+i.c)));const a=K(p.impianti||[]),b=K(nuovi),piano=structuredClone(p.piano||{}),agg=new Set(p.lavAgg||[]);
 b.forEach(k=>{if(a.has(k))return;const[y,s,...c]=k.split('|'),n=c.join('|'),l=((piano[y]??={})[s]??=[]);if(!l.includes(n)){l.push(n);agg.add(k)}});
 a.forEach(k=>{if(b.has(k)||!agg.has(k))return;agg.delete(k);const[y,s,...c]=k.split('|'),n=c.join('|');if(piano[y]?.[s])piano[y][s]=piano[y][s].filter(x=>x!==n)});
 return{impianti:nuovi,piano,lavAgg:[...agg]}}
const visti=p=>(p.impianti||[]).filter(i=>i.anno===ANNO&&i.st.includes(L.st));
const metti=(p,im)=>{const l=p.impianti||[];return l.some(i=>i.id===im.id)?l.map(i=>i.id===im.id?im:i):[...l,im]};
const cambiaIm=(p,im,o)=>cambia(p.id,conImpianti(p,metti(p,{...im,...o})));
function togliIm(p,im){cambia(p.id,conImpianti(p,(p.impianti||[]).filter(i=>i.id!==im.id)));if(L.sel?.i===im.id)L.sel={p:p.id}}
const MEMO=new WeakMap;
function ritaglio(a,g){const x=lim(a.x,0,g.w),y=lim(a.y,0,g.h);return{x,y,w:Math.min(a.x+a.w,g.w)-x,h:Math.min(a.y+a.h,g.h)-y}}
/* posizioni delle piante, coppie [x,y] relative alla prosa */
function piante(im,g){const k=g.w+'x'+g.h,m=MEMO.get(im);if(m?.k===k)return m.v;let v=[];
 if(im.p){for(let i=0;i<im.p.length;i+=2)if(im.p[i]<=g.w&&im.p[i+1]<=g.h)v.push([im.p[i],im.p[i+1]])}
 else if(im.a){const a=ritaglio(im.a,g);if(a.w>0&&a.h>0){const vert=(g.h>=g.w)!==!!im.gira,W=vert?a.w:a.h,H=vert?a.h:a.w,q=(l,d)=>l>20?Math.floor((l-20)/d+1e-6)+1:1;
  const n=q(W,im.df),n2=q(H,im.dp),u0=(W-(n-1)*im.df)/2,t0=(H-(n2-1)*im.dp)/2;
  for(let i=0;i<n;i++)for(let j=0;j<n2&&v.length<4000;j++){const u=u0+i*im.df,t=t0+j*im.dp+(im.sf&&i%2?im.dp/2:0);if(t<=H)v.push(vert?[a.x+u,a.y+t]:[a.x+t,a.y+u])}}}
 MEMO.set(im,{k,v});return v}
function spazio(im,g){if(im.a)return Math.min(im.df,im.dp);const s=sesto(im.c);return s?Math.min(...s):30}
function riquadro(im,g){if(im.a&&!im.p)return ritaglio(im.a,g);const v=piante(im,g);if(!v.length)return{x:0,y:0,w:0,h:0};const X=v.map(p=>p[0]),Y=v.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y);return{x:x-8,y:y-8,w:Math.max(...X)-x+16,h:Math.max(...Y)-y+16}}
function distMedia(v){if(v.length<2)return null;const c=v.length>300?v.filter((_,i)=>i%Math.ceil(v.length/300)===0):v;return c.reduce((t,a)=>t+v.reduce((m,b)=>a===b?m:Math.min(m,Math.hypot(a[0]-b[0],a[1]-b[1])),1e9),0)/c.length}
const quante=n=>n+(n===1?' pianta':' piante');
function distTxt(im,g){if(im.a)return cm(im.df)+'×'+cm(im.dp)+' cm';const d=distMedia(piante(im,g));return d?'circa '+cm(Math.round(d))+' cm tra le piante':'pianta singola'}
/* riga riassuntiva nelle schede delle prose */
function suLavagna(p,st){const l=(p.impianti||[]).filter(i=>i.anno===ANNO&&i.st.includes(st));if(!l.length)return'';const g=geo(p);return`<div class="prev"><a href="#lavagna">Sulla lavagna</a>: ${l.map(i=>`${esc(nome(i.c))} ${quante(piante(i,g).length)} (${distTxt(i,g)})`).join(', ')}</div>`}

/* ---------- vista ---------- */
const segProse=v=>`<div class="seg" role="group" aria-label="Vista delle prose"><a href="#prose" ${v==='prose'?'aria-current="true"':''}>Schede</a><a href="#lavagna" ${v==='lavagna'?'aria-current="true"':''}>Lavagna</a></div>`;
const bSvg=i=>`<svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>`;
V.lavagna=()=>{const anni=new Set([ANNO,today.getFullYear(),today.getFullYear()+1]);S.prose.forEach(p=>Object.keys(p.piano||{}).forEach(a=>anni.add(+a)));
 return`<div class="lavtop">${segProse('lavagna')}<select id="anno" aria-label="Anno">${[...anni].sort().map(a=>`<option ${a===ANNO?'selected':''}>${a}</option>`).join('')}</select>
 <div class="seg" role="group" aria-label="Stagione">${STAGIONI.map(s=>`<button data-lv="stagione|${s.k}" aria-pressed="${s.k===L.st}">${s.k==='autunno'?'Autunno':s.l}</button>`).join('')}</div></div>
 <div class="lav"><div>
 <div class="attrezzi" role="group" aria-label="Attrezzi">${Object.entries(MODI).map(([k,l])=>`<button data-lv="modo|${k}" aria-pressed="${k===L.modo}">${bSvg(ICO[k])}${l}</button>`).join('')}</div>
 <div id="lavOpt"></div>
 <div id="lavInfo" class="small" role="status"></div>
 <div class="tela"><svg id="tela" role="img" aria-label="Pianta dell’orto in scala"></svg></div>
 <div class="zoom"><button data-lv="zoom|1.4" aria-label="Ingrandisci">+</button><button data-lv="zoom|0.714" aria-label="Riduci">−</button><button data-lv="zoom|0" aria-label="Mostra tutto l’orto">${bSvg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>')}</button><button data-lv="annulla" aria-label="Annulla l’ultima modifica">${bSvg('<path d="M8 5L4 9l4 4M4 9h10a6 6 0 0 1 0 12h-3"/>')} Annulla</button></div></div>
 <div><div class="card" id="lavPan"></div>
 <details class="card" id="lavMis"><summary>Misure dell’orto</summary><div class="row due"><div><label for="o_w">Larghezza (m)</label><input id="o_w" inputmode="decimal" data-lf="orto"></div><div><label for="o_h">Lunghezza (m)</label><input id="o_h" inputmode="decimal" data-lf="orto"></div></div><p class="small mut" style="margin-bottom:0">Ridurre la lavagna non cancella nulla: le prose restano dove sono.</p></details></div></div>`};
function dico(t){L.info=t;const e=$('#lavInfo');if(e)e.textContent=t}
const AIUTO={muovi:'Tocca una prosa, poi trascinala. Toccala ancora per scegliere le sue piante.',prosa:'Trascina sulla lavagna per disegnare una prosa nuova.',file:'Tocca una prosa per riempirla, o trascina al suo interno per usarne una parte.',punti:'Tocca una prosa per ogni pianta. Tieni premuto e trascina per centrare il punto.',gomma:'Tocca una pianta per toglierla.'};
function scelta(){const p=L.sel&&prosaDi(L.sel.p);if(!p)return{};return{p,im:L.sel.i?visti(p).find(i=>i.id===L.sel.i):null}}
function modo(m){if((m==='file'||m==='punti')&&!L.c){L.modo=m;return scegliColtura()}L.modo=m;dico(AIUTO[m]);lavAgg()}
function usa(c){L.c=c;const s=sesto(c)||[30,30];L.df=s[0];L.dp=s[1]}
function scegliColtura(im){const{p}=scelta(),piano=p?(p.piano?.[ANNO]?.[L.st]||[]):[...new Set(S.prose.flatMap(q=>q.piano?.[ANNO]?.[L.st]||[]))];
 const b=c=>`<button class="chip" data-lv="coltura|${esc(c)}"><i style="background:${tinta(c)}"></i>${esc(nome(c))}</button>`;
 L.perIm=im?{p:p.id,i:im.id}:null;
 apri(`<div class="row" style="justify-content:space-between"><h2 style="margin:0">Quale coltura?</h2><button class="x" data-chiudi aria-label="Chiudi">×</button></div>
 ${piano.length?`<h3 style="margin-top:14px">Già nel piano${p?' di '+esc(p.nome):''}</h3><div class="row">${piano.map(b).join('')}</div>`:''}
 <h3 style="margin-top:14px">Tutte</h3><div class="row">${COLTURE.filter(c=>!piano.includes(c.id)).map(c=>b(c.id)).join('')}</div>
 <form id="fcol" class="row" style="margin-top:12px;flex-wrap:nowrap"><input id="col_t" aria-label="Altra coltura" placeholder="Altro (es. melo, sovescio)"><button type="submit">Usa</button></form>`);
 $('#fcol').onsubmit=e=>{e.preventDefault();const v=$('#col_t').value.trim();if(v)presa(v)}}
function presa(c){const k=L.perIm;if(k){const p=prosaDi(k.p),im=p?.impianti?.find(i=>i.id===k.i);if(im)cambiaIm(p,im,{c})}else{usa(c);if(L.modo!=='punti')L.modo='file';L.info=AIUTO[L.modo]}dlg.close()}

/* ---------- disegno ---------- */
function adatta(){const e=$('#tela');if(!e?.clientWidth)return;const o=orto(),w=e.clientWidth,h=e.clientHeight,s=Math.min((w-40)/o.largo,(h-48)/o.lungo);L.v={s,x:(w-o.largo*s)/2+6,y:(h-o.lungo*s)/2+6,fit:true}}
function etichetta(p,px){if(px>=p.nome.length*7)return p.nome;const n=p.nome.match(/\d+/),pari=n?ordinate().filter(q=>q.nome.match(/\d+/)?.[0]===n[0]):[];return n?(px>=26?"P":"")+n[0]+(pari.length>1?'abcdefgh'[pari.indexOf(p)]??'':''):p.nome.slice(0,Math.max(2,Math.floor(px/8)))}
let dq=0;const disegna=()=>{if(!dq)dq=requestAnimationFrame(()=>{dq=0;tela()})};
function tela(){const e=$('#tela');if(!e)return;if(!L.v||L.v.fit)adatta();if(!L.v)return;
 const{s,x,y}=L.v,o=orto(),G=posa(),px=n=>n/s,sel=scelta(),d=[];
 const passo=s*100>=26?1:s*500>=26?5:10;let gr='',tx='';
 for(let i=0;i*100<=o.largo;i++){gr+=`M${i*100} 0V${o.lungo}`;if(i%passo===0)tx+=`<text x="${i*100}" y="${-px(5)}" text-anchor="middle">${i}</text>`}
 for(let i=0;i*100<=o.lungo;i++){gr+=`M0 ${i*100}H${o.largo}`;if(i&&i%passo===0)tx+=`<text x="${-px(5)}" y="${i*100+px(4)}" text-anchor="end">${i}</text>`}
 d.push(`<rect class="t-orto" width="${o.largo}" height="${o.lungo}" stroke-width="${px(1.5)}"/><path class="t-gr" d="${gr}" stroke-width="${px(1)}"/><g class="t-mt" font-size="${px(11)}">${tx}</g>`);
 const alone=`stroke-width="${px(3)}"`;
 ordinate().forEach(p=>{const g=G[p.id],on=sel.p===p;let h=`<g transform="translate(${g.x} ${g.y}) rotate(${g.r||0})"><rect class="t-pr${on?' on':''}" width="${g.w}" height="${g.h}" rx="${Math.min(8,g.w/6)}" stroke-width="${px(on?2.5:1.2)}"/>`,lab='';
  visti(p).forEach(im=>{const v=piante(im,g);if(!v.length)return;const c=tinta(im.c),sp=spazio(im,g),dot=lim(sp*.42,px(3.5),Math.max(26,px(3.5))),pt=v.map(q=>`M${q[0].toFixed(1)} ${q[1].toFixed(1)}h0`).join(''),q=riquadro(im,g),si=sel.im===im;
   h+=`<path d="${pt}" stroke="${c}" stroke-width="${sp}" opacity=".16"/><path d="${pt}" stroke="${c}" stroke-width="${dot}"/>`;
   if(si)h+=`<rect class="t-sel" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}" stroke-width="${px(2)}" stroke-dasharray="${px(5)} ${px(4)}"/>`;
   const n=nome(im.c),lungo=n.length*6.6,cx=q.x+q.w/2,cy=q.y+q.h/2,A=q.w*s>=lungo?0:q.h*s>=lungo?-90:null;
   if(A!==null&&v.length>1&&Math.min(q.w,q.h)*s>9)lab+=`<text transform="translate(${cx} ${cy}) rotate(${A})" text-anchor="middle" dy=".35em" ${alone}>${esc(n)}</text>`});
  if(L.g?.t==='area'&&L.g.p===p.id&&L.g.a){const a=L.g.a;h+=`<rect class="t-sel" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" stroke-width="${px(2)}"/>`}
  if(L.g?.t==='punto'&&L.g.p===p.id&&L.g.q)h+=`<circle cx="${L.g.q[0]}" cy="${L.g.q[1]}" r="${Math.max(px(6),6)}" fill="${tinta(L.c)}" stroke="#fff" stroke-width="${px(2)}"/><circle class="t-sel" cx="${L.g.q[0]}" cy="${L.g.q[1]}" r="${px(26)}" stroke-width="${px(1.5)}"/>`;
  h+=`<g class="t-col" font-size="${px(12)}">${lab}</g><text class="t-nome" font-size="${px(12)}" x="${g.w/2}" y="${-px(4)}" text-anchor="middle" ${alone}>${esc(etichetta(p,g.w*s))}</text></g>`;d.push(h)});
 if(L.g?.t==='nuova'&&L.g.r){const r=L.g.r;d.push(`<rect class="t-pr on" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" stroke-width="${px(2)}"/>`)}
 const m=maniglia();if(m)d.push(`<circle class="t-man" cx="${m[0]}" cy="${m[1]}" r="${px(9)}" stroke-width="${px(2.5)}"/>`);
 e.innerHTML=`<g transform="translate(${x} ${y}) scale(${s})">${d.join('')}</g>`;e.dataset.modo=L.modo}
function maniglia(){if(L.modo!=='muovi')return null;const{p,im}=scelta();if(!p)return null;const g=geo(p);if(!im)return fuori(g,g.w,g.h);if(im.a&&!im.p){const q=ritaglio(im.a,g);return fuori(g,q.x+q.w,q.y+q.h)}return null}

function pannello(){const e=$('#lavPan');if(!e)return;const a=document.activeElement;if(e.contains(a)&&/INPUT|TEXTAREA/.test(a.tagName)&&a.type!=='checkbox'&&a.type!=='date'&&a.value!==a.defaultValue)return;const fid=e.contains(a)?a.id:'';
 const{p,im}=scelta(),campo=(id,l,v,f)=>`<div><label for="${id}">${l}</label><input id="${id}" inputmode="decimal" data-lf="${f}" value="${esc(cm(v))}"></div>`;let h;
 if(im){const g=geo(p),v=piante(im,g),cons=sesto(im.c),file=im.a&&!im.p,fitto=cons&&(file?im.df<cons[0]*.7||im.dp<cons[1]*.7:(distMedia(v)??1e9)<cons[1]*.7);
  h=`<button class="lnk" data-lv="scegli|${esc(p.id)}">‹ ${esc(p.nome)}</button><h3 class="tit"><i style="background:${tinta(im.c)}"></i>${esc(nome(im.c))}</h3><p class="grande">${quante(v.length)}, ${distTxt(im,g)}</p>
  ${im.a?`<div class="row due">${campo('i_df','Tra le file (cm)',im.df,'df')}${campo('i_dp','Sulla fila (cm)',im.dp,'dp')}</div>`:''}
  ${cons?`<p class="small ${fitto?'v-att':'mut'}">${fitto?'Più fitte del consigliato: ':'Distanza consigliata: '}${cons.join('×')} cm (tra le file × sulla fila)</p>`:''}
  ${im.a&&im.p?'<p class="small mut">Hai tolto delle piante a mano. Cambiare le distanze ridisegna le file complete.</p>':''}
  ${im.a?`<div class="row"><label class="ck"><input type="checkbox" id="i_sf" data-lf="sf" ${im.sf?'checked':''}> File sfalsate</label><label class="ck"><input type="checkbox" id="i_gi" data-lf="gira" ${im.gira?'checked':''}> File di traverso</label></div>`:''}
  <label for="i_data">Messa a dimora</label><input id="i_data" type="date" data-lf="data" value="${esc(im.data||'')}">
  <fieldset><legend>Occupa la prosa in</legend><div class="row">${STAGIONI.map(s=>`<label class="ck"><input type="checkbox" id="i_s_${s.k}" data-lf="st|${s.k}" ${im.st.includes(s.k)?'checked':''}> ${s.k==='autunno'?'Autunno':s.l}</label>`).join('')}</div></fieldset>
  <label for="i_note">Note</label><input id="i_note" data-lf="note" value="${esc(im.note||'')}" placeholder="Es. varietà, provenienza">
  <div class="row az"><button data-lv="diario">Registra nel diario</button><button data-lv="cambiacol">Cambia coltura</button><button data-lv="eliminaim">Elimina</button></div>`}
 else if(p){const g=geo(p),l=visti(p),ids=[...new Set(l.map(i=>i.c))],an=analisi(ids),manca=(p.piano?.[ANNO]?.[L.st]||[]).filter(c=>!ids.includes(c));
  h=`<button class="lnk" data-lv="scegli|">‹ Tutte le prose</button><h3 class="tit">${esc(p.nome)}</h3>
  <div class="row tre">${campo('g_w','Largh. (cm)',g.w,'w')}${campo('g_h','Lungh. (cm)',g.h,'h')}${campo('g_r','Angolo (°)',g.r||0,'r')}</div>
  <div class="elenco">${l.map(i=>`<button data-lv="scegli|${esc(p.id)}|${esc(i.id)}"><i style="background:${tinta(i.c)}"></i><b>${esc(nome(i.c))}</b><span>${quante(piante(i,g).length)}, ${distTxt(i,g)}</span></button>`).join('')||'<p class="mut small">Nessuna pianta segnata in questa stagione.</p>'}</div>
  ${manca.length?`<p class="small mut" style="margin-bottom:4px">Nel piano, ancora da disegnare:</p><div class="row">${manca.map(c=>`<button class="chip" data-lv="pianta|${esc(c)}"><i style="background:${tinta(c)}"></i>${esc(nome(c))}</button>`).join('')}</div>`:''}
  <div class="warn">${an.cattive.map(([x,y])=>`<div class="v-no">✗ ${esc(nome(x))} e ${esc(nome(y))} si ostacolano</div>`).join('')}${an.buone.map(([x,y])=>`<div class="v-ok">✓ ${esc(nome(x))} + ${esc(nome(y))}</div>`).join('')}</div>
  <div class="row az"><button data-lv="gira90">Ruota di 90°</button><button data-lv="duplica">Duplica</button><button data-prosa-mod="${esc(p.id)}">Nome e note</button></div>`}
 else{const t={};S.prose.forEach(q=>visti(q).forEach(i=>t[i.c]=(t[i.c]||0)+piante(i,geo(q)).length));
  h=`<h3>${STAGIONI.find(s=>s.k===L.st).l} ${ANNO}</h3>${Object.keys(t).length?`<div class="row">${Object.entries(t).map(([c,n])=>`<span class="chip"><i style="background:${tinta(c)}"></i>${esc(nome(c))} ${n}</span>`).join('')}</div>`:'<p class="mut small">Nessuna pianta segnata in questa stagione. Scegli File o Piante per cominciare.</p>'}
  <div class="elenco">${ordinate().map(q=>{const g=geo(q),n=visti(q).reduce((a,i)=>a+piante(i,g).length,0);return`<button data-lv="scegli|${esc(q.id)}"><b>${esc(q.nome)}</b><span>${cm(g.w)}×${cm(g.h)} cm${n?', '+quante(n):''}</span></button>`}).join('')}</div>`}
 e.innerHTML=h;if(fid)document.getElementById(fid)?.focus({preventScroll:true})}
function opzioni(){const e=$('#lavOpt');if(!e)return;if(L.modo!=='file'&&L.modo!=='punti'||!L.c){e.innerHTML='';return}
 if(e.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 e.innerHTML=`<div class="opz"><button class="chip" data-lv="scegliColtura"><i style="background:${tinta(L.c)}"></i>${esc(nome(L.c))} <span class="mut">cambia</span></button>${L.modo==='file'?`<label>File <input id="l_df" inputmode="decimal" data-lf="ldf" value="${esc(cm(L.df))}"></label><label>Piante <input id="l_dp" inputmode="decimal" data-lf="ldp" value="${esc(cm(L.dp))}"> cm</label>`:sesto(L.c)?`<span class="small mut">consigliata ${sesto(L.c).join('×')} cm</span>`:''}</div>`}
function lavAgg(){if(VIEW!=='lavagna'||!$('#tela'))return;
 document.querySelectorAll('.attrezzi button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lv==='modo|'+L.modo));
 document.querySelectorAll('[data-lv^="stagione|"]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lv==='stagione|'+L.st));
 const o=orto();[['#o_w',o.largo],['#o_h',o.lungo]].forEach(([k,v])=>{const i=$(k);if(document.activeElement!==i)i.value=String(v/100).replace('.',',')});
 opzioni();pannello();disegna()}
const lavRO=new ResizeObserver(()=>disegna());
function lavMonta(){const e=$('#tela');lavRO.disconnect();lavRO.observe(e);L.punt.clear();L.g=null;
 e.addEventListener('pointerdown',giu);e.addEventListener('pointermove',mosso);e.addEventListener('pointerup',su);e.addEventListener('pointercancel',ev=>{L.punt.delete(ev.pointerId);lascia()});
 e.addEventListener('wheel',ev=>{if(!ev.ctrlKey&&!ev.metaKey)return;ev.preventDefault();const r=e.getBoundingClientRect();zoom(Math.exp(-ev.deltaY*.01),ev.clientX-r.left,ev.clientY-r.top)},{passive:false});
 $('#lavInfo').textContent=L.info||AIUTO[L.modo];lavAgg()}
function zoom(k,cx,cy){const e=$('#tela');if(!L.v)return;if(!k){L.v.fit=true;return disegna()}cx??=e.clientWidth/2;cy??=e.clientHeight/2;const v=L.v,s=lim(v.s*k,.03,12);k=s/v.s;L.v={s,x:cx-(cx-v.x)*k,y:cy-(cy-v.y)*k,fit:false};disegna()}

/* ---------- gesti ---------- */
const pos=ev=>{const r=$('#tela').getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top]};
const mondo=([a,b])=>[(a-L.v.x)/L.v.s,(b-L.v.y)/L.v.s];
const sn=(v,p=5)=>Math.round(v/p)*p;
function prosaIn(X,Y){return ordinate().reverse().find(p=>{const g=geo(p),[x,y]=dentro(g,X,Y);return x>=0&&y>=0&&x<=g.w&&y<=g.h})}
function vicina(p,x,y,r,solo){let b=null;const g=geo(p);visti(p).forEach(im=>{if(solo&&im!==solo)return;piante(im,g).forEach((q,n)=>{const d=Math.hypot(q[0]-x,q[1]-y);if(d<=r&&(!b||d<b.d))b={d,im,n}})});return b}
function lascia(){const g=L.g;L.g=null;if(g?.f){vivo(g.p,g.f);salva(g.p)}disegna()}
function giu(ev){if(!L.v||ev.button>0)return;const e=ev.currentTarget;try{e.setPointerCapture(ev.pointerId)}catch{}const q=pos(ev);L.punt.set(ev.pointerId,q);
 if(document.activeElement?.closest?.('#lavPan,#lavOpt,#lavMis'))document.activeElement.blur();
 if(L.punt.size===2){lascia();const[a,b]=[...L.punt.values()];L.g={t:'pizzico',d:Math.hypot(a[0]-b[0],a[1]-b[1]),m:[(a[0]+b[0])/2,(a[1]+b[1])/2]};return}
 if(L.punt.size>2)return;
 const[X,Y]=mondo(q),p=prosaIn(X,Y),pan={t:'pan',q0:q,v:L.v};
 const m=L.modo;let g=pan;
 if(m==='prosa')g={t:'nuova',X,Y};
 else if(m==='file'&&p)g={t:'area',p:p.id,l:dentro(geo(p),X,Y)};
 else if(m==='punti'&&p){g={t:'punto',p:p.id};L.g=g;punta(X,Y)}
 else if(m==='muovi'){const{p:sp,im}=scelta(),h=maniglia();
  if(h&&Math.hypot(h[0]-X,h[1]-Y)*L.v.s<=22)g={t:im?'lato':'misura',p:sp.id,f0:foto(sp),im};
  else if(sp&&p===sp){const ge=geo(sp),l=dentro(ge,X,Y);
   if(im){const v=im.p&&vicina(sp,l[0],l[1],14/L.v.s,im),r=riquadro(im,ge);
    if(v)g={t:'pianta',p:sp.id,f0:foto(sp),im,q:piante(im,ge)[v.n]};
    else if(l[0]>=r.x&&l[1]>=r.y&&l[0]<=r.x+r.w&&l[1]<=r.y+r.h)g={t:'gruppo',p:sp.id,f0:foto(sp),im,l,r}}
   else g={t:'prosa',p:sp.id,f0:foto(sp),X,Y,g:ge}}}
 g.q0=q;g.pan=pan;L.g=g;disegna()}
function punta(X,Y){const p=prosaDi(L.g.p),g=geo(p),[x,y]=dentro(g,X,Y);L.g.q=[sn(lim(x,0,g.w),1),sn(lim(y,0,g.h),1)];
 const v=vicina(p,...L.g.q,1e9);dico(v?`A ${cm(Math.round(v.d))} cm da ${nome(v.im.c).toLowerCase()}, la pianta più vicina.`:'Prima pianta di questa prosa.')}
function mosso(ev){if(!L.punt.has(ev.pointerId)||!L.g)return;const q=pos(ev);L.punt.set(ev.pointerId,q);const g=L.g;
 if(g.t==='pizzico'){if(L.punt.size<2)return;const[a,b]=[...L.punt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];L.v={...L.v,x:L.v.x+m[0]-g.m[0],y:L.v.y+m[1]-g.m[1],fit:false};zoom(d/(g.d||1),m[0],m[1]);g.d=d;g.m=m;return}
 if(!g.mv&&Math.hypot(q[0]-g.q0[0],q[1]-g.q0[1])<6)return;
 const[X,Y]=mondo(q);
 if(!g.mv){g.mv=1;if(g.f0){if(!puo()){L.g=null;return}fissa();g.f=g.f0}}
 if(g.t==='pan'){L.v={...g.v,x:g.v.x+q[0]-g.q0[0],y:g.v.y+q[1]-g.q0[1],fit:false}}
 else if(g.t==='nuova'){const x=sn(Math.min(X,g.X)),y=sn(Math.min(Y,g.Y));g.r={x,y,w:sn(Math.max(X,g.X))-x,h:sn(Math.max(Y,g.Y))-y};dico(`${g.r.w}×${g.r.h} cm`)}
 else if(g.t==='punto')punta(X,Y);
 else if(g.t==='area'){const ge=geo(prosaDi(g.p)),l=dentro(ge,X,Y),x1=lim(sn(Math.min(l[0],g.l[0])),0,ge.w),y1=lim(sn(Math.min(l[1],g.l[1])),0,ge.h),x2=lim(sn(Math.max(l[0],g.l[0])),0,ge.w),y2=lim(sn(Math.max(l[1],g.l[1])),0,ge.h);g.a={x:x1,y:y1,w:x2-x1,h:y2-y1};dico(`${cm(g.a.w)}×${cm(g.a.h)} cm`)}
 else{const p=prosaDi(g.p);if(!p){L.g=null;return}const ge=geo(p);
  if(g.t==='prosa'){const n={...g.g,x:sn(g.g.x+X-g.X),y:sn(g.g.y+Y-g.Y)};vivo(p.id,{geo:n});const c=corridoio(p,n);dico(c==null?`A ${metri(n.x)} dal lato sinistro, ${metri(n.y)} dall’alto.`:c<0?'Si sovrappone a un’altra prosa.':`Camminamento più vicino: ${cm(c)} cm.`)}
  else if(g.t==='misura'){const l=dentro(ge,X,Y),n={...ge,w:Math.max(20,sn(l[0])),h:Math.max(20,sn(l[1]))};vivo(p.id,misure(n));dico(`${cm(n.w)}×${cm(n.h)} cm`)}
  else if(g.t==='lato'){const l=dentro(ge,X,Y),a=g.im.a,n={...a,w:lim(sn(l[0]),a.x+10,ge.w)-a.x,h:lim(sn(l[1]),a.y+10,ge.h)-a.y},im={...g.im,a:n};vivo(p.id,{impianti:metti(p,im)});dico(`${cm(n.w)}×${cm(n.h)} cm, ${quante(piante(im,ge).length)}`)}
  else if(g.t==='gruppo'){const l=dentro(ge,X,Y),dx=lim(sn(l[0]-g.l[0]),-g.r.x,Math.max(-g.r.x,ge.w-g.r.x-g.r.w)),dy=lim(sn(l[1]-g.l[1]),-g.r.y,Math.max(-g.r.y,ge.h-g.r.y-g.r.h)),o={};if(g.im.a)o.a={...g.im.a,x:g.im.a.x+dx,y:g.im.a.y+dy};if(g.im.p)o.p=g.im.p.map((v,i)=>v+(i%2?dy:dx));vivo(p.id,{impianti:metti(p,{...g.im,...o})})}
  else if(g.t==='pianta'){const l=dentro(ge,X,Y),n=[sn(lim(l[0],0,ge.w),1),sn(lim(l[1],0,ge.h),1)],v=[...g.im.p];for(let i=0;i<v.length;i+=2)if(v[i]===g.q[0]&&v[i+1]===g.q[1]){v[i]=n[0];v[i+1]=n[1];break}vivo(p.id,{impianti:metti(p,{...g.im,p:v})})}}
 disegna()}
/* distanza dalla prosa più vicina, solo tra prose non ruotate; negativa se si toccano sovrapponendosi */
function corridoio(p,a){if(a.r)return null;let b=null;S.prose.forEach(q=>{const g=geo(q);if(q===p||g.r)return;const dx=Math.max(g.x-a.x-a.w,a.x-g.x-g.w),dy=Math.max(g.y-a.y-a.h,a.y-g.y-g.h),d=Math.max(dx,dy);if(b===null||d<b)b=d});return b}
function su(ev){if(!L.punt.delete(ev.pointerId))return;const g=L.g;if(!g)return;
 if(g.t==='pizzico'){if(!L.punt.size)L.g=null;return}
 L.g=null;const q=pos(ev),[X,Y]=mondo(q);
 if(g.f0&&g.mv){segna({pid:g.p,f:g.f0});salva(g.p)}
 else if(g.t==='nuova')creaProsa(g.r);
 else if(g.t==='area')piantaFile(g.p,g.mv&&g.a);
 else if(g.t==='punto')piantaPunto(g.p,g.q);
 else if(!g.mv)tocco(X,Y);
 lavAgg()}
function tocco(X,Y){const p=prosaIn(X,Y),R=16/L.v.s;
 if(L.modo==='gomma'){if(!p)return dico(AIUTO.gomma);const g=geo(p),v=vicina(p,...dentro(g,X,Y),R);if(!v)return dico('Nessuna pianta qui sotto: ingrandisci e tocca più vicino.');
  const l=piante(v.im,g).filter((_,i)=>i!==v.n);if(l.length)cambiaIm(p,v.im,{p:l.flat().map(n=>Math.round(n*10)/10)});else togliIm(p,v.im);return dico(`Tolta una pianta di ${nome(v.im.c).toLowerCase()}. Ne restano ${l.length}.`)}
 if(L.modo==='punti'||L.modo==='file')return dico('Tocca dentro una prosa.');
 if(!p){L.sel=null;return dico(AIUTO.muovi)}
 const s=scelta();if(s.p!==p){L.sel={p:p.id};return dico(`${p.nome}: trascina per spostarla, usa il cerchio per cambiare misura.`)}
 if(s.im){L.sel={p:p.id};return}
 const g=geo(p),[x,y]=dentro(g,X,Y),v=vicina(p,x,y,R),im=v?.im||visti(p).filter(i=>i.a&&!i.p).reverse().find(i=>{const r=ritaglio(i.a,g);return x>=r.x&&y>=r.y&&x<=r.x+r.w&&y<=r.y+r.h});
 if(im)L.sel={p:p.id,i:im.id}}
function creaProsa(r,da){if(!r||r.w<20||r.h<20)return dico('Trascina in diagonale: servono almeno 20×20 cm.');if(!puo())return;fissa();
 const n=Math.max(0,...S.prose.map(p=>+(p.nome.match(/^prosa\s+(\d+)/i)?.[1]||0)))+1,id=nuovoId(),d={nome:'Prosa '+n,note:'',ordine:Math.max(0,...S.prose.map(p=>p.ordine??0))+1,piano:{},impianti:[],...misure({x:r.x,y:r.y,w:r.w,h:r.h,r:r.r||0}),...da};
 S.prose=[...S.prose,{id,...d}];L.coda[id]=S.db.doc('prose/'+id).set(d).catch(()=>flash('Prosa non salvata'));segna({crea:id});L.modo='muovi';L.sel={p:id};dico(`${d.nome} creata: ${cm(r.w)}×${cm(r.h)} cm.`)}
const nuovoIm=o=>({id:nuovoId(),c:L.c,anno:ANNO,st:[L.st],a:null,df:null,dp:null,gira:false,sf:false,p:null,data:ANNO===today.getFullYear()?iso(today):'',note:'',...o});
function piantaFile(pid,a){const p=prosaDi(pid);if(!p||!L.c)return;const g=geo(p);if(!a||a.w<5||a.h<5)a={x:0,y:0,w:g.w,h:g.h};const im=nuovoIm({a,df:L.df,dp:L.dp});cambia(pid,conImpianti(p,metti(p,im)));if(!S.db)return;L.modo='muovi';L.sel={p:pid,i:im.id};dico(`${nome(im.c)}: ${quante(piante(im,g).length)}. Trascinale, o usa il cerchio per cambiare l’area.`)}
function piantaPunto(pid,q){const p=prosaDi(pid);if(!p||!L.c||!q)return;const s=scelta(),ok=i=>i.c===L.c&&!i.a,im=(s.p===p&&s.im&&ok(s.im)&&s.im)||visti(p).find(ok)||nuovoIm({p:[]}),n={...im,p:[...im.p,...q]};cambia(pid,conImpianti(p,metti(p,n)));if(S.db)L.sel={p:pid,i:im.id}}

/* ---------- comandi ---------- */
const AZ={
 stagione:k=>{L.st=k;lavAgg()},modo,annulla,zoom:k=>zoom(+k),scegliColtura:()=>scegliColtura(),cambiacol:()=>scegliColtura(scelta().im),coltura:presa,
 scegli:(p,i)=>{L.sel=p?{p,i}:null;if(L.modo!=='muovi')L.modo='muovi';lavAgg()},
 pianta:c=>{usa(c);modo('file')},
 eliminaim:()=>{const{p,im}=scelta();if(im)togliIm(p,im);dico('Eliminate. Puoi tornare indietro con Annulla.');lavAgg()},
 gira90:()=>{const{p}=scelta();if(!p)return;const g=geo(p),[cx,cy]=fuori(g,g.w/2,g.h/2),r=((g.r||0)+90)%360,[a,b]=fuori({x:0,y:0,r},g.w/2,g.h/2);cambia(p.id,{geo:{...g,r,x:sn(cx-a,1),y:sn(cy-b,1)}});lavAgg()},
 duplica:()=>{const{p}=scelta();if(!p)return;const g=geo(p);creaProsa({...g,x:g.x+(g.r?0:g.w+CAMM),y:g.y+(g.r?g.w+CAMM:0)},{tipo:p.tipo||''});lavAgg()},
 diario:()=>{const{p,im}=scelta();if(!im)return;const n=piante(im,geo(p)).length;formDiario({data:im.data||iso(today),tipo:byId[im.c]&&!byId[im.c].trapianto.length?'semina':'trapianto',colture:nome(im.c),prosa:p.nome,qta:quante(n),note:[n>1&&'Distanza: '+distTxt(im,geo(p)),im.note].filter(Boolean).join('. '),stato:im.data&&im.data>iso(today)?'previsto':'fatto'})}};
document.addEventListener('click',e=>{const t=e.target.closest('[data-lv]');if(!t)return;const i=t.dataset.lv.indexOf('|'),k=i<0?t.dataset.lv:t.dataset.lv.slice(0,i),r=i<0?'':t.dataset.lv.slice(i+1);
 if(k==='coltura')return presa(r);if(k==='pianta')return AZ.pianta(r);AZ[k]?.(...(i<0?[]:r.split('|')))});
document.addEventListener('change',e=>{const t=e.target,f=t.dataset?.lf;if(!f)return;const v=numero(t.value),{p,im}=scelta(),male=m=>{dico(m);t.value=t.defaultValue};
 if(f==='orto'){const a=numero($('#o_w').value),b=numero($('#o_h').value);if(!(a>=1&&a<=200&&b>=1&&b<=200)){dico('Le misure dell’orto vanno da 1 a 200 metri.');t.blur();return lavAgg()}if(!puo())return;const prima=orto();fissa();segna({lav:prima});salvaOrto({largo:Math.round(a*100),lungo:Math.round(b*100)});L.v.fit=true;return lavAgg()}
 if(f==='ldf'||f==='ldp'){if(!(v>=1&&v<=500))return male('La distanza va da 1 a 500 cm.');L[f.slice(1)]=v;return}
 if(f==='w'||f==='h'||f==='r'){if(!p)return;const g=geo(p);if(f==='r'?v===null:!(v>=10&&v<=20000))return male('Misura non valida.');
  if(f==='r'){const[cx,cy]=fuori(g,g.w/2,g.h/2),r=((v%360)+360)%360,[a,b]=fuori({x:0,y:0,r},g.w/2,g.h/2);cambia(p.id,{geo:{...g,r,x:cx-a,y:cy-b}})}else cambia(p.id,misure({...g,[f]:v}))}
 else if(im){if(f==='df'||f==='dp'){if(!(v>=1&&v<=500))return male('La distanza va da 1 a 500 cm.');cambiaIm(p,im,{[f]:v,p:null})}
  else if(f==='sf'||f==='gira')cambiaIm(p,im,{[f]:t.checked,p:null});
  else if(f.startsWith('st|')){const s=f.slice(3),st=STAGIONI.map(x=>x.k).filter(k=>k===s?t.checked:im.st.includes(k));if(!st.length){t.checked=true;return dico('Lascia almeno una stagione, oppure elimina le piante.')}cambiaIm(p,im,{st})}
  else cambiaIm(p,im,{[f]:t.value})}
 if(t.type!=='checkbox')t.defaultValue=t.value;lavAgg()});

