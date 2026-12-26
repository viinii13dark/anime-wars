{
  "name": "anime-card-war-claude",
  "version": "0.3.0",
  "private": true,
  "scripts": { "start": "node server.js" },
  "engines": { "node": ">=18" }
}

# Anime Card War Claude

Rodar no computador: `npm start` e abrir http://localhost:3000

## Render
New > Web Service > conectar o repositório
- Language: Node
- Build Command: npm install
- Start Command: npm start
- Instance Type: Free

As salas ficam na memória: se o servidor reiniciar, a partida é perdida.

"use strict";
const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto");
const {CARDS,byId}=require("./public/cartas.js");
const salas=new Map();
const FILES={"/":["index.html","text/html"],"/cartas.js":["cartas.js","text/javascript"]};

function embaralhar(a){for(let i=a.length-1;i>0;i--){const j=crypto.randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function jogador(){const deck=embaralhar(CARDS.map(c=>c.id)).slice(0,30);return{token:crypto.randomUUID(),vida:8000,hand:deck.splice(0,5),deck,field:[],grave:[],res:null}}
function codigo(){const A="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";let c;do{c=Array.from({length:5},()=>A[crypto.randomInt(A.length)]).join("")}while(salas.has(c));return c}

// Cada jogador recebe só a própria mão
function visao(s,eu){return{code:s.code,eu,pronto:!!s.p[1],turn:s.turn,rodada:s.rodada,invocou:s.invocou,fim:s.fim,log:s.log,
 p:s.p.map((p,i)=>({vida:p.vida,deck:p.deck.length,mao:p.hand.length,hand:i===eu?p.hand:[],field:p.field,grave:p.grave}))}}
function avisar(s){s.ts=Date.now();s.p.forEach((p,i)=>p.res?.write(`data: ${JSON.stringify(visao(s,i))}\n\n`))}

function jogar(s,eu,{act,k,a,d}){
 if(!s.p[1])return "Espere o adversário entrar.";
 if(s.fim!==null)return "A partida acabou.";
 if(s.turn!==eu)return "Não é a sua vez.";
 const me=s.p[eu],o=s.p[1-eu];
 if(act==="passar"){
  s.turn=1-eu;s.rodada++;s.invocou=false;
  o.field.forEach(f=>f.atacou=false);if(o.deck.length)o.hand.push(o.deck.shift());
  s.log="Turno passado.";return;
 }
 if(act==="invocar"){
  if(s.invocou)return "Só uma invocação por turno.";
  if(me.field.length>=5)return "Campo cheio.";
  if(!Number.isInteger(k)||me.hand[k]===undefined)return "Carta inválida.";
  const [id]=me.hand.splice(k,1);me.field.push({id,hp:byId[id].hp,atacou:false});s.invocou=true;
  s.log=`${byId[id].nome} entrou em campo.`;return;
 }
 if(act!=="atacar"&&act!=="direto")return "Ação desconhecida.";
 const at=Number.isInteger(a)?me.field[a]:undefined;
 if(!at)return "Atacante inválido.";
 if(s.rodada===1)return "Sem ataque no primeiro turno.";
 if(at.atacou)return "Essa carta já atacou.";
 const c=byId[at.id];
 if(act==="direto"){
  if(o.field.length)return "O campo inimigo não está vazio.";
  o.vida=Math.max(0,o.vida-c.atk);at.atacou=true;s.log=`${c.nome} atacou direto: ${c.atk} de dano.`;
  if(!o.vida)s.fim=eu;return;
 }
 const alvo=Number.isInteger(d)?o.field[d]:undefined;
 if(!alvo)return "Alvo inválido.";
 const x=byId[alvo.id],n=Math.max(200,c.atk-x.def);
 alvo.hp=Math.max(0,alvo.hp-n);at.atacou=true;s.log=`${c.nome} causou ${n} de dano em ${x.nome}.`;
 if(!alvo.hp){o.field.splice(d,1);o.grave.push(alvo.id);s.log+=` ${x.nome} foi para o cemitério.`}
}

const json=(res,obj,st=200)=>{res.writeHead(st,{"Content-Type":"application/json"});res.end(JSON.stringify(obj))};
const achar=(code,token)=>{const s=salas.get(code);return{s,eu:s?s.p.findIndex(p=>p.token===token):-1}};

function api(req,res,url){
 let raw="";
 req.on("data",x=>{raw+=x;if(raw.length>2000)req.destroy()});
 req.on("end",()=>{
  let b;try{b=JSON.parse(raw||"{}")||{}}catch{return json(res,{erro:"Pedido inválido."},400)}
  if(url==="/api/sala"){
   if(salas.size>=200)return json(res,{erro:"Servidor cheio, tente depois."});
   const s={code:codigo(),p:[jogador()],turn:0,rodada:1,invocou:false,fim:null,log:"",ts:Date.now()};
   salas.set(s.code,s);return json(res,{code:s.code,token:s.p[0].token});
  }
  if(url==="/api/entrar"){
   const s=salas.get(b.code);
   if(!s)return json(res,{erro:"Sala não encontrada."});
   if(s.p[1])return json(res,{erro:"Sala cheia."});
   s.p.push(jogador());avisar(s);return json(res,{code:s.code,token:s.p[1].token});
  }
  if(url==="/api/existe")return json(res,{existe:achar(b.code,b.token).eu>=0});
  if(url==="/api/acao"){
   const {s,eu}=achar(b.code,b.token);
   if(eu<0)return json(res,{erro:"Sala não encontrada."});
   const erro=jogar(s,eu,b);if(erro)return json(res,{erro});
   avisar(s);return json(res,{ok:true});
  }
  json(res,{erro:"Não encontrado."},404);
 });
}

http.createServer((req,res)=>{
 const u=new URL(req.url,"http://x");
 if(req.method==="POST")return api(req,res,u.pathname);
 if(u.pathname==="/api/eventos"){
  const {s,eu}=achar(u.searchParams.get("code"),u.searchParams.get("token"));
  if(eu<0)return json(res,{erro:"Sala não encontrada."},404);
  res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-cache, no-transform","X-Accel-Buffering":"no"});
  s.p[eu].res?.end();s.p[eu].res=res;
  res.on("close",()=>{if(s.p[eu].res===res)s.p[eu].res=null});
  res.write(`data: ${JSON.stringify(visao(s,eu))}\n\n`);return;
 }
 const f=Object.hasOwn(FILES,u.pathname)&&FILES[u.pathname];
 if(!f){res.writeHead(404);return res.end("Não encontrado")}
 res.writeHead(200,{"Content-Type":f[1]+"; charset=utf-8"});
 fs.createReadStream(path.join(__dirname,"public",f[0])).pipe(res);
}).listen(process.env.PORT||3000,"0.0.0.0",()=>console.log("Jogo no ar"));

// Mantém as conexões abertas e apaga salas paradas há 6 horas
setInterval(()=>{for(const [code,s] of salas){
 if(Date.now()-s.ts>6*3600e3){s.p.forEach(p=>p.res?.end());salas.delete(code)}
 else s.p.forEach(p=>p.res?.write(": ping\n\n"));
}},20000);

<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Anime Card War Claude</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#0a0b14;--panel:#131527;--line:#2a2e4d;--text:#eef0ff;--dim:#9aa0c3;--neon:#3be8ff}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(circle at 50% -10%,#1b1d45,var(--bg) 60%) fixed;color:var(--text);font:15px/1.4 system-ui,sans-serif;padding:16px}
h1{margin:0;letter-spacing:3px;text-shadow:0 0 14px var(--neon);font-size:26px}
h2{font-size:17px;margin:20px 0 8px}
button,select,input{font:inherit;color:var(--text);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:7px 12px}
button{cursor:pointer}button:hover:not(:disabled),button.on{border-color:var(--neon);box-shadow:0 0 8px #3be8ff66}
button:disabled{opacity:.4;cursor:default}
.bar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:12px}
.card{background:var(--panel);border:2px solid var(--r,var(--line));border-radius:12px;padding:9px;box-shadow:0 0 10px -3px var(--r,transparent);display:flex;flex-direction:column;gap:5px}
.art{height:84px;border-radius:8px;display:grid;place-items:center;font-size:34px;font-weight:800;color:var(--r);background:repeating-linear-gradient(135deg,#ffffff08 0 8px,transparent 8px 16px),#0d0f1e;cursor:pointer}
.stats{display:grid;grid-template-columns:repeat(3,1fr);text-align:center;gap:3px}
.stats div{background:#0d0f1e;border-radius:6px;padding:3px 0;font-weight:700;font-size:13px}
.stats small{display:block;color:var(--dim);font-size:10px}
.dim{color:var(--dim);font-size:12px}
.warn{color:#ffcf5c;font-size:12px}
.Mítica{--r:#ff3fa4}.Lendária{--r:#ffb52e}.Épica{--r:#a66bff}.Rara{--r:#3b9dff}.Comum{--r:#8b93a7}
.Mítica{animation:glow 2s infinite alternate}@keyframes glow{to{box-shadow:0 0 18px var(--r)}}
.field{border:1px dashed var(--line);border-radius:12px;padding:10px;min-height:80px}
.player{margin:12px 0;padding:10px;border:1px solid var(--line);border-radius:14px}
.player.turn{border-color:var(--neon)}
dialog{background:var(--bg);color:var(--text);border:1px solid var(--neon);border-radius:16px;width:min(360px,92vw)}
dialog::backdrop{background:#000b}
dialog .art{height:220px;font-size:80px}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
</head>
<body>
<h1>ANIME CARD WAR CLAUDE</h1>
<div class="dim">Versão 0.3: online com sala por código</div>
<div class="bar"><button id="tabCol">Coleção</button><button id="tabMesa">Jogar online</button></div>
<main id="view"></main>
<dialog id="zoom"></dialog>
<script src="cartas.js"></script>
<script>
"use strict";
const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString("pt-BR");
function cardHTML(c,{hp,extra=""}={}){
 return `<div class="card ${c.raridade}">
 <div class="art" data-zoom="${c.id}" title="Ampliar">${c.nome[0]}</div>
 <b>${c.nome}</b><span class="dim">${c.anime} · ${c.raridade} · #${c.id}</span>
 <div class="stats"><div><small>ATK</small>${fmt(c.atk)}</div><div><small>DEF</small>${fmt(c.def)}</div><div><small>HP</small>${hp===undefined?fmt(c.hp):fmt(hp)+"/"+fmt(c.hp)}</div></div>
 <div class="dim"><b>${c.hab}:</b> ${c.efeito}</div>${c.pend?`<div class="warn">${c.pend}</div>`:""}${extra}</div>`;
}

let ui={tab:"col",anime:"",rar:"",q:"",game:null};
const opts=(list,sel,all)=>`<option value="">${all}</option>`+list.map(v=>`<option ${v===sel?"selected":""}>${v}</option>`).join("");
function colecao(){
 $("view").innerHTML=`<div class="bar">
 <select id="fa" aria-label="Anime">${opts([DB,NA,OP,BL],ui.anime,"Todos os animes")}</select>
 <select id="fr" aria-label="Raridade">${opts(Object.keys(ATK),ui.rar,"Todas as raridades")}</select>
 <input id="fq" type="search" placeholder="Buscar nome" value="${ui.q.replace(/"/g,"&quot;")}"></div><div id="list"></div>`;
 $("fa").onchange=e=>{ui.anime=e.target.value;lista()};
 $("fr").onchange=e=>{ui.rar=e.target.value;lista()};
 $("fq").oninput=e=>{ui.q=e.target.value;lista()};
 lista();
}
function lista(){
 const f=CARDS.filter(c=>(!ui.anime||c.anime===ui.anime)&&(!ui.rar||c.raridade===ui.rar)&&c.nome.toLowerCase().includes(ui.q.toLowerCase()));
 let h=`<div class="dim">${f.length} de ${CARDS.length} personagens</div>`;
 for(const a of [DB,NA,OP,BL]){const g=f.filter(c=>c.anime===a);if(g.length)h+=`<h2>${a}</h2><div class="grid">${g.map(c=>cardHTML(c)).join("")}</div>`}
 const esp=ESPECIAIS.filter(e=>(!ui.anime||e[1]===ui.anime)&&!ui.rar&&e[0].toLowerCase().includes(ui.q.toLowerCase()));
 if(esp.length)h+=`<h2>Cartas especiais (ainda sem efeito em campo)</h2><div class="grid">${esp.map(([n,a,e,p])=>`<div class="card"><b>${n}</b><span class="dim">${a}</span><div class="dim">${e}</div>${p?`<div class="warn">${p}</div>`:""}</div>`).join("")}</div>`;
 $("list").innerHTML=h;
}

let V=null,sess=null,es=null,sel=null,erro="",online=true;
try{sess=JSON.parse(sessionStorage.getItem("war"))}catch{}
const salvar=()=>{try{sessionStorage.setItem("war",JSON.stringify(sess))}catch{}};
async function api(url,body){
 try{const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
  const j=await r.json();erro=j.erro||"";return j.erro?null:j}
 catch{erro="Sem conexão com o servidor.";return null}
}
function conectar(){
 es?.close();
 es=new EventSource(`/api/eventos?code=${sess.code}&token=${sess.token}`);
 es.onmessage=e=>{V=JSON.parse(e.data);online=true;sel=null;if(ui.tab==="mesa")mesa()};
 // Só esquece a sala se o servidor confirmar que ela não existe
 es.onerror=()=>{online=false;if(ui.tab==="mesa")mesa();if(es.readyState===2)setTimeout(verificar,3000)};
}
async function verificar(){
 if(!sess)return;
 try{const j=await(await fetch("/api/existe",{method:"POST",body:JSON.stringify(sess)})).json();
  j.existe?conectar():sair("A sala não existe mais. Crie outra.")}
 catch{setTimeout(verificar,3000)}
}
function sair(msg=""){es?.close();es=sess=V=null;sel=null;erro=msg;salvar();if(ui.tab==="mesa")mesa()}
async function entrar(url,body){const j=await api(url,body);if(j){sess=j;salvar();conectar()}mesa()}
const dano=(a,d)=>Math.max(200,a.atk-d.def);
function mesa(){
 const aviso=erro?`<p class="warn">${erro}</p>`:"";
 if(!sess){
  const convite=(new URLSearchParams(location.search).get("sala")||"").replace(/[^A-Za-z0-9]/g,"");
  $("view").innerHTML=`${aviso}<div class="bar"><button data-act="criar">Criar sala</button></div>
  <div class="bar"><input id="cod" maxlength="5" placeholder="Código da sala" value="${convite}"><button data-act="entrar">Entrar</button></div>`;return}
 const sairBtn='<div class="bar"><button data-act="sair">Sair da sala</button></div>';
 if(!V){$("view").innerHTML="<p>Conectando...</p>"+sairBtn;return}
 if(!V.pronto){$("view").innerHTML=`<h2>Sala ${V.code}</h2><p>Mande este link para seu amigo:</p><p><b>${location.origin}/?sala=${V.code}</b></p><p class="dim">Esperando ele entrar...</p>`+sairBtn;return}
 const eu=V.eu,ini=1-eu,minha=V.turn===eu,me=V.p[eu],o=V.p[ini];
 const campo=i=>V.p[i].field.map((f,k)=>{
  let btn="";
  if(i===eu&&minha&&V.fim===null)btn=`<button data-act="sel" data-k="${k}" class="${sel===k?"on":""}" ${f.atacou||V.rodada===1?"disabled":""}>${f.atacou?"Já atacou":sel===k?"Escolha o alvo":"Atacar"}</button>`;
  else if(i===ini&&sel!==null)btn=`<button data-act="atacar" data-k="${k}">Atacar esta (−${fmt(dano(byId[me.field[sel].id],byId[f.id]))} HP)</button>`;
  return cardHTML(byId[f.id],{hp:f.hp,extra:btn})}).join("")||'<span class="dim">Vazio</span>';
 const cab=(i,n)=>`<b>${n}</b> · Vida ${fmt(V.p[i].vida)} HP · Deck ${V.p[i].deck} · Mão ${V.p[i].mao}`;
 const cem=i=>`<div class="dim">Cemitério (${V.p[i].grave.length}): ${V.p[i].grave.map(id=>byId[id].nome).join(", ")||"vazio"}</div>`;
 $("view").innerHTML=`${aviso}${online?"":'<p class="warn">Reconectando...</p>'}
 <h2>${V.fim!==null?(V.fim===eu?"Você venceu!":"Você perdeu."):minha?"Sua vez":"Vez do adversário"}</h2><p class="dim">Sala ${V.code}. ${V.log}</p>
 <section class="player ${minha?"":"turn"}">${cab(ini,"Adversário")}<div class="field grid">${campo(ini)}</div>
 ${sel!==null&&!o.field.length?'<div class="bar"><button data-act="direto">Atacar a vida do adversário</button></div>':""}${cem(ini)}</section>
 <section class="player ${minha?"turn":""}">${cab(eu,"Você")}<div class="field grid">${campo(eu)}</div>
 ${minha&&V.fim===null?'<div class="bar"><button data-act="passar">Passar a vez</button></div>':""}
 <h2>Sua mão</h2><div class="grid">${me.hand.map((id,k)=>cardHTML(byId[id],{extra:`<button data-act="invocar" data-k="${k}" ${!minha||V.fim!==null||V.invocou||me.field.length>=5?"disabled":""}>Invocar</button>`})).join("")}</div>${cem(eu)}</section>
 <p class="dim">Regras provisórias: dano = ATK − DEF (mínimo 200). Vida só com o campo inimigo vazio. 1 compra por turno, até 5 em campo, sem ataque no primeiro turno. Habilidades ainda não funcionam.</p>`+sairBtn;
}
async function act(d){
 erro="";
 if(d.act==="criar")return entrar("/api/sala",{});
 if(d.act==="entrar")return entrar("/api/entrar",{code:$("cod").value.trim().toUpperCase()});
 if(d.act==="sair")return sair();
 if(d.act==="sel"){sel=sel===+d.k?null:+d.k;return mesa()}
 const body={...sess,act:d.act,k:+d.k};
 if(d.act==="atacar"){body.a=sel;body.d=+d.k}
 if(d.act==="direto")body.a=sel;
 await api("/api/acao",body);mesa();
}
function render(){
 $("tabCol").classList.toggle("on",ui.tab==="col");$("tabMesa").classList.toggle("on",ui.tab==="mesa");
 ui.tab==="col"?colecao():mesa();
}
$("tabCol").onclick=()=>{ui.tab="col";render()};
$("tabMesa").onclick=()=>{ui.tab="mesa";render()};
$("view").addEventListener("click",e=>{
 const z=e.target.closest("[data-zoom]");
 if(z){$("zoom").innerHTML=cardHTML(byId[z.dataset.zoom])+'<div class="bar"><button id="fechar">Fechar</button></div>';$("zoom").showModal();$("fechar").onclick=()=>$("zoom").close();return}
 const b=e.target.closest("[data-act]");if(b)act(b.dataset);
});
if(sess||new URLSearchParams(location.search).has("sala"))ui.tab="mesa";
if(sess)conectar();
render();
</script>
</body>
</html>

"use strict";
// ATK vem só da raridade
const ATK={"Mítica":3500,"Lendária":2600,"Épica":2000,"Rara":1700,"Comum":1400};
const R={M:"Mítica",L:"Lendária",E:"Épica",R:"Rara",C:"Comum"};
const DB="Dragon Ball",NA="Naruto",OP="One Piece",BL="Bleach";
// [id, nome, anime, raridade, DEF, HP, habilidade, efeito, pendência]
const RAW=[
[1,"Goku",DB,"M",3000,4000,"Instinto Superior","Anula o próximo ataque recebido e recupera 300 HP."],
[2,"Vegeta",DB,"L",2700,3400,"Orgulho Saiyajin","+500 ATK durante 2 turnos."],
[3,"Gohan",DB,"R",2400,3000,"Potencial Oculto","+300 de dano quando estiver abaixo de 50% do HP."],
[4,"Broly",DB,"L",2500,3900,"Fúria Incontrolável","+600 ATK durante 2 turnos. Perde 200 HP por turno durante o efeito."],
[5,"Piccolo",DB,"C",2800,2700,"Regeneração","Recupera 500 HP."],
[6,"Freeza",DB,"E",2500,3200,"Raio Mortal","Causa 400 de dano direto, ignorando DEF."],
[7,"Trunks",DB,"C",2200,2500,"Espada do Futuro","O próximo ataque ignora 400 DEF."],
[8,"Cell",DB,"E",2700,3100,"Absorção","Recupera 400 HP ao derrotar um personagem."],
[33,"Yamcha",DB,"C",1600,2000,"Esfera Espiritual","+200 de dano no ataque."],
[34,"Kuririn",DB,"C",1800,2100,"Kienzan","Só ativa abaixo de 60% do HP. O próximo ataque ignora 200 DEF."],
[9,"Naruto",NA,"M",3100,4100,"Modo Baryon","+400 ATK durante 1 turno. Perde 200 HP ao ativar."],
[10,"Sasuke",NA,"E",2600,3300,"Amaterasu","Causa 300 de dano e mais 200 no turno seguinte."],
[11,"Itachi",NA,"E",2900,3400,"Genjutsu / Tsukuyomi","Todos os adversários perdem metade do ATK e da DEF durante 1 rodada."],
[12,"Madara",NA,"M",3000,3900,"Susanoo","Bloqueia até 800 de dano."],
[13,"Kakashi",NA,"R",2500,2600,"Kamui","Quando um inimigo atacar, redireciona o ataque para uma carta inimiga à escolha. Sem cartas inimigas, vai na vida do jogador.","Limite de uma vez por partida foi proposto."],
[14,"Minato",NA,"E",2400,2900,"Hiraishin","Na primeira vez que um inimigo tentar atacar Minato, ele aparece atrás e contra-ataca.","Dano do contra-ataque (500 proposto) não confirmado."],
[15,"Obito",NA,"R",2700,3000,"Intangibilidade","Fica imune ao próximo ataque."],
[16,"Pain",NA,"L",2500,2700,"Shinra Tensei","Causa 400 de dano a todos os inimigos em campo."],
[35,"Sakura",NA,"C",1700,2200,"Força Monstruosa","Recupera 300 HP do jogador."],
[36,"Rock Lee",NA,"C",1500,2000,"Portões Internos","+300 ATK durante 1 turno."],
[17,"Luffy",OP,"M",3000,4100,"Gear 2","Quando atacado, recebe metade do dano. +300 ATK no próximo turno."],
[18,"Zoro",OP,"E",2700,3400,"Santoryu","+350 de dano adicional no ataque."],
[19,"Sanji",OP,"C",2300,2500,"Diable Jambe","+200 de dano no ataque e queimadura de 200 durante 3 rodadas."],
[20,"Ace",OP,"R",2400,2900,"Mera Mera no Mi","+200 de dano no ataque e queimadura de 300 durante 2 rodadas.","300 por rodada ou no total: a definir."],
[21,"Shanks",OP,"E",2900,3400,"Haki do Conquistador","Na primeira vez que o inimigo for causar dano, paralisa o atacante, que perde a ação na rodada."],
[22,"Kaido",OP,"L",2900,4000,"Forma Dragão","+400 DEF e +400 ATK durante 2 turnos."],
[23,"Law",OP,"E",2700,2700,"ROOM","Troca a posição de dois personagens em campo."],
[24,"Mihawk",OP,"R",2500,3000,"Corte Supremo","+420 de dano adicional no ataque."],
[37,"Usopp",OP,"C",1600,1900,"Estrela de Impacto","+200 de dano no ataque."],
[38,"Nami",OP,"C",1700,2000,"Zeus","Paralisa um adversário durante 1 turno."],
[25,"Ichigo",BL,"E",2700,3500,"Getsuga Tensho","+300 de dano adicional."],
[26,"Aizen",BL,"M",3200,4000,"Kyoka Suigetsu","O inimigo que tentar atacar acaba atacando um aliado. Sem aliados, perde o ataque."],
[27,"Byakuya",BL,"R",3000,3100,"Senbonzakura","Causa 250 de dano a dois inimigos."],
[28,"Kenpachi",BL,"R",2300,3000,"Instinto de Batalha","+500 ATK quando estiver abaixo de 50% do HP."],
[29,"Ulquiorra",BL,"E",2800,3400,"Segunda Etapa","Recupera 400 HP e recebe +300 ATK."],
[30,"Grimmjow",BL,"E",2200,2600,"Desgarrón","+400 de dano adicional."],
[31,"Yhwach",BL,"M",3000,3900,"The Almighty","Uma vez por partida, envia um adversário direto ao cemitério (não conta como dano)."],
[32,"Toshiro",BL,"C",2700,2700,"Hyorinmaru","Congela um adversário durante 1 turno."],
[39,"Orihime",BL,"C",1800,2200,"Santen Kesshun","Recupera 350 HP do jogador."],
[40,"Renji",BL,"C",1600,2100,"Zabimaru","+300 de dano adicional."]];
const CARDS=RAW.map(([id,nome,anime,r,def,hp,hab,efeito,pend])=>({id,nome,anime,raridade:R[r],atk:ATK[R[r]],def,hp,hab,efeito,pend}));
const byId=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const ESPECIAIS=[
["Evolução Saiyajin",DB,"Goku e Vegeta viram Super Saiyajin 2: +400 ATK, +200 DEF e novo visual.",""],
["Relâmpago Amarelo",NA,"Minato e Naruto: mais velocidade e desvio parcial ao receber ataque, por 1 turno.","Porcentagem a definir (50% sugerido)."],
["Bankai",BL,"+300 HP e +200 ATK para personagens de Bleach.","Proposta: compatibilidade e duração a definir."],
["Haki do Armamento",OP,"+300 DEF e próximo ataque com +300 de dano, para personagens de One Piece.","Sugestão ainda não confirmada."]];

if(typeof module!=="undefined")module.exports={CARDS,byId,ATK,ESPECIAIS,DB,NA,OP,BL};
