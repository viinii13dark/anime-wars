"use strict";
const http=require("http"),fs=require("fs"),path=require("path"),crypto=require("crypto");
const {CARDS,byId}=require("./cartas.js");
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
 fs.createReadStream(path.join(__dirname,f[0])).pipe(res);
}).listen(process.env.PORT||3000,"0.0.0.0",()=>console.log("Jogo no ar"));

// Mantém as conexões abertas e apaga salas paradas há 6 horas
setInterval(()=>{for(const [code,s] of salas){
 if(Date.now()-s.ts>6*3600e3){s.p.forEach(p=>p.res?.end());salas.delete(code)}
 else s.p.forEach(p=>p.res?.write(": ping\n\n"));
}},20000);
if (u.pathname.startsWith("/assets/characters/")) {
  const fileName = path.basename(u.pathname);
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) {
    res.writeHead(400);
    return res.end("Inválido");
  }
  const imgPath = path.join(__dirname, "assets", "characters", fileName);
  if (!fs.existsSync(imgPath)) {
    res.writeHead(404);
    return res.end("Não encontrado");
  }
  const ext = path.extname(fileName).toLowerCase();
  const mime = ext === ".svg" ? "image/svg+xml" : ext === ".png" ? "image/png" : "image/jpeg";
  res.writeHead(200, { "Content-Type": mime, "Cache-Control": "public, max-age=86400" });
  return fs.createReadStream(imgPath).pipe(res);
}
