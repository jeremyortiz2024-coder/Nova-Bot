const MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

export default {
  name: ['analogia', 'comparar'],
  category: 'ai',
  desc: 'Explica un concepto con analogías cotidianas claras',
  async run(m, ctx = {}, extraText = '') {
    const rawFromCtx = Array.isArray(ctx?.args)
      ? ctx.args.join(' ')
      : (ctx?.text || ctx?.body || ctx?.query || ctx?.arg || '');
    const rawFromMsg = (m?.text || m?.body || m?.msg?.conversation || m?.msg?.extendedTextMessage?.text || '')
      .replace(/^[./!#]?analogia\b|[./!#]?comparar\b/i, '');
    const concept = String(extraText || rawFromCtx || rawFromMsg || '').trim();

    const reply = typeof ctx?.reply === 'function'
      ? ctx.reply
      : (msg) => m.reply(msg);

    if (!concept) return reply('Usa: *.analogia <concepto>* (ej: *.analogia cadena de custodia*)');

    const apiKey = process.env.GEMINI_API_KEY || global.geminiKey || '';
    if (!apiKey) return reply('Falta configurar GEMINI_API_KEY en el entorno de Nova-Bot.');

    await m?.react?.('🪞').catch(() => {});

    const prompt = [
      `Explica "${concept}" usando 2 o 3 analogías de la vida cotidiana, sin tecnicismos innecesarios.`,
      'Al final añade 1 línea indicando dónde falla la analogía (el límite de la comparación).',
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
        if (out) return reply(`🪞 *Analogía: ${concept}*\n\n${out}`);
      } catch (e) {
        lastErr = e?.message || String(e);
      }
    }
    return reply(`Error al generar la analogía: ${lastErr || 'sin respuesta de Gemini'}`);
  }
};
