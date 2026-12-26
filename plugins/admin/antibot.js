export default {
  name: "antibot",
  aliases: ["nobots"],
  category: "admin",
  async run(ctx = {}) {
    const jid = ctx.jid || ctx.from || ctx.chat;
    const reply = typeof ctx.reply === "function"
      ? (t) => ctx.reply(t)
      : (t) => ctx.sock && jid && ctx.sock.sendMessage(jid, { text: String(t) });
    if (!ctx.sock || !jid) return;

    const isGroup = Boolean(ctx.isGroup ?? (typeof jid === "string" && jid.endsWith("@g.us")));
    if (!isGroup) return await reply("Este comando solo funciona en grupos.");

    const arg = String((Array.isArray(ctx.args) && ctx.args[0]) || ctx.text || "").trim().toLowerCase();
    if (arg !== "on" && arg !== "off") {
      return await reply("Uso: .antibot on | off");
    }

    try {
      const meta = await ctx.sock.groupMetadata(jid);
      const participants = meta?.participants || [];
      if (arg === "off") return await reply("Antibot desactivado en este grupo.");

      const bots = participants.filter((p) => {
        const id = String(p.id || "");
        return id.endsWith("@bot") || p.isBot === true;
      });
      if (!bots.length) return await reply("Antibot activo: no se detectaron bots en este grupo.");

      await ctx.sock.groupParticipantsUpdate(jid, bots.map((b) => b.id), "remove");
      await reply(`Antibot: ${bots.length} bot(s) removidos.`);
    } catch (err) {
      await reply(`Error en antibot: ${err?.message || err}`);
    }
  }
};
