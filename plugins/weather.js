import axios from 'axios';

export default {
  name: ['weather', 'clima'],
  async run({ sock, from, msg, args, text, reply }) {
    const rawArgs = Array.isArray(args) && args.length
      ? args.map(String)
      : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

    const cityInput = rawArgs.join(' ').trim();
    if (!cityInput) {
      return reply('🌤️ *Uso del clima:*\nEscribe `.weather <ciudad>`\nEjemplos:\n• `.weather Jacona`\n• `.weather Caracas`\n• `.weather Tokyo`');
    }

    const candidates = [cityInput];
    if (cityInput.includes(',')) {
      candidates.push(cityInput.split(',')[0].trim());
    }
    const parts = cityInput.split(/\s+/);
    if (parts.length > 1) {
      candidates.push(parts[0].trim());
      if (parts.length >= 2) {
        candidates.push(parts.slice(0, 2).join(' ').trim());
      }
    }
    const uniqueCandidates = [...new Set(candidates.filter(Boolean))];

    const weatherCodeText = (code) => {
      const map = {
        0: 'Despejado ☀️',
        1: 'Mayormente despejado 🌤️',
        2: 'Parcialmente nublado ⛅',
        3: 'Nublado ☁️',
        45: 'Niebla 🌫️',
        48: 'Niebla con escarcha 🌫️',
        51: 'Llovizna ligera 🌦️',
        53: 'Llovizna moderada 🌦️',
        55: 'Llovizna intensa 🌧️',
        61: 'Lluvia ligera 🌧️',
        63: 'Lluvia moderada 🌧️',
        65: 'Lluvia fuerte ⛈️',
        71: 'Nieve ligera 🌨️',
        73: 'Nieve moderada 🌨️',
        75: 'Nieve intensa ❄️',
        80: 'Chubascos ligeros 🌦️',
        81: 'Chubascos moderados 🌧️',
        82: 'Chubascos fuertes ⛈️',
        95: 'Tormenta electrica ⚡',
        96: 'Tormenta con granizo ⚡🧊',
        99: 'Tormenta fuerte con granizo ⛈️🧊'
      };
      return map[code] || `Condicion codigo ${code}`;
    };

    try {
      let place = null;

      for (const queryName of uniqueCandidates) {
        for (const lang of ['es', 'en']) {
          try {
            const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(queryName)}&count=5&language=${lang}&format=json`;
            const { data: geoData } = await axios.get(geoUrl, { timeout: 10000 });
            const results = Array.isArray(geoData && geoData.results) ? geoData.results : [];
            if (results.length > 0) {
              const lowerInput = cityInput.toLowerCase();
              place = results.find((item) => {
                const admin = String(item.admin1 || '').toLowerCase();
                const country = String(item.country || '').toLowerCase();
                return (admin && lowerInput.includes(admin)) || (country && lowerInput.includes(country));
              }) || results[0];
              break;
            }
          } catch (_) {}
        }
        if (place) break;
      }

      if (place && typeof place.latitude === 'number' && typeof place.longitude === 'number') {
        const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,weather_code&timezone=auto`;
        const { data: wData } = await axios.get(wUrl, { timeout: 10000 });
        const cur = wData && wData.current ? wData.current : null;

        if (cur) {
          const locationLabel = [
            place.name,
            place.admin1,
            place.country
          ].filter(Boolean).join(', ');

          const msgText =
            `🌍 *Clima en ${locationLabel}*\n` +
            `📌 *Estado:* ${weatherCodeText(cur.weather_code)}\n` +
            `🌡️ *Temperatura:* ${cur.temperature_2m}°C (Sensacion: ${cur.apparent_temperature}°C)\n` +
            `💧 *Humedad:* ${cur.relative_humidity_2m}%\n` +
            `💨 *Viento:* ${cur.wind_speed_10m} km/h`;

          return await sock.sendMessage(from, { text: msgText }, { quoted: msg });
        }
      }

      for (const queryName of uniqueCandidates) {
        try {
          const wttrUrl = `https://wttr.in/${encodeURIComponent(queryName)}?format=j1`;
          const { data: wttr } = await axios.get(wttrUrl, { timeout: 10000 });
          const current = wttr && Array.isArray(wttr.current_condition) ? wttr.current_condition[0] : null;
          const area = wttr && Array.isArray(wttr.nearest_area) ? wttr.nearest_area[0] : null;
          if (current) {
            const areaName = area && area.areaName && area.areaName[0] ? area.areaName[0].value : queryName;
            const countryName = area && area.country && area.country[0] ? area.country[0].value : '';
            const desc = current.lang_es && current.lang_es[0]
              ? current.lang_es[0].value
              : (current.weatherDesc && current.weatherDesc[0] ? current.weatherDesc[0].value : 'N/D');

            const msgText =
              `🌍 *Clima en ${[areaName, countryName].filter(Boolean).join(', ')}*\n` +
              `📌 *Estado:* ${desc}\n` +
              `🌡️ *Temperatura:* ${current.temp_C}°C (Sensacion: ${current.FeelsLikeC}°C)\n` +
              `💧 *Humedad:* ${current.humidity}%\n` +
              `💨 *Viento:* ${current.windspeedKmph} km/h`;

            return await sock.sendMessage(from, { text: msgText }, { quoted: msg });
          }
        } catch (_) {}
      }

      return reply(`❌ No encontre datos del clima para *"${cityInput}"*. Intenta con el nombre de la ciudad o municipio (ej. \`.weather Jacona\`).`);
    } catch (err) {
      console.error('Error weather:', err && err.message ? err.message : err);
      return reply('❌ Hubo un problema consultando el clima. Intenta de nuevo en unos segundos.');
    }
  },
};
