import crypto from 'node:crypto';

const RESULTADOS_DEFECTO = [
  '🟢 *Premio doble:* Ganaste un turno extra o ventaja en la ronda.',
  '🟡 *Casi pero no:* Quedaste a nada, toca intentarlo de nuevo.',
  '🔵 *Comodín:* Puedes elegir a otra persona para que cumpla el siguiente turno.',
  '🟠 *Cambio de roles:* Intercambias lugar o decisión con quien menciones.',
  '🔴 *Castigo suave:* Te toca responder la próxima pregunta o reto del grupo.',
  '🟣 *Sorpresa:* El grupo decide tu próxima jugada.'
];

function pickRandomIndex(length) {
  if (length <= 1) return 0;
  return crypto.randomInt(0, length);
}

export default {
  name: ['ruleta', 'suerte'],
  description: 'Gira una ruleta con opciones personalizadas o con resultados aleatorios para el grupo.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const entrada = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();

    if (entrada) {
      const opciones = entrada
        .split(/[,|\n]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (opciones.length < 2) {
        await sock.sendMessage(
          from,
          {
            text:
              `🎡 *Uso de la ruleta:*\n` +
              `• *${usedPrefix}ruleta* (ruleta rápida para el grupo)\n` +
              `• *${usedPrefix}ruleta opción 1, opción 2, opción 3*`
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
            `🎡 *Girando la ruleta...*\n\n` +
            `• *Opciones:* ${opciones.join(' · ')}\n` +
            `• *Cayó en:* *${elegida}*`
        },
        { quoted: msg }
      );
      return;
    }

    const resultado = RESULTADOS_DEFECTO[pickRandomIndex(RESULTADOS_DEFECTO.length)];
    await sock.sendMessage(
      from,
      {
        text: `🎡 *Girando la ruleta...*\n\n${resultado}`
      },
      { quoted: msg }
    );
  }
};
