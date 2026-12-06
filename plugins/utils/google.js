const UA = 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

async function traducirEs(texto) {
  const limpio = (texto || '').trim();
  if (!limpio) return '';
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=es&dt=t&q=${encodeURIComponent(limpio)}`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return limpio;
    const data = await res.json();
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const traducido = data[0].map((parte) => parte?.[0] || '').join('').trim();
      return traducido || limpio;
    }
  } catch {}
  return limpio;
}

async function buscarConGoogleIt(query) {
  try {
    const mod = await import('google-it');
    const googleIt = mod.default || mod;
    const res = await googleIt({
      query,
      disableConsole: true,
      'hl': 'es',
      'gl': 've'
    });
    if (Array.isArray(res) && res.length > 0) {
      return res.slice(0, 6).map((item) => ({
        title: item.title || 'Sin título',
        link: item.link || item.url || '',
        snippet: item.snippet || ''
      }));
    }
  } catch {}
  return [];
}

async function buscarConDuckDuckGo(query) {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1&kl=ve-es`;
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) return [];
    const data = await res.json();
    const results = [];

    if (data.AbstractText && data.AbstractURL) {
      results.push({
        title: data.Heading || query,
        link: data.AbstractURL,
        snippet: data.AbstractText
      });
    }

    if (Array.isArray(data.RelatedTopics)) {
      for (const topic of data.RelatedTopics) {
        if (topic.Text && topic.FirstURL) {
          results.push({
            title: topic.Text.split(' - ')[0] || 'Resultado',
            link: topic.FirstURL,
            snippet: topic.Text
          });
        }
        if (results.length >= 6) break;
      }
    }

    return results;
  } catch {
    return [];
  }
}

export default {
  name: ['google', 'googlef'],
  description: 'Busca información en Google y la muestra en español.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const query = (text || (Array.isArray(args) ? args.join(' ') : '') || '').trim();
    if (!query) {
      await sock.sendMessage(
        from,
        {
          text: `🔍 *Uso del comando:*\n*${usedPrefix}google <lo que quieres buscar>*\n\nEjemplo:\n*${usedPrefix}google Estado Yaracuy*`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      let results = await buscarConGoogleIt(query);
      if (!results.length) {
        results = await buscarConDuckDuckGo(query);
      }

      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=es&gl=ve`;

      if (!results.length) {
        await sock.sendMessage(
          from,
          {
            text: `🔎 *Búsqueda:* ${query}\n\nNo se encontraron resultados directos en este momento.\n🔗 Enlace: ${searchUrl}`
          },
          { quoted: msg }
        );
        return;
      }

      let out = `🔎 *Resultados en español para:* *${query}*\n\n`;
      for (const r of results) {
        const tituloEs = await traducirEs(r.title);
        const resumenEs = r.snippet ? await traducirEs(r.snippet) : '';
        out += `• *${tituloEs}*\n`;
        if (resumenEs) out += `  _${resumenEs}_\n`;
        if (r.link) out += `  ${r.link}\n\n`;
      }
      out += `🔗 *Google:* ${searchUrl}`;

      await sock.sendMessage(from, { text: out.trim() }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al realizar la búsqueda: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
