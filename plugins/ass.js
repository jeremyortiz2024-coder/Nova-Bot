import fs from "node:fs";
import path from "node:path";

const SOURCES_FILE = path.join(process.env.HOME || "", "Nova-Bot", "data", "nsfw_sources.json");

function pickSource(cmdName) {
  const envRaw = process.env.NOVA_NSFW_SOURCES_JSON;
  let parsed = null;
  if (envRaw) {
    try { parsed = JSON.parse(envRaw); } catch {}
  }
  if (!parsed && fs.existsSync(SOURCES_FILE)) {
    try { parsed = JSON.parse(fs.readFileSync(SOURCES_FILE, "utf8")); } catch {}
  }
  const list = Array.isArray(parsed?.[cmdName]) ? parsed[cmdName].filter(Boolean) : [];
  if (!list.length) return "";
  return list[Math.floor(Math.random() * list.length)];
}

export default {
  name: "ass",
  category: "nsfw",
  async run(ctx = {}) {
    const jid = ctx.jid || ctx.from || ctx.chat;
    const reply = typeof ctx.reply === "function"
      ? (t) => ctx.reply(t)
      : (t) => ctx.sock && jid && ctx.sock.sendMessage(jid, { text: String(t) });
    if (!ctx.sock || !jid) return;

    const source = pickSource("ass");
    if (!source) {
      return await reply("Sin fuente configurada para ass. Agrega URLs en ~/Nova-Bot/data/nsfw_sources.json.");
    }

    try {
      const res = await fetch(source, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return await reply(`Fuente sin respuesta (${res.status}) en ass.`);

      const ct = (res.headers.get("content-type") || "").toLowerCase();
      let mediaUrl = "";
      let mime = ct.split(";")[0].trim();

      if (ct.startsWith("image/") || ct.startsWith("video/")) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (ct.startsWith("video/")) {
          return await ctx.sock.sendMessage(jid, { video: buf, mimetype: mime || "video/mp4", caption: "ass" });
        }
        return await ctx.sock.sendMessage(jid, { image: buf, mimetype: mime || "image/jpeg", caption: "ass" });
      }

      const data = await res.json().catch(() => ({}));
      mediaUrl = data?.url || data?.image || data?.video || data?.result || "";
      if (!mediaUrl) return await reply("La fuente no devolvió URL de imagen o video.");

      const mediaRes = await fetch(mediaUrl, { signal: AbortSignal.timeout(20000) });
      if (!mediaRes.ok) return await reply("No se pudo descargar el archivo de media.");
      const mCt = (mediaRes.headers.get("content-type") || "").toLowerCase();
      const buf = Buffer.from(await mediaRes.arrayBuffer());

      if (mCt.startsWith("video/") || mediaUrl.toLowerCase().endsWith(".mp4")) {
        return await ctx.sock.sendMessage(jid, { video: buf, mimetype: "video/mp4", caption: "ass" });
      }
      return await ctx.sock.sendMessage(jid, {
        image: buf,
        mimetype: mCt.startsWith("image/") ? mCt : "image/jpeg",
        caption: "ass"
      });
    } catch (err) {
      return await reply(`Error en ass: ${err?.message || err}`);
    }
  }
};
