"use strict";
// Cutscenes em tela cheia. Para criar outra: coloque o .mp4 em cutscenes/ e adicione uma linha em CENAS.
(function(){
const CENAS={
 law:{video:"/cutscenes/law.mp4",titulo:"ROOM!",cor:"#3aa7ff",ms:4600},
 saiyajin:{video:"/cutscenes/saiyajin.mp4",titulo:"SUPER SAIYAJIN 2!",cor:"#ffd400",ms:3200,tremer:true}
};
// baixa antes, para a cena começar na hora
const prontos={};
for(const [k,c] of Object.entries(CENAS))fetch(c.video).then(r=>r.ok?r.blob():null).then(b=>{if(b)prontos[k]=URL.createObjectURL(b)}).catch(()=>{});
const calmo=matchMedia("(prefers-reduced-motion:reduce)").matches;

const css=document.createElement("style");
css.textContent=`
.cena{position:fixed;inset:0;z-index:60;background:#000;overflow:hidden;cursor:pointer;animation:cena-entra .18s both}
.cena.saindo{animation:cena-sai .3s forwards}
.cena video{position:absolute;pointer-events:none}
.cena .fundo{inset:-8%;width:116%;height:116%;object-fit:cover;filter:blur(22px) brightness(.45) saturate(1.4)}
.cena .quadro{inset:0;margin:auto;width:min(100vw,150vh);aspect-ratio:16/9;object-fit:cover;box-shadow:0 0 60px var(--c);animation:cena-zoom var(--t) linear both}
.cena .linhas{position:absolute;inset:-50%;background:repeating-conic-gradient(from 0deg,var(--c) 0 .5deg,transparent .5deg 7deg);mask:radial-gradient(circle,transparent 22%,#000 55%);opacity:.3;animation:cena-gira .25s steps(3) infinite;pointer-events:none}
.cena .faixa-c{position:absolute;left:0;right:0;height:11vh;background:#000;animation:cena-faixa .45s cubic-bezier(.2,.9,.2,1) both}
.cena .cima{top:0;--de:-100%}.cena .baixo{bottom:0;--de:100%}
.cena .flash{position:absolute;inset:0;background:#fff;pointer-events:none;animation:cena-flash .5s ease-out forwards}
.cena h2{position:absolute;left:0;right:0;bottom:14vh;margin:0;text-align:center;font:italic 900 clamp(34px,9vw,96px)/1 system-ui,sans-serif;color:#fff;letter-spacing:2px;-webkit-text-stroke:2px #000;text-shadow:0 0 18px var(--c),0 0 44px var(--c),5px 5px 0 #000;animation:cena-titulo .45s calc(var(--t) * .55) cubic-bezier(.2,1.6,.4,1) both}
.cena small{position:absolute;right:14px;bottom:3.5vh;color:#fff9;font:12px system-ui,sans-serif}
.cena.tremer .quadro{animation:cena-zoom var(--t) linear both,cena-treme .09s linear infinite}
@keyframes cena-entra{from{opacity:0}}
@keyframes cena-sai{to{opacity:0}}
@keyframes cena-zoom{from{scale:1}to{scale:1.1}}
@keyframes cena-treme{25%{translate:5px -3px}50%{translate:-4px 4px}75%{translate:3px 2px}}
@keyframes cena-gira{to{rotate:7deg}}
@keyframes cena-faixa{from{translate:0 var(--de)}}
@keyframes cena-flash{from{opacity:1}to{opacity:0}}
@keyframes cena-titulo{from{scale:3;opacity:0}}
@media (prefers-reduced-motion:reduce){.cena .linhas,.cena .flash{display:none}}
`;
document.head.append(css);

// Toca a cena e só então devolve o controle ao jogo. Toque na tela para pular.
window.cutscene=function(nome,quem){
 const c=CENAS[nome];if(!c)return Promise.resolve();
 return new Promise(fim=>{
  const d=document.createElement("div");d.className="cena"+(c.tremer&&!calmo?" tremer":"");
  d.style.setProperty("--c",c.cor);d.style.setProperty("--t",c.ms+"ms");
  const src=prontos[nome]||c.video,v=cls=>`<video class="${cls}" src="${src}" muted autoplay loop playsinline></video>`;
  d.innerHTML=`${v("fundo")}${v("quadro")}<div class="linhas"></div><div class="faixa-c cima"></div><div class="faixa-c baixo"></div><h2></h2><small>Toque para pular</small><div class="flash"></div>`;
  d.querySelector("h2").textContent=c.titulo;
  if(quem)d.querySelector("small").textContent=quem+" · toque para pular";
  let acabou=false;
  const sair=()=>{if(acabou)return;acabou=true;clearTimeout(t);d.classList.add("saindo");setTimeout(()=>{d.remove();fim()},300)};
  const t=setTimeout(sair,c.ms);
  d.onclick=sair;
  document.body.append(d);
  d.querySelectorAll("video").forEach(x=>{x.muted=true;x.play().catch(()=>{})});
 });
};
})();
