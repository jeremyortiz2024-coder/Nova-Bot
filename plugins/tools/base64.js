export default {
  name: ['base64', 'b64', 'encode'],
  async run({ sock, from, msg, args, text, reply }) {
    try {
      const rawArgs = Array.isArray(args) && args.length
        ? args.map(String)
        : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

      let txt = rawArgs.join(' ').trim();

      const quoted = msg && msg.message && msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo
        ? msg.message.extendedTextMessage.contextInfo.quotedMessage
        : null;

      if (quoted) {
        txt = (
          quoted.conversation ||
          (quoted.extendedTextMessage && quoted.extendedTextMessage.text) ||
          (quoted.imageMessage && quoted.imageMessage.caption) ||
          (quoted.videoMessage && quoted.videoMessage.caption) ||
          txt ||
          ''
        );
      }

      txt = String(txt).replace(/^\.\w+\s*/, '').trim();

      if (!txt) {
        return reply('*Por favor escribe un texto para codificar o responde a un mensaje.*\nEjemplo: .base64 Hola Mundo');
      }

      const encoded = Buffer.from(txt, 'utf-8').toString('base64');

      await sock.sendMessage(
        from,
        { text: `*🔗 Base64 codificado:*\n\n${encoded}` },
        { quoted: msg }
      );
    } catch (err) {
      console.error('Error en plugin base64:', err && err.message ? err.message : err);
      await sock.sendMessage(from, { text: '❌ No se pudo codificar el texto.' }, { quoted: msg });
    }
  },
};
