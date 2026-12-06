const UA = 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

function limpiarTexto(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function esDefinicionPobre(def, palabra) {
  const clean = limpiarTexto(def).toLowerCase();
  const base = limpiarTexto(palabra).toLowerCase();
  if (!clean || clean.length < 4) return true;
  if (clean === base || clean === `${base} ${base}` || clean === `${base} ${base} ${base}`) return true;
  const palabras = clean.split(/\s+/);
  if (palabras.length >= 2 && new Set(palabras).size === 1) return true;
  return false;
}

function esIntroDesambiguacion(texto) {
  const t = limpiarTexto(texto).toLowerCase();
  return (
    t.endsWith('puede referirse a:') ||
    t.endsWith('puede referirse a') ||
    t.endsWith('se refiere a:') ||
    t.endsWith('se refiere a') ||
    t.includes('puede referirse a alguno de los siguientes')
  );
}

async function buscarEnWiktionaryEs(palabra) {
  try {
    const url = `https://es.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(palabra.toLowerCase())}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return [];
    const data = await res.json();
    const grupos = Object.values(data || {});
    const defs = [];

    for (const secciones of grupos) {
      if (!Array.isArray(secciones)) continue;
      for (const sec of secciones) {
        if (!Array.isArray(sec.definitions)) continue;
        for (const item of sec.definitions) {
          const texto = limpiarTexto(item.definition);
          if (!esDefinicionPobre(texto, palabra) && !defs.includes(texto)) {
            defs.push(texto);
          }
          if (defs.length >= 4) return defs;
        }
      }
    }
    return defs;
  } catch {
    return [];
  }
}

async function extraerItemsDesambiguacion(titulo) {
  try {
    const parseUrl = `https://es.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(titulo)}&prop=text&format=json&utf8=1`;
    const res = await fetch(parseUrl, { headers: { 'User-Agent': UA } });
    if (!res.ok) return [];
    const data = await res.json();
    const html = data?.parse?.text?.['*'] || '';
    const lis = [...html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)]
      .map((m) => limpiarTexto(m[1]))
      .filter((t) => t.length >= 8 && !t.toLowerCase().startsWith('categoría:') && !t.toLowerCase().startsWith('ver también'));

    const unicos = [];
    for (const item of lis) {
      if (!unicos.includes(item)) unicos.push(item);
      if (unicos.length >= 4) break;
    }
    return unicos;
  } catch {
    return [];
  }
}

async function buscarEnWikipediaEs(palabra) {
  try {
    const searchUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(palabra)}&utf8=&format=json&srlimit=1`;
    const sRes = await fetch(searchUrl, { headers: { 'User-Agent': UA } });
    if (!sRes.ok) return [];
    const sData = await sRes.json();
    const titulo = sData?.query?.search?.[0]?.title;
    if (!titulo) return [];

    const sumUrl = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(titulo)}`;
    const sumRes = await fetch(sumUrl, { headers: { 'User-Agent': UA } });
    if (!sumRes.ok) return [];
    const sumData = await sumRes.json();
    const extract = limpiarTexto(sumData.extract);

    if (esIntroDesambiguacion(extract) || sumData.type === 'disambiguation') {
      const items = await extraerItemsDesambiguacion(titulo);
      if (items.length) return items;
    }

    if (!extract || esDefinicionPobre(extract, palabra)) return [];

    const oraciones = extract
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3)
      .join(' ');

    return oraciones ? [oraciones] : [extract];
  } catch {
    return [];
  }
}

export default {
  name: ['definir', 'def'],
  description: 'Busca definiciones completas y claras en español.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const palabra = (text || (Array.isArray(args) ? args.join(' ') : '') || '').trim();
    if (!palabra) {
      await sock.sendMessage(
        from,
        {
          text: `📖 *Uso del comando:*\n*${usedPrefix}definir <palabra>*\n\nEjemplo:\n*${usedPrefix}definir disciplina*`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      let defs = await buscarEnWikipediaEs(palabra);
      if (!defs.length) {
        defs = await buscarEnWiktionaryEs(palabra);
      }

      if (!defs.length) {
        await sock.sendMessage(
          from,
          { text: `❌ No encontré una definición clara para *${palabra}*.` },
          { quoted: msg }
        );
        return;
      }

      let out = `📖 *Definición de:* *${palabra}*\n\n`;
      defs.forEach((d, i) => {
        out += `${i + 1}. ${d}\n`;
      });

      await sock.sendMessage(from, { text: out.trim() }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al buscar la definición: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
