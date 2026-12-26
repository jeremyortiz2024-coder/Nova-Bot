const MODELS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview'];

export default {
  name: ['caso', 'escenario'],
  category: 'ai',
  desc: 'Genera un caso práctico con dilema y puntos clave',
  async run(m, ctx = {}, extraText = '') {
    const rawFromCtx = Array.isArray(ctx?.args)
      ? ctx.args.join(' ')
      : (ctx?.text || ctx?.body || ctx?.query || ctx?.arg || '');
    const rawFromMsg = (m?.text || m?.body || m?.msg?.conversation || m?.msg?.extendedTextMessage?.text || '')
      .replace(/^[./!#]?caso\b|[./!#]?escenario\b/i, '');
    const topic = String(extraText || rawFromCtx || rawFromMsg || '').trim();

    const reply = typeof ctx?.reply === 'function'
      ? ctx.reply
      : (msg) => m.reply(msg);

    if (!topic) return reply('Usa: *.caso <tema>* (ej: *.caso control de multitudes*)');

    const apiKey = process.env.GEMINI_API_KEY || global.geminiKey || '';
    if (!apiKey) return reply('Falta configurar GEMINI_API_KEY en el entorno de Nova-Bot.');

    await m?.react?.('🧩').catch(() => {});

    const prompt = [`Crea un caso práctico realista y variado sobre: "${topic}".`, "Adapta el escenario al área del tema (judicial, comunitario, matemático, técnico, cotidiano o empresarial si aplica), evitando repetir siempre empresas.", "Incluye: Contexto, Variables clave, El dilema central y 2 preguntas para resolverlo.", "Responde en español claro y directo, sin relleno."].join("\n");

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
        if (out) return reply(`🧩 *Caso: ${topic}*\n\n${out}`);
      } catch (e) {
        lastErr = e?.message || String(e);
      }
    }
    return reply(`Error al generar el caso: ${lastErr || 'sin respuesta de Gemini'}`);
  }
};
