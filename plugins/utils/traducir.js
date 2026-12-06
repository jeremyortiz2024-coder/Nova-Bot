const UA = 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

async function traducirTexto(texto, destino = 'es') {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(destino)}&dt=t&q=${encodeURIComponent(texto)}`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const idiomaDetectado = data?.[2] || 'auto';
  const traducido = Array.isArray(data?.[0])
    ? data[0].map((parte) => parte?.[0] || '').join('').trim()
    : '';
  return { traducido, idiomaDetectado };
}

export default {
  name: ['traducir', 'tr'],
  description: 'Traduce texto al español o al idioma indicado.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const quotedText =
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
      '';

    let listaArgs = Array.isArray(args) ? [...args] : [];
    let destino = 'es';

    if (listaArgs.length > 1 && /^[a-z]{2}(-[a-z]{2})?$/i.test(listaArgs[0])) {
      destino = listaArgs.shift().toLowerCase();
    }

    const entrada = (
      listaArgs.join(' ').trim() ||
      (text || '').trim() ||
      quotedText.trim()
    );

    if (!entrada) {
      await sock.sendMessage(
        from,
        {
          text: `🌐 *Uso del comando:*\n*${usedPrefix}traducir <texto>*\n*${usedPrefix}traducir <idioma> <texto>*\n\nEjemplos:\n*${usedPrefix}traducir Good morning everyone*\n*${usedPrefix}traducir en Buenos días a todos*\nTambién puedes responder a un mensaje con *${usedPrefix}traducir*.`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      const { traducido, idiomaDetectado } = await traducirTexto(entrada, destino);
      if (!traducido) {
        await sock.sendMessage(
          from,
          { text: '❌ No se pudo traducir el texto en este momento.' },
          { quoted: msg }
        );
        return;
      }

      const out = `🌐 *Traducción* (${idiomaDetectado} → ${destino})\n\n${traducido}`;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al traducir: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
