export default {
  name: "adminlog",
  category: "admin",
  async run(ctx = {}) {
    const jid = ctx.jid || ctx.from || ctx.chat;
    const reply = typeof ctx.reply === "function"
      ? (t) => ctx.reply(t)
      : (t) => ctx.sock && jid && ctx.sock.sendMessage(jid, { text: String(t) });
    if (!ctx.sock || !jid) return;

    const isGroup = Boolean(ctx.isGroup ?? (typeof jid === "string" && jid.endsWith("@g.us")));
    if (!isGroup) return await reply("Este comando solo funciona en grupos.");

    try {
      const meta = await ctx.sock.groupMetadata(jid);
      const admins = (meta?.participants || []).filter((p) => p.admin === "admin" || p.admin === "superadmin");
      if (!admins.length) return await reply("No se encontraron administradores en este grupo.");

      const lines = admins.map((p, i) => `${i + 1}. @${String(p.id || "").split("@")[0]}${p.admin === "superadmin" ? " (creador)" : ""}`);
      await ctx.sock.sendMessage(jid, {
        text: `Registro de administradores (${admins.length}):\n${lines.join("\n")}`,
        mentions: admins.map((p) => p.id)
      });
    } catch (err) {
      await reply(`No se pudo consultar el registro de admins: ${err?.message || err}`);
    }
  }
};
