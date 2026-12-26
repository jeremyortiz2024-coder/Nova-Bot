export default {
  name: ['creador', 'historia', 'dev'],
  category: 'info',
  desc: 'Historia, diseño, presente y agradecimientos del creador de Nova-Bot',
  async run(m, ctx = {}) {
    const reply = typeof ctx?.reply === 'function'
      ? ctx.reply
      : (msg) => m.reply(msg);

    await m?.react?.('🛠️').catch(() => {});

    const texto = [
      '🛠️ *CREADOR DE NOVA-BOT*',
      '',
      '*Nombre:* Azrael Jeremy Alejandro Ortiz Palacios',
      '*Edad:* 19 años (nacido el 4 de mayo de 2007 en San Felipe, Yaracuy)',
      '*Proyecto:* Laboratorio de Ideas — Nova-Bot',
      '',
      '💻 *Cómo se diseñó y construyó:*',
      '• Desde niño me atrajo el desarrollo, la lógica y el hábito de resolver cosas por mi cuenta; a los 17 años empecé a formarme más a fondo en programación y estructura de bots.',
      '• *Nova-Bot* se pensó con cabeza de arquitectura: separar responsabilidades por carpetas y plugins ESM, mantener un enrutador flexible, soportar recarga en caliente (hot-reload) para no tumbar el servicio y cuidar que cada comando tenga propósito propio en vez de copiar relleno.',
      '• En el día a día se diseñó y depuró directamente en Termux sobre Android: leyendo registros, cazando errores de sintaxis, probando rutas de argumentos, haciendo respaldos antes de tocar el menú y puliendo la experiencia de respuesta.',
      '• Hubo mucho esfuerzo real detrás —noches de prueba, caídas, ajustes y paciencia— hasta cerrar la base el *2 de diciembre de 2026*.',
      '• Tras el lanzamiento, empecé a ver apariciones en Google y, a partir del *20 de diciembre*, noté que empezaba a salir en búsquedas por Google y Chrome.',
      '• *Hoy en día*, el bot sigue creciendo como un laboratorio vivo: sumando utilidades, afinando comandos y demostrando que con constancia se puede levantar algo propio desde cero.',
      '• El primer usuario en vincularse fue *Antonio*, el momento en que el código dejó de ser solo pruebas y pasó a funcionar en vivo.',
      '',
      '🙏 *Agradecimientos:*',
      '• *Daniel* (mi mejor amigo): gracias por estar siempre ahí metiéndole la mano, escuchando y empujando cuando tocaba resolver.',
      '• *Antonio*: gracias por ser el primero en vincularse y darle el arranque real al bot.',
      '• *Cristina* (mi novia actual): gracias por estar ahí, por la paciencia, el cariño y el respaldo en cada etapa.',
      '• *Daniela*: gracias por sumar, acompañar y estar presente en el camino.',
      '• *Diana*: gracias por el apoyo constante y por creer en lo que se estaba construyendo.',
      '• *Paula* (mi mejor amiga): gracias por la lealtad, los ánimos y por estar desde el primer día.'
    ].join('\n');

    return reply(texto);
  }
};
