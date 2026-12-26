function extractUrls(obj) {
  const urls = [];
  const walk = (val) => {
    if (!val) return;
    if (typeof val === "string" && /^https?:\/\//i.test(val.trim())) {
      urls.push(val.trim());
    } else if (Array.isArray(val)) {
      val.forEach(walk);
    } else if (typeof val === "object") {
      Object.values(val).forEach(walk);
    }
  };
  walk(obj);
  return [...new Set(urls)];
}

export default {
  name: ["ppcp", "ppcouple"],
  description: "Generar imágenes para amistades o parejas.",
  category: "dl",
  ownerOnly: false,

  async run({ sock, from, msg, command, usedPrefix, react, reply }) {
    try {
      if (typeof react === "function") await react("🕒");

      const res = await fetch("https://raw.githubusercontent.com/ShirokamiRyzen/WAbot-DB/main/fitur_db/ppcp.json");
      if (!res.ok) {
        throw new Error(`No se pudo obtener la lista de parejas (HTTP ${res.status})`);
      }

      const data = await res.json();
      const lista = Array.isArray(data) ? data : Object.values(data || {});
      const pares = lista
        .map(extractUrls)
        .filter((u) => u.length >= 2);

      if (!pares.length) {
        throw new Error("No se encontraron pares de imágenes en la fuente.");
      }

      const [url1, url2] = pares[Math.floor(Math.random() * pares.length)];

      const r1 = await fetch(url1);
      if (!r1.ok) throw new Error(`Error descargando imagen 1 (HTTP ${r1.status})`);
      const img1 = Buffer.from(await r1.arrayBuffer());

      await sock.sendMessage(
        from,
        { image: img1, caption: "*Masculino* ♂️" },
        { quoted: msg }
      );

      const r2 = await fetch(url2);
      if (!r2.ok) throw new Error(`Error descargando imagen 2 (HTTP ${r2.status})`);
      const img2 = Buffer.from(await r2.arrayBuffer());

      await sock.sendMessage(
        from,
        { image: img2, caption: "*Femenina* ♀️" },
        { quoted: msg }
      );

      if (typeof react === "function") await react("✅");
    } catch (e) {
      if (typeof react === "function") await react("❌");
      await reply({
        text: `> Ocurrió un error inesperado al ejecutar el comando *${usedPrefix + (command || "ppcp")}*.\n> [Error: *${e.message}*]`
      });
    }
  }
};
