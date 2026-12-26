"use strict";
const fs = require("node:fs/promises");
const path = require("node:path");
const { CARDS } = require("../cartas.js");

const OUT_DIR = path.resolve(__dirname, "../assets/characters");
const OUT_MANIFEST = path.join(OUT_DIR, "manifest.json");
const USER_AGENT = "AnimeCardWarFetcher/1.0 (https://github.com/viinii13dark/anime-wars)";
const FORCE = process.argv.includes("--force");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Títulos mais precisos para evitar ambiguidade na busca
const WIKI_OVERRIDE = {
  1: "Goku",
  2: "Vegeta",
  3: "Gohan",
  4: "Broly",
  5: "Piccolo (Dragon Ball)",
  6: "Frieza",
  7: "Trunks (Dragon Ball)",
  8: "Cell (Dragon Ball)",
  9: "Naruto Uzumaki",
  10: "Sasuke Uchiha",
  11: "Itachi Uchiha",
  12: "Madara Uchiha",
  13: "Kakashi Hatake",
  14: "Minato Namikaze",
  15: "Obito Uchiha",
  16: "Nagato (Naruto)",
  17: "Monkey D. Luffy",
  18: "Roronoa Zoro",
  19: "Sanji (One Piece)",
  20: "Portgas D. Ace",
  21: "Shanks",
  22: "Kaidou",
  23: "Trafalgar D. Water Law",
  24: "Dracule Mihawk",
  25: "Ichigo Kurosaki",
  26: "Sosuke Aizen",
  27: "Byakuya Kuchiki",
  28: "Kenpachi Zaraki",
  29: "Ulquiorra Cifer",
  30: "Grimmjow Jaegerjaquez",
  31: "Yhwach",
  32: "Toshiro Hitsugaya",
  33: "Yamcha",
  34: "Krillin",
  35: "Sakura Haruno",
  36: "Rock Lee",
  37: "Usopp",
  38: "Nami (One Piece)",
  39: "Orihime Inoue",
  40: "Renji Abarai",
};

async function fetchJson(url, retries = 3) {
  for (let i = 0; i <= retries; i++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status === 429 && i < retries) {
      await sleep(1800 * (i + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}

async function fromJikan(card) {
  const query = `${card.nome} ${card.anime}`;
  const data = await fetchJson(
    `https://api.jikan.moe/v4/characters?q=${encodeURIComponent(card.nome)}&limit=5`
  );
  const first = data && data.data && data.data[0];
  const url =
    (first && first.images && first.images.jpg && first.images.jpg.image_url) ||
    (first && first.images && first.images.webp && first.images.webp.image_url);
  return url ? { url, source: "jikan-mal", query } : null;
}

async function fromWikipedia(card) {
  const title = WIKI_OVERRIDE[card.id] || card.nome;
  const encoded = encodeURIComponent(title.replaceAll(" ", "_"));
  const data = await fetchJson(
    `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`
  );
  const url =
    (data && data.originalimage && data.originalimage.source) ||
    (data && data.thumbnail && data.thumbnail.source);
  return url ? { url, source: "wikipedia", title } : null;
}

async function downloadImage(url, dest) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  const ct = res.headers.get("content-type") || "";
  if (!ct.startsWith("image/")) throw new Error(`Não é imagem (${ct})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 200) throw new Error("Arquivo inválido");
  await fs.writeFile(dest, buf);
}

async function main() {
  if (typeof fetch !== "function") {
    throw new Error("Use Node >= 18.");
  }

  await fs.mkdir(OUT_DIR, { recursive: true });
  const manifest = {};
  let ok = 0;

  for (const card of CARDS) {
    const filePath = path.join(OUT_DIR, `${card.id}.jpg`);
    const publicUrl = `/assets/characters/${card.id}.jpg`;

    try {
      const exists = await fs.access(filePath).then(() => true).catch(() => false);
      if (exists && !FORCE) {
        manifest[card.id] = { url: publicUrl, source: "cache" };
        ok++;
        console.log(`CACHE: #${card.id} ${card.nome}`);
        continue;
      }

      let found = null;
      try {
        found = await fromJikan(card);
      } catch {}
      await sleep(700);

      if (!found) {
        found = await fromWikipedia(card);
        await sleep(300);
      }

      if (!found || !found.url) throw new Error("Imagem não encontrada");

      await downloadImage(found.url, filePath);
      manifest[card.id] = { url: publicUrl, source: found.source };
      ok++;
      console.log(`OK: #${card.id} ${card.nome} (${found.source})`);
    } catch (err) {
      manifest[card.id] = { url: null, source: "erro", error: err.message };
      console.warn(`FALHA: #${card.id} ${card.nome} -> ${err.message}`);
    }
  }

  await fs.writeFile(OUT_MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`\nConcluído: ${ok}/${CARDS.length} imagens salvas em ${OUT_DIR}`);
}

main().catch((err) => {
  console.error("Erro fatal:", err);
  process.exit(1);
});
