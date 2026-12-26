import { Readable } from "node:stream";

const UA =
  "Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const MAX_MB = 100;

async function fetchJson(url, timeoutMs = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": UA, Accept: "application/json" }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "Desconocido";
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes / 1024).toFixed(0)} KB`;
}

export default {
  name: "apk",
  alias: ["aptoide", "apkdl"],
  category: "dl",
  desc: "Busca y descarga aplicaciones APK desde Aptoide.",
  run: async ({ msg, sock, args, from, reply, react }) => {
    const query = (args || []).join(" ").trim();
    if (!query) {
      return await reply({
        text: "《✧》 Ingresa el nombre de la aplicación.\nEjemplo: *.apk whatsapp*"
      });
    }

    try {
      if (typeof react === "function") await react("⏳");

      const searchUrl = `https://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(
        query
      )}&limit=5`;
      const json = await fetchJson(searchUrl);
      const apps = json?.datalist?.list || [];

      if (!apps.length) {
        if (typeof react === "function") await react("❌");
        return await reply({
          text: `《✧》 No se encontraron aplicaciones para *${query}*.`
        });
      }

      const app = apps[0];
      const nombre = app?.name || query;
      const paquete = app?.package || "app.unknown";
      const version = app?.file?.vername || "N/A";
      const updated = app?.updated || "N/A";
      const sizeBytes = Number(app?.size || 0);
      const dlUrl = app?.file?.path || app?.file?.path_alt;

      if (!dlUrl) {
        if (typeof react === "function") await react("❌");
        return await reply({
          text: "《✧》 No se encontró enlace de descarga directa para esa app."
        });
      }

      const mb = sizeBytes / (1024 * 1024);
      const caption =
        `📦 *Aptoide APK*\n\n` +
        `• *Nombre:* ${nombre}\n` +
        `• *Paquete:* ${paquete}\n` +
        `• *Versión:* ${version}\n` +
        `• *Tamaño:* ${formatBytes(sizeBytes)}\n` +
        `• *Actualizado:* ${updated}\n\n` +
        `⚔️ _Nova MD | Laboratorio de Ideas_`;

      if (sizeBytes > 0 && mb > MAX_MB) {
        if (typeof react === "function") await react("✅");
        return await reply({
          text:
            `📦 *${nombre}* pesa *${mb.toFixed(1)} MB*, supera el límite de envío directo (${MAX_MB} MB).\n\n` +
            `🔗 *Enlace directo:*\n${dlUrl}`
        });
      }

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 30000);
      let res;
      try {
        res = await fetch(dlUrl, {
          signal: ctrl.signal,
          headers: { "User-Agent": UA }
        });
      } finally {
        clearTimeout(timer);
      }

      if (!res.ok || !res.body) {
        throw new Error(`No se pudo descargar el APK (HTTP ${res.status})`);
      }

      const safeName = `${nombre.replace(/[\\/:*?"<>|]/g, "").trim() || "app"}_${version}.apk`;
      const stream = Readable.fromWeb(res.body);

      await sock.sendMessage(
        from,
        {
          document: { stream },
          mimetype: "application/vnd.android.package-archive",
          fileName: safeName,
          caption
        },
        { quoted: msg }
      );

      if (typeof react === "function") await react("✅");
    } catch (e) {
      if (typeof react === "function") await react("❌");
      await reply({
        text: `❌ Error en *.apk*: ${e.message}`
      });
    }
  }
};
