function aTipoTitulo(str) {
  return str
    .toLowerCase()
    .replace(/(^|\s|["'([{])(\p{L})/gu, (_, prefijo, letra) => `${prefijo}${letra.toUpperCase()}`);
}

export default {
  name: ['mayus', 'upper'],
  description: 'Convierte texto a mayúsculas, minúsculas o tipo título.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const quotedText =
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
      msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
      '';

    const listaArgs = Array.isArray(args) ? [...args] : [];
    let estilo = 'mayus';

    if (listaArgs[0] && ['min', 'minus', 'lower', 'minusculas', 'minúsculas'].includes(listaArgs[0].toLowerCase())) {
      estilo = 'min';
      listaArgs.shift();
    } else if (listaArgs[0] && ['titulo', 'título', 'title', 'cap'].includes(listaArgs[0].toLowerCase())) {
      estilo = 'titulo';
      listaArgs.shift();
    } else if (listaArgs[0] && ['mayus', 'mayusculas', 'mayúsculas', 'upper'].includes(listaArgs[0].toLowerCase())) {
      estilo = 'mayus';
      listaArgs.shift();
    }

    const entrada = (
      listaArgs.join(' ').trim() ||
      (text || '').trim() ||
      quotedText
    ).trim();

    if (!entrada) {
      await sock.sendMessage(
        from,
        {
          text:
            `🔤 *Uso del comando:*\n` +
            `*${usedPrefix}mayus <texto>*\n` +
            `*${usedPrefix}mayus min <texto>*\n` +
            `*${usedPrefix}mayus titulo <texto>*\n\n` +
            `Ejemplo:\n` +
            `*${usedPrefix}mayus laboratorio de ideas*\n` +
            `También puedes responder a un mensaje con *${usedPrefix}mayus*.`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      let transformado = entrada.toLocaleUpperCase('es');
      let etiqueta = 'MAYÚSCULAS';

      if (estilo === 'min') {
        transformado = entrada.toLocaleLowerCase('es');
        etiqueta = 'minúsculas';
      } else if (estilo === 'titulo') {
        transformado = aTipoTitulo(entrada);
        etiqueta = 'Tipo Título';
      }

      const out = `🔤 *Texto en ${etiqueta}*\n\n${transformado}`;
      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al transformar el texto: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
