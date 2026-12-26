import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const INPUT_PATH = path.resolve(ROOT, "tools/character-assets/characters.json");
const OUT_DIR = path.resolve(ROOT, "public/assets/characters");
const OUT_MANIFEST = path.resolve(ROOT, "src/data/character-sprites.json");
const USER_AGENT = "AnimeWarsAssetFetcher/1.0 (contact@anime-wars.local)";
const FORCE = process.argv.includes("--force");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, retries = 3) {
  for (let i = 0; i <= retries; i++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.status === 429 && i < retries) {
      await sleep(1500 * (i + 1));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
}

async function getJikanImage(malId) {
  if (!malId) return null;
  const data = await fetchJson(`https://api.jikan.moe/v4/characters/${malId}/pictures`);
  const item = data?.data?.[0];
  const url = item?.jpg?.image_url || item?.webp?.image_url;
  return url ? { url, source: "jikan-mal" } : null;
}

async function getWikipediaImage(wikiTitle) {
  if (!wikiTitle) return null;
  const title = encodeURIComponent(wikiTitle.replaceAll(" ", "_"));
  const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`);
  const url = data?.originalimage?.source || data?.thumbnail?.source;
  return url ? { url, source: "wikipedia" } : null;
}

async function download(url, dest) {
  const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  if (!res.ok) throw new Error(`Download HTTP ${res.status}`);
  await fs.writeFile(dest, Buffer.from(await res.arrayBuffer()));
}

async function run() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(OUT_MANIFEST), { recursive: true });

  const characters = JSON.parse(await fs.readFile(INPUT_PATH, "utf8"));
  const manifest = {};

  for (const c of characters) {
    const outFile = path.join(OUT_DIR, `${c.id}.jpg`);
    const publicPath = `/assets/characters/${c.id}.jpg`;

    try {
      let chosen = null;
      try {
        chosen = await getJikanImage(c.malId);
      } catch {
        // segue para fallback
      }
      await sleep(500);

      if (!chosen) {
        chosen = await getWikipediaImage(c.wikiTitle || c.name);
        await sleep(250);
      }
      if (!chosen?.url) throw new Error("Sem imagem");

      const exists = await fs.access(outFile).then(() => true).catch(() => false);
      if (!exists || FORCE) {
        await download(chosen.url, outFile);
      }

      manifest[c.id] = { url: publicPath, source: chosen.source };
    } catch (err) {
      manifest[c.id] = { url: "/assets/characters/placeholder.svg", source: "fallback", error: err.message };
    }
  }

  await fs.writeFile(OUT_MANIFEST, JSON.stringify(manifest, null, 2));
  console.log(`Manifesto gerado em ${OUT_MANIFEST} (${characters.length} personagens).`);
}

run();
