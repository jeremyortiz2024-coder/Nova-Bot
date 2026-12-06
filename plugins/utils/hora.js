const UA = 'Mozilla/5.0 (Linux; Android 11; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';

const PAISES_ZONAS = {
  'venezuela': { label: 'Caracas, Venezuela', tz: 'America/Caracas' },
  'colombia': { label: 'Bogotá, Colombia', tz: 'America/Bogota' },
  'ecuador': { label: 'Quito, Ecuador', tz: 'America/Guayaquil' },
  'peru': { label: 'Lima, Perú', tz: 'America/Lima' },
  'perú': { label: 'Lima, Perú', tz: 'America/Lima' },
  'bolivia': { label: 'La Paz, Bolivia', tz: 'America/La_Paz' },
  'chile': { label: 'Santiago, Chile', tz: 'America/Santiago' },
  'argentina': { label: 'Buenos Aires, Argentina', tz: 'America/Argentina/Buenos_Aires' },
  'uruguay': { label: 'Montevideo, Uruguay', tz: 'America/Montevideo' },
  'paraguay': { label: 'Asunción, Paraguay', tz: 'America/Asuncion' },
  'brasil': { label: 'Brasilia, Brasil', tz: 'America/Sao_Paulo' },
  'brazil': { label: 'Brasilia, Brasil', tz: 'America/Sao_Paulo' },
  'mexico': { label: 'Ciudad de México, México', tz: 'America/Mexico_City' },
  'méxico': { label: 'Ciudad de México, México', tz: 'America/Mexico_City' },
  'usa': { label: 'Washington D. C., Estados Unidos', tz: 'America/New_York' },
  'eeuu': { label: 'Washington D. C., Estados Unidos', tz: 'America/New_York' },
  'ee.uu': { label: 'Washington D. C., Estados Unidos', tz: 'America/New_York' },
  'ee. uu.': { label: 'Washington D. C., Estados Unidos', tz: 'America/New_York' },
  'estados unidos': { label: 'Washington D. C., Estados Unidos', tz: 'America/New_York' },
  'canada': { label: 'Ottawa, Canadá', tz: 'America/Toronto' },
  'canadá': { label: 'Ottawa, Canadá', tz: 'America/Toronto' },
  'espana': { label: 'Madrid, España', tz: 'Europe/Madrid' },
  'españa': { label: 'Madrid, España', tz: 'Europe/Madrid' },
  'portugal': { label: 'Lisboa, Portugal', tz: 'Europe/Lisbon' },
  'francia': { label: 'París, Francia', tz: 'Europe/Paris' },
  'alemania': { label: 'Berlín, Alemania', tz: 'Europe/Berlin' },
  'italia': { label: 'Roma, Italia', tz: 'Europe/Rome' },
  'reino unido': { label: 'Londres, Reino Unido', tz: 'Europe/London' },
  'uk': { label: 'Londres, Reino Unido', tz: 'Europe/London' },
  'inglaterra': { label: 'Londres, Reino Unido', tz: 'Europe/London' },
  'japon': { label: 'Tokio, Japón', tz: 'Asia/Tokyo' },
  'japón': { label: 'Tokio, Japón', tz: 'Asia/Tokyo' },
  'china': { label: 'Pekín, China', tz: 'Asia/Shanghai' },
  'corea del sur': { label: 'Seúl, Corea del Sur', tz: 'Asia/Seoul' },
  'india': { label: 'Nueva Delhi, India', tz: 'Asia/Kolkata' },
  'rusia': { label: 'Moscú, Rusia', tz: 'Europe/Moscow' },
  'australia': { label: 'Canberra, Australia', tz: 'Australia/Sydney' }
};

function resolverZonaDirecta(consulta) {
  const limpia = consulta.trim();
  const clave = limpia.toLowerCase();

  if (PAISES_ZONAS[clave]) {
    return PAISES_ZONAS[clave];
  }

  const utcMatch = limpia.match(/^utc\s*([+-])\s*(\d{1,2})(?::(\d{2}))?$/i);
  if (utcMatch) {
    const signo = utcMatch[1] === '+' ? '-' : '+';
    const horas = String(Number(utcMatch[2])).padStart(2, '0');
    const mins = utcMatch[3] || '00';
    return {
      label: limpia.toUpperCase(),
      tz: `Etc/GMT${signo}${Number(horas)}`
    };
  }

  if (/^[A-Za-z_]+\/[A-Za-z_]+(?:\/[A-Za-z_]+)?$/.test(limpia)) {
    try {
      new Intl.DateTimeFormat('es-VE', { timeZone: limpia }).format(new Date());
      return { label: limpia, tz: limpia };
    } catch {}
  }

  return null;
}

export default {
  name: ['hora', 'time'],
  description: 'Consulta la hora y fecha actual de cualquier ciudad, país o zona horaria.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, args, text, usedPrefix, msg }) {
    const consulta = (text || (Array.isArray(args) ? args.join(' ') : '') || '').trim();
    if (!consulta) {
      await sock.sendMessage(
        from,
        {
          text: `🕒 *Uso del comando:*\n*${usedPrefix}hora <ciudad, país o zona horaria>*\n\nEjemplos:\n*${usedPrefix}hora Caracas*\n*${usedPrefix}hora Estados Unidos*\n*${usedPrefix}hora Tokio*\n*${usedPrefix}hora UTC-4*`
        },
        { quoted: msg }
      );
      return;
    }

    try {
      let destino = resolverZonaDirecta(consulta);

      if (!destino) {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(consulta)}&count=1&language=es&format=json`;
        const geoRes = await fetch(geoUrl, { headers: { 'User-Agent': UA } });
        if (!geoRes.ok) throw new Error(`HTTP ${geoRes.status}`);
        const geoData = await geoRes.json();
        const sitio = geoData?.results?.[0];

        if (!sitio?.timezone) {
          await sock.sendMessage(
            from,
            { text: `❌ No encontré una zona horaria válida para *${consulta}*.` },
            { quoted: msg }
          );
          return;
        }

        destino = {
          label: [sitio.name, sitio.admin1, sitio.country].filter(Boolean).join(', '),
          tz: sitio.timezone
        };
      }

      const ahora = new Date();
      const horaLocal = new Intl.DateTimeFormat('es-VE', {
        timeZone: destino.tz,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }).format(ahora);

      const fechaLocal = new Intl.DateTimeFormat('es-VE', {
        timeZone: destino.tz,
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      }).format(ahora);

      const out =
        `🕒 *Hora actual en:* *${destino.label}*\n\n` +
        `• *Hora:* ${horaLocal}\n` +
        `• *Fecha:* ${fechaLocal}\n` +
        `• *Zona horaria:* ${destino.tz}`;

      await sock.sendMessage(from, { text: out }, { quoted: msg });
    } catch (err) {
      await sock.sendMessage(
        from,
        { text: `❌ Error al consultar la hora: ${err.message || err}` },
        { quoted: msg }
      );
    }
  }
};
