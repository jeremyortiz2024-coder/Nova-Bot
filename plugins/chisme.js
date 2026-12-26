const RSS_FEEDS = {
  mundo: 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=es-419&gl=US&ceid=US:es-419',
  farandula: 'https://news.google.com/rss/headlines/section/topic/ENTERTAINMENT?hl=es-419&gl=US&ceid=US:es-419',
  deportes: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=es-419&gl=US&ceid=US:es-419'
}

function decodificarEntidades(texto = '') {
  return texto
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim()
}

function limpiarTitular(titulo = '') {
  const limpio = decodificarEntidades(titulo)
  const partes = limpio.split(' - ')
  if (partes.length > 1) {
    partes.pop()
  }
  return partes.join(' - ').trim()
}

async function obtenerTitulares(url, limite = 3) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)

  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Linux; Android 11) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
        'Accept': 'application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
      }
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const xml = await res.text()

    const items = []
    const itemRegex = /<item>([\s\S]*?)<\/item>/g
    let match
    while ((match = itemRegex.exec(xml)) !== null && items.length < limite) {
      const bloque = match[1]
      const titleMatch = /<title>([\s\S]*?)<\/title>/.exec(bloque)
      if (titleMatch) {
        const titular = limpiarTitular(titleMatch[1])
        if (titular && !items.includes(titular)) {
          items.push(titular)
        }
      }
    }
    return items
  } finally {
    clearTimeout(timer)
  }
}

export default {
  name: ['chisme', 'chismes', 'noticiero'],
  description: 'Noticiero mundial en vivo con actualidad global, chismes/espectáculo y deportes',
  category: 'misc',
  ownerOnly: false,

  async run({ args, react, reply }) {
    try {
      if (typeof react === 'function') await react('📺')

      const filtro = (args[0] || '').toLowerCase().trim()
      const mostrarMundo = !filtro || ['mundo', 'global', 'noticias'].includes(filtro)
      const mostrarFarandula = !filtro || ['farandula', 'farándula', 'chisme', 'chismes', 'show'].includes(filtro)
      const mostrarDeportes = !filtro || ['deportes', 'deporte', 'futbol', 'fútbol', 'sports'].includes(filtro)

      const limitePorSeccion = filtro ? 5 : 3

      const [mundo, farandula, deportes] = await Promise.all([
        mostrarMundo ? obtenerTitulares(RSS_FEEDS.mundo, limitePorSeccion).catch(() => []) : Promise.resolve([]),
        mostrarFarandula ? obtenerTitulares(RSS_FEEDS.farandula, limitePorSeccion).catch(() => []) : Promise.resolve([]),
        mostrarDeportes ? obtenerTitulares(RSS_FEEDS.deportes, limitePorSeccion).catch(() => []) : Promise.resolve([])
      ])

      if (!mundo.length && !farandula.length && !deportes.length) {
        if (typeof react === 'function') await react('⚠️')
        return reply({
          text: '📺 *CHISME TV — FALLA EN SEÑAL SATELITAL*\n\nNo pude traer la transmisión mundial en este momento. Intenta de nuevo en unos segundos.'
        })
      }

      const horaActual = new Date().toLocaleTimeString('es-VE', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })

      let guion = `📺 *CHISME TV MUNDIAL • EN VIVO*\n`
      guion += `🔴 *AL AIRE* | 🕒 ${horaActual}\n`
      guion += `━━━━━━━━━━━━━━━━━━━━\n`
      guion += `🎙️ *Presentadora en estudio:* "¡Qué tal, gente! Arrancamos conexión internacional con todo lo que está moviendo al planeta: noticias del mundo, el chisme caliente y lo mejor del deporte."\n`

      if (mundo.length) {
        guion += `\n🌍 *LO QUE PASA EN EL MUNDO*\n`
        mundo.forEach((noticia, idx) => {
          guion += `• *${idx + 1}.* ${noticia}\n`
        })
      }

      if (farandula.length) {
        guion += `\n🔥 *CHISME Y ESPECTÁCULO INTERNACIONAL*\n`
        guion += `🎬 *"¡Aquí no se escapa ni un detalle de lo que arde en fama y redes!"*\n`
        farandula.forEach((chisme, idx) => {
          guion += `• *${idx + 1}.* ${chisme}\n`
        })
      }

      if (deportes.length) {
        guion += `\n⚽ *MUNDO DEPORTIVO*\n`
        deportes.forEach((nota, idx) => {
          guion += `• *${idx + 1}.* ${nota}\n`
        })
      }

      guion += `\n━━━━━━━━━━━━━━━━━━━━\n`
      guion += `🎥 *Cierre desde el estudio:* "Así cerramos este pase mundial. ¡Sigan conectados que en cualquier momento volvemos con más!"\n`
      guion += `_Filtros: *.chisme mundo* • *.chisme farandula* • *.chisme deportes*_`

      if (typeof react === 'function') await react('✅')
      return reply({ text: guion })
    } catch (err) {
      if (typeof react === 'function') await react('❌')
      return reply({
        text: `⚠️ *Error en CHISME TV:* ${err.message}`
      })
    }
  }
}
