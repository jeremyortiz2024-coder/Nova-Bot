import axios from 'axios'

const FRAME_ORIGIN = 'https://frame.y2meta-uk.com'
const API_BASE = 'https://cnv.cx/v2'
const LIMIT_MB = 80
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const ID_RE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/
const MEDIA_OPTS = {
  options: {
    timeout: 0,
    maxRedirects: 10,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: { 'user-agent': 'Mozilla/5.0' }
  },
  mediaUploadTimeoutMs: 1000 * 60 * 60
}

function extraerJsonBalanceado(str, startIndex) {
  let depth = 0
  let inString = false
  let escape = false
  let start = -1

  for (let i = startIndex; i < str.length; i++) {
    const ch = str[i]
    if (escape) {
      escape = false
      continue
    }
    if (ch === '\\') {
      escape = true
      continue
    }
    if (ch === '"') {
      inString = !inString
      continue
    }
    if (inString) continue

    if (ch === '{') {
      if (depth === 0) start = i
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0 && start !== -1) {
        return str.slice(start, i + 1)
      }
    }
  }
  return null
}

function parsearYtInitialData(html) {
  const m = html.match(/var ytInitialData\s*=\s*(\{.+?\});<\/script>/s)
  if (m?.[1]) {
    try {
      return JSON.parse(m[1])
    } catch {}
  }

  const markers = ['var ytInitialData =', 'window["ytInitialData"] =', 'ytInitialData =']
  for (const marker of markers) {
    const idx = html.indexOf(marker)
    if (idx !== -1) {
      const jsonStr = extraerJsonBalanceado(html, idx + marker.length)
      if (jsonStr) {
        try {
          return JSON.parse(jsonStr)
        } catch {}
      }
    }
  }
  return null
}

function recolectarVideosDesdeObjeto(root, limite = 6) {
  const resultados = []
  const vistos = new Set()
  const stack = [root]

  while (stack.length > 0 && resultados.length < limite) {
    const curr = stack.pop()
    if (!curr || typeof curr !== 'object') continue

    if (Array.isArray(curr)) {
      for (let i = curr.length - 1; i >= 0; i--) {
        stack.push(curr[i])
      }
      continue
    }

    if (curr.videoRenderer && typeof curr.videoRenderer === 'object') {
      const v = curr.videoRenderer
      const id = v.videoId
      const duracion = v.lengthText?.simpleText || v.lengthText?.runs?.[0]?.text || ''
      if (id && !vistos.has(id)) {
        vistos.add(id)
        const titulo =
          v.title?.runs?.map(r => r.text).join('').trim() ||
          v.title?.simpleText ||
          'Sin título'
        const canal =
          v.ownerText?.runs?.[0]?.text ||
          v.longBylineText?.runs?.[0]?.text ||
          v.shortBylineText?.runs?.[0]?.text ||
          'Desconocido'
        const vistas =
          v.viewCountText?.simpleText ||
          v.viewCountText?.runs?.map(r => r.text).join('').trim() ||
          ''

        resultados.push({
          id,
          titulo,
          canal,
          duracion: duracion || '--:--',
          vistas,
          url: `https://youtu.be/${id}`,
          thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
        })
        if (resultados.length >= limite) break
      }
    }

    for (const key of Object.keys(curr)) {
      if (key !== 'videoRenderer') {
        stack.push(curr[key])
      }
    }
  }

  return resultados
}

async function obtenerKey(videoId) {
  const res = await fetch(`${API_BASE}/sanity/key?id=${encodeURIComponent(videoId)}`, {
    headers: {
      'Origin': FRAME_ORIGIN,
      'Referer': FRAME_ORIGIN + '/',
      'Accept': '*/*',
      'Content-Type': 'application/json',
      'User-Agent': UA
    }
  })
  if (!res.ok) throw new Error(`sanity/key respondió ${res.status}`)
  const data = await res.json()
  if (!data.key) throw new Error('sanity/key no devolvió key')
  return data.key
}

async function obtenerAudio(videoId) {
  const key = await obtenerKey(videoId)
  const body = new URLSearchParams({
    link: `https://youtu.be/${videoId}`,
    format: 'mp3',
    audioBitrate: '128',
    videoQuality: '720',
    filenameStyle: 'pretty',
    vCodec: 'h264'
  })

  const res = await fetch(`${API_BASE}/converter`, {
    method: 'POST',
    headers: {
      'Origin': FRAME_ORIGIN,
      'Referer': FRAME_ORIGIN + '/',
      'Accept': '*/*',
      'Content-Type': 'application/x-www-form-urlencoded',
      'key': key,
      'User-Agent': UA
    },
    body
  })
  if (!res.ok) throw new Error(`converter respondió ${res.status}`)

  const data = await res.json()
  if (!data.url) throw new Error('converter no devolvió url')
  return { url: data.url, filename: data.filename || `${videoId}.mp3` }
}

async function descargarBuffer(url) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 0,
    maxRedirects: 10,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: {
      'User-Agent': UA,
      'Origin': FRAME_ORIGIN,
      'Referer': FRAME_ORIGIN + '/',
      'Accept': '*/*'
    }
  })
  return Buffer.from(res.data)
}

async function buscarYouTube(query, limite = 6) {
  const candidatos = [
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=es`,
    `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' audio')}`
  ]

  for (const url of candidatos) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': UA,
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
          'Cookie': 'CONSENT=YES+1; SOCS=CAI'
        }
      })
      if (!res.ok) continue
      const html = await res.text()
      const data = parsearYtInitialData(html)
      if (!data) continue

      const resultados = recolectarVideosDesdeObjeto(data, limite)
      if (resultados.length > 0) return resultados
    } catch {}
  }

  return []
}

async function buscarCandidatos(query, idDirecto) {
  const results = await buscarYouTube(idDirecto || query, 6)
  if (idDirecto) {
    const directo = results.find(r => r.id === idDirecto)
    const baseDirecto = directo || {
      id: idDirecto,
      titulo: 'Sin título',
      canal: 'YouTube',
      duracion: 'No disponible',
      vistas: 'No disponible',
      url: `https://youtu.be/${idDirecto}`,
      thumb: `https://i.ytimg.com/vi/${idDirecto}/hqdefault.jpg`
    }
    const extras = results.filter(r => r.id !== idDirecto)
    return [baseDirecto, ...extras]
  }
  return results
}

async function obtenerMiniaturaBuffer(videoId, thumbUrl) {
  const urls = [
    thumbUrl,
    `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`
  ].filter(Boolean)

  for (const u of urls) {
    try {
      const res = await axios.get(u, {
        responseType: 'arraybuffer',
        timeout: 15000,
        headers: { 'User-Agent': UA }
      })
      if (res.data && res.data.byteLength > 0) {
        return Buffer.from(res.data)
      }
    } catch {}
  }
  return null
}

const cleanFileName = name =>
  String(name).replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 100) || 'audio'

export default {
  name: 'play',
  description: 'Descarga audio de YouTube usando el motor de y2mate',
  category: 'dl',
  ownerOnly: false,

  async run({ sock, from, msg, react, reply, text, args }) {
    try {
      const query = (text || (Array.isArray(args) ? args.join(' ') : '')).trim()
      if (!query) {
        return reply({ text: '⛧ escribe el nombre o link del video' })
      }

      await react('🎧')

      const idDirecto = query.match(ID_RE)?.[1]
      const candidatos = await buscarCandidatos(query, idDirecto)

      if (!candidatos.length) {
        await react('❌')
        return reply({ text: '⛧ no encontré resultados' })
      }

      let elegido = null
      let resDl = null
      let ultimoError = null

      for (const cand of candidatos) {
        try {
          resDl = await obtenerAudio(cand.id)
          if (resDl?.url) {
            elegido = cand
            break
          }
        } catch (err) {
          ultimoError = err
        }
      }

      if (!elegido || !resDl?.url) {
        throw ultimoError || new Error('no se obtuvo el link de audio')
      }

      const title = elegido.titulo || 'Sin título'
      const duration = elegido.duracion || 'No disponible'
      const vistas = elegido.vistas || 'No disponible'
      const thumbnail = elegido.thumb || `https://i.ytimg.com/vi/${elegido.id}/hqdefault.jpg`
      const url = elegido.url || `https://youtu.be/${elegido.id}`

      const captionText =
        `⛧ ${title}\n\n` +
        `⛧ vistas › ${vistas}\n` +
        `⛧ duración › ${duration}\n` +
        `⛧ link › ${url}`

      const thumbBuffer = await obtenerMiniaturaBuffer(elegido.id, thumbnail)
      if (thumbBuffer) {
        await sock.sendMessage(
          from,
          { image: thumbBuffer, caption: captionText },
          { quoted: msg }
        )
      } else {
        await sock.sendMessage(
          from,
          { text: captionText },
          { quoted: msg }
        )
      }

      const fileName = `${cleanFileName(title !== 'Sin título' ? title : (resDl.filename || elegido.id).replace(/\.mp3$/i, ''))}.mp3`
      const buffer = await descargarBuffer(resDl.url)
      const sizeMB = buffer.length / 1024 / 1024

      if (sizeMB >= LIMIT_MB) {
        await sock.sendMessage(from, {
          document: buffer,
          mimetype: 'audio/mpeg',
          fileName,
          caption: '⛧ audio enviado como documento por peso'
        }, { quoted: msg, ...MEDIA_OPTS })
      } else {
        await sock.sendMessage(from, {
          audio: buffer,
          mimetype: 'audio/mpeg',
          fileName,
          ptt: false
        }, { quoted: msg, ...MEDIA_OPTS })
      }

      await react('✅')
    } catch (e) {
      console.error('[dl:play]', e?.message || e)
      await react('❌')
      await reply({ text: `⛧ error: ${e.message}` })
    }
  }
}
