"use strict";
// Animações de batalha
(function(){
const CORES={fogo:["#ffdd55","#ff7a18","#ff2d00"],gelo:["#e8fbff","#8fe3ff","#3aa7ff"],raio:["#ffffff","#fff35c","#7ab8ff"],sombra:["#c56bff","#5b1a8b","#ff3fa4"],cura:["#d8ffe4","#5dff9b","#18c964"],escudo:["#ffffff","#3be8ff","#2b7bff"],energia:["#ffffff","#3be8ff","#a66bff"]};
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;
const espera=ms=>new Promise(r=>setTimeout(r,ms));
function particulas(x,y,el,qtd,raio){
 if(calmo)return;
 const c=CORES[el]||CORES.energia;
 for(let i=0;i<qtd;i++){
  const p=document.createElement("i");p.className="part";
  const t=6+Math.random()*16,cor=c[i%c.length];
  p.style.cssText=`left:${x+(Math.random()-.5)*raio}px;top:${y+(Math.random()-.3)*raio*.6}px;width:${t}px;height:${el==="fogo"?t*1.7:el==="raio"?t*3:t}px;background:${cor};box-shadow:0 0 ${t}px ${cor}`;
  document.body.append(p);
  const dx=(Math.random()-.5)*(el==="fogo"?60:220),dy=el==="fogo"?-60-Math.random()*170:(Math.random()-.5)*220;
  p.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.2)`,opacity:0}],{duration:600+Math.random()*600,easing:"ease-out",fill:"forwards"}).onfinish=()=>p.remove();
 }
}
// Um efeito para cada personagem: [forma, cor 1, cor 2, quantidade, ângulo]
const FX={1:["aura","#ffffff","#b8d8ff",22],2:["explosao","#4d7cff","#ffe45c",26],3:["aura","#e9d5ff","#ffffff",34],4:["onda","#6dff3b","#d6ff5c",6],
5:["cura","#5dff9b","#b6ffcf",18],6:["feixe","#ff3fd0","#7a1fa2",1,-12],7:["cortes","#7ef9ff","#ffffff",2,35],8:["portal","#3ddc50","#123d17",5],
9:["explosao","#ff3d00","#2b0000",40],10:["chamas","#1a0026","#8b2cff",55],11:["olho","#ff1a1a","#000000",1],12:["escudo","#5a4bff","#9fd0ff",3],
13:["portal","#c56bff","#2a0a40",8],14:["raios","#fff35c","#ffffff",4],15:["portal","#ff8c1a","#3a1400",6],16:["onda","#d9ccff","#6b2fbf",4],
17:["punho","#ff5c7a","#ffffff",14],18:["cortes","#35e06a","#eaffea",3,-30],19:["chamas","#ff8a00","#fff0a0",30],20:["chamas","#ff2d00","#ffdd55",70],
21:["raios","#ff1f3d","#14000a",9],22:["feixe","#39c6ff","#ff6a00",3,70],24:["cortes","#0f5c3f","#b9fff0",1,-60],25:["cortes","#c4001a","#050005",2,-45],
26:["estilhacos","#d9b8ff","#ffffff",30],27:["petalas","#ff9fcf","#ffe3f2",70],28:["cortes","#ffd400","#7a5200",6,15],29:["feixe","#00d68f","#032b1d",2,90],
30:["cortes","#29e0ff","#003a52",5,65],31:["olho","#3a6bff","#05051a",3],32:["estilhacos","#8fe3ff","#ffffff",48],33:["explosao","#ffd83d","#fff8c2",16],
41:["portal","#b7ff3c","#3b0a5c",7],
34:["disco","#ffe45c","#ffffff",1],35:["punho","#ff7ac8","#ffd1ec",22],36:["punho","#22c55e","#bbf7d0",34],37:["meteoro","#ffb000","#fff1b8",14],
38:["raios","#4ab3ff","#e0f4ff",6],39:["escudo","#ffb52e","#fff0c2",2],40:["chicote","#e11d48","#ffd1d9",22]};
function peca(x,y,css,quadros,opc){
 const p=document.createElement("i");p.className="fx";p.style.cssText=`left:${x}px;top:${y}px;${css}`;document.body.append(p);
 p.animate(quadros,{fill:"both",easing:"ease-out",...opc}).onfinish=()=>p.remove();
}
// ROOM: círculo azul que se abre até cobrir a tela
function room(){
 if(calmo)return;
 const d=Math.hypot(innerWidth,innerHeight)*1.15;
 peca(innerWidth/2,innerHeight/2,`width:${d}px;height:${d}px;border-radius:50%;background:radial-gradient(circle,#3aa7ff33 0,#1e7bff88 65%,#8fe3ff 70%,#1e7bff66 71%);border:3px solid #dff6ff;box-shadow:0 0 60px #3aa7ff;mix-blend-mode:screen`,[{transform:"scale(0)",opacity:1},{transform:"scale(1)",opacity:1,offset:.55},{transform:"scale(1)",opacity:1,offset:.82},{transform:"scale(1.05)",opacity:0}],{duration:1900});
}
const rnd=n=>(Math.random()-.5)*n;
function efeito(id,x,y,escala=1){
 if(calmo||!FX[id])return;
 const [forma,a,b,n,ang=0]=FX[id],S=260*escala,brilho=c=>`box-shadow:0 0 18px ${c},0 0 40px ${c};`;
 for(let i=0;i<n;i++){
  const c=i%2?b:a,v=i/n*Math.PI*2,at=i*(500/n);
  if(forma==="aura")peca(x+rnd(S*.8),y+S*.4,`width:5px;height:${40+rnd(30)}px;background:${c};${brilho(c)}`,[{transform:"translateY(0)",opacity:0},{opacity:1},{transform:`translateY(${-S}px)`,opacity:0}],{duration:800,delay:at});
  else if(forma==="explosao")peca(x,y,`width:18px;height:18px;border-radius:50%;background:${c};${brilho(c)}`,[{transform:"scale(2)",opacity:1},{transform:`translate(${Math.cos(v)*S*.7}px,${Math.sin(v)*S*.7}px) scale(.3)`,opacity:0}],{duration:900,delay:i%3*90});
  else if(forma==="onda")peca(x,y,`width:60px;height:60px;border-radius:50%;border:7px solid ${c};${brilho(c)}`,[{transform:"scale(.2)",opacity:1},{transform:`scale(${7*escala})`,opacity:0}],{duration:900,delay:i*170});
  else if(forma==="feixe")peca(x,y+(i-(n-1)/2)*46,`width:${S*2.4}px;height:30px;border-radius:20px;background:linear-gradient(transparent,${a},#fff,${b},transparent);${brilho(a)}`,[{transform:`rotate(${ang}deg) scaleX(0)`},{transform:`rotate(${ang}deg) scaleX(1)`,opacity:1,offset:.4},{transform:`rotate(${ang}deg) scaleY(0)`,opacity:0}],{duration:1000,delay:i*140});
  else if(forma==="cortes")peca(x+rnd(60),y+(i-(n-1)/2)*30,`width:${S*1.3}px;height:12px;border-radius:50%;background:linear-gradient(90deg,transparent,${a},${b},transparent);${brilho(a)}`,[{transform:`rotate(${ang+(i%2?14:-14)}deg) scaleX(0)`,opacity:1},{transform:`rotate(${ang+(i%2?14:-14)}deg) scaleX(1.2)`,opacity:1,offset:.5},{transform:`rotate(${ang}deg) scaleX(1.4)`,opacity:0}],{duration:520,delay:i*130});
  else if(forma==="chamas")peca(x+rnd(S*.8),y+S*.3,`width:${20+rnd(14)}px;height:${48+rnd(30)}px;border-radius:50% 50% 50% 50%/70% 70% 30% 30%;background:${c};${brilho(c)}`,[{transform:"scale(.4)",opacity:0},{opacity:1,offset:.25},{transform:`translate(${rnd(60)}px,${-S*.8}px) scale(.2)`,opacity:0}],{duration:900,delay:at});
  else if(forma==="estilhacos")peca(x,y,`width:14px;height:${40+rnd(30)}px;background:linear-gradient(${a},${b});clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)`,[{transform:`rotate(${v}rad) translateY(0)`,opacity:1},{transform:`rotate(${v}rad) translateY(${-S*(.4+Math.random()*.4)}px)`,opacity:0}],{duration:1000,delay:i%4*80});
  else if(forma==="petalas")peca(x+rnd(S*1.4),y+rnd(S),`width:13px;height:9px;border-radius:80% 0 80% 0;background:${c};${brilho(c)}`,[{transform:"translate(-90px,0) rotate(0)",opacity:0},{opacity:1,offset:.3},{transform:`translate(130px,${rnd(90)}px) rotate(540deg)`,opacity:0}],{duration:1100,delay:at});
  else if(forma==="portal")peca(x,y,`width:${40+i*30*escala}px;height:${40+i*30*escala}px;border-radius:50%;border:5px solid transparent;border-top-color:${c};border-right-color:${c};${i?"":"background:#000;"}`,[{transform:"rotate(0) scale(0)",opacity:1},{transform:"rotate(420deg) scale(1.1)",opacity:1,offset:.6},{transform:"rotate(720deg) scale(0)",opacity:0}],{duration:1300,delay:i*50});
  else if(forma==="olho")peca(x,y+(i-(n-1)/2)*70,`width:${S*.9}px;height:${S*.28}px;border-radius:50%;background:radial-gradient(circle,#fff 0 4%,${b} 5% 10%,${a} 11% 45%,transparent 70%)`,[{transform:"scaleY(0)",opacity:1},{transform:"scaleY(1.4)",opacity:1,offset:.35},{transform:"scaleY(1.4)",opacity:1,offset:.75},{transform:"scaleY(0)",opacity:0}],{duration:1400,delay:i*120});
  else if(forma==="escudo")peca(x,y,`width:${S*(.7+i*.18)}px;height:${S*(.85+i*.18)}px;border-radius:48%;border:5px solid ${c};background:${a}22;${brilho(c)}`,[{transform:"scale(.3)",opacity:0},{transform:"scale(1.05)",opacity:1,offset:.35},{transform:"scale(1)",opacity:1,offset:.75},{transform:"scale(1.15)",opacity:0}],{duration:1300,delay:i*110});
  else if(forma==="cura")peca(x+rnd(S*.9),y+rnd(S*.6),`font:700 ${22+rnd(14)}px system-ui;color:${c};text-shadow:0 0 12px ${a}`,[{transform:"translateY(30px)",opacity:0},{opacity:1,offset:.3},{transform:"translateY(-90px)",opacity:0}],{duration:1000,delay:at});
  else if(forma==="punho")peca(x+rnd(S*.6),y+rnd(S*.6),`width:70px;height:70px;background:${c};clip-path:polygon(50% 0,62% 34%,98% 20%,70% 50%,100% 78%,62% 68%,50% 100%,38% 66%,2% 82%,30% 52%,0 22%,38% 34%)`,[{transform:"scale(0)",opacity:1},{transform:"scale(1.4) rotate(25deg)",opacity:1,offset:.5},{transform:"scale(1.8)",opacity:0}],{duration:340,delay:i*(700/n)});
  else if(forma==="meteoro")peca(x+rnd(S),y+rnd(S*.5),`width:22px;height:22px;background:${c};clip-path:polygon(50% 0,63% 36%,100% 38%,70% 60%,82% 100%,50% 76%,18% 100%,30% 60%,0 38%,37% 36%)`,[{transform:`translate(${S*.8}px,${-S}px) scale(2)`,opacity:1},{transform:"translate(0,0) scale(1)",opacity:1,offset:.7},{transform:"scale(3)",opacity:0}],{duration:700,delay:i*60});
  else if(forma==="disco")peca(x,y,`width:${S*.7}px;height:${S*.7}px;border-radius:50%;background:conic-gradient(${a},${b},${a},${b},${a});mask:radial-gradient(transparent 40%,#000 42%)`,[{transform:`translateX(${-S}px) rotate(0) scaleY(.25)`},{transform:"translateX(0) rotate(900deg) scaleY(.25)",offset:.5},{transform:`translateX(${S}px) rotate(1800deg) scaleY(.25)`,opacity:0}],{duration:1100});
  else if(forma==="chicote")peca(x-S*.7+i*S*1.4/n,y+Math.sin(i/2)*S*.25,`width:24px;height:16px;border-radius:4px;background:${c};${brilho(a)}`,[{transform:"scale(0) rotate(0)",opacity:1},{transform:`scale(1.3) rotate(${Math.cos(i/2)*40}deg)`,opacity:1,offset:.4},{transform:"scale(.5)",opacity:0}],{duration:600,delay:i*35});
  else if(forma==="raios"){const pts=Array.from({length:7},(_,j)=>`${40+(j%2?18:-18)+rnd(14)}% ${j*100/6}%`);
   peca(x+rnd(S),y,`width:60px;height:${S*1.3}px;background:linear-gradient(90deg,${a},${b});clip-path:polygon(${pts.join(",")},${pts.reverse().map(p=>{const [px,py]=p.split(" ");return `${parseFloat(px)+16}% ${py}`}).join(",")});filter:drop-shadow(0 0 10px ${a})`,[{opacity:0},{opacity:1},{opacity:.2},{opacity:1},{opacity:0}],{duration:600,delay:i*90});}
 }
}
const no=u=>document.querySelector(`[data-u="${u}"]`);
function numero(el,texto,cor){
 const r=el.getBoundingClientRect(),n=document.createElement("b");n.className="dano";n.textContent=texto;n.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/3}px;color:${cor}`;
 document.body.append(n);setTimeout(()=>n.remove(),1100);
}
async function palco(e){
 // cenas do anime: ROOM do Law e a transformação Saiyajin
 if(e.especial==="Evolução Saiyajin")return cutscene("saiyajin",byId[e.id].nome);
 if(e.id===23&&!e.especial){await cutscene("law","Law");room();return espera(1300)}
 const c=byId[e.id],cor=e.especial?"#ffe45c":FX[e.id]?.[1]||"#3be8ff",d=document.createElement("div");
 d.className="palco";d.style.setProperty("--c",cor);
 d.innerHTML=`<div class="palco-raios"></div><div class="palco-carta">${cardHTML(c)}</div><h2>${e.especial||e.nome||c.hab}!</h2>`;
 document.body.append(d);
 const x=innerWidth/2,y=innerHeight*.45;
 if(e.id===23)room();
 efeito(e.id,x,y,1.2);
 if(e.especial){particulas(x,y,e.el,40,260)}
 await espera(850);efeito(e.id,x,y,1.4);await espera(1000);d.remove();
}
// Morte: a carta treme, é cortada e se parte em pedaços
async function morte(el){
 el.scrollIntoView({block:"nearest"});
 const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 if(calmo){numero(el,"DERROTADO","#ff4d6d");return espera(600)}
 await el.animate([{translate:"0",filter:"none"},{translate:"-8px",filter:"brightness(2.5)"},{translate:"8px",filter:"grayscale(1)"},{translate:"-5px",filter:"brightness(2)"},{translate:"0",filter:"grayscale(1) brightness(.6)"}],{duration:450,fill:"forwards"}).finished;
 peca(x,y,`width:${r.height*1.4}px;height:8px;background:linear-gradient(90deg,transparent,#fff,#ff2d55,transparent);box-shadow:0 0 24px #ff2d55`,[{transform:"rotate(-55deg) scaleX(0)"},{transform:"rotate(-55deg) scaleX(1.2)",offset:.5},{transform:"rotate(-55deg) scaleY(0)",opacity:0}],{duration:420});
 await espera(220);
 const cortes=["0 0,55% 0,40% 45%,0 35%","55% 0,100% 0,100% 40%,40% 45%","0 35%,40% 45%,30% 100%,0 100%","40% 45%,100% 40%,100% 70%,60% 65%","40% 45%,60% 65%,70% 100%,30% 100%","60% 65%,100% 70%,100% 100%,70% 100%"];
 cortes.forEach((c,i)=>{
  const p=el.cloneNode(true);p.removeAttribute("data-u");p.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:33;pointer-events:none;clip-path:polygon(${c});animation:none`;
  document.body.append(p);
  const dx=(i===1||i===3||i===5?1:-1)*(40+Math.random()*120),g=(Math.random()-.5)*120;
  p.animate([{transform:"none",opacity:1,filter:"grayscale(1) brightness(1.6)"},{transform:`translate(${dx*.4}px,-30px) rotate(${g*.3}deg)`,opacity:1,offset:.3},{transform:`translate(${dx}px,${180+Math.random()*120}px) rotate(${g}deg)`,opacity:0,filter:"grayscale(1) brightness(.3)"}],{duration:1100,easing:"cubic-bezier(.3,.1,.7,1)",fill:"forwards"}).onfinish=()=>p.remove();
 });
 el.style.visibility="hidden";
 particulas(x,y,"sombra",36,r.width);
 numero(el,"☠ DERROTADO","#ff4d6d");
 await espera(900);
}
// impacto de golpe: clarão, anel e tremor da tela quando o golpe é forte
function impacto(x,y,n){
 if(calmo)return;
 peca(x,y,"width:40px;height:40px;border-radius:50%;border:6px solid #fff;box-shadow:0 0 30px #ffb52e",[{transform:"scale(.2)",opacity:1},{transform:`scale(${n>=1000?8:5})`,opacity:0}],{duration:420});
 peca(x,y,"width:170px;height:170px;border-radius:50%;background:radial-gradient(circle,#fff,#ffd83d88 30%,transparent 65%)",[{opacity:1,transform:"scale(.4)"},{opacity:0,transform:"scale(1.4)"}],{duration:260});
 if(n>=1000)document.getElementById("view").animate([{translate:"0 0"},{translate:"-12px 6px"},{translate:"10px -6px"},{translate:"-7px 3px"},{translate:"0 0"}],{duration:380});
}
async function evento(e){
 if(e.t==="habilidade")return palco(e);
 if(e.t==="morte"){const m=e.u&&no(e.u);return m&&morte(m)}
 const el=e.u&&no(e.u);if(!el)return;
 const quem=e.t==="efeito"?e.id:e.por;
 if(quem){el.scrollIntoView({block:"nearest"});const q=el.getBoundingClientRect();efeito(quem,q.left+q.width/2,q.top+q.height/2,.8);await espera(650);if(e.t==="efeito")return}
 el.scrollIntoView({block:"nearest"});
 const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 const de=e.de&&no(e.de);
 if(de&&!calmo){const a=de.getBoundingClientRect();await de.animate([{transform:"none"},{transform:`translate(${(x-a.left-a.width/2)*.6}px,${(y-a.top-a.height/2)*.6}px) scale(1.08)`},{transform:"none"}],{duration:420,easing:"ease-in"}).finished}
 const tipo={golpe:"energia",magia:"sombra",fogo:"fogo",gelo:"gelo",raio:"raio",sombra:"sombra",cura:"cura",bloqueio:"escudo",morte:"sombra",invocar:"energia"}[e.t];
 particulas(x,y,tipo,e.t==="fogo"?40:22,r.width);
 if(e.t==="golpe"&&e.n)impacto(x,y,e.n);
 if(e.t==="invocar"&&!calmo){peca(x,y,`width:${r.width}px;height:${r.height*1.8}px;background:linear-gradient(90deg,transparent,#3be8ffcc,#fff,#3be8ffcc,transparent)`,[{transform:"scaleX(0)",opacity:1},{transform:"scaleX(1)",opacity:.9,offset:.4},{transform:"scaleX(0)",opacity:0}],{duration:600});el.animate([{scale:1.25,filter:"brightness(3)"},{scale:1,filter:"none"}],{duration:450,easing:"ease-out"})}
 if(e.t==="golpe"||e.t==="magia"||e.t==="fogo"){if(e.n)numero(el,"−"+e.n,e.t==="fogo"?"#ff9a2e":"#ff4d6d");if(!calmo)el.animate([{translate:"0"},{translate:"-9px"},{translate:"9px"},{translate:"-6px"},{translate:"0"}],{duration:320})}
 if(e.t==="cura")numero(el,"+"+e.n,"#5dff9b");
 if(e.t==="bloqueio")numero(el,e.n?"BLOQUEOU "+e.n:"ANULADO","#3be8ff");
 await espera(520);
}
window.animar=async lista=>{for(const e of lista)await evento(e)};
window.fumaca=()=>{if(!calmo)document.querySelectorAll(".card.queimando").forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)particulas(r.left+r.width/2,r.top+r.height*.45,"fogo",3,r.width*.7)})};
setInterval(()=>window.fumaca(),450);
})();
