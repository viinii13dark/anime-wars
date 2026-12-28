"use strict";
// Ataque de cada personagem (equilibrado por raridade)
const ATAQUE={1:3450,9:3400,12:3400,17:3400,26:3350,31:3350,2:2950,4:2900,16:2750,22:2850,
6:2650,8:2500,10:2600,11:2500,14:2450,18:2650,21:2600,23:2400,25:2600,29:2450,30:2550,41:2500,
3:2350,13:2250,15:2150,20:2350,24:2450,27:2200,28:2400,
5:1850,7:2100,19:2000,32:2100,33:1850,34:1900,35:1900,36:2150,37:1850,38:1900,39:1850,40:2050};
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
[7,"Trunks",DB,"C",2200,2500,"Espada do Futuro","O próximo ataque ignora 400 DEF e causa no mínimo 450 de dano."],
[8,"Cell",DB,"E",2700,3100,"Evolução Constante","Automática: +100 de ataque a cada rodada viva. Ao derrotar um personagem, +200 de ataque e recupera 400 HP."],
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
[20,"Ace",OP,"R",2400,2900,"Mera Mera no Mi","+200 de dano no ataque e queimadura de 300 por turno durante 3 turnos."],
[21,"Shanks",OP,"E",2900,3400,"Haki do Conquistador","Na primeira vez que o inimigo for causar dano, paralisa o atacante, que perde a ação na rodada."],
[22,"Kaido",OP,"L",2900,4000,"Forma Dragão","+400 DEF e +400 ATK durante 2 turnos."],
[23,"Law",OP,"E",2700,2700,"ROOM","Puxa um personagem inimigo para o seu time."],
[24,"Mihawk",OP,"R",2500,3000,"Corte Supremo","+420 de dano adicional no ataque."],
[37,"Usopp",OP,"C",1600,1900,"Estrela de Impacto","+200 de dano no ataque."],
[38,"Nami",OP,"C",1700,2000,"Zeus","Paralisa um adversário durante 1 turno."],
[25,"Ichigo",BL,"E",2700,3500,"Getsuga Tensho","+300 de dano adicional."],
[26,"Aizen",BL,"M",3200,4000,"Kyoka Suigetsu","O inimigo que tentar atacar acaba atacando um aliado. Sem aliados, perde o ataque."],
[27,"Byakuya",BL,"R",3000,3100,"Senbonzakura","Causa 250 de dano a dois inimigos. Pode ser usada de novo depois de 2 rodadas."],
[28,"Kenpachi",BL,"R",2300,3000,"Instinto de Batalha","+500 ATK quando estiver abaixo de 50% do HP."],
[29,"Ulquiorra",BL,"E",2800,3400,"Segunda Etapa","Recupera 400 HP e recebe +300 ATK."],
[30,"Grimmjow",BL,"E",2200,2600,"Desgarrón","+400 de dano adicional."],
[31,"Yhwach",BL,"M",3000,3900,"The Almighty","Uma vez por partida, envia um adversário direto ao cemitério (não conta como dano)."],
[32,"Toshiro",BL,"C",2700,2700,"Hyorinmaru","Congela um adversário durante 1 turno."],
[39,"Orihime",BL,"C",1800,2200,"Santen Kesshun","Recupera 350 HP do jogador."],
[41,"Orochimaru",NA,"L",2500,3200,"Edo Tensei","Traz um personagem do cemitério inimigo para o seu time."],
[40,"Renji",BL,"C",1600,2100,"Zabimaru","+300 de dano adicional."]];
const CARDS=RAW.map(([id,nome,anime,r,def,hp,hab,efeito,pend])=>({id,nome,anime,raridade:R[r],atk:ATAQUE[id],def,hp,hab,efeito,pend}));
Object.assign(CARDS.find(c=>c.id===27),{hab2:"Senbonzakura Kageyoshi",efeito2:"Todos os inimigos em campo sofrem 200 de dano por 2 rodadas."});
Object.assign(CARDS.find(c=>c.id===26),{hab2:"Ilusão Perfeita",efeito2:"O próximo personagem que você invocar parece um comum para o inimigo até ser atacado."});
const byId=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const ESPECIAIS=[
["Evolução Saiyajin",DB,"Goku e Vegeta viram Super Saiyajin 2: +400 ATK, +200 DEF e novo visual.",""],
["Relâmpago Amarelo",NA,"Minato e Naruto: mais velocidade e desvio parcial ao receber ataque, por 1 turno.","Porcentagem a definir (50% sugerido)."],
["Bankai",BL,"+300 HP e +200 ATK para personagens de Bleach.","Proposta: compatibilidade e duração a definir."],
["Haki do Armamento",OP,"+300 DEF e próximo ataque com +300 de dano, durante 2 turnos, para personagens de One Piece.",""],
["Sacrifício Supremo","Todos","Sacrifique personagens seus que somem 6 de custo e traga uma Mítica da mão ou do baralho.",""]];

if(typeof module!=="undefined")module.exports={CARDS,byId,ATK,ESPECIAIS,DB,NA,OP,BL};
