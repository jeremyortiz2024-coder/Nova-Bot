const UA = 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

export default {
  name: ['wiki', 'wikipedia'],
  description: 'Busca resúmenes en Wikipedia en español.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const query = (text || (Array.isArray(args) ? args.join(' ') : '') || '').trim();
    if (!query) {
      await sock.sendMessage(
        from,
        {
          text: `📚 *Uso del comando:*\n*${usedPrefix}wiki <tema o palabra>*\n\nEjemplo:\n*${usedPrefix}wiki Estado Yaracuy*`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      const searchUrl = `https://es.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json&srlimit=1`;
      const searchRes = await fetch(searchUrl, { headers: { 'User-Agent': UA } });
      if (!searchRes.ok) throw new Error(`HTTP ${searchRes.status}`);
      const searchData = await searchRes.json();
      const firstHit = searchData?.query?.search?.[0];

      if (!firstHit?.title) {
        await sock.sendMessage(
          from,
          { text: `❌ No se encontraron artículos en Wikipedia para: *${query}*` },
          { quoted: msg }
        );
        return;
      }

      const title = firstHit.title;
      const summaryUrl = `https://es.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
      const summaryRes = await fetch(summaryUrl, { headers: { 'User-Agent': UA } });
      if (!summaryRes.ok) throw new Error(`HTTP ${summaryRes.status}`);
      const data = await summaryRes.json();

      const extract = (data.extract || 'Sin resumen disponible.').trim();
      const pageUrl = data.content_urls?.desktop?.page || `https://es.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

      const out = `📚 *Wikipedia:* *${data.title || title}*\n\n${extract}\n\n🔗 *Leer más:* ${pageUrl}`;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al consultar Wikipedia: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
