import crypto from 'node:crypto';

function pickRandomIndex(length) {
  if (length <= 1) return 0;
  return crypto.randomInt(0, length);
}

function getParticipantJid(p) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return p.id || p.jid || p.lid || '';
}

export default {
  name: ['elige', 'elegir', 'pick'],
  description: 'Elige una opción al azar entre varias o selecciona un participante del grupo.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg, isGroup, groupMeta }) {
    const quotedText =
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
      '';

    const entrada = (
      text ||
      (Array.isArray(args) ? args.join(' ') : '') ||
      quotedText
    ).trim();

    if (entrada) {
      const opciones = entrada
        .split(/[,|\n]+/)
        .map((item) => item.trim())
        .filter(Boolean);

      if (opciones.length < 2) {
        await sock.sendMessage(
          from,
          {
            text:
              `🎲 *Uso del comando:*\n` +
              `*${usedPrefix}elige opción 1, opción 2, opción 3*\n\n` +
              `Ejemplos:\n` +
              `• *${usedPrefix}elige táctica A, táctica B*\n` +
              `• *${usedPrefix}elige café molido | café en pepa*\n` +
              `• *${usedPrefix}elige* (en grupo, elige a un miembro al azar)`
          },
          { quoted: msg }
        );
        return;
      }

      const elegida = opciones[pickRandomIndex(opciones.length)];
      await sock.sendMessage(
        from,
        {
          text:
            `🎲 *Elección aleatoria*\n\n` +
            `• *Opciones:* ${opciones.join(' · ')}\n` +
            `• *Resultado:* *${elegida}*`
        },
        { quoted: msg }
      );
      return;
    }

    if (isGroup) {
      let participants = Array.isArray(groupMeta?.participants) ? groupMeta.participants : [];
      if (!participants.length && typeof sock.groupMetadata === 'function') {
        try {
          const meta = await sock.groupMetadata(from);
          participants = Array.isArray(meta?.participants) ? meta.participants : [];
        } catch {}
      }

      const candidatos = participants
        .map(getParticipantJid)
        .filter(Boolean);

      if (candidatos.length > 0) {
        const elegidoJid = candidatos[pickRandomIndex(candidatos.length)];
        const tag = `@${elegidoJid.split('@')[0]}`;
        await sock.sendMessage(
          from,
          {
            text: `🎯 *Elegido al azar:* ${tag}`,
            mentions: [elegidoJid]
          },
          { quoted: msg }
        );
        return;
      }
    }

    await sock.sendMessage(
      from,
      {
        text:
          `🎲 *Uso del comando:*\n` +
          `*${usedPrefix}elige opción 1, opción 2, opción 3*\n\n` +
          `Ejemplo:\n` +
          `*${usedPrefix}elige entrenar hoy, descansar hoy*`
      },
      { quoted: msg }
    );
  }
};
