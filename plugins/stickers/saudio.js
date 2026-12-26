import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { exec } from 'child_process'
import { promisify } from 'util'
import { downloadMediaMessage } from '@whiskeysockets/baileys'

const execAsync = promisify(exec)

function unwrapMessage(message) {
  let curr = message
  while (curr) {
    if (curr.ephemeralMessage?.message) curr = curr.ephemeralMessage.message
    else if (curr.viewOnceMessage?.message) curr = curr.viewOnceMessage.message
    else if (curr.viewOnceMessageV2?.message) curr = curr.viewOnceMessageV2.message
    else if (curr.documentWithCaptionMessage?.message) curr = curr.documentWithCaptionMessage.message
    else break
  }
  return curr
}

export default {
  name: ['saudio', 'sv'],
  description: 'Envía sticker animado (máx 12s) y nota de voz extraída del video',
  category: 'stickers',
  ownerOnly: false,

  async run(ctx = {}) {
    const sock = ctx.sock
    const rawMsg = ctx.m || ctx.msg || ctx.message
    const reply = ctx.reply || ((t) => sock.sendMessage(rawMsg?.key?.remoteJid, { text: typeof t === 'string' ? t : t.text }, { quoted: rawMsg }))
    const usedPrefix = ctx.usedPrefix || '.'

    const baseMsg = unwrapMessage(rawMsg?.message)
    if (!rawMsg?.key?.remoteJid || !baseMsg) {
      return reply(`No pude leer el mensaje del comando. Usa *${usedPrefix}saudio* respondiendo a un video.`)
    }

    const contextInfo = baseMsg.extendedTextMessage?.contextInfo || baseMsg.videoMessage?.contextInfo || {}
    const quoted = unwrapMessage(contextInfo.quotedMessage)
    const videoMsg = unwrapMessage(baseMsg.videoMessage ? baseMsg : quoted)?.videoMessage

    if (!videoMsg) {
      return reply(`Responde o envía un video (máx 12s) con *${usedPrefix}saudio*.`)
    }

    const id = crypto.randomBytes(6).toString('hex')
    const tmpDir = path.join(process.cwd(), 'tmp')
    fs.mkdirSync(tmpDir, { recursive: true })

    const inPath = path.join(tmpDir, `sv_${id}.mp4`)
    const webpPath = path.join(tmpDir, `sv_${id}.webp`)
    const oggPath = path.join(tmpDir, `sv_${id}.ogg`)

    try {
      const targetMsg = baseMsg.videoMessage
        ? rawMsg
        : {
            key: {
              remoteJid: rawMsg.key.remoteJid,
              fromMe: false,
              id: contextInfo.stanzaId,
              participant: contextInfo.participant
            },
            message: { videoMessage: videoMsg }
          }

      const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { sock })
      fs.writeFileSync(inPath, buffer)

      const { stdout } = await execAsync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${inPath}"`)
      const dur = parseFloat(stdout) || 0
      if (dur > 12) {
        return reply(`El video dura *${dur.toFixed(1)}s*, máximo *12 segundos*.`)
      }

      await execAsync(
        `ffmpeg -i "${inPath}" -t 12 -vf "fps=12,scale=384:384:force_original_aspect_ratio=decrease,format=rgba,pad=384:384:(ow-iw)/2:(oh-ih)/2:color=0x00000000" -c:v libwebp -lossless 0 -q:v 45 -loop 0 -an -fps_mode passthrough "${webpPath}" -y`
      )

      await sock.sendMessage(rawMsg.key.remoteJid, { sticker: fs.readFileSync(webpPath) }, { quoted: rawMsg })

      try {
        await execAsync(`ffmpeg -i "${inPath}" -t 12 -vn -c:a libopus -b:a 48k "${oggPath}" -y`)
        if (fs.existsSync(oggPath) && fs.statSync(oggPath).size > 0) {
          await sock.sendMessage(
            rawMsg.key.remoteJid,
            { audio: fs.readFileSync(oggPath), mimetype: 'audio/ogg; codecs=opus', ptt: true },
            { quoted: rawMsg }
          )
        }
      } catch {}
    } catch (e) {
      await reply(`Error al procesar el video: ${e.message}`)
    } finally {
      for (const f of [inPath, webpPath, oggPath]) {
        if (fs.existsSync(f)) fs.unlinkSync(f)
      }
    }
  }
}
