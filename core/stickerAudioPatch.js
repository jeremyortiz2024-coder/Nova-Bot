import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { proto } = require("@whiskeysockets/baileys");
export const pendingAudio = new Map()
export const PATCHED = Symbol.for('yuta.soundSticker.message134.patched')

export function encodeVarint(value) {
  const bytes = []
  let v = Number(value) >>> 0
  while (v >= 0x80) {
    bytes.push((v & 0x7f) | 0x80)
    v >>>= 7
  }
  bytes.push(v)
  return Buffer.from(bytes)
}

export function encodeLengthDelimited(field, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data)
  const tag = encodeVarint((field << 3) | 2)
  const len = encodeVarint(buf.length)
  return Buffer.concat([tag, len, buf])
}

export function installAudioPatch() {
  const Message = proto.Message
  if (!Message?.encode || Message.encode[PATCHED]) return
  const originalEncode = Message.encode

  function patchedEncode(message, writer) {
    const sticker = message?.stickerMessage
    if (!sticker?.fileSha256) {
      return originalEncode.call(this, message, writer)
    }

    const hash = Buffer.from(sticker.fileSha256).toString('base64')
    const audioBytes = pendingAudio.get(hash)
    if (!audioBytes) {
      return originalEncode.call(this, message, writer)
    }

    const normalMessage = { ...message }
    delete normalMessage.stickerMessage
    const result = originalEncode.call(this, normalMessage, writer)

    const stickerBytes = proto.Message.StickerMessage.encode(sticker).finish()
    const stickerWithAudio = Buffer.concat([
      stickerBytes,
      encodeVarint(192),
      encodeVarint(0),
      encodeLengthDelimited(26, audioBytes)
    ])

    const innerMessage = encodeLengthDelimited(26, stickerWithAudio)
    const wrapper = encodeLengthDelimited(1, innerMessage)

    result.uint32(1074).bytes(wrapper)
    return result
  }

  patchedEncode[PATCHED] = true
  Message.encode = patchedEncode
}
