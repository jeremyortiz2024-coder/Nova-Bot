const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

async function consultarGoogleIA(texto, instruccionSistema = "") {
  if (!GEMINI_API_KEY) {
    return "Falta configurar GEMINI_API_KEY en el entorno.";
  }
  try {
    const payload = {
      contents: [{ parts: [{ text: texto }] }]
    };
    if (instruccionSistema) {
      payload.systemInstruction = {
        parts: [{ text: instruccionSistema }]
      };
    }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }
    );
    if (!res.ok) {
      return `Error de API (${res.status}). Revisa tu clave o intenta de nuevo.`;
    }
    const data = await res.json();
    const respuesta = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return respuesta ? respuesta.trim() : "No recibí texto en la respuesta.";
  } catch (err) {
    return "No pude conectar con el servicio en este momento.";
  }
}

export default {
  name: ['ia'],
  async run({ sock, from, msg, reply }) {
    try {
      const cuerpo =
        msg?.message?.conversation ||
        msg?.message?.extendedTextMessage?.text ||
        '';
      const texto = cuerpo.replace(/^[.!/#]?ia\b\s*/i, '').trim();

      if (!texto) {
        return reply('Escribe lo que quieres preguntar. Ejemplo: *.ia hola*');
      }

      const respuesta = await consultarGoogleIA(texto);
      await sock.sendMessage(from, { text: respuesta }, { quoted: msg });
    } catch (error) {
      console.error('Error en comando ia:', error);
      await reply('No pude obtener respuesta en este momento.');
    }
  }
};
