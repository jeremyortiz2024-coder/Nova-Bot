export default {
  name: ['contar', 'count'],
  description: 'Cuenta palabras, caracteres, líneas y oraciones de un texto.',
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
            `🔢 *Uso del comando:*\n` +
            `*${usedPrefix}contar <texto>*\n\n` +
            `Ejemplo:\n` +
            `*${usedPrefix}contar Hoy toca práctica y revisión en el grupo.*\n` +
            `También puedes responder a un mensaje con *${usedPrefix}contar*.`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      const caracteresConEspacios = Array.from(entrada).length;
      const caracteresSinEspacios = Array.from(entrada.replace(/\s+/g, '')).length;
      const palabras = entrada.split(/\s+/).filter(Boolean).length;
      const lineas = entrada.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
      const oraciones = entrada
        .split(/[.!?]+/)
        .map((o) => o.trim())
        .filter(Boolean).length;

      const out =
        `🔢 *Estadísticas del texto*\n\n` +
        `• *Palabras:* ${palabras}\n` +
        `• *Caracteres (con espacios):* ${caracteresConEspacios}\n` +
        `• *Caracteres (sin espacios):* ${caracteresSinEspacios}\n` +
        `• *Líneas:* ${lineas}\n` +
        `• *Oraciones:* ${oraciones}`;

      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al contar el texto: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
