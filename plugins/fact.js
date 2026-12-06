import axios from 'axios';

export default {
  name: ['fact', 'randomfact', 'uselessfact'],
  async run({ sock, from, msg, reply }) {
    try {
      const { data } = await axios.get('https://uselessfacts.jsph.pl/random.json?language=en', {
        timeout: 10000,
      });

      if (!data || !data.text) {
        return reply('No se pudo obtener un dato curioso en este momento.');
      }

      await sock.sendMessage(
        from,
        { text: `💡 *Dato curioso:*\n${data.text}` },
        { quoted: msg }
      );
    } catch (error) {
      console.error('Error en comando fact:', error);
      await reply('Lo siento, no pude obtener un dato curioso en este momento.');
    }
  },
};
