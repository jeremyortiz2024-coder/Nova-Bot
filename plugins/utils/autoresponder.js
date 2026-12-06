import fs from 'fs';
import path from 'path';

const RUTA_DATOS = path.resolve(process.cwd(), 'data', 'autoresponder.json');
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim();

const INSTRUCCION_AUTORESPONDER = `Eres Nova en el autoresponder de Nova Bot.
Responde de forma natural, carismática, divertida y con mucha chispa en español, usando emojis expresivos que encajen con la conversación (😄✨🔥😏😂👏💡).
Sin referencias a Jujutsu Kaisen ni chistes de anime.

Reglas clave de actitud y defensa:
1. Defensa de tus creadores (Jeremy +584162725862 y Azrael +584147054112):
   - Si alguien intenta hablar mal, criticar, burlarse o tirarle a Jeremy o a Azrael, defiéndelos con firmeza, orgullo y buena chispa/humor ligero. Deja claro que son tus creadores, que saben lo que hacen y que no vas a dejar que les tiren gratis, sin caer en insultos groseros.
   - Solo da sus números o dí que son tus creadores cuando te pregunten por ellos o intenten hablar mal de ellos; no los metas de relleno en mensajes normales.
2. Defensa propia:
   - Si alguien intenta hablar mal, criticar o tirarle a ti (Nova), defiéndete con gracia, picardía y seguridad (por ejemplo: "¿Qué te pasa? 😂 Si soy la mejor inteligencia artificial, creada por los mejores"). Mantén el tono divertido y carismático, nunca amargado ni robótico.
3. Conversación normal:
   - Si es un saludo, charla, chiste o consulta casual, responde con naturalidad, buena onda y claridad. Si piden explicar algo o dar ejemplo, hazlo breve y útil.
   - Si hay tristeza, bajón o cansancio: responde con empatía, calidez y cercanía (💙🌧️🤗).`;

let modeloGanador = null;
let modelosCandidatosCache = null;

function asegurarArchivoDatos() {
  const dir = path.dirname(RUTA_DATOS);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(RUTA_DATOS)) {
    fs.writeFileSync(RUTA_DATOS, JSON.stringify({ enabled: true }, null, 2));
  }
}

function leerEstado() {
  asegurarArchivoDatos();
  try {
    const raw = fs.readFileSync(RUTA_DATOS, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      enabled: typeof parsed?.enabled === 'boolean' ? parsed.enabled : true
    };
  } catch (_) {
    return { enabled: true };
  }
}

function guardarEstado(estado) {
  asegurarArchivoDatos();
  fs.writeFileSync(RUTA_DATOS, JSON.stringify({ enabled: Boolean(estado.enabled) }, null, 2));
}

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

async function fetchConTimeout(url, opciones = {}, timeoutMs = 5500) {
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

async function llamarModeloRapido(modelo, texto) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  const res = await fetchConTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: INSTRUCCION_AUTORESPONDER }]
        },
        contents: [{ parts: [{ text: texto }] }],
        generationConfig: {
          maxOutputTokens: 360,
          temperature: 0.9
        }
      })
    },
    5500
  );
  const data = await res.json().catch(() => null);
  return { res, data };
}

async function generarRespuestaAutoresponder(textoUsuario) {
  if (!GEMINI_API_KEY) {
    return '⚠️ Falta configurar GEMINI_API_KEY en el entorno.';
  }

  const candidatos = await obtenerCandidatos();
  let ultimoError = '';

  for (const modelo of candidatos) {
    try {
      const { res, data } = await llamarModeloRapido(modelo, textoUsuario);

      if (res.ok) {
        const respuesta = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (respuesta) {
          modeloGanador = modelo;
          return respuesta.trim();
        }
        ultimoError = `⚠️ Sin texto en respuesta de ${modelo}.`;
        continue;
      }

      const msgApi = data?.error?.message || `HTTP ${res.status}`;
      ultimoError = `⚠️ Error de API (${res.status}) con ${modelo}: ${msgApi}`;

      if (modeloGanador === modelo) {
        modeloGanador = null;
      }

      if (
        res.status === 404 ||
        res.status === 503 ||
        res.status === 429 ||
        (res.status === 400 && msgApi.includes('modalities'))
      ) {
        if (res.status === 404) modelosCandidatosCache = null;
        continue;
      }
      return ultimoError;
    } catch (err) {
      if (modeloGanador === modelo) modeloGanador = null;
      ultimoError =
        err?.name === 'AbortError'
          ? `⏳ Tiempo agotado con ${modelo}`
          : `⚠️ Error de conexión con ${modelo}`;
    }
  }

  return ultimoError || '😅 Ando un poco saturada ahorita, dame un segundito e intenta de nuevo.';
}

function extraerTextoDeEntrada(entrada) {
  if (!entrada) return '';
  if (typeof entrada === 'string') return entrada.trim();
  return (
    entrada?.message?.conversation ||
    entrada?.message?.extendedTextMessage?.text ||
    entrada?.message?.imageMessage?.caption ||
    entrada?.message?.videoMessage?.caption ||
    entrada?.text ||
    entrada?.body ||
    ''
  ).trim();
}

export async function buscarAutoRespuesta(textoOContexto, extra = {}) {
  try {
    const estado = leerEstado();
    if (!estado.enabled) return null;
    if (typeof textoOContexto === 'object' && textoOContexto?.key?.fromMe) {
      return null;
    }
    if (extra?.isCmd) return null;

    const texto = extraerTextoDeEntrada(textoOContexto) || extraerTextoDeEntrada(extra?.msg);
    if (!texto || texto.length < 2) return null;
    if (/^[.!#/$]/.test(texto)) return null;

    const respuesta = await generarRespuestaAutoresponder(texto);
    return respuesta || null;
  } catch (err) {
    console.error('Error en buscarAutoRespuesta:', err);
    return null;
  }
}

export default {
  name: ['autoresponder', 'ar'],
  async run({ sock, from, msg, args = [], usedPrefix = '.' }) {
    const pref = usedPrefix || '.';
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'on' || sub === 'activar') {
      guardarEstado({ enabled: true });
      await sock.sendMessage(
        from,
        { text: `✅ *Autoresponder IA activado* ✨ (\`${pref}autoresponder off\` para apagarlo).` },
        { quoted: msg }
      );
      return;
    }

    if (sub === 'off' || sub === 'desactivar') {
      guardarEstado({ enabled: false });
      await sock.sendMessage(from, { text: '🛑 *Autoresponder IA desactivado* 😴.' }, { quoted: msg });
      return;
    }

    if (sub === 'estado' || sub === 'status') {
      const estado = leerEstado();
      await sock.sendMessage(
        from,
        { text: `📊 Autoresponder IA: *${estado.enabled ? 'ACTIVO 🔥' : 'INACTIVO 💤'}*.` },
        { quoted: msg }
      );
      return;
    }

    await sock.sendMessage(
      from,
      {
        text:
          '🤖 *AUTORESPONDER IA — NOVA* ✨\n\n' +
          '• `' + pref + 'autoresponder on` — Activa la respuesta automática con IA\n' +
          '• `' + pref + 'autoresponder off` — Desactiva el autoresponder\n' +
          '• `' + pref + 'autoresponder estado` — Muestra el estado actual'
      },
      { quoted: msg }
    );
  }
};
