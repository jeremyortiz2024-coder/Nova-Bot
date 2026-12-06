const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();

const INSTRUCCION_GEMINI =
  'Responde de forma clara, natural, directa y normal en español, adaptándote a lo que el usuario diga o pregunte. Si solo saluda o conversa de forma casual, responde con naturalidad y brevedad. Si pide una explicación o consulta un tema, responde con claridad y utilidad. Sin bromas de anime ni referencias a Jujutsu Kaisen. Solo menciona que tus creadores son Jeremy (+584162725862) y Azrael (+584147054112) si te preguntan directamente quiénes te crearon.';

const INSTRUCCION_INVESTIGACION =
  'Actúa como un investigador claro, ordenado y preciso en español. Explica el tema a fondo pero de forma comprensible, incluyendo su sentido real y su alcance legal o normativo cuando aplique, y cierra siempre con un ejemplo práctico al final. Sin bromas de anime ni referencias a Jujutsu Kaisen.';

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

async function llamarModelo(modelo, texto, modoInvestigacion = false) {
  const sysPrompt = modoInvestigacion ? INSTRUCCION_INVESTIGACION : INSTRUCCION_GEMINI;
  const contenido = modoInvestigacion
    ? `Investiga este tema con claridad, incluyendo su sentido real y alcance legal o normativo si aplica, y cierra con un ejemplo práctico: ${texto}`
    : texto;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  const res = await fetchConTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sysPrompt }] },
        contents: [{ parts: [{ text: contenido }] }],
        generationConfig: {
          maxOutputTokens: modoInvestigacion ? 900 : 500,
          temperature: modoInvestigacion ? 0.55 : 0.7
        }
      })
    },
    7500
  );

  if (!res.ok) {
    const err = new Error(`HTTP_${res.status}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json().catch(() => null);
  const respuesta = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!respuesta || !respuesta.trim()) {
    throw new Error('EMPTY_RESPONSE');
  }
  return respuesta.trim();
}

async function consultarGemini(texto, modoInvestigacion = false) {
  if (!GEMINI_API_KEY) {
    return '⚠️ Falta configurar GEMINI_API_KEY en el entorno.';
  }

  const candidatos = await obtenerCandidatos();
  let ultimoStatus = null;
  let huboTimeout = false;

  for (const modelo of candidatos) {
    try {
      const textoRespuesta = await llamarModelo(modelo, texto, modoInvestigacion);
      modeloGanador = modelo;
      return textoRespuesta;
    } catch (e) {
      if (e?.name === 'AbortError') {
        huboTimeout = true;
      } else if (typeof e?.status === 'number') {
        ultimoStatus = e.status;
      }
    }
  }

  if (ultimoStatus === 503 || ultimoStatus === 429) {
    return `⏳ Los servidores están ocupados en este momento (${ultimoStatus}). Intenta de nuevo en unos segundos.`;
  }
  if (huboTimeout) {
    return '⏱️ La consulta tardó demasiado en responder. Intenta de nuevo en un momento.';
  }
  if (ultimoStatus) {
    return `Error de API (${ultimoStatus}). Revisa tu clave o intenta de nuevo.`;
  }
  return 'No pude obtener respuesta en este momento. Intenta de nuevo.';
}

export default {
  name: ['gemini', 'geminis', 'géminis', 'investigar'],
  category: 'ia',
  desc: 'Consulta con Gemini de forma natural o investiga temas con enfoque real/legal y ejemplo',
  async run(ctx) {
    const rawText = (ctx.text || '').trim();
    const fallbackBody =
      ctx.msg?.message?.conversation ||
      ctx.msg?.message?.extendedTextMessage?.text ||
      '';
    const matchCmd = fallbackBody.match(/^[.!/#]?(gemini|geminis|géminis|investigar)\b/i);
    const cmdUsado = (matchCmd?.[1] || '').toLowerCase();
    const texto =
      rawText ||
      fallbackBody.replace(/^[.!/#]?(gemini|geminis|géminis|investigar)\b\s*/i, '').trim();

    if (!texto) {
      return ctx.reply(
        'Escribe tu consulta para Gemini. Ejemplo: *.geminis hola qué tal* o *.investigar flagrancia*'
      );
    }

    const esInv = cmdUsado === 'investigar';
    const respuesta = await consultarGemini(texto, esInv);
    return ctx.reply(respuesta);
  }
};
