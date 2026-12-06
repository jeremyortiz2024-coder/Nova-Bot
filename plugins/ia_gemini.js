const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

async function preguntarIA(texto) {
  if (!GEMINI_API_KEY) {
    return "Falta configurar GEMINI_API_KEY en el entorno.";
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: texto }] }]
      })
    });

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

module.exports = { preguntarIA };
