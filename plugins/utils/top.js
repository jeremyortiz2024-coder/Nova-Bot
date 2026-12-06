import crypto from 'node:crypto';

function getParticipantJid(p) {
  if (!p) return '';
  if (typeof p === 'string') return p;
  return p.id || p.jid || p.lid || '';
}

function mezclar(lista) {
  const arr = [...lista];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default {
  name: ['top', 'top10'],
  description: 'Elige a 10 personas al azar en un grupo para armar un Top 10.',
  category: 'utils',
  ownerOnly: false,
  groupOnly: true,

  async run({ sock, from, args, text, usedPrefix, msg, isGroup, groupMeta }) {
    if (!isGroup) {
      await sock.sendMessage(
        from,
        { text: `👥 Este comando solo funciona en grupos. Usa *${usedPrefix}top [tema]*.` },
        { quoted: msg }
      );
      return;
    }

    const tema = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();

    let participants = Array.isArray(groupMeta?.participants) ? groupMeta.participants : [];
    if (!participants.length && typeof sock.groupMetadata === 'function') {
      try {
        const meta = await sock.groupMetadata(from);
        participants = Array.isArray(meta?.participants) ? meta.participants : [];
      } catch {}
    }

    const candidatos = Array.from(
      new Set(participants.map(getParticipantJid).filter(Boolean))
    );

    if (candidatos.length === 0) {
      await sock.sendMessage(
        from,
        { text: '❌ No se pudieron obtener los participantes del grupo.' },
        { quoted: msg }
      );
      return;
    }

    const limite = Math.min(10, candidatos.length);
    const seleccionados = mezclar(candidatos).slice(0, limite);
    const puestos = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

    const lineas = seleccionados.map(
      (jid, idx) => `${puestos[idx] || `${idx + 1}.`} @${jid.split('@')[0]}`
    );

    const titulo = tema
      ? `🏆 *TOP ${limite}: ${tema.toUpperCase()}*\n\n`
      : `🏆 *TOP ${limite} DEL GRUPO*\n\n`;

    await sock.sendMessage(
      from,
      {
        text: `${titulo}${lineas.join('\n')}`,
        mentions: seleccionados
      },
      { quoted: msg }
    );
  }
};
