const encuestasActivas = new Map();

function extraerTextoMensaje(m) {
  if (!m?.message) return '';
  return (
    m.message.conversation ||
    m.message.extendedTextMessage?.text ||
    m.message.imageMessage?.caption ||
    m.message.videoMessage?.caption ||
    ''
  ).trim();
}

function getSenderJid(msg) {
  return msg?.key?.participant || msg?.participant || msg?.key?.remoteJid || '';
}

function renderEncuesta(encuesta) {
  const numeros = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
  const totalVotos = encuesta.votosPorUsuario.size;

  const lineas = encuesta.opciones.map((op, idx) => {
    let conteo = 0;
    for (const elegidoIdx of encuesta.votosPorUsuario.values()) {
      if (elegidoIdx === idx) conteo += 1;
    }
    const pct = totalVotos > 0 ? Math.round((conteo / totalVotos) * 100) : 0;
    const badge = numeros[idx] || `${idx + 1}.`;
    return `${badge} *${op}* — \`${conteo} voto(s) (${pct}%)\``;
  });

  return (
    `📊 *ENCUESTA*\n` +
    `❓ *${encuesta.pregunta}*\n\n` +
    `${lineas.join('\n')}\n\n` +
    `🗳️ Total de votos: *${totalVotos}*\n` +
    `💡 _Responde citando este mensaje con el número (ej: 1) o el nombre de la opción para votar._`
  );
}

export default {
  name: ['votacion', 'encuesta'],
  description: 'Crea votaciones interactivas en el chat y contabiliza los votos al responder citando.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const entrada = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();
    const contextInfo = msg?.message?.extendedTextMessage?.contextInfo;
    const quotedId = contextInfo?.stanzaId;
    const sender = getSenderJid(msg);

    // Si el usuario responde citando una encuesta activa para votar
    if (quotedId && encuestasActivas.has(quotedId)) {
      const encuesta = encuestasActivas.get(quotedId);
      const respuesta = entrada.toLowerCase();

      if (!respuesta || respuesta === 'resultado' || respuesta === 'resultados' || respuesta === 'ver') {
        await sock.sendMessage(
          from,
          { text: renderEncuesta(encuesta) },
          { quoted: msg }
        );
        return;
      }

      let indiceElegido = -1;
      const numMatch = respuesta.match(/^(\d{1,2})$/);
      if (numMatch) {
        const n = parseInt(numMatch[1], 10);
        if (n >= 1 && n <= encuesta.opciones.length) {
          indiceElegido = n - 1;
        }
      }

      if (indiceElegido === -1) {
        indiceElegido = encuesta.opciones.findIndex(
          (op) => op.toLowerCase() === respuesta || op.toLowerCase().includes(respuesta)
        );
      }

      if (indiceElegido === -1) {
        await sock.sendMessage(
          from,
          {
            text:
              `⚠️ Opción no válida. Responde citando la encuesta con un número del *1* al *${encuesta.opciones.length}* ` +
              `o escribe el nombre de una opción.`
          },
          { quoted: msg }
        );
        return;
      }

      if (sender) {
        encuesta.votosPorUsuario.set(sender, indiceElegido);
      }

      try {
        await sock.sendMessage(from, {
          react: { text: '✅', key: msg.key }
        });
      } catch {}

      await sock.sendMessage(
        from,
        {
          text:
            `✅ Voto registrado en *${encuesta.opciones[indiceElegido]}*.\n\n` +
            `${renderEncuesta(encuesta)}`
        },
        { quoted: msg }
      );
      return;
    }

    if (!entrada || /^(resultado|resultados|ver)$/i.test(entrada)) {
      const ultima = Array.from(encuestasActivas.values())
        .reverse()
        .find((e) => e.chatId === from);

      if (ultima && /^(resultado|resultados|ver)$/i.test(entrada)) {
        await sock.sendMessage(from, { text: renderEncuesta(ultima) }, { quoted: msg });
        return;
      }

      await sock.sendMessage(
        from,
        {
          text:
            `📊 *Uso del comando:*\n` +
            `*${usedPrefix}votacion Pregunta / Opción 1 / Opción 2*\n\n` +
            `Ejemplos:\n` +
            `• *${usedPrefix}votacion ¿Qué hacemos? / Verdad y reto / Preguntas y respuestas*\n` +
            `• *${usedPrefix}votacion ¿Listos para hoy?*`
        },
        { quoted: msg }
      );
      return;
    }

    const partes = entrada
      .split(/[\/|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const pregunta = partes[0];
    const opciones = partes.length > 1 ? partes.slice(1).slice(0, 10) : ['Sí', 'No'];

    const nuevaEncuesta = {
      chatId: from,
      pregunta,
      opciones,
      votosPorUsuario: new Map()
    };

    const enviado = await sock.sendMessage(
      from,
      { text: renderEncuesta(nuevaEncuesta) },
      { quoted: msg }
    );

    if (enviado?.key?.id) {
      encuestasActivas.set(enviado.key.id, nuevaEncuesta);
    }
  }
};
