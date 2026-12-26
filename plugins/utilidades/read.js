import { downloadContentFromMessage, downloadMediaMessage } from "@whiskeysockets/baileys";
import { getCachedRawMessage } from "../../core/messageHandler.js";

const VO_WRAPPERS = [
  "viewOnceMessage",
  "viewOnceMessageV2",
  "viewOnceMessageV2Extension",
  "viewOnceMessageV3",
  "viewOnceMessageV3Extension"
];

const OTHER_WRAPPERS = [
  "ephemeralMessage",
  "documentWithCaptionMessage",
  "editedMessage",
  "deviceSentMessage",
  "associatedChildMessage"
];

const MEDIA_KEYS = [
  ["imageMessage", "image"],
  ["videoMessage", "video"],
  ["audioMessage", "audio"],
  ["ptvMessage", "video"],
  ["documentMessage", "document"],
  ["stickerMessage", "sticker"]
];

const isObj = (x) => x && typeof x === "object";

function findViewOnceMedia(input) {
  let m = input?.message || input;
  let wasVO = false;
  const seen = new Set();
  for (let depth = 0; depth < 8 && isObj(m) && !seen.has(m); depth++) {
    seen.add(m);
    for (const [key, type] of MEDIA_KEYS) {
      const node = m[key];
      if (!isObj(node)) continue;
      const ptv = key === "ptvMessage";
      const viewOnce = wasVO || ptv || node.viewOnce === true;
      return { node, type, contentKey: key, viewOnce, ptv };
    }
    let next = null;
    for (const k of VO_WRAPPERS) {
      if (isObj(m[k]?.message)) { next = m[k].message; wasVO = true; break; }
    }
    if (!next) {
      for (const k of OTHER_WRAPPERS) {
        if (isObj(m[k]?.message)) { next = m[k].message; break; }
      }
    }
    if (!next) return null;
    m = next;
  }
  return null;
}

async function downloadToBuffer(media, type, fullStored, jid, contextInfo, sock) {
  try {
    const stream = await downloadContentFromMessage(media.node, media.type);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const buf = Buffer.concat(chunks);
    if (buf.length > 0) return buf;
  } catch {}
  return await downloadMediaMessage(
    {
      key: fullStored?.key || {
        remoteJid: jid,
        id: contextInfo?.stanzaId,
        participant: contextInfo?.participant
      },
      message: { [media.contentKey]: media.node }
    },
    "buffer",
    {},
    { logger: sock?.logger, reuploadRequest: sock?.updateMediaMessage }
  );
}

export default {
  name: ["readviewonce", "read", "readvo", "ver"],
  description: "Convierte imagen, video o audio de una sola vez en contenido normal",
  category: "utils",
  ownerOnly: false,

  async run({ sock, from, msg, reply }) {
    const jid = from || msg?.key?.remoteJid;
    const contextInfo =
      msg.message?.extendedTextMessage?.contextInfo ||
      msg.message?.imageMessage?.contextInfo ||
      msg.message?.videoMessage?.contextInfo ||
      msg.message?.buttonsResponseMessage?.contextInfo ||
      msg.message?.templateButtonReplyMessage?.contextInfo;

    const quotedMessage = contextInfo?.quotedMessage;
    if (!quotedMessage) {
      return reply?.({ text: "《✧》 Responde a una foto, video o audio de *ver una sola vez* con *.ver*." });
    }

    const fullStored = getCachedRawMessage(contextInfo?.stanzaId);
    const found = findViewOnceMedia(fullStored?.message) || findViewOnceMedia(quotedMessage);

    if (!found) {
      return reply?.({ text: "《✧》 No se pudo extraer el contenido multimedia de ese mensaje." });
    }

    const n = found.node;

    if (jid && sock?.sendMessage && msg?.key) {
      await sock.sendMessage(jid, { react: { text: "🕒", key: msg.key } }).catch(() => {});
    }

    try {
      const buffer = await downloadToBuffer(found, found.type, fullStored, jid, contextInfo, sock);

      if (found.type === "video") {
        await sock.sendMessage(jid, { video: buffer, caption: n.caption || "", mimetype: n.mimetype || "video/mp4" }, { quoted: msg });
      } else if (found.type === "image") {
        await sock.sendMessage(jid, { image: buffer, caption: n.caption || "" }, { quoted: msg });
      } else if (found.type === "audio") {
        await sock.sendMessage(jid, { audio: buffer, mimetype: n.mimetype || "audio/ogg; codecs=opus", ptt: Boolean(n.ptt) }, { quoted: msg });
      } else if (found.type === "document") {
        await sock.sendMessage(jid, { document: buffer, fileName: n.fileName || "file", mimetype: n.mimetype || "application/octet-stream" }, { quoted: msg });
      } else if (found.type === "sticker") {
        await sock.sendMessage(jid, { sticker: buffer }, { quoted: msg });
      }

      if (jid && sock?.sendMessage && msg?.key) {
        await sock.sendMessage(jid, { react: { text: "✔️", key: msg.key } }).catch(() => {});
      }
    } catch (e) {
      if (jid && sock?.sendMessage && msg?.key) {
        await sock.sendMessage(jid, { react: { text: "✖️", key: msg.key } }).catch(() => {});
      }
      await reply?.({ text: `❌ No se pudo descargar el archivo de una sola vez: ${e?.message || e}` });
    }
  }
};
