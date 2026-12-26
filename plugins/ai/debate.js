const MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

export default {
  name: ['debate', 'posturas'],
  category: 'ai',
  desc: 'Presenta argumentos a favor, en contra y puntos ciegos de un tema',
  async run(m, ctx = {}, extraText = '') {
    const rawFromCtx = Array.isArray(ctx?.args)
      ? ctx.args.join(' ')
      : (ctx?.text || ctx?.body || ctx?.query || ctx?.arg || '');
    const rawFromMsg = (m?.text || m?.body || m?.msg?.conversation || m?.msg?.extendedTextMessage?.text || '')
      .replace(/^[./!#]?debate\b|[./!#]?posturas\b/i, '');
    const topic = String(extraText || rawFromCtx || rawFromMsg || '').trim();

    const reply = typeof ctx?.reply === 'function'
      ? ctx.reply
      : (msg) => m.reply(msg);

    if (!topic) return reply('Usa: *.debate <tema>* (ej: *.debate clases virtuales vs presenciales*)');

    const apiKey = process.env.GEMINI_API_KEY || global.geminiKey || '';
    if (!apiKey) return reply('Falta configurar GEMINI_API_KEY en el entorno de Nova-Bot.');

    await m?.react?.('⚖️').catch(() => {});

    const prompt = [
      `Analiza el tema "${topic}" desde múltiples ángulos para un debate equilibrado.`,
      'Incluye: A favor (2-3 puntos), En contra (2-3 puntos), Puntos ciegos o matices y Cierre neutral.',
      'Responde en español claro, directo y sin relleno.'
    ].join('\n');

    let lastErr = '';
    for (const model of MODELS) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await resp.json();
        if (!resp.ok) {
          lastErr = data?.error?.message || `HTTP ${resp.status}`;
          continue;
        }
        const out = (data?.candidates?.[0]?.content?.parts || [])
          .map((p) => p?.text || '')
          .join('')
          .trim();
        if (out) return reply(`⚖️ *Debate: ${topic}*\n\n${out}`);
      } catch (e) {
        lastErr = e?.message || String(e);
      }
    }
    return reply(`Error al generar el debate: ${lastErr || 'sin respuesta de Gemini'}`);
  }
};
