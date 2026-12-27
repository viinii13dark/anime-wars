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
const no=u=>document.querySelector(`[data-u="${u}"]`);
function numero(el,texto,cor){
 const r=el.getBoundingClientRect(),n=document.createElement("b");n.className="dano";n.textContent=texto;n.style.cssText=`left:${r.left+r.width/2}px;top:${r.top+r.height/3}px;color:${cor}`;
 document.body.append(n);setTimeout(()=>n.remove(),1100);
}
async function palco(e){
 const c=byId[e.id],cor=(CORES[e.el]||CORES.energia)[1],d=document.createElement("div");
 d.className="palco";d.style.setProperty("--c",cor);
 d.innerHTML=`<div class="palco-carta">${cardHTML(c)}</div><h2>${c.hab}!</h2>`;
 document.body.append(d);
 const x=innerWidth/2,y=innerHeight*.6;
 for(let i=0;i<4;i++){particulas(x,y,e.el,28,260);await espera(230)}
 await espera(450);d.remove();
}
async function evento(e){
 if(e.t==="habilidade")return palco(e);
 const el=e.u&&no(e.u);if(!el)return;
 el.scrollIntoView({block:"nearest"});
 const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
 const de=e.de&&no(e.de);
 if(de&&!calmo){const a=de.getBoundingClientRect();await de.animate([{transform:"none"},{transform:`translate(${(x-a.left-a.width/2)*.6}px,${(y-a.top-a.height/2)*.6}px) scale(1.08)`},{transform:"none"}],{duration:420,easing:"ease-in"}).finished}
 const tipo={golpe:"energia",magia:"sombra",fogo:"fogo",gelo:"gelo",raio:"raio",sombra:"sombra",cura:"cura",bloqueio:"escudo",morte:"sombra",invocar:"energia"}[e.t];
 particulas(x,y,tipo,e.t==="fogo"?40:22,r.width);
 if(e.t==="golpe"||e.t==="magia"||e.t==="fogo"){if(e.n)numero(el,"−"+e.n,e.t==="fogo"?"#ff9a2e":"#ff4d6d");if(!calmo)el.animate([{translate:"0"},{translate:"-9px"},{translate:"9px"},{translate:"-6px"},{translate:"0"}],{duration:320})}
 if(e.t==="cura")numero(el,"+"+e.n,"#5dff9b");
 if(e.t==="bloqueio")numero(el,e.n?"BLOQUEOU "+e.n:"ANULADO","#3be8ff");
 await espera(520);
}
window.animar=async lista=>{for(const e of lista)await evento(e)};
window.fumaca=()=>{if(!calmo)document.querySelectorAll(".card.queimando").forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)particulas(r.left+r.width/2,r.top+r.height*.45,"fogo",3,r.width*.7)})};
setInterval(()=>window.fumaca(),450);
})();
