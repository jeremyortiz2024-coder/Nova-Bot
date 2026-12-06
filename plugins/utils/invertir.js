export default {
  name: ['invertir', 'rev'],
  description: 'Invierte el orden de un texto o frase.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const quotedText =
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
      '';

    const entrada = (
      text ||
      (Array.isArray(args) ? args.join(' ') : '') ||
      quotedText
    ).trim();

    if (!entrada) {
      await sock.sendMessage(
        from,
        {
          text:
            `🔄 *Uso del comando:*\n` +
            `*${usedPrefix}invertir <texto>*\n\n` +
            `Ejemplo:\n` +
            `*${usedPrefix}invertir Laboratorio de ideas*\n` +
            `También puedes responder a un mensaje con *${usedPrefix}invertir*.`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      const invertido = Array.from(entrada).reverse().join('');
      const out = `🔄 *Texto invertido*\n\n${invertido}`;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al invertir el texto: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
