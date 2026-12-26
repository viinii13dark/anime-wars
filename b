const WIKIS = ['https://en.wikipedia.org/w/api.php', 'https://pt.wikipedia.org/w/api.php'];

// Ajuda a busca na Wikipédia conforme o tema
const CONTEXTO = {
  'Carros': 'car',
  'Motos': 'motorcycle',
  'Animais': 'animal',
  'Lanches': 'food',
  'Pratos': 'dish',
  'Doces': 'dessert',
  'Animes': 'anime',
  'Personagens': 'anime character',
  'Poderes': 'anime'
};

// Mapeia nomes/apelidos para o termo exato de busca (ajuda em personagens e poderes)
const PAGINA = {
  'Golf GTI': 'Volkswagen Golf',
  'Opala': 'Chevrolet Opala',
  'Fusca': 'Volkswagen Fusca',
  'Uno com escada': 'Fiat Uno',
  // Exemplos para animes e poderes:
  'Gon': 'Gon Freecss',
  'Killua': 'Killua Zoldyck',
  'Kurapika': 'Kurapika',
  'Hisoka': 'Hisoka Morow',
  'Tohka': 'Tohka Yatogami',
  'Kurumi': 'Kurumi Tokisaki',
  'Nen': 'Hunter × Hunter',
  'Jajanken': 'Gon Freecss',
  'Zafkiel': 'Kurumi Tokisaki'
};

const limpar = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/-/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();

// 1. Busca específica de personagens e animes no MyAnimeList (API Jikan - grátis e sem chave)
async function fotoMyAnimeList(nome, tema) {
  const tipo = tema === 'Animes' ? 'anime' : 'characters';
  const url = `https://jikan.moe{tipo}?q=${encodeURIComponent(nome)}&limit=5`;

  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;

  const dados = await res.json();
  const lista = dados.data || [];
  const palavras = limpar(nome).split(/ +/);

  // Tenta achar um resultado que bata com o nome
  const achado = lista.find(item => {
    const titulo = limpar(item.name || item.title || '');
    return palavras.every(p => titulo.includes(p));
  }) || lista[0]; // Se não achar exato, pega o primeiro resultado relevante

  return achado?.images?.jpg?.image_url || null;
}

// 2. Busca na Wikipédia (para temas gerais ou reserva)
async function fotoWikipedia(nome, tema) {
  const procurado = PAGINA[nome] || nome;
  const palavras = limpar(procurado).split(/ +/);

  for (const api of WIKIS) {
    const q = new URLSearchParams({
      action: 'query',
      format: 'json',
      generator: 'search',
      gsrsearch: `${procurado} ${CONTEXTO[tema] || ''}`.trim(),
      gsrlimit: '6',
      prop: 'pageimages',
      piprop: 'thumbnail',
      pithumbsize: '500',
      pilimit: '6'
    });

    const res = await fetch(`${api}?${q}`, {
      headers: { 'user-agent': 'Arremate/1.1 (https://github.com/viinii13dark/leilao)' },
      signal: AbortSignal.timeout(8000)
    });

    if (!res.ok) continue;

    const paginas = Object.values((await res.json()).query?.pages || {})
      .sort((a, b) => a.index - b.index);

    const achada = paginas.find(p => {
      const titulo = limpar(p.title).split(/ +/);
      return p.thumbnail && palavras.every(x => titulo.includes(x));
    });

    if (achada) return achada.thumbnail.source;
  }

  return null;
}

// 3. Função principal unificada para usar no jogo
async function buscarFoto(nome, tema) {
  const termo = PAGINA[nome] || nome;

  // Se for tema de anime, tenta primeiro no MyAnimeList
  if (['Animes', 'Personagens', 'Poderes'].includes(tema)) {
    const fotoAnime = await fotoMyAnimeList(termo, tema).catch(() => null);
    if (fotoAnime) return fotoAnime;
  }

  // Para outros temas (ou se não achar no MAL), busca na Wikipédia
  return await fotoWikipedia(termo, tema).catch(() => null);
}

// Exemplos de uso:
buscarFoto('Killua', 'Personagens').then(console.log);
buscarFoto('Kurumi', 'Personagens').then(console.log);
buscarFoto('Zafkiel', 'Poderes').then(console.log);
buscarFoto('Opala', 'Carros').then(console.log);
