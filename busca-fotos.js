"use strict";
// Ordem da foto de cada carta: pasta fotos/ > minhas-fotos.js > Wikipédia > primeira letra.
const fs = require("fs"), path = require("path");
const MINHAS = require("./minhas-fotos.js");
const APIS = (process.env.WIKI_URL || "https://en.wikipedia.org/w/api.php|https://pt.wikipedia.org/w/api.php").split("|");
const PASTA = path.join(__dirname, "fotos");
const TIPOS = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

// nome da página na Wikipédia quando é diferente do nome na carta
const PAGINA = {
  Orochimaru: "Orochimaru (Naruto)",
  Vegeta: "Vegeta (Dragon Ball)", Broly: "Broly", Piccolo: "Piccolo (Dragon Ball)", Freeza: "Frieza",
  Trunks: "Trunks (Dragon Ball)", Cell: "Cell (Dragon Ball)", Kuririn: "Krillin", Naruto: "Naruto Uzumaki",
  Sasuke: "Sasuke Uchiha", Itachi: "Itachi Uchiha", Madara: "Madara Uchiha", Kakashi: "Kakashi Hatake",
  Minato: "Minato Namikaze", Obito: "Obito Uchiha", Pain: "Pain (Naruto)", Sakura: "Sakura Haruno",
  Luffy: "Monkey D. Luffy", Zoro: "Roronoa Zoro", Sanji: "Sanji (One Piece)", Ace: "Portgas D. Ace",
  Shanks: "Shanks (One Piece)", Law: "Trafalgar Law", Mihawk: "Dracule Mihawk", Nami: "Nami (One Piece)",
  Ichigo: "Ichigo Kurosaki", Aizen: "Sōsuke Aizen", Byakuya: "Byakuya Kuchiki", Kenpachi: "Kenpachi Zaraki",
  Ulquiorra: "Ulquiorra Cifer", Toshiro: "Tōshirō Hitsugaya", Orihime: "Orihime Inoue", Renji: "Renji Abarai",
};

const limpar = t => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const arquivo = nome => limpar(nome).replace(/ /g, "-");

function local(nome) {
  for (const ext of Object.keys(TIPOS)) {
    const f = path.join(PASTA, `${arquivo(nome)}.${ext}`);
    if (fs.existsSync(f)) return { arquivo: f, tipo: TIPOS[ext] };
  }
  return null;
}

async function naWikipedia(nome) {
  const titulo = PAGINA[nome] || nome;
  // a página achada precisa ter o nome do personagem (evita "Lista de personagens")
  const chaves = [nome, titulo.replace(/\(.*\)/, "")].map(limpar);
  for (const api of APIS) {
    const q = new URLSearchParams({ action: "query", format: "json", redirects: "1", titles: titulo, prop: "pageimages", piprop: "thumbnail", pithumbsize: "500", pilicense: "any" });
    const res = await fetch(`${api}?${q}`, { headers: { "User-Agent": "AnimeCardWar/1.0 (https://github.com/viinii13dark/anime-wars)" }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error("Wikipédia respondeu " + res.status);
    const pagina = Object.values((await res.json()).query?.pages || {})[0];
    const achado = limpar(pagina?.title || "");
    const serve = chaves.some(c => ` ${achado} `.includes(` ${c} `)) && !/^(list|lista) /.test(achado);
    const url = pagina?.thumbnail?.source;
    if (serve && /^https:\/\//.test(url || "")) return url;
  }
  return null;
}

// uma busca por vez, e guarda o resultado
const guardadas = new Map();
let fila = Promise.resolve();
function daWikipedia(nome) {
  if (!guardadas.has(nome)) {
    const busca = fila.then(() => naWikipedia(nome));
    fila = busca.catch(() => {}).then(() => new Promise(ok => setTimeout(ok, 150)));
    guardadas.set(nome, busca.catch(e => { guardadas.delete(nome); console.error("Sem foto de", nome, "-", e.message); return null; }));
  }
  return guardadas.get(nome);
}

async function responderFoto(res, carta) {
  const meu = carta && local(carta.nome);
  if (meu) {
    res.writeHead(200, { "Content-Type": meu.tipo });
    return fs.createReadStream(meu.arquivo).pipe(res);
  }
  const link = carta && /^https:\/\//.test(MINHAS[carta.nome] || "") ? MINHAS[carta.nome] : null;
  const url = link || (carta ? await daWikipedia(carta.nome) : null);
  if (!url) { res.writeHead(404); return res.end(); }
  res.writeHead(302, { Location: url, "Cache-Control": "max-age=600" });
  res.end();
}

module.exports = { responderFoto };
