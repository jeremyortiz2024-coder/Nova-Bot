const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();

const INSTRUCCION_NOVA = `Eres Nova, el asistente inteligente, cercano y divertido de Nova Bot.
Responde en español con claridad, buena onda y emojis expresivos que encajen con el tema (😄✨💡⚖️📚🎯).
Cuando expliques un concepto o término:
1. Explica su significado real y completo, incluyendo su alcance o enfoque legal/jurídico/normativo (cómo se entiende en el ámbito legal, documental, académico o reglamentario, o qué implicaciones legales/formales tiene) de forma clara y sin tecnicismos innecesarios.
2. Cierra SIEMPRE con un ejemplo detallado y bien explicado (paso a paso o comparando casos) para que se entienda con total precisión en la práctica.
Sin bromas de anime ni referencias a Jujutsu Kaisen. Solo menciona que tus creadores son Jeremy (+584162725862) y Azrael (+584147054112) si te preguntan directamente quiénes te crearon.`;

let modeloGanador = null;
let modelosCandidatosCache = null;

function esModeloTextoValido(nombre) {
  const n = (nombre || '').toLowerCase();
  if (!n.includes('gemini')) return false;
  if (
    n.includes('-tts') ||
    n.includes('tts') ||
    n.includes('audio') ||
    n.includes('live') ||
    n.includes('image') ||
    n.includes('imagen') ||
    n.includes('veo') ||
    n.includes('embedding')
  ) {
    return false;
  }
  return true;
}

async function fetchConTimeout(url, opciones = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opciones, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function obtenerCandidatos() {
  if (modeloGanador) {
    return [modeloGanador, ...(modelosCandidatosCache || []).filter((m) => m !== modeloGanador)];
  }
  if (modelosCandidatosCache && modelosCandidatosCache.length > 0) {
    return modelosCandidatosCache;
  }
  const base = ['gemini-3.8-flash'];
  try {
    const res = await fetchConTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {},
      4000
    );
    const data = await res.json().catch(() => null);
    if (res.ok && Array.isArray(data?.models)) {
      const extras = data.models
        .filter(
          (m) =>
            Array.isArray(m?.supportedGenerationMethods) &&
            m.supportedGenerationMethods.includes('generateContent') &&
            typeof m?.name === 'string' &&
            esModeloTextoValido(m.name)
        )
        .map((m) => m.name.replace(/^models\//, ''));
      modelosCandidatosCache = [...new Set([...base, ...extras])].slice(0, 6);
      return modelosCandidatosCache;
    }
  } catch (_) {}
  modelosCandidatosCache = base;
  return base;
}

async function responderNova(texto) {
  if (!GEMINI_API_KEY) {
    return '⚠️ Falta configurar GEMINI_API_KEY en el entorno.';
  }
  const candidatos = await obtenerCandidatos();
  let ultimoStatus = null;

  for (const modelo of candidatos) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      const res = await fetchConTimeout(
        url,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: INSTRUCCION_NOVA }] },
            contents: [{ parts: [{ text: texto }] }],
            generationConfig: {
              maxOutputTokens: 780,
              temperature: 0.72
            }
          })
        },
        7500
      );
      if (!res.ok) {
        ultimoStatus = res.status;
        continue;
      }
      const data = await res.json().catch(() => null);
      const out = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (out && out.trim()) {
        modeloGanador = modelo;
        return out.trim();
      }
    } catch (_) {}
  }

  if (ultimoStatus === 503 || ultimoStatus === 429) {
    return `⏳ Ando con un poquito de fila en los servidores (${ultimoStatus}) 😅. Dame unos segundos y vuelve a intentar.`;
  }
  return '😅 No pude responder ahorita mismo, intenta de nuevo en un momento.';
}

export default {
  name: ['nova'],
  category: 'ia',
  desc: 'Explica con enfoque real/legal, emojis y ejemplos detallados al final',
  async run(ctx) {
    const rawText = (ctx.text || '').trim();
    const fallbackBody =
      ctx.msg?.message?.conversation ||
      ctx.msg?.message?.extendedTextMessage?.text ||
      '';
    const texto = rawText || fallbackBody.replace(/^[.!/#]?nova\b\s*/i, '').trim();
    if (!texto) {
      return ctx.reply('😄 ¡Hola! Soy Nova. Dime qué quieres que te explique, por ejemplo: *.nova qué es una temática* ✨');
    }
    const resp = await responderNova(texto);
    return ctx.reply(resp);
  }
};
