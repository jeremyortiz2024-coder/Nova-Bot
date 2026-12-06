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
  name: ['equipos', 'team'],
  description: 'Divide a los participantes del grupo al azar en la cantidad de equipos indicada.',
  category: 'utils',
  ownerOnly: false,
  groupOnly: true,

  async run({ sock, from, args, text, usedPrefix, msg, isGroup, groupMeta }) {
    if (!isGroup) {
      await sock.sendMessage(
        from,
        { text: `🛡️ Este comando solo funciona en grupos. Usa *${usedPrefix}equipos [cantidad]*.` },
        { quoted: msg }
      );
      return;
    }

    const raw = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();
    const match = raw.match(/(\d+)/);
    let numEquipos = match ? parseInt(match[1], 10) : 2;

    if (!Number.isFinite(numEquipos) || numEquipos < 2) {
      numEquipos = 2;
    }
    if (numEquipos > 10) {
      numEquipos = 10;
    }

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

    if (candidatos.length < 2) {
      await sock.sendMessage(
        from,
        { text: '❌ Se necesitan al menos 2 participantes en el grupo para armar equipos.' },
        { quoted: msg }
      );
      return;
    }

    const totalEquipos = Math.min(numEquipos, candidatos.length);
    const barajados = mezclar(candidatos);
    const grupos = Array.from({ length: totalEquipos }, () => []);

    barajados.forEach((jid, idx) => {
      grupos[idx % totalEquipos].push(jid);
    });

    const mencionados = [];
    const bloques = grupos.map((miembros, idx) => {
      const listaTags = miembros.map((jid) => {
        mencionados.push(jid);
        return `@${jid.split('@')[0]}`;
      });
      return `🛡️ *Equipo ${idx + 1} (${miembros.length}):*\n${listaTags.join(', ')}`;
    });

    await sock.sendMessage(
      from,
      {
        text: `⚔️ *EQUIPOS FORMADOS (${totalEquipos})*\n\n${bloques.join('\n\n')}`,
        mentions: mencionados
      },
      { quoted: msg }
    );
  }
};
