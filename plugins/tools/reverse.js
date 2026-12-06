export default {
  name: ['reverse', 'revt', 'reversetext'],
  async run({ sock, from, msg, args, text, reply }) {
    try {
      const rawArgs = Array.isArray(args) && args.length
        ? args.map(String)
        : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

      let input = rawArgs.join(' ').trim();

      const quoted = msg && msg.message && msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo
        ? msg.message.extendedTextMessage.contextInfo.quotedMessage
        : null;

      if (quoted) {
        input = (
          quoted.conversation ||
          (quoted.extendedTextMessage && quoted.extendedTextMessage.text) ||
          (quoted.imageMessage && quoted.imageMessage.caption) ||
          (quoted.videoMessage && quoted.videoMessage.caption) ||
          input ||
          ''
        );
      }

      input = String(input).replace(/^\.\w+\s*/, '').trim();

      if (!input) {
        return reply('Por favor escribe un texto para invertir o responde a un mensaje.\nEjemplo: .reverse Hola Mundo');
      }

      const reversed = [...input].reverse().join('');

      await sock.sendMessage(
        from,
        { text: `*Invertido:* ${reversed}` },
        { quoted: msg }
      );
    } catch (err) {
      console.error('Error en plugin reverse:', err && err.message ? err.message : err);
      await sock.sendMessage(from, { text: '❌ No se pudo invertir el texto.' }, { quoted: msg });
    }
  },
};
