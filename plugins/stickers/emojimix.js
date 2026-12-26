function splitEmojis(input = "") {
  const c = String(input).replace(/[\uFE0F\u200D]/g, "").trim();
  if (!c) return [];
  const p = c.split(/[\s+/|,_-]+/).filter(Boolean);
  if (p.length >= 2) return [p[0], p[1]];
  const g = typeof Intl !== "undefined" && Intl.Segmenter
    ? [...new Intl.Segmenter("es", { granularity: "grapheme" }).segment(c)].map((x) => x.segment.trim()).filter(Boolean)
    : [...c].filter((x) => x.trim());
  return g.slice(0, 2);
}

function cp(e = "", fe0f = false) {
  return [...String(e)]
    .map((x) => x.codePointAt(0))
    .filter((n) => n && n !== 0x200d && (fe0f || n !== 0xfe0f))
    .map((n) => n.toString(16).toLowerCase())
    .join("-");
}

async function fetchEmojiMixBuffer(e1, e2) {
  const pairs = [
    [cp(e1, false), cp(e2, false)],
    [cp(e1, true), cp(e2, true)],
    [cp(e1, false), cp(e2, true)],
    [cp(e1, true), cp(e2, false)]
  ];
  const dates = [
    "20201001", "20210218", "20210521", "20210831",
    "20220203", "20220406", "20220506", "20220815", "20221101",
    "20230105", "20230301", "20230404", "20230821", "20231115",
    "20240205", "20240530", "20240815", "20241024", "20250114", "20250410"
  ];
  const urls = [];
  for (const [a, b] of pairs) {
    if (!a || !b) continue;
    for (const d of dates) {
      urls.push(
        `https://www.gstatic.com/android/keyboard/emojikitchen/${d}/u${a}/u${a}_u${b}.png`,
        `https://www.gstatic.com/android/keyboard/emojikitchen/${d}/u${b}/u${b}_u${a}.png`
      );
    }
    urls.push(
      `https://cdn.jsdelivr.net/gh/xsalazar/emoji-kitchen-backend@main/app/src/main/assets/u${a}/u${a}_u${b}.png`,
      `https://cdn.jsdelivr.net/gh/xsalazar/emoji-kitchen-backend@main/app/src/main/assets/u${b}/u${b}_u${a}.png`,
      `https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@main/third_party/emoji-kitchen/u${a}/u${a}_u${b}.png`,
      `https://cdn.jsdelivr.net/gh/googlefonts/noto-emoji@main/third_party/emoji-kitchen/u${b}/u${b}_u${a}.png`
    );
  }
  for (const url of [...new Set(urls)]) {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 3500);
    try {
      const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: ac.signal });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 500) return buf;
      }
    } catch {} finally { clearTimeout(t); }
  }
  return null;
}
export default {
  name: ["emojimix", "emix", "mixemoji"],
  description: "Combina dos emojis existentes en Emoji Kitchen.",
  category: "stickers",
  ownerOnly: false,
  async run({ sock, from, msg, args = [], text = "", command, usedPrefix, react, reply }) {
    try {
      const raw = (typeof text === "string" && text.trim()) || (Array.isArray(args) && args.join(" ").trim()) || "";
      const [e1, e2] = splitEmojis(raw);
      if (!e1 || !e2) {
        if (typeof react === "function") await react("⚠️");
        return await reply({ text: `《✧》 Ingresa dos emojis para combinar.\nEjemplo: *${usedPrefix + (command || "emojimix")} 😂+🔥*` });
      }
      if (typeof react === "function") await react("🕒");
      const imgBuffer = await fetchEmojiMixBuffer(e1, e2);
      if (!imgBuffer) {
        if (typeof react === "function") await react("❌");
        return await reply({ text: `《✧》 No existe una combinación lista para *${e1}* + *${e2}*. Prueba con otra pareja.` });
      }
      await sock.sendMessage(from, { image: imgBuffer, caption: `✨ *${e1}* + *${e2}*` }, { quoted: msg });
      if (typeof react === "function") await react("✅");
    } catch (e) {
      if (typeof react === "function") await react("❌");
      await reply({ text: `> Error en *${usedPrefix + (command || "emojimix")}*: *${e.message}*` });
    }
  }
};
