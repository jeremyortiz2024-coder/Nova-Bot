import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { execFile } from 'child_process'
import { promisify } from 'util'
import {
  downloadMediaMessage,
  generateWAMessageFromContent,
  prepareWAMessageMedia,
  proto
} from '@whiskeysockets/baileys'
import { installAudioPatch, pendingAudio } from '../../core/stickerAudioPatch.js'

const execFileAsync = promisify(execFile)
const AUDIO_MIMETYPE = 'audio/ogg; codecs=opus'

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
  name: ['svhack'],
  description: 'Prueba el parche stickerWithAudio (tag 1074) en el chat con fallback a sticker+audio',
  category: 'stickers',
  ownerOnly: true,

  async run(ctx = {}) {
    const sock = ctx.sock
    const rawMsg = ctx.m || ctx.msg || ctx.message
    const reply =
      ctx.reply ||
      ((t) =>
        sock.sendMessage(
          rawMsg?.key?.remoteJid,
          { text: typeof t === 'string' ? t : t.text },
          { quoted: rawMsg }
        ))

    const baseMsg = unwrapMessage(rawMsg?.message)
    const jid = rawMsg?.key?.remoteJid
    if (!jid || !baseMsg) return reply('No pude leer el mensaje.')

    const contextInfo = baseMsg.extendedTextMessage?.contextInfo || baseMsg.videoMessage?.contextInfo || {}
    const quoted = unwrapMessage(contextInfo.quotedMessage)
    const videoMsg = unwrapMessage(baseMsg.videoMessage ? baseMsg : quoted)?.videoMessage
    if (!videoMsg) return reply('Responde o envía un video (máx 12s) con *.svhack*.')

    installAudioPatch()

    const id = crypto.randomBytes(6).toString('hex')
    const tmpDir = path.join(process.cwd(), 'tmp')
    fs.mkdirSync(tmpDir, { recursive: true })

    const inPath = path.join(tmpDir, `svh_${id}.mp4`)
    const webpPath = path.join(tmpDir, `svh_${id}.webp`)
    const oggPath = path.join(tmpDir, `svh_${id}.ogg`)

    try {
      const targetMsg = baseMsg.videoMessage
        ? rawMsg
        : {
            key: {
              remoteJid: jid,
              fromMe: false,
              id: contextInfo.stanzaId,
              participant: contextInfo.participant
            },
            message: { videoMessage: videoMsg }
          }

      const buffer = await downloadMediaMessage(targetMsg, 'buffer', {}, { sock })
      fs.writeFileSync(inPath, buffer)

      const { stdout: durOut } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        inPath
      ])
      const dur = parseFloat(durOut) || 0
      if (dur > 12) return reply(`El video dura *${dur.toFixed(1)}s*, máximo *12 segundos*.`)

      await execFileAsync('ffmpeg', [
        '-i', inPath,
        '-t', '12',
        '-vf', 'fps=12,scale=384:384:force_original_aspect_ratio=decrease,format=rgba,pad=384:384:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
        '-c:v', 'libwebp',
        '-lossless', '0',
        '-q:v', '45',
        '-loop', '0',
        '-an',
        '-fps_mode', 'passthrough',
        webpPath,
        '-y'
      ])

      const stickerBuf = fs.readFileSync(webpPath)
      const sha256 = crypto.createHash('sha256').update(stickerBuf).digest()
      const hash = sha256.toString('base64')

      await execFileAsync('ffmpeg', [
        '-i', inPath,
        '-t', '12',
        '-vn',
        '-c:a', 'libopus',
        '-b:a', '48k',
        oggPath,
        '-y'
      ])

      const oggBuf = fs.readFileSync(oggPath)
      const { stdout: aDurOut } = await execFileAsync('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1',
        oggPath
      ])
      const seconds = Math.max(1, Math.ceil(Number(aDurOut.trim()) || 1))

      const uploadedAudio = await prepareWAMessageMedia(
        { audio: oggBuf, mimetype: AUDIO_MIMETYPE, ptt: false },
        { upload: sock.waUploadToServer, jid }
      )
      const audio = uploadedAudio?.audioMessage

      if (audio?.directPath && audio?.fileSha256) {
        const audioBytes = proto.Message.AudioMessage.encode(
          proto.Message.AudioMessage.create({
            url: audio.url || undefined,
            mimetype: AUDIO_MIMETYPE,
            fileSha256: audio.fileSha256,
            fileEncSha256: audio.fileSha256,
            fileLength: audio.fileLength,
            seconds,
            ptt: false,
            directPath: audio.directPath
          })
        ).finish()
        pendingAudio.set(hash, audioBytes)
      }

      const uploadedSticker = await prepareWAMessageMedia(
        { sticker: stickerBuf },
        { upload: sock.waUploadToServer, jid }
      );
      const baseSticker = uploadedSticker?.stickerMessage || {};
      const stickerPayload = {
        ...baseSticker,
        fileSha256: sha256,
        mimetype: 'image/webp',
        isAnimated: true
      }

      const generated = generateWAMessageFromContent(
        jid,
        { stickerMessage: stickerPayload },
        { userJid: sock.user?.id }
      )

      await sock.relayMessage(jid, generated.message, { messageId: generated.key.id })
      pendingAudio.delete(hash)
    } catch (e) {
      await sock.sendMessage(jid, { sticker: fs.readFileSync(webpPath) }, { quoted: rawMsg }).catch(() => {})
      if (fs.existsSync(oggPath)) {
        await sock.sendMessage(
          jid,
          { audio: fs.readFileSync(oggPath), mimetype: AUDIO_MIMETYPE, ptt: true },
          { quoted: rawMsg }
        ).catch(() => {})
      }
      await reply(`Fallback activado (el parche falló en este chat): ${e.message}`)
    } finally {
      for (const f of [inPath, webpPath, oggPath]) {
        if (fs.existsSync(f)) fs.unlinkSync(f)
      }
    }
  }
}
