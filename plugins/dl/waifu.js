export default {
  name: ["waifu", "neko"],
  description: "Obtener una imagen de waifu o neko aleatoria.",
  category: "dl",
  ownerOnly: false,

  async run({ sock, from, msg, command, usedPrefix, react, reply }) {
    try {
      if (typeof react === "function") await react("🕒");

      const cmd = (command || "waifu").toLowerCase();
      const url = `https://nekos.best/api/v2/${cmd}`;

      const res = await fetch(url);
      if (!res.ok) {
        if (typeof react === "function") await react("❌");
        return await reply({
          text: `> Ocurrió un error inesperado al ejecutar el comando *${usedPrefix + cmd}*.\n> [Error: *HTTP ${res.status}*]`
        });
      }

      const json = await res.json();
      const imgUrl = json?.results?.[0]?.url;
      if (!imgUrl) {
        if (typeof react === "function") await react("❌");
        return await reply({
          text: `> No se encontraron resultados para *${usedPrefix + cmd}*.`
        });
      }

      const imgRes = await fetch(imgUrl);
      if (!imgRes.ok) {
        throw new Error(`No se pudo descargar la imagen (HTTP ${imgRes.status})`);
      }

      const img = Buffer.from(await imgRes.arrayBuffer());

      await sock.sendMessage(
        from,
        {
          image: img,
          caption: `¡Aquí tienes tu *${cmd.toUpperCase()}*!`
        },
        { quoted: msg }
      );

      if (typeof react === "function") await react("✅");
    } catch (e) {
      if (typeof react === "function") await react("❌");
      await reply({
        text: `> Ocurrió un error inesperado al ejecutar el comando *${usedPrefix + (command || "waifu")}*.\n> [Error: *${e.message}*]`
      });
    }
  }
};
