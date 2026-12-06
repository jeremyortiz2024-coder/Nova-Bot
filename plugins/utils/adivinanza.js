import crypto from 'node:crypto';

const BANCO_BASE = [
  {
    tema: 'Reloj',
    pista: 'Marca el tiempo y suele verse en la pared, en la muñeca o en la pantalla.',
    respuestas: ['reloj', 'el reloj', 'un reloj'],
    plantillas: [
      'Tengo agujas pero no sé coser, tengo números pero no sé leer, y doy las horas sin tener voz. ¿Qué soy?',
      'Camino sin tener pies, avanzo sin cansarme y mido tus minutos sin decir una palabra. ¿Qué soy?',
      'Si me miras te digo qué hora es, pero no tengo boca para hablar. ¿Qué soy?'
    ]
  },
  {
    tema: 'Cambur / Banana',
    pista: 'Es una fruta alargada, dulce y muy popular en la cocina.',
    respuestas: ['cambur', 'el cambur', 'banana', 'la banana', 'platano', 'plátano', 'el plátano', 'banano'],
    plantillas: [
      'Oro parece, plata no es; quien no lo adivine, bien tonto es. ¿Qué es?',
      'Me quitas la cáscara amarilla y por dentro soy dulce y suave. ¿Qué fruta soy?',
      'Suelo venir en racimos y muchos me comen en el desayuno o con avena. ¿Qué soy?'
    ]
  },
  {
    tema: 'Pera',
    pista: 'Es una fruta jugosa, más ancha por abajo que por arriba.',
    respuestas: ['pera', 'la pera', 'una pera'],
    plantillas: [
      'Blanco por dentro, verde por fuera; si quieres que te lo diga, espera. ¿Qué es?',
      'Tengo forma de gota o campana, soy dulce y crezco en los árboles. ¿Qué fruta soy?'
    ]
  },
  {
    tema: 'Murciélago',
    pista: 'Es el único mamífero capaz de volar de verdad y sale de noche.',
    respuestas: ['murcielago', 'murciélago', 'el murciélago', 'un murciélago'],
    plantillas: [
      'Vuelo de noche, duermo de día y nunca verás plumas en el ala mía. ¿Qué soy?',
      'Me oriento con sonidos en la oscuridad y descanso colgado boca abajo. ¿Qué soy?'
    ]
  },
  {
    tema: 'Hoyo / Agujero',
    pista: 'No es algo sólido, sino la falta de material o espacio vacío.',
    respuestas: ['hoyo', 'el hoyo', 'un hoyo', 'agujero', 'el agujero', 'un agujero'],
    plantillas: [
      'Cuanto más le quitas, más grande se hace. ¿Qué es?',
      'Mientras más tierra sacas, más profundo me vuelvo. ¿Qué soy?'
    ]
  },
  {
    tema: 'Peine',
    pista: 'Lo usas frente al espejo para ordenar el cabello.',
    respuestas: ['peine', 'el peine', 'un peine'],
    plantillas: [
      'Tiene dientes y no come, tiene cabeza y no es persona. ¿Qué es?',
      'Paso entre los enredos de tu pelo y dejo todo en orden sin morder. ¿Qué soy?'
    ]
  },
  {
    tema: 'Espejo',
    pista: 'Está en baños, cuartos o tiendas y te devuelve tu imagen.',
    respuestas: ['espejo', 'el espejo', 'un espejo'],
    plantillas: [
      'Te imito cada gesto sin hablar, pero si te vas, desaparezco de mi cristal. ¿Qué soy?',
      'Muestro tu cara pero no tengo ojos ni alma. ¿Qué soy?'
    ]
  },
  {
    tema: 'Sombra',
    pista: 'Aparece cuando hay luz y un cuerpo bloquea los rayos.',
    respuestas: ['sombra', 'la sombra', 'una sombra'],
    plantillas: [
      'Te sigo a todas partes bajo el sol, pero en la oscuridad total me pierdo. ¿Qué soy?',
      'Copio tus pasos en el suelo o la pared y no peso ni un gramo. ¿Qué soy?'
    ]
  },
  {
    tema: 'Eco',
    pista: 'Ocurre en montañas, cuevas o lugares amplios y vacíos.',
    respuestas: ['eco', 'el eco'],
    plantillas: [
      'Repito lo que dices, pero no tengo boca ni voz propia. ¿Qué soy?',
      'Grita en un valle o túnel y te devolveré tus palabras un instante después. ¿Qué soy?'
    ]
  },
  {
    tema: 'Vela',
    pista: 'Da luz cuando se enciende y se va haciendo más corta.',
    respuestas: ['vela', 'la vela', 'una vela'],
    plantillas: [
      'Mientras más vivo, más me achico; lloro cera y alumbro cuando falta la luz. ¿Qué soy?',
      'Tengo mecha y cuerpo de cera; al encenderme ilumino y me consumo. ¿Qué soy?'
    ]
  },
  {
    tema: 'Llave',
    pista: 'La llevas en el llavero y abre o cierra cerraduras.',
    respuestas: ['llave', 'la llave', 'una llave'],
    plantillas: [
      'Tengo dientes pero no como, y abro puertas sin tener manos. ¿Qué soy?',
      'Con un simple giro dejo pasar o mantengo cerrado. ¿Qué soy?'
    ]
  },
  {
    tema: 'Nube',
    pista: 'Flota en el cielo y puede traer sombra o lluvia.',
    respuestas: ['nube', 'la nube', 'una nube'],
    plantillas: [
      'Ando por el cielo sin alas ni motor, y a veces suelto gotas sobre la tierra. ¿Qué soy?',
      'Cambio de forma con el viento y viajo bien alto sobre tu cabeza. ¿Qué soy?'
    ]
  },
  {
    tema: 'Mapa',
    pista: 'Muestra calles, países, rutas o territorios en papel o pantalla.',
    respuestas: ['mapa', 'el mapa', 'un mapa'],
    plantillas: [
      'Tengo ciudades pero no gente, ríos pero no agua y caminos pero no autos. ¿Qué soy?',
      'Te ayudo a ubicar lugares sin moverte de tu sitio. ¿Qué soy?'
    ]
  },
  {
    tema: 'Libro',
    pista: 'Tiene tapas, páginas y guarda historias o conocimientos.',
    respuestas: ['libro', 'el libro', 'un libro'],
    plantillas: [
      'Tengo hojas pero no soy árbol, y guardo mil historias en mi interior. ¿Qué soy?',
      'Me abres para leer y me cierras cuando terminas. ¿Qué soy?'
    ]
  },
  {
    tema: 'Teléfono / Celular',
    pista: 'Lo usas todos los días para llamar, chatear y ver apps.',
    respuestas: ['telefono', 'teléfono', 'el teléfono', 'celular', 'el celular', 'movil', 'móvil'],
    plantillas: [
      'Suena sin tener garganta, conecta gente a distancia y cabe en tu bolsillo. ¿Qué soy?',
      'Tiene pantalla, batería y notificaciones; sin mí te cuesta chatear. ¿Qué soy?'
    ]
  },
  {
    tema: 'Agua',
    pista: 'Es transparente, no tiene sabor y es vital para la vida.',
    respuestas: ['agua', 'el agua'],
    plantillas: [
      'Si la intentas agarrar con las manos se escapa, y sin ella no hay vida. ¿Qué es?',
      'Puede ser río, lluvia, hielo o vapor según la temperatura. ¿Qué soy?'
    ]
  }
];

const ADJETIVOS_AMBIENTE = [
  'Ronda rápida',
  'Desafío mental',
  'Reto del chat',
  'Adivinanza exprés',
  'Pruébate el ingenio'
];

const juegosActivos = new Map();
const puntajesPorChat = new Map();
const historialRecientePorChat = new Map();

function normalizar(texto = '') {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"]/g, '')
    .replace(/\b(adivinanza|acertijo)\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSenderJid(msg) {
  return msg?.key?.participant || msg?.participant || msg?.key?.remoteJid || '';
}

function getPuntajesChat(chatId) {
  if (!puntajesPorChat.has(chatId)) {
    puntajesPorChat.set(chatId, new Map());
  }
  return puntajesPorChat.get(chatId);
}

function getHistorialChat(chatId) {
  if (!historialRecientePorChat.has(chatId)) {
    historialRecientePorChat.set(chatId, []);
  }
  return historialRecientePorChat.get(chatId);
}

function generarAdivinanzaInfinita(chatId) {
  const historial = getHistorialChat(chatId);
  const disponibles = BANCO_BASE.filter((item) => !historial.includes(item.tema));
  const pool = disponibles.length ? disponibles : BANCO_BASE;

  const base = pool[crypto.randomInt(0, pool.length)];
  const plantilla = base.plantillas[crypto.randomInt(0, base.plantillas.length)];
  const etiqueta = ADJETIVOS_AMBIENTE[crypto.randomInt(0, ADJETIVOS_AMBIENTE.length)];
  const serial = crypto.randomBytes(2).toString('hex').toUpperCase();

  historial.push(base.tema);
  if (historial.length > Math.max(4, Math.floor(BANCO_BASE.length / 2))) {
    historial.shift();
  }

  return {
    tema: base.tema,
    etiqueta,
    serial,
    pregunta: plantilla,
    pista: base.pista,
    respuestas: base.respuestas
  };
}

export default {
  name: ['adivinanza', 'acertijo'],
  description: 'Genera adivinanzas variadas e infinitas para el chat, acepta respuestas citando y lleva puntaje.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const entrada = (text || (Array.isArray(args) ? args.join(' ') : '')).trim();
    const entradaNorm = normalizar(entrada);
    const contextInfo = msg?.message?.extendedTextMessage?.contextInfo;
    const quotedId = contextInfo?.stanzaId;
    const sender = getSenderJid(msg);

    const actualChat = Array.from(juegosActivos.entries())
      .reverse()
      .find(([, j]) => j.chatId === from && !j.resuelta);

    // Subcomandos: pista, responder/rendirse, top/puntos (funciona citando o sin citar)
    if (entradaNorm === 'pista' || entradaNorm === 'hint') {
      if (!actualChat) {
        await sock.sendMessage(
          from,
          { text: `ℹ️ No hay ninguna adivinanza activa. Usa *${usedPrefix}adivinanza* para empezar una.` },
          { quoted: msg }
        );
        return;
      }
      await sock.sendMessage(from, { text: `💡 *Pista:* ${actualChat[1].pista}` }, { quoted: msg });
      return;
    }

    if (entradaNorm === 'responder' || entradaNorm === 'rendirse' || entradaNorm === 'respuesta') {
      if (!actualChat) {
        await sock.sendMessage(
          from,
          { text: `ℹ️ No hay ninguna adivinanza activa en este momento.` },
          { quoted: msg }
        );
        return;
      }
      const [idActual, juegoActual] = actualChat;
      juegoActual.resuelta = true;
      juegosActivos.delete(idActual);
      await sock.sendMessage(
        from,
        { text: `🔓 La respuesta era: *${juegoActual.respuestas[0]}*. Usa *${usedPrefix}adivinanza* para otra.` },
        { quoted: msg }
      );
      return;
    }

    if (entradaNorm === 'top' || entradaNorm === 'puntos' || entradaNorm === 'ranking') {
      const puntajes = getPuntajesChat(from);
      if (!puntajes.size) {
        await sock.sendMessage(from, { text: '🏆 Aún no hay puntos registrados en este chat.' }, { quoted: msg });
        return;
      }
      const ordenados = Array.from(puntajes.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);

      const menciones = ordenados.map(([jid]) => jid).filter(Boolean);
      const lineas = ordenados.map(([jid, pts], idx) => `*${idx + 1}.* @${jid.split('@')[0]} — *${pts} pt(s)*`);

      await sock.sendMessage(
        from,
        {
          text: `🏆 *TABLA DE ADIVINANZAS*\n\n${lineas.join('\n')}`,
          mentions: menciones
        },
        { quoted: msg }
      );
      return;
    }

    // Responder citando una adivinanza activa para intentar adivinar
    if (quotedId && juegosActivos.has(quotedId)) {
      const juego = juegosActivos.get(quotedId);
      if (!juego.resuelta) {
        const intento = entradaNorm;
        const acerto = juego.respuestas.some((r) => normalizar(r) === intento);

        if (acerto) {
          juego.resuelta = true;
          juegosActivos.delete(quotedId);

          const puntajes = getPuntajesChat(from);
          const puntosActuales = (puntajes.get(sender) || 0) + 1;
          if (sender) puntajes.set(sender, puntosActuales);

          const tag = sender ? `@${sender.split('@')[0]}` : 'Alguien';

          try {
            await sock.sendMessage(from, { react: { text: '🎉', key: msg.key } });
          } catch {}

          await sock.sendMessage(
            from,
            {
              text:
                `🎉 *¡RESPUESTA CORRECTA!*\n\n` +
                `• Ganador: ${tag}\n` +
                `• Respuesta: *${juego.respuestas[0]}*\n` +
                `• Puntos en este chat: *${puntosActuales}*`,
              mentions: sender ? [sender] : []
            },
            { quoted: msg }
          );
          return;
        }

        try {
          await sock.sendMessage(from, { react: { text: '❌', key: msg.key } });
        } catch {}

        await sock.sendMessage(
          from,
          { text: `❌ No es esa. Sigue intentando citando la adivinanza (o usa *${usedPrefix}adivinanza pista*).` },
          { quoted: msg }
        );
        return;
      }
    }

    // Lanzar nueva adivinanza
    const generada = generarAdivinanzaInfinita(from);
    const nuevaPartida = {
      chatId: from,
      pregunta: generada.pregunta,
      pista: generada.pista,
      respuestas: generada.respuestas,
      resuelta: false
    };

    const enviado = await sock.sendMessage(
      from,
      {
        text:
          `🧩 *ADIVINANZA* _(${generada.etiqueta} · #${generada.serial})_\n\n` +
          `${generada.pregunta}\n\n` +
          `💡 _Responde citando este mensaje con tu respuesta._\n` +
          `• Pista: *${usedPrefix}adivinanza pista*\n` +
          `• Ver respuesta: *${usedPrefix}adivinanza responder*\n` +
          `• Puntajes: *${usedPrefix}adivinanza top*`
      },
      { quoted: msg }
    );

    if (enviado?.key?.id) {
      juegosActivos.set(enviado.key.id, nuevaPartida);
    }
  }
};
