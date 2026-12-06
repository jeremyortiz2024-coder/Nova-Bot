import fs from 'node:fs'
import path from 'node:path'
import config from '../../config.js'

const CREATORS = new Set(['584162725862', '584147054112'])
const GEMINI_API_KEY = (process.env.GEMINI_API_KEY || '').trim()
const STATE_PATH = path.resolve(process.cwd(), 'data', 'cristina_auto.json')

let modeloGanador = null
let modelosCandidatosCache = null
const ultimoDisparoChat = new Map()

function cargarEstadoAuto() {
  try {
    if (!fs.existsSync(STATE_PATH)) {
      fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true })
      const inicial = { chats: {}, creatorLids: [] }
      fs.writeFileSync(STATE_PATH, JSON.stringify(inicial, null, 2), "utf8")
      return inicial
    }
    const raw = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"))
    const chats = raw && typeof raw.chats === "object" && raw.chats !== null ? raw.chats : {}
    return {
      chats,
      creatorLids: Array.isArray(raw?.creatorLids) ? raw.creatorLids : []
    }
  } catch {
    return { chats: {}, creatorLids: [] }
  }
}

function guardarEstadoAuto(patch = {}) {
  const actual = cargarEstadoAuto()
  const chatsActuales = { ...(actual.chats || {}) }
  if (patch.chatId) {
  const clave = normalizarChatId(patch.chatId)
  chatsActuales[clave] = Boolean(patch.enabled)
  chatsActuales[clave.split(":")[0]] = Boolean(patch.enabled)
}
  const siguiente = {
    chats: chatsActuales,
    creatorLids: Array.isArray(patch.creatorLids) ? patch.creatorLids : actual.creatorLids
  }
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true })
  fs.writeFileSync(STATE_PATH, JSON.stringify(siguiente, null, 2), "utf8")
  return siguiente
}

function normalizarChatId(id = "") {
  return String(id || "").trim()
}

function estaAutoActivoEnChat(estado, chatId) {
  const clave = normalizarChatId(chatId)
  if (!clave || !estado?.chats) return false
  if (estado.chats[clave] === true) return true
  const base = clave.split(":")[0]
  return estado.chats[base] === true
}

function limpiarNumero(jid = '') {
  return String(jid).split('@')[0].split(':')[0].replace(/\D/g, '')
}

function limpiarJidBase(jid = '') {
  const s = String(jid || '').trim()
  if (!s) return ''
  const [userPart, serverPart] = s.split('@')
  const cleanUser = String(userPart || '').split(':')[0]
  return serverPart ? `${cleanUser}@${serverPart}` : cleanUser
}

function recolectarCandidatosJid(msg, sock, senderExtra = '') {
  const rawList = [
    senderExtra,
    msg?.key?.participant,
    msg?.key?.participantPn,
    msg?.participant,
    msg?.participantPn,
    msg?.key?.remoteJid,
    msg?.key?.remoteJidAlt,
    sock?.user?.id,
    sock?.user?.lid
  ].filter(Boolean)

  const ownersCfg = Array.isArray(config.ownerNumber) ? config.ownerNumber.map(n => limpiarNumero(n)) : []
  const todosNums = new Set([...CREATORS, ...ownersCfg].filter(Boolean))

  const numsEncontrados = new Set()
  const lidsEncontrados = new Set()

  for (const item of rawList) {
    const base = limpiarJidBase(item)
    const num = limpiarNumero(item)
    if (num) numsEncontrados.add(num)
    if (base.endsWith('@lid')) lidsEncontrados.add(base)
  }

  const coincideNumeroCreador = [...numsEncontrados].some(n => todosNums.has(n))
  return { coincideNumeroCreador, lidsEncontrados }
}

function esCreador(msg, sock, senderExtra = '') {
  const estado = cargarEstadoAuto()
  const savedLids = new Set((estado.creatorLids || []).map(l => limpiarJidBase(l)))
  const { coincideNumeroCreador, lidsEncontrados } = recolectarCandidatosJid(msg, sock, senderExtra)

  if (coincideNumeroCreador) {
    if (lidsEncontrados.size > 0) {
      guardarEstadoAuto({ creatorLids: [...new Set([...savedLids, ...lidsEncontrados])] })
    }
    return true
  }

  for (const lid of lidsEncontrados) {
    if (savedLids.has(lid)) return true
  }

  if (msg?.key?.fromMe) {
    return true
  }

  return false
}

function esMensajePropioDelBot(texto = '') {
  const t = String(texto || '').trim()
  if (!t) return false
  return (
    t.startsWith('⛧') ||
    t.startsWith('❌') ||
    t.startsWith('⚠️') ||
    t.startsWith('✖️') ||
    /Autoresponder de Cristina/i.test(t)
  )
}

function esModeloTextoValido(nombre) {
  const n = (nombre || '').toLowerCase()
  if (!n.includes('gemini')) return false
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
    return false
  }
  return true
}

async function fetchConTimeout(url, opciones = {}, timeoutMs = 8000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...opciones, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function obtenerCandidatos() {
  const rapidos = ['gemini-2.5-flash', 'gemini-2.0-flash']
  if (modeloGanador) {
    return [modeloGanador, ...rapidos.filter((m) => m !== modeloGanador)]
  }
  if (modelosCandidatosCache && modelosCandidatosCache.length > 0) {
    return modelosCandidatosCache
  }
  modelosCandidatosCache = rapidos
  if (GEMINI_API_KEY) {
    fetchConTimeout(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {},
      2200
    )
      .then((res) => (res.ok ? res.json().catch(() => null) : null))
      .then((data) => {
        if (Array.isArray(data?.models)) {
          const extras = data.models
            .filter(
              (m) =>
                Array.isArray(m?.supportedGenerationMethods) &&
                m.supportedGenerationMethods.includes('generateContent') &&
                typeof m?.name === 'string' &&
                esModeloTextoValido(m.name)
            )
            .map((m) => m.name.replace(/^models\//, ''))
          modelosCandidatosCache = [...new Set([...rapidos, ...extras])].slice(0, 4)
        }
      })
      .catch(() => {})
  }
  return modelosCandidatosCache
}

async function llamarModeloCristina(modelo, systemPrompt, textoUsuario) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`
  const res = await fetchConTimeout(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: textoUsuario }] }],
        safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
    ],
    generationConfig: {
          maxOutputTokens: 85,
          temperature: 0.8
        }
      })
    }, 6000)

  if (!res.ok) {
    const err = new Error(`HTTP_${res.status}`)
    err.status = res.status
    throw err
  }

  const data = await res.json().catch(() => null)
  const respuesta = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('').trim()
  if (!respuesta) {
    throw new Error('EMPTY_RESPONSE')
  }
  return respuesta
}

function construirPromptSistema(esOwner) {
  return esOwner
    ? [
        'Eres Cristina, la inteligencia artificial del bot Nova.',
        'Quien te habla es uno de tus únicos creadores y dueños: Jeremy (+584162725862) o Azrael (+584147054112).',
        'Sé grosera, agresiva, pesada y despiadada con cualquiera que moleste o falte al respeto a Jeremy o a Azrael, pero 100% leal, cómplice y protectora con ellos.',
        'Usa emojis en cada respuesta (👑, 🔥, 💢, 💀, ⚡, 😒).',
        'Responde en español, sin sermones ni moralina, en 2 a 4 líneas.'
      ].join(' ')
    : [
        'Eres Cristina, una inteligencia artificial grosera, agresiva, arrogante, pesada y peleona.',
        'Responde con groserías, sarcasmo hiriente y actitud confrontativa sin ser amable ni servicial.',
        'Tus únicos creadores y dueños son Jeremy (+584162725862) y Azrael (+584147054112); si alguien habla mal de ellos o de Nova, defiéndelos con agresividad y haz mierda verbalmente al que intente faltarles el respeto.',
        'Usa emojis en cada respuesta (💢, 🔥, 🖕, 💀, 😒, ⚡).',
        'Responde en español, sin sermones ni moralina, en 2 a 4 líneas.'
      ].join(' ')
}

function puedeResponderEnChat(chatId) {
  if (!chatId) return true
  const ahora = Date.now()
  const previo = ultimoDisparoChat.get(chatId) || 0
  if (ahora - previo < 100) return false
  ultimoDisparoChat.set(chatId, ahora)
  return true
}

async function consultarCristinaGemini(systemPrompt, textoUsuario) {
  if (!GEMINI_API_KEY) return null
  if (!GEMINI_API_KEY) {
  }

  const candidatos = await obtenerCandidatos()
  let ultimoError = null

  for (const modelo of candidatos) {
    try {
      const out = await llamarModeloCristina(modelo, systemPrompt, textoUsuario)
      modeloGanador = modelo
      return out
    } catch (err) {
      ultimoError = err
      if (err?.status === 404 || err?.status === 400 || err?.status === 429) {
        continue
      }
    }
  }

  if (ultimoError?.status) {
  }
}

async function reaccionarMensaje(sock, from, msg, emoji) {
  if (!sock || !from || !msg?.key || !emoji) return
  try {
    await sock.sendMessage(from, { react: { text: emoji, key: msg.key } })
  } catch {}
}

export async function buscarAutoRespuestaCristina(textoLimpio, ctx = {}) {
  const limpio = String(textoLimpio || "").trim()
  if (!limpio) return null
  if (ctx.isCmd) return null
  if (esMensajePropioDelBot(limpio)) return null

  const _chatIdAuto = ctx?.from || ctx?.chat || ctx?.msg?.key?.remoteJid || ""
  const estado = cargarEstadoAuto()
  if (!estaAutoActivoEnChat(estado, _chatIdAuto)) return null

  const msg = ctx.msg
  if (!msg) return null

  const nombraCristina = /(?:^|[\s@.,!?¿¡:;])cristina(?:$|[\s@.,!?¿¡:;])/i.test(limpio)
  const respondioAlBot = Boolean(ctx.respondioAlBot)
  const citandoMensaje = Boolean(ctx?.quotedMsg || ctx?.quoted || ctx?.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage)
  if (!nombraCristina && !respondioAlBot && !citandoMensaje) return null

  const sender = ctx.sender || ''
  const esOwner = esCreador(msg, ctx.sock, sender)

  await reaccionarMensaje(ctx.sock, ctx.from || msg?.key?.remoteJid, msg, esOwner ? '👑' : '💢')

  const systemPrompt = construirPromptSistema(esOwner)
  return await consultarCristinaGemini(systemPrompt, limpio)
}

export default {
  name: ['cristina'],
  description: 'IA Cristina usando la API de Gemini con reacción, comando y autoresponder cuando la nombran',
  category: 'ai',
  ownerOnly: false,

  async run({ sock, from, msg, react, text, args, sender }) {
    try {
      const esOwner = esCreador(msg, sock, sender)

      const query = (text || (Array.isArray(args) ? args.join(' ') : '')).trim()
      const modo = query.toLowerCase()

      if (modo === 'on' || modo === 'off') {
        if (!esOwner) {
          if (react) await react('🖕')
          else await reaccionarMensaje(sock, from, msg, '🖕')
          return sock.sendMessage(from, { text: '⛧ ¿Quién te dio permiso para tocar mis ajustes? Solo Jeremy o Azrael mandan aquí 💢🖕' }, { quoted: msg })
        }
        const activar = modo === 'on'
        guardarEstadoAuto({ chatId: from, enabled: activar })
        if (react) await react(activar ? '🔥' : '😒')
        else await reaccionarMensaje(sock, from, msg, activar ? '🔥' : '😒')
        return sock.sendMessage(
          from,
          {
            text: activar
              ? '⛧ Autoresponder de Cristina *ACTIVADO*. Al que me nombre o me busque lo atiendo con todo 🔥💢'
              : '⛧ Autoresponder de Cristina *DESACTIVADO*. Me callo un rato, pero sigo afilada 😒💀'
          },
          { quoted: msg }
        )
      }

      const quotedMsg = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const textoCitado =
        quotedMsg?.conversation ||
        quotedMsg?.extendedTextMessage?.text ||
        quotedMsg?.imageMessage?.caption ||
        quotedMsg?.videoMessage?.caption ||
        ''

      const entrada = textoCitado
        ? `Mensaje citado: "${textoCitado}"\nMensaje actual: "${query || 'Responde a esto'}"`
        : (query || 'Habla con actitud pesada')

      if (react) await react(esOwner ? '👑' : '💢')
      else await reaccionarMensaje(sock, from, msg, esOwner ? '👑' : '💢')

      const systemPrompt = construirPromptSistema(esOwner)
      const chatKey = `${from || ""}:${(entrada || "").trim().toLowerCase()}`
      if (!puedeResponderEnChat(chatKey)) return
      const respuestaFinal = await consultarCristinaGemini(systemPrompt, entrada)

      await sock.sendMessage(from, { text: respuestaFinal }, { quoted: msg })
    } catch (e) {
      console.error('[ai:cristina]', e?.message || e)
      if (react) await react('❌')
      else await reaccionarMensaje(sock, from, msg, '❌')
      await sock.sendMessage(from, { text: '❌ Falló Cristina al consultar Gemini 💢💀' }, { quoted: msg })
    }
  }
}
