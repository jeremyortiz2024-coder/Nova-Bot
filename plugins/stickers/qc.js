import { execFile } from "node:child_process";
import { promisify } from "node:util";
import fs from "node:fs/promises";
import path from "node:path";

const execFileAsync = promisify(execFile);

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapLines(text = "", maxChars = 22) {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";

  for (const w of words) {
    if (w.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      for (let i = 0; i < w.length; i += maxChars) {
        lines.push(w.slice(i, i + maxChars));
      }
      continue;
    }

    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 7);
}

async function generateLocalQuoteImage(authorName, quoteText) {
  const tmpDir = path.join(process.env.HOME || "/data/data/com.termux/files/home", ".tmp_qc");
  await fs.mkdir(tmpDir, { recursive: true });
  const stamp = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const svgPath = path.join(tmpDir, `qc_${stamp}.svg`);
  const pngPath = path.join(tmpDir, `qc_${stamp}.png`);

  const lines = wrapLines(quoteText, 22);
  const safeAuthor = escapeXml(authorName || "Usuario");
  const lineHeight = 38;
  const startY = 180;

  const tspans = lines
    .map((line, idx) => `<tspan x="52" dy="${idx === 0 ? 0 : lineHeight}">${escapeXml(line)}</tspan>`)
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect x="0" y="0" width="512" height="512" rx="44" fill="#0f172a"/>
  <rect x="20" y="20" width="472" height="472" rx="34" fill="#1e293b" stroke="#334155" stroke-width="3"/>
  <circle cx="72" cy="82" r="18" fill="#38bdf8"/>
  <text x="102" y="90" fill="#38bdf8" font-family="sans-serif" font-size="22" font-weight="bold">${safeAuthor}</text>
  <text x="52" y="${startY}" fill="#f8fafc" font-family="sans-serif" font-size="25" font-weight="600">${tspans}</text>
  <text x="454" y="458" text-anchor="end" fill="#94a3b8" font-family="sans-serif" font-size="19">Nova-Bot • QC</text>
</svg>`;

  await fs.writeFile(svgPath, svg, "utf8");

  try {
    await execFileAsync("magick", [svgPath, pngPath]);
  } catch {
    await execFileAsync("convert", [svgPath, pngPath]);
  }

  const buf = await fs.readFile(pngPath);
  await fs.unlink(svgPath).catch(() => {});
  await fs.unlink(pngPath).catch(() => {});
  return buf;
}

export default {
  name: ["qc"],
  description: "Crear una cita estilo quote con texto.",
  category: "stickers",
  ownerOnly: false,

  async run({ sock, from, msg, args = [], text = "", command, usedPrefix, react, reply }) {
    try {
      const quoted =
        msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage ||
        msg?.quoted ||
        null;

      const quotedText =
        quoted?.conversation ||
        quoted?.extendedTextMessage?.text ||
        quoted?.imageMessage?.caption ||
        quoted?.videoMessage?.caption ||
        (typeof quoted?.text === "string" ? quoted.text : "") ||
        "";

      const rawInput = (
        (typeof text === "string" && text.trim()) ||
        (Array.isArray(args) && args.join(" ").trim()) ||
        quotedText.trim()
      );

      if (!rawInput) {
        if (typeof react === "function") await react("⚠️");
        return await reply({
          text: `《✧》 Ingresa un texto para crear la cita.\nEjemplo: *${usedPrefix + (command || "qc")} Hola mundo*`
        });
      }

      if (rawInput.length > 90) {
        if (typeof react === "function") await react("❌");
        return await reply({
          text: "《✧》 El texto no puede tener más de 90 caracteres."
        });
      }

      if (typeof react === "function") await react("🕒");

      const quotedParticipant =
        msg?.message?.extendedTextMessage?.contextInfo?.participant ||
        quoted?.sender ||
        quoted?.participant ||
        "";

      const senderJid = msg?.key?.participant || msg?.key?.remoteJid || from;
      const targetJid = quotedParticipant || senderJid;
      const cleanNumber = String(targetJid || "").split("@")[0].split(":")[0] || "Usuario";
      const pushName =
        (quotedParticipant ? quoted?.pushName : msg?.pushName) ||
        cleanNumber;

      let buffer = null;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);

      try {
        const res = await fetch("https://bot.lyo.su/quote/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            type: "quote",
            format: "png",
            backgroundColor: "#000000",
            width: 512,
            height: 768,
            scale: 2,
            messages: [
              {
                entities: [],
                avatar: false,
                from: { id: 1, name: pushName, photo: {} },
                text: rawInput,
                replyMessage: {}
              }
            ]
          }),
          signal: controller.signal
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.result?.image) {
            buffer = Buffer.from(json.result.image, "base64");
          }
        }
      } catch {
        // Respaldo local con ImageMagick
      } finally {
        clearTimeout(timer);
      }

      if (!buffer) {
        buffer = await generateLocalQuoteImage(pushName, rawInput);
      }

      await sock.sendMessage(
        from,
        {
          image: buffer,
          caption: `*${pushName}*`
        },
        { quoted: msg }
      );

      if (typeof react === "function") await react("✅");
    } catch (e) {
      if (typeof react === "function") await react("❌");
      await reply({
        text: `> Ocurrió un error inesperado al ejecutar el comando *${usedPrefix + (command || "qc")}*.\n> [Error: *${e.message}*]`
      });
    }
  }
};
