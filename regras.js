"use strict";
// Regras de batalha. Usado pelo servidor e pela página.
(function(G){
const CARDS_=typeof require==="function"?require("./cartas.js").byId:null;
const carta=id=>CARDS_?CARDS_[id]:byId[id];
const CFG={vida:6000,campo:5,minimo:350,porMorte:300,bonusMax:1000,ataque:0.6,defesa:0.25};
// modo rápido: menos vida, menos invocações e no máximo 20 minutos
const MODOS={normal:{vida:6000,porMorte:300,deck:22,mao:5,minutos:0,turnos:0},rapido:{vida:4000,porMorte:500,deck:16,mao:4,minutos:20,turnos:12}};
// energia: começa com 1, ganha +1 por turno até 6 e enche de novo a cada turno
const CUSTO={"Comum":1,"Rara":2,"Épica":3,"Lendária":4,"Mítica":5},CUSTO_ESPECIAL=2,ENERGIA_MAX=6,SACRIFICIO=105,PRECO=6;
const custo=id=>id===SACRIFICIO?0:id>100?CUSTO_ESPECIAL:CUSTO[carta(id).raridade];
const energiaMax=s=>Math.min(ENERGIA_MAX,Math.ceil(s.rodada/2));
const energia=(s,i)=>energiaMax(s)-(s.turn===i?s.p[i].gasto||0:0);

// Habilidades usadas pelo botão. alvo = quantos inimigos escolher
const ATIVAS={1:0,2:0,4:0,5:0,6:1,7:0,9:0,10:1,11:0,12:0,13:1,15:0,16:0,18:0,19:0,20:0,22:0,23:1,24:0,
 25:0,27:2,29:0,30:0,31:1,32:1,33:0,34:0,35:0,36:0,37:0,38:1,39:0,40:0,41:0};
// Habilidades que funcionam sozinhas
const AUTO={3:"abaixo de 50% de HP",8:"cresce a cada rodada",14:"ao ser atacado",17:"ao ser atacado",21:"ao ser atacado",26:"ao ser atacado",28:"abaixo de 50% de HP"};
// Cartas especiais: ids = em quem podem ser usadas
const ESP={
101:{nome:"Evolução Saiyajin",ids:[1,2],selo:"Super Saiyajin 2",texto:"Goku ou Vegeta: +400 ATK e +200 DEF.",el:"raio"},
102:{nome:"Relâmpago Amarelo",ids:[9,14],selo:"Desvio",texto:"Minato ou Naruto: recebe metade do dano até o fim do próximo turno inimigo.",el:"raio"},
103:{nome:"Bankai",ids:[25,26,27,28,29,30,31,32,39,40],selo:"Bankai",texto:"Personagem de Bleach: +300 HP e +200 ATK.",el:"sombra"},
104:{nome:"Haki do Armamento",ids:[17,18,19,20,21,22,23,24,37,38],selo:"Haki",texto:"Personagem de One Piece: +300 DEF e +300 de dano no próximo ataque, por 2 turnos.",el:"sombra"},
105:{nome:"Sacrifício Supremo",ids:[],selo:"Sacrifício",texto:"Sacrifique personagens seus que somem 6 de custo e traga uma Mítica da mão ou do baralho, sem gastar energia.",el:"sombra"}};
const hpMax=f=>carta(f.id).hp+(f.esp.includes(103)?300:0);
// Visual da animação
const ELEMENTO={6:"raio",10:"fogo",19:"fogo",20:"fogo",32:"gelo",38:"raio",14:"raio",25:"sombra",11:"sombra",26:"sombra",31:"sombra",41:"sombra",5:"cura",29:"cura",35:"cura",39:"cura",12:"escudo",1:"escudo",15:"escudo"};

const metade=f=>f.fraco>0?0.5:1;
function atkDe(f){
 let a=carta(f.id).atk+(f.evo||0)+f.buffs.reduce((s,b)=>s+b.atk,0)+(f.esp.includes(101)?400:0)+(f.esp.includes(103)?200:0);
 if(f.id===28&&f.hp<carta(f.id).hp/2)a+=500;
 return Math.floor(a*metade(f));
}
const defDe=f=>Math.floor((carta(f.id).def+f.buffs.reduce((s,b)=>s+(b.def||0),0)+(f.esp.includes(101)?200:0))*metade(f));
function danoDe(a,d){
 let bonus=a.prox?a.prox.bonus||0:0;
 if(a.id===3&&a.hp<carta(3).hp/2)bonus+=300;
 const def=Math.max(0,defDe(d)-(a.prox?.ignora||0));
 // aumentos de ataque contam inteiros, mesmo contra uma defesa alta
 const base=Math.floor(carta(a.id).atk*metade(a)),extra=atkDe(a)-base;
 return Math.max(a.prox?.minimo||0,Math.max(CFG.minimo,Math.floor(base*CFG.ataque-def*CFG.defesa))+extra+Math.min(CFG.bonusMax,bonus));
}

function novaCarta(s,id){return{u:++s.uid,id,hp:carta(id).hp,atacou:false,usou:false,buffs:[],fraco:0,par:false,fogo:null,escudo:false,barreira:0,prox:null,kamui:null,esp:[],desvio:0,recarga:0,usou2:false,sangra:null,evo:0}}
const ev=(s,t,o)=>s.ev.push({t,...o});

function perderVida(s,i,n){const p=s.p[i];p.vida=Math.max(0,p.vida-n);ev(s,"vida",{p:i,n});if(!p.vida&&s.fim===null)s.fim=1-i}
function morrer(s,i,f,{sobra=0,semDano=false}={}){
 const p=s.p[i],k=p.field.indexOf(f);if(k<0)return;
 p.field.splice(k,1);p.grave.push(f.id);ev(s,"morte",{u:f.u,id:f.id});s.log+=` ${carta(f.id).nome} foi para o cemitério.`;
 if(!semDano)perderVida(s,i,MODOS[s.modo||"normal"].porMorte+sobra);
}
function ferir(s,i,f,n,{tipo="golpe",atacante=null,por=null}={}){
 if(!s.p[i].field.includes(f))return false;
 if(f.barreira){const b=Math.min(f.barreira,n);n-=b;f.barreira=0;ev(s,"bloqueio",{u:f.u,n:b});s.log+=` Susanoo bloqueou ${b}.`}
 const sobra=Math.max(0,n-f.hp);
 f.hp=Math.max(0,f.hp-n);ev(s,tipo,{u:f.u,n,de:atacante,por});
 if(!f.hp){morrer(s,i,f,{sobra:0});return true}
 return false;
}
function curar(s,f,n){f.hp=Math.min(hpMax(f),f.hp+n);ev(s,"cura",{u:f.u,n})}
function curarJogador(s,i,n){s.p[i].vida=Math.min(MODOS[s.modo||"normal"].vida,s.p[i].vida+n);s.log+=` +${n} de vida.`}
const reagiu=(s,f,i)=>{ev(s,"habilidade",{id:f.id,u:f.u,el:ELEMENTO[f.id]||"energia"});s.log+=` ${carta(f.id).nome} ativou ${carta(f.id).hab}!`};

// Ataque contra uma carta
function atacar(s,eu,a,d){
 const ini=1-eu,c=carta(a.id);a.atacou=true;
 s.log=`${c.nome} atacou ${carta(d.id).nome}.`;
 if(d.ilusao){delete d.ilusao;s.log=`A ilusão se quebrou: era ${carta(d.id).nome}! `+s.log}
 const livre=!d.par&&!d.usou;
 if(d.id===26&&livre){d.usou=true;reagiu(s,d);
  const aliado=s.p[eu].field.find(f=>f!==a);
  if(aliado){const n=danoDe(a,aliado);a.prox=null;s.log+=` O golpe acertou ${carta(aliado.id).nome}.`;ferir(s,eu,aliado,n,{atacante:a.u})}
  else s.log+=" O ataque foi perdido.";
  return}
 if(d.id===21&&livre){d.usou=true;reagiu(s,d);a.par=true;ev(s,"gelo",{u:a.u});s.log+=` ${c.nome} ficou paralisado.`;return}
 if(d.id===14&&livre){d.usou=true;reagiu(s,d);ferir(s,eu,a,500,{atacante:d.u});return}
 if(d.kamui!==null){const alvo=s.p[eu].field.find(f=>f.u===d.kamui)||s.p[eu].field[0];const n=danoDe(a,d);d.kamui=null;a.prox=null;
  reagiu(s,d);if(alvo)ferir(s,eu,alvo,n);else perderVida(s,eu,n);return}
 if(d.escudo){d.escudo=false;a.prox=null;ev(s,"bloqueio",{u:d.u,n:0});s.log+=` ${carta(d.id).nome} anulou o ataque.`;return}
 if(a.prox)ev(s,"efeito",{u:d.u,id:a.id});
 let n=danoDe(a,d);const fogo=a.prox?.fogo;a.prox=null;
 if(d.desvio){n=Math.floor(n/2);s.log+=` ${carta(d.id).nome} desviou parte do golpe.`}
 if(d.id===17&&livre){d.usou=true;reagiu(s,d);n=Math.floor(n/2);d.buffs.push({atk:300,turnos:1})}
 s.log+=` Dano: ${n}.`;
 const morreu=ferir(s,ini,d,n,{atacante:a.u});
 if(fogo&&!morreu){d.fogo={...fogo};ev(s,"fogo",{u:d.u,n:0})}
 if(morreu&&a.id===8&&s.p[eu].field.includes(a)){a.evo+=200;reagiu(s,a);curar(s,a,400);s.log+=" +200 de ataque."}
}

// segunda habilidade (Byakuya)
function usar2(s,eu,f){
 const c=carta(f.id),o=s.p[1-eu];
 if(!c.hab2)return "Essa carta não tem segunda habilidade.";
 if(f.usou2)return "Habilidade já usada.";
 if(f.par)return "Carta paralisada.";
 const me=s.p[eu];
 if(f.id===26){
  if(me.ilusaoPronta)return "A ilusão já está preparada.";
  f.usou2=true;me.ilusaoPronta=true;delete f.ilusao;s.secreto=true;
  s.log=`${c.nome} preparou a ${c.hab2}: a próxima carta invocada vai enganar o inimigo.`;return;
 }
 if(!o.field.length)return "Não há inimigo em campo.";
 f.usou2=true;s.log=`${c.nome} usou ${c.hab2}!`;
 ev(s,"habilidade",{id:f.id,u:f.u,el:"sombra",nome:c.hab2});
 o.field.forEach(x=>{x.sangra={dano:200,turnos:2};ev(s,"sombra",{u:x.u})});
}
// Ilusão do Aizen: a carta entra disfarçada de comum para o inimigo
function disfarcar(s,p,f){
 if(!p.ilusaoPronta)return;p.ilusaoPronta=false;
 const comuns=Object.values(CARDS_||byId).filter(c=>c.raridade==="Comum");
 f.ilusao=comuns[Math.floor(Math.random()*comuns.length)].id;
}
function usar(s,eu,f,alvos){
 const ini=1-eu,me=s.p[eu],o=s.p[ini],c=carta(f.id);
 if(!(f.id in ATIVAS))return "Essa habilidade não usa botão.";
 if(f.recarga>0)return `Recarregando: faltam ${f.recarga} rodada(s).`;
 if(f.usou)return "Habilidade já usada.";
 if(f.par)return "Carta paralisada.";
 if(f.id===34&&f.hp>=c.hp*0.6)return "Só abaixo de 60% de HP.";
 // habilidades que não podem ser desperdiçadas
 if(f.id===5&&f.hp>=hpMax(f))return "O HP já está cheio.";
 if((f.id===35||f.id===39)&&me.vida>=MODOS[s.modo||"normal"].vida)return "Sua vida já está cheia.";
 // ROOM puxa um inimigo para o seu time
 if(f.id===23){
  const x=o.field.find(x=>x.u===(Array.isArray(alvos)?alvos[0]:null));
  if(!x)return "Escolha um inimigo.";
  if(me.field.length>=CFG.campo)return "Seu campo está cheio.";
  o.field.splice(o.field.indexOf(x),1);me.field.push(x);
  Object.assign(x,{atacou:false,par:false,kamui:null});delete x.ilusao;
  f.usou=true;s.log=`${c.nome} usou ${c.hab} e puxou ${carta(x.id).nome} para o time!`;
  ev(s,"habilidade",{id:23,u:f.u,el:"gelo"});return;
 }
 // Edo Tensei revive um personagem do cemitério inimigo no seu time
 if(f.id===41){
  const id=Array.isArray(alvos)?alvos[0]:null,k=o.grave.lastIndexOf(id);
  if(k<0)return "Escolha um personagem do cemitério inimigo.";
  if(me.field.length>=CFG.campo)return "Seu campo está cheio.";
  o.grave.splice(k,1);const novo=novaCarta(s,id);me.field.push(novo);
  f.usou=true;s.log=`${c.nome} usou ${c.hab} e trouxe ${carta(id).nome} de volta!`;
  ev(s,"habilidade",{id:41,u:f.u,el:"sombra"});ev(s,"invocar",{u:novo.u});return;
 }
 const precisa=Math.min(ATIVAS[f.id],o.field.length);
 const t=[...new Set(Array.isArray(alvos)?alvos:[])].map(u=>o.field.find(x=>x.u===u)).filter(Boolean);
 if(ATIVAS[f.id]&&f.id!==6&&f.id!==13&&!o.field.length)return "Não há inimigo em campo.";
 if(t.length!==precisa)return "Escolha o alvo.";
 f.usou=true;s.log=`${c.nome} usou ${c.hab}!`;
 ev(s,"habilidade",{id:f.id,u:f.u,el:ELEMENTO[f.id]||"energia"});
 const buff=(atk,turnos,def=0)=>f.buffs.push({atk,def,turnos});
 const prox=o2=>f.prox={...o2,bonus:(o2.bonus||0)+(f.prox?.bonus||0)};
 switch(f.id){
  case 1:f.escudo=true;curar(s,f,300);break;
  case 15:f.escudo=true;break;
  case 2:buff(500,2);break;
  case 4:f.buffs.push({atk:600,turnos:2,custo:200});break;
  case 5:curar(s,f,500);break;
  case 6:if(t[0])ferir(s,ini,t[0],400,{tipo:"magia",por:6});else perderVida(s,ini,400);break;
  case 7:prox({ignora:400,minimo:450});break;
  case 34:prox({ignora:200});break;
  case 9:buff(400,1);f.hp-=200;if(f.hp<=0)morrer(s,eu,f);break;
  case 10:if(!ferir(s,ini,t[0],300,{tipo:"fogo",por:10}))t[0].fogo={dano:200,turnos:1};break;
  case 11:o.field.forEach(x=>{x.fraco=1;ev(s,"sombra",{u:x.u})});break;
  case 12:f.barreira=800;break;
  case 13:f.kamui=t[0]?t[0].u:0;break;
  case 16:[...o.field].forEach(x=>ferir(s,ini,x,400,{tipo:"magia",por:16}));break;
  case 18:prox({bonus:350});break;
  case 19:prox({bonus:200,fogo:{dano:200,turnos:3}});break;
  case 20:prox({bonus:200,fogo:{dano:300,turnos:3}});break;
  case 22:buff(400,2,400);break;
  case 24:prox({bonus:420});break;
  case 25:case 40:prox({bonus:300});break;
  case 30:prox({bonus:400});break;
  case 33:case 37:prox({bonus:200});break;
  case 27:f.usou=false;f.recarga=2;t.forEach(x=>ferir(s,ini,x,250,{tipo:"magia",por:27}));break;
  case 29:curar(s,f,400);buff(300,99);break;
  case 31:morrer(s,ini,t[0],{semDano:true});break;
  case 32:case 38:t[0].par=true;ev(s,f.id===32?"gelo":"raio",{u:t[0].u});break;
  case 35:curarJogador(s,eu,300);break;
  case 36:buff(300,1);break;
  case 39:curarJogador(s,eu,350);break;
 }
}

// Fim do turno de eu e começo do turno do outro
function passar(s,eu){
 const ini=1-eu;s.log="Turno passado.";
 for(const f of [...s.p[eu].field]){
  const custo=f.buffs.reduce((n,b)=>n+(b.custo||0),0);
  const tinhaHaki=f.buffs.some(b=>b.haki);
  f.buffs.forEach(b=>b.turnos--);f.buffs=f.buffs.filter(b=>b.turnos>0);f.par=false;
  if(f.recarga>0)f.recarga--;
  // o Haki acaba depois de 2 turnos, junto com o bônus que não foi usado
  if(tinhaHaki&&!f.buffs.some(b=>b.haki)){f.esp=f.esp.filter(x=>x!==104);if(f.prox?.haki){f.prox.bonus-=f.prox.haki;delete f.prox.haki;if(!f.prox.bonus&&!f.prox.ignora&&!f.prox.fogo)f.prox=null}}
  if(custo)ferir(s,eu,f,custo,{tipo:"magia"});
 }
 s.p[1-eu].field.forEach(f=>f.desvio=0);
 // o enfraquecimento do Itachi dura até o fim do turno de quem o sofreu
 s.p[eu].field.forEach(f=>f.fraco=0);
 // limite de turnos do modo rápido: vence quem tiver mais vida (ou mais cartas)
 const limite=MODOS[s.modo||"normal"].turnos;
 if(limite&&s.rodada>=limite*2){
  const [a,b]=s.p,dif=a.vida-b.vida||a.field.length-b.field.length;
  s.fim=dif>0?0:dif<0?1:-1;s.log="Fim dos turnos!";return;
 }
 s.p[ini].gasto=0;s.turn=ini;s.rodada++;s.invocou=false;
 const p=s.p[ini];p.field.forEach(f=>f.atacou=false);
 // Evolução Constante: +100 a cada rodada que o Cell continua vivo
 for(const f of p.field)if(f.id===8){f.evo+=100;s.log+=` Cell evoluiu: +100 de ataque.`}
 for(const f of [...p.field])if(f.sangra){
  const {dano}=f.sangra;if(--f.sangra.turnos<=0)f.sangra=null;
  s.log+=` ${carta(f.id).nome} foi cortado pelas pétalas (−${dano}).`;ferir(s,ini,f,dano,{tipo:"magia"});
 }
 for(const f of [...p.field])if(f.fogo){
  const {dano}=f.fogo;if(--f.fogo.turnos<=0)f.fogo=null;
  s.log+=` ${carta(f.id).nome} está queimando (−${dano}).`;ferir(s,ini,f,dano,{tipo:"fogo"});
 }
 if(p.deck.length)p.hand.push(p.deck.shift());
}

// nomes que o inimigo do jogador i não pode ver: [nome verdadeiro, nome falso]
const disfarces=(s,i)=>(s.p[i]?.field||[]).filter(f=>f.ilusao).map(f=>[carta(f.id).nome,carta(f.ilusao).nome]);
const trocar=(t,pares)=>pares.reduce((t,[a,b])=>t.split(a).join(b),t);
// o que o jogador eu enxerga do campo, do log e do histórico
function oculto(s,eu){
 const o=1-eu,campo=(s.p[o]?.field||[]).map(f=>{
  if(!f.ilusao)return f;
  const falso=carta(f.ilusao),real=carta(f.id);
  return{u:f.u,id:f.ilusao,hp:Math.max(1,Math.round(falso.hp*f.hp/real.hp)),atacou:f.atacou,usou:false,buffs:[],fraco:f.fraco,par:f.par,fogo:f.fogo,escudo:0,barreira:0,prox:null,kamui:null,esp:[],desvio:0,sangra:f.sangra,evo:0};
 });
 const pares=disfarces(s,o);
 const log=s.secreto&&s.autor!==eu?"O inimigo fez uma jogada secreta.":trocar(s.log,pares);
 const hist=(s.hist||[]).map(j=>({r:j.r,j:j.j,linhas:j.secreto&&j.j!==eu?["Jogada secreta."]:j.linhas.map(l=>typeof l==="string"?trocar(l,j.disfarces?.[o]||[]):l)}));
 return{campo,log,hist};
}
function jogar(s,eu,pedido){
 const nomes={},anotar=()=>s.p.forEach(p=>p?.field.forEach(f=>nomes[f.u]=carta(f.id).nome));
 anotar();const rodada=Math.ceil(s.rodada/2),antes=s.seq;
 const secretoAntes=s.secreto;s.secreto=false;
 const erro=executar(s,eu,pedido);
 if(erro||s.seq===antes){s.secreto=secretoAntes;return erro}
 s.autor=eu;
 anotar();
 const linhas=[s.log];
 s.hist||(s.hist=[]);
 for(const e of s.ev){
  const n=nomes[e.u];
  if((e.t==="golpe"||e.t==="magia"||e.t==="fogo")&&e.n)linhas.push(`${n} sofreu ${e.n} de dano`);
  else if(e.t==="cura")linhas.push(`${n} recuperou ${e.n} HP`);
  else if(e.t==="morte")linhas.push(`☠ ${n} foi derrotado`);
  else if(e.t==="vida")linhas.push({p:e.p,n:e.n});
 }
 if(linhas.length===1&&linhas[0]==="Turno passado.")return;
 s.hist.push({r:rodada,j:eu,linhas,secreto:!!s.secreto,disfarces:[0,1].map(i=>disfarces(s,i))});
 if(s.hist.length>150)s.hist.shift();
}
function executar(s,eu,{act,k,a,d,alvos}){
 if(!s.p[1])return "Espere o adversário entrar.";
 if(s.fim!==null)return "A partida acabou.";
 if(s.turn!==eu)return "Não é a sua vez.";
 const me=s.p[eu],o=s.p[1-eu];
 const ok=()=>{s.seq++};
 s.ev=[];
 if(act==="passar"){passar(s,eu);return ok()}
 if(act==="invocar"){
  if(me.field.length>=CFG.campo)return "Campo cheio.";
  if(!Number.isInteger(k)||me.hand[k]===undefined)return "Carta inválida.";
  if(me.hand[k]>100)return "Carta inválida.";
  const preco=custo(me.hand[k]);
  if(energia(s,eu)<preco)return `Energia insuficiente: essa carta custa ${preco}.`;
  me.gasto=(me.gasto||0)+preco;
  const [id]=me.hand.splice(k,1),f=novaCarta(s,id);me.field.push(f);disfarcar(s,me,f);
  s.log=`${carta(id).nome} entrou em campo.`;ev(s,"invocar",{u:f.u});return ok();
 }
 if(act==="especial"&&Number.isInteger(k)&&me.hand[k]===SACRIFICIO){
  // Sacrifício Supremo: sacrifica personagens (custo somado 6+) e traz uma Mítica da mão ou do baralho
  const sac=[...new Set(Array.isArray(alvos)?alvos:[])].map(u=>me.field.find(x=>x.u===u)).filter(Boolean);
  const id=d,naMao=me.hand.indexOf(id),noDeck=me.deck.indexOf(id);
  if(me.sacrificou)return "O Sacrifício Supremo só pode ser usado uma vez.";
  if(!(id<100)||carta(id)?.raridade!=="Mítica"||(naMao<0&&noDeck<0))return "Escolha uma Mítica da sua mão ou do baralho.";
  if(sac.reduce((t,x)=>t+custo(x.id),0)<PRECO)return `Os sacrificados precisam somar ${PRECO} de custo.`;
  me.sacrificou=true;me.hand.splice(k,1);
  if(naMao>=0)me.hand.splice(me.hand.indexOf(id),1);else me.deck.splice(noDeck,1);
  sac.forEach(x=>morrer(s,eu,x,{semDano:true}));
  const novo=novaCarta(s,id);me.field.push(novo);disfarcar(s,me,novo);
  s.log=`Sacrifício Supremo! ${carta(id).nome} entrou em campo.`;ev(s,"invocar",{u:novo.u});return ok();
 }
 if(act==="especial"){
  const id=Number.isInteger(k)?me.hand[k]:undefined,e=ESP[id],f=me.field.find(f=>f.u===a);
  if(!e||!f)return "Carta inválida.";
  if(!e.ids.includes(f.id))return "Essa especial não combina com esse personagem.";
  if(f.esp.includes(id))return "Essa carta já tem essa especial.";
  if(f.par)return "Carta paralisada.";
  if(energia(s,eu)<CUSTO_ESPECIAL)return "Energia insuficiente.";
  me.gasto=(me.gasto||0)+CUSTO_ESPECIAL;
  me.hand.splice(k,1);f.esp.push(id);delete f.ilusao;
  if(id===102)f.desvio=1;
  if(id===103)f.hp+=300;
  if(id===104){f.buffs.push({atk:0,def:300,turnos:2,haki:true});f.prox={...f.prox,bonus:(f.prox?.bonus||0)+300,haki:300}}
  s.log=`${carta(f.id).nome} recebeu ${e.nome}!`;ev(s,"habilidade",{id:f.id,u:f.u,el:e.el,especial:e.nome});return ok();
 }
 const at=me.field.find(f=>f.u===a);
 if(!at)return "Carta inválida.";
 if(act==="habilidade2"){const e=usar2(s,eu,at);if(e)return e;return ok()}
 if(act==="habilidade"){
  const disfarce=at.ilusao;delete at.ilusao;const e=usar(s,eu,at,alvos);if(e){if(disfarce)at.ilusao=disfarce;return e}return ok()}
 if(act!=="atacar"&&act!=="direto")return "Ação desconhecida.";
 if(s.rodada===1)return "Sem ataque no primeiro turno.";
 if(at.atacou)return "Essa carta já atacou.";
 if(at.par)return "Carta paralisada.";
 if(act==="direto"){
  if(o.field.length)return "O campo inimigo não está vazio.";
  const n=Math.floor(atkDe(at)/2)+Math.min(CFG.bonusMax,at.prox?.bonus||0);at.prox=null;at.atacou=true;
  s.log=`${carta(at.id).nome} atacou direto: ${n} de dano.`;perderVida(s,1-eu,n);return ok();
 }
 const alvo=o.field.find(f=>f.u===d);
 if(!alvo)return "Alvo inválido.";
 atacar(s,eu,at,alvo);ok();
}
const API={oculto,custo,energia,energiaMax,CUSTO,SACRIFICIO,PRECO,CFG,MODOS,ESP,hpMax,ATIVAS,AUTO,jogar,atkDe,defDe,danoDe};
if(typeof module!=="undefined")module.exports=API;else G.REGRAS=API;
})(this);
