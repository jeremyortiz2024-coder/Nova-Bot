import axios from 'axios';

export default {
  name: ['translate', 'trt'],
  async run({ sock, from, msg, args, text, reply }) {
    const rawArgs = Array.isArray(args) && args.length
      ? args.map(String)
      : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

    const quoted = msg && msg.message && msg.message.extendedTextMessage && msg.message.extendedTextMessage.contextInfo
      ? msg.message.extendedTextMessage.contextInfo.quotedMessage
      : null;

    const langs = new Set(['es', 'en', 'pt', 'fr', 'it', 'de', 'ja', 'ko', 'ru', 'zh', 'ar']);
    let targetLang = 'es';
    let query = '';

    if (quoted) {
      query = (
        quoted.conversation ||
        (quoted.extendedTextMessage && quoted.extendedTextMessage.text) ||
        (quoted.imageMessage && quoted.imageMessage.caption) ||
        (quoted.videoMessage && quoted.videoMessage.caption) ||
        ''
      ).trim();
      if (rawArgs[0] && langs.has(rawArgs[0].toLowerCase())) {
        targetLang = rawArgs[0].toLowerCase();
      }
    } else if (rawArgs.length >= 1) {
      const first = rawArgs[0].toLowerCase();
      const last = rawArgs[rawArgs.length - 1].toLowerCase();
      if (rawArgs.length >= 2 && langs.has(first)) {
        targetLang = first;
        query = rawArgs.slice(1).join(' ').trim();
      } else if (rawArgs.length >= 2 && langs.has(last)) {
        targetLang = last;
        query = rawArgs.slice(0, -1).join(' ').trim();
      } else {
        targetLang = 'es';
        query = rawArgs.join(' ').trim();
      }
    }

    if (!query) {
      return reply('*Uso del traductor:*\n1. Responde a un mensaje con: .translate [idioma]\n2. O escribe: .translate <texto> [idioma]\nEjemplo: .translate hello world es');
    }

    const endpoints = [
      async () => {
        const url = 'https://api.mymemory.translated.net/get?q=' +
          encodeURIComponent(query) + '&langpair=Autodetect|' + encodeURIComponent(targetLang);
        const { data } = await axios.get(url, { timeout: 10000 });
        const out = data && data.responseData && data.responseData.translatedText
          ? String(data.responseData.translatedText).trim()
          : '';
        if (!out || out.toUpperCase().includes('MYMEMORY WARNING')) {
          throw new Error('MyMemory sin resultado valido');
        }
        return out;
      },
      async () => {
        const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' +
          encodeURIComponent(targetLang) + '&dt=t&q=' + encodeURIComponent(query);
        const { data } = await axios.get(url, { timeout: 10000 });
        const out = Array.isArray(data) && Array.isArray(data[0])
          ? data[0].map((item) => (item && item[0] ? String(item[0]) : '')).join('').trim()
          : '';
        if (!out) throw new Error('Google sin resultado valido');
        return out;
      }
    ];

    let translated = '';
    for (const fn of endpoints) {
      try {
        translated = await fn();
        if (translated) break;
      } catch (err) {
        console.error('Intento translate fallido:', err && err.message ? err.message : err);
      }
    }

    if (!translated) {
      return reply('No pude traducir en este momento. Revisa tu conexion o prueba con otro texto.');
    }

    await sock.sendMessage(from, { text: 'Traduccion (' + targetLang + '):\n' + translated }, { quoted: msg });
  },
};
