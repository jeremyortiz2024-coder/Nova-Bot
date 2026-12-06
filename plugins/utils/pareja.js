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
  name: ['pareja', 'parejas'],
  description: 'Forma la cantidad indicada de parejas al azar entre los miembros del grupo.',
  category: 'utils',
  ownerOnly: false,
  groupOnly: true,

  async run({ sock, from, args, text, usedPrefix, msg, isGroup, groupMeta }) {
    if (!isGroup) {
      await sock.sendMessage(
        from,
        { text: `💑 Este comando solo funciona en grupos. Usa *${usedPrefix}pareja [cantidad]*.` },
        { quoted: msg }
      );
      return;
    }

    const raw = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();
    const match = raw.match(/(\d+)/);
    let cantidadParejas = match ? parseInt(match[1], 10) : 1;

    if (!Number.isFinite(cantidadParejas) || cantidadParejas < 1) {
      cantidadParejas = 1;
    }
    if (cantidadParejas > 20) {
      cantidadParejas = 20;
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
        { text: '❌ Se necesitan al menos 2 personas en el grupo para armar parejas.' },
        { quoted: msg }
      );
      return;
    }

    const maxParejasPosibles = Math.floor(candidatos.length / 2);
    const totalParejas = Math.min(cantidadParejas, maxParejasPosibles);
    const barajados = mezclar(candidatos);

    const parejas = [];
    const mencionados = [];

    for (let i = 0; i < totalParejas; i++) {
      const p1 = barajados[i * 2];
      const p2 = barajados[i * 2 + 1];
      mencionados.push(p1, p2);
      parejas.push(
        `*${i + 1}.* @${p1.split('@')[0]} ❤️ @${p2.split('@')[0]}`
      );
    }

    const avisoLimite =
      cantidadParejas > maxParejasPosibles
        ? `\n\n⚠️ Solo se pudieron formar *${totalParejas}* pareja(s) con los *${candidatos.length}* miembros disponibles.`
        : '';

    await sock.sendMessage(
      from,
      {
        text:
          `💑 *PAREJAS FORMADAS (${totalParejas})*\n\n` +
          `${parejas.join('\n')}${avisoLimite}`,
        mentions: mencionados
      },
      { quoted: msg }
    );
  }
};
