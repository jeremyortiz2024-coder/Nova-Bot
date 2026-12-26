import axios from "axios";
import { generateWAMessageFromContent, generateWAMessage, delay } from "@whiskeysockets/baileys";

async function sendAlbumMessage(sock, jid, medias, options = {}) {
  if (medias.length < 2) throw new RangeError("Se necesitan al menos 2 imágenes para un álbum");

  const caption = options.caption || "";
  const quoted = options.quoted || null;

  const album = generateWAMessageFromContent(
    jid,
    { messageContextInfo: {}, albumMessage: { expectedImageCount: medias.length } },
    quoted ? { quoted } : {}
  );

  await sock.relayMessage(album.key.remoteJid, album.message, { messageId: album.key.id });

  for (let i = 0; i < medias.length; i++) {
    const { type, data } = medias[i];
    const img = await generateWAMessage(
      album.key.remoteJid,
      { [type]: data, ...(i === 0 ? { caption } : {}) },
      { upload: sock.waUploadToServer }
    );

    img.message.messageContextInfo = {
      messageAssociation: { associationType: 1, parentMessageKey: album.key }
    };

    await sock.relayMessage(img.key.remoteJid, img.message, { messageId: img.key.id });
    await delay(500);
  }

  return album;
}

function construirCandidatosUrl(rawUrl) {
  const clean = rawUrl.replace(/\\\//g, "/").split("?")[0];
  const m = clean.match(/^(https:\/\/i\.pinimg\.com)\/(?:originals|\d+x)\/([0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{32})\.(jpg|jpeg|png|webp)$/i);
  if (!m) return [clean];

  const base = m[1];
  const pathRest = m[2];
  const ext = m[3].toLowerCase();
  const exts = Array.from(new Set([ext, "jpg", "jpeg", "png", "webp"]));
  const candidates = [];

  for (const e of exts) {
    candidates.push(`${base}/originals/${pathRest}.${e}`);
    candidates.push(`${base}/736x/${pathRest}.${e}`);
  }
  return Array.from(new Set(candidates));
}

async function buscarCandidatosPinterest(query) {
  const headers = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "es-419,es;q=0.9,en;q=0.8",
    "Referer": "https://www.pinterest.com/"
  };

  const url = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(query)}&rs=typed`;
  const res = await axios.get(url, { headers, timeout: 15000 });
  const html = typeof res.data === "string" ? res.data : JSON.stringify(res.data);

  const matches = html.match(/https:\/\/i\.pinimg\.com\/(?:originals|\d+x)\/[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{32}\.(?:jpg|jpeg|png|webp)/gi) || [];

  const vistos = new Set();
  const grupos = [];

  for (const raw of matches) {
    const m = raw.replace(/\\\//g, "/").match(/\/([0-9a-f]{32})\./i);
    if (!m) continue;
    const id = m[1].toLowerCase();
    if (vistos.has(id)) continue;
    vistos.add(id);
    grupos.push(construirCandidatosUrl(raw));
  }

  return grupos;
}

async function descargarBufferValido(candidatos) {
  const imgHeaders = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36",
    "Referer": "https://www.pinterest.com/",
    "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8"
  };

  for (const u of candidatos) {
    try {
      const r = await axios.get(u, {
        headers: imgHeaders,
        responseType: "arraybuffer",
        timeout: 12000
      });
      const buf = Buffer.from(r.data);
      const ctype = (r.headers["content-type"] || "").toLowerCase();
      if (ctype.startsWith("image/") && buf.length > 4000) {
        return buf;
      }
    } catch (_) {
      // Intenta el siguiente candidato
    }
  }
  return null;
}

export default {
  name: ["pinterest", "pin"],
  description: "Busca imágenes en Pinterest",
  category: "dl",
  ownerOnly: false,

  async run({ sock, from, msg, text, usedPrefix, react, reply }) {
    try {
      await react("⏳");

      if (!text || !text.trim()) {
        return await reply({
          text:
            `✨ ═══ 🫧 *PINTEREST* 🫧 ═══ ✨\n\n` +
            `❌ Debes escribir qué buscar.\n\n` +
            `💡 *Uso:*\n` +
            `  ✦ ${usedPrefix}pinterest goku\n` +
            `  ✦ ${usedPrefix}pin anime wallpaper\n\n` +
            `⚔️ _Nova MD | Laboratorio de Ideas_`
        });
      }

      const query = text.trim();

      await reply({
        text:
          `✨ ═══ 🫧 *PINTEREST* 🫧 ═══ ✨\n\n` +
          `🔍 _Buscando imágenes de_ *${query}*...\n` +
          `⏳ _Espera un momento..._`
      });

      const grupos = await buscarCandidatosPinterest(query);
      const validBuffers = [];

      for (const candidatos of grupos) {
        if (validBuffers.length >= 10) break;
        const buf = await descargarBufferValido(candidatos);
        if (buf) {
          validBuffers.push({
            type: "image",
            data: buf
          });
        }
      }

      if (validBuffers.length < 2) {
        return await reply({
          text:
            `✨ ═══ 🫧 *PINTEREST* 🫧 ═══ ✨\n\n` +
            `❌ No se encontraron suficientes imágenes válidas para *${query}*.\n\n` +
            `⚔️ _Nova MD | Laboratorio de Ideas_`
        });
      }

      const total = validBuffers.length;
      const caption =
        `✨ ═══ 🫧 *PINTEREST* 🫧 ═══ ✨\n\n` +
        `🔎 *Búsqueda:* ${query}\n` +
        `🖼️ *Imágenes:* ${total}\n\n` +
        `⚔️ _Nova MD | Laboratorio de Ideas_`;

      await sendAlbumMessage(sock, from, validBuffers, { caption, quoted: msg });
      await react("✅");
    } catch (error) {
      await react("❌");
      await reply({
        text:
          `✨ ═══ 🫧 *PINTEREST* 🫧 ═══ ✨\n\n` +
          `❌ *Error:* ${error.message}\n\n` +
          `⚔️ _Nova MD | Laboratorio de Ideas_`
      });
      console.error("Error en pinterest:", error);
    }
  }
};
