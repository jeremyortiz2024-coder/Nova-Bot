import axios from 'axios'
import yts from 'yt-search'

const LIMIT_MB = 80
const LONG_VIDEO_SECONDS = 1200
const ID_RE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/|v\/)|[?&]v=)([\w-]{11})/
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
const FRAME_ORIGIN = 'https://frame.y2meta-uk.com'
const API_BASE = 'https://cnv.cx/v2'

const cleanFileName = name =>
  String(name || 'video')
    .replace(/\.(mp4|mkv|webm|mov|avi)$/i, '')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100) || 'video'

const getVideoId = input => {
  const raw = String(input || '').trim()
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw
  return raw.match(ID_RE)?.[1] || null
}

async function downloadBufferFromUrl(mediaUrl) {
  const res = await axios.get(mediaUrl, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxRedirects: 10,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: {
      'User-Agent': UA,
      'Referer': `${FRAME_ORIGIN}/`,
      'Origin': FRAME_ORIGIN,
      'Accept': '*/*'
    }
  })
  const buf = Buffer.from(res.data)
  if (!buf.length || buf.length < 1024) {
    throw new Error('El archivo descargado está vacío o incompleto')
  }
  return buf
}

async function tryNovaCnv(url) {
  const videoId = getVideoId(url)
  if (!videoId) throw new Error('No se pudo extraer el ID del video')

  const keyRes = await axios.get(`${API_BASE}/sanity/key`, {
    params: { id: videoId },
    timeout: 15000,
    headers: {
      Origin: FRAME_ORIGIN,
      Referer: `${FRAME_ORIGIN}/`,
      Accept: '*/*',
      'Content-Type': 'application/json',
      'User-Agent': UA
    }
  })

  const key = keyRes?.data?.key
  if (!key) throw new Error('cnv sanity/key no devolvió key')

  const body = new URLSearchParams({
    link: `https://youtu.be/${videoId}`,
    format: 'mp4',
    audioBitrate: '128',
    videoQuality: '720',
    filenameStyle: 'pretty',
    vCodec: 'h264'
  })

  const convRes = await axios.post(`${API_BASE}/converter`, body.toString(), {
    timeout: 25000,
    headers: {
      Origin: FRAME_ORIGIN,
      Referer: `${FRAME_ORIGIN}/`,
      Accept: '*/*',
      'Content-Type': 'application/x-www-form-urlencoded',
      key,
      'User-Agent': UA
    }
  })

  const convData = convRes?.data
  if (!convData?.url) throw new Error('cnv converter no devolvió url de video')

  const buffer = await downloadBufferFromUrl(convData.url)
  return {
    url: convData.url,
    buffer,
    title: convData?.filename?.replace(/\.mp4$/i, '') || null,
    quality: convData?.quality || '720p'
  }
}

async function tryBackupApis(url) {
  const encoded = encodeURIComponent(url)
  const endpoints = [
    `https://api.vreden.my.id/api/ytmp4?url=${encoded}`,
    `https://api.siputzx.my.id/api/d/ytmp4?url=${encoded}`,
    `https://delirius-apiofc.vercel.app/download/ytmp4?url=${encoded}`
  ]

  for (const endpoint of endpoints) {
    try {
      const { data: json } = await axios.get(endpoint, {
        timeout: 20000,
        headers: {
          accept: 'application/json, */*',
          'User-Agent': UA
        }
      })

      const dlUrl =
        json?.data?.url ||
        json?.data?.dl_url ||
        json?.data?.download ||
        json?.result?.url ||
        json?.result?.dl_url ||
        json?.url ||
        null

      if (!dlUrl || typeof dlUrl !== 'string' || !/^https?:\/\//i.test(dlUrl)) continue

      const buffer = await downloadBufferFromUrl(dlUrl)
      return {
        url: dlUrl,
        buffer,
        title: json?.data?.title || json?.result?.title || json?.title || null,
        quality: json?.data?.quality || json?.result?.quality || '720p'
      }
    } catch {}
  }

  return null
}

async function fetchVideoPayload(url) {
  let picked = null
  let novaErr = null

  try {
    picked = await tryNovaCnv(url)
  } catch (err) {
    novaErr = err
  }

  if (!picked?.buffer?.length) {
    const backup = await tryBackupApis(url)
    if (backup?.buffer?.length) {
      picked = backup
    } else {
      const detalleNova = novaErr?.response?.status
        ? `HTTP ${novaErr.response.status}`
        : (novaErr?.message || 'sin respuesta')
      throw new Error(`No se pudo descargar el video (fuente principal: ${detalleNova}; respaldos sin stream)`)
    }
  }

  return picked
}

export default {
  name: ['play2'],
  description: 'Descarga video de YouTube',
  category: 'dl',
  ownerOnly: false,

  async run({ sock, from, msg, react, reply, text }) {
    try {
      if (!text) {
        return reply({ text: '✧ Ingresa un nombre o link' })
      }

      await react('🔍')

      const id = getVideoId(text)
      const info = id
        ? await yts({ videoId: id }).catch(() => null)
        : (await yts(text).catch(() => null))?.videos?.[0]

      const targetUrl = info?.url || (/^https?:\/\//i.test(text.trim()) ? text.trim() : null)
      if (!targetUrl && !id) {
        await react('❌')
        return reply({ text: '❌ Sin resultados' })
      }

      const resolvedUrl = targetUrl || `https://youtu.be/${id}`
      const payload = await fetchVideoPayload(resolvedUrl)

      const title = payload.title || info?.title || 'video'
      const quality = payload.quality || '720p'
      const sizeMB = payload.buffer.length / (1024 * 1024)
      const sizeLabel = ` (${sizeMB.toFixed(2)} MB · ${quality})`
      const caption = `> ${title}${sizeLabel}`
      const fileName = `${cleanFileName(title)}.mp4`
      const asDocument = sizeMB >= LIMIT_MB || (info?.seconds || 0) > LONG_VIDEO_SECONDS

      if (asDocument) {
        await sock.sendMessage(
          from,
          {
            document: payload.buffer,
            mimetype: 'video/mp4',
            fileName,
            caption
          },
          { quoted: msg }
        )
      } else {
        try {
          await sock.sendMessage(
            from,
            {
              video: payload.buffer,
              mimetype: 'video/mp4',
              fileName,
              caption
            },
            { quoted: msg }
          )
        } catch {
          await sock.sendMessage(
            from,
            {
              document: payload.buffer,
              mimetype: 'video/mp4',
              fileName,
              caption
            },
            { quoted: msg }
          )
        }
      }

      await react('✅')
    } catch (error) {
      await react('❌')
      await reply({ text: `❌ Error: ${error.message}` })
    }
  }
}
