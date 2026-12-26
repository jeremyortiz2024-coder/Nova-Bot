export default {
  name: "add",
  aliases: ["adduser"],
  category: "admin",
  async run(ctx = {}) {
    const jid = ctx.jid || ctx.from || ctx.chat;
    const reply = typeof ctx.reply === "function"
      ? (t) => ctx.reply(t)
      : (t) => ctx.sock && jid && ctx.sock.sendMessage(jid, { text: String(t) });
    if (!ctx.sock || !jid) return;

    const isGroup = Boolean(ctx.isGroup ?? (typeof jid === "string" && jid.endsWith("@g.us")));
    if (!isGroup) return await reply("Este comando solo se puede usar en grupos.");

    const rawArg = Array.isArray(ctx.args) && ctx.args.length ? ctx.args[0] : (ctx.text || "");
    const target = String(rawArg).replace(/[^0-9]/g, "");
    if (target.length < 7) return await reply("Uso: .add 584120000000");

    const targetJid = `${target}@s.whatsapp.net`;
    try {
      await ctx.sock.groupParticipantsUpdate(jid, [targetJid], "add");
      await reply(`+${target} agregado al grupo.`);
    } catch (err) {
      await reply(`No se pudo agregar: ${err?.message || err}`);
    }
  }
};
