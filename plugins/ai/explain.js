import 'dotenv/config';
import '../../config.js';

function cleanKey() {
  return (process.env.GEMINI_API_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '');
}

async function askGemini(prompt) {
  const key = cleanKey();
  if (!key) return { ok: false, reason: 'Falta GEMINI_API_KEY en .env' };

  const models = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  let lastErr = 'sin respuesta';

  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (res.ok) {
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) return { ok: true, text };
      lastErr = `${model} respondió vacío`;
      continue;
    }

    const body = await res.text().catch(() => '');
    lastErr = `HTTP ${res.status} (${model}): ${body.slice(0, 120)}`;
    if (res.status === 401 || res.status === 403) break;
  }

  return { ok: false, reason: lastErr };
}

export default {
  name: ['explain', 'eli5'],
  category: 'ai',
  async run({ sock, from, msg, react, args }) {
    const reply = (txt) => sock.sendMessage(from, { text: txt }, { quoted: msg });
    const listArgs = Array.isArray(args) && args.length
      ? args
      : String(msg?.message?.conversation || msg?.message?.extendedTextMessage?.text || '')
          .trim()
          .split(/\s+/)
          .slice(1);

    if (!listArgs.length) {
      return reply('🧠 *Explain*\n\nUso: .explain <tema>\nEjemplo: .explain agujeros negros');
    }

    const topic = listArgs.join(' ');
    if (typeof react === 'function') await react('🧠');

    const prompt = `Eres un profesor amigable. Explica "${topic}" de forma clara y sencilla en español, en menos de 200 palabras.`;
    const result = await askGemini(prompt);

    if (!result.ok) {
      if (typeof react === 'function') await react('❌');
      return reply(`❌ No pude generar la explicación: ${result.reason}`);
    }

    return reply(`🧠 *Explain: ${topic}*\n\n${result.text}`);
  }
};
