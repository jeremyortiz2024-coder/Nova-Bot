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
  name: ['sorteo', 'rifa', 'giveaway'],
  description: 'Realiza un sorteo entre los miembros del grupo o entre una lista de participantes.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg, isGroup, groupMeta }) {
    const raw = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();

    let cantidad = 1;
    let extra = '';

    if (raw) {
      const partesPipe = raw.split('|').map((s) => s.trim());
      const primeraParte = partesPipe[0] || '';
      const matchNum = primeraParte.match(/^(\d+)(?:\s+(.*))?$/);

      if (matchNum) {
        cantidad = parseInt(matchNum[1], 10);
        const restoPrimera = (matchNum[2] || '').trim();
        extra = [restoPrimera, ...partesPipe.slice(1)].filter(Boolean).join(' | ');
      } else {
        extra = raw;
      }
    }

    if (!Number.isFinite(cantidad) || cantidad < 1) {
      cantidad = 1;
    }
    if (cantidad > 20) {
      cantidad = 20;
    }

    // Modo lista manual si se pasan nombres separados por coma (ej: .sorteo 2 | Ana, Luis, Pedro)
    const listaManual = extra
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (listaManual.length >= 2) {
      const total = Math.min(cantidad, listaManual.length);
      const ganadores = mezclar(listaManual).slice(0, total);
      const medallas = ['🥇', '🥈', '🥉'];
      const lineas = ganadores.map(
        (g, idx) => `${medallas[idx] || '🏅'} *${idx + 1}.* ${g}`
      );

      await sock.sendMessage(
        from,
        {
          text:
            `🎉 *SORTEO REALIZADO*\n\n` +
            `• *Participantes:* ${listaManual.length}\n` +
            `• *Ganadores:* ${total}\n\n` +
            `${lineas.join('\n')}`
        },
        { quoted: msg }
      );
      return;
    }

    if (!isGroup) {
      await sock.sendMessage(
        from,
        {
          text:
            `🎉 *Uso del comando:*\n` +
            `• En grupo: *${usedPrefix}sorteo [cantidad] | [premio]*\n` +
            `• En privado: *${usedPrefix}sorteo 2 | Ana, Luis, Carlos, María*\n\n` +
            `Ejemplo en grupo:\n` +
            `*${usedPrefix}sorteo 2 | Café molido*`
        },
        { quoted: msg }
      );
      return;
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

    if (candidatos.length === 0) {
      await sock.sendMessage(
        from,
        { text: '❌ No se pudieron obtener los participantes del grupo.' },
        { quoted: msg }
      );
      return;
    }

    const total = Math.min(cantidad, candidatos.length);
    const ganadores = mezclar(candidatos).slice(0, total);
    const medallas = ['🥇', '🥈', '🥉'];
    const lineas = ganadores.map(
      (jid, idx) => `${medallas[idx] || '🏅'} *${idx + 1}.* @${jid.split('@')[0]}`
    );

    const encabezadoPremio = extra ? `• *Premio:* ${extra}\n` : '';

    await sock.sendMessage(
      from,
      {
        text:
          `🎉 *SORTEO DEL GRUPO*\n\n` +
          `${encabezadoPremio}` +
          `• *Participantes:* ${candidatos.length}\n` +
          `• *Ganadores:* ${total}\n\n` +
          `${lineas.join('\n')}`,
        mentions: ganadores
      },
      { quoted: msg }
    );
  }
};
