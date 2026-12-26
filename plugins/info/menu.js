import fs from "fs";
const SECTORES = [
  {
    num: 1,
    key: "misc",
    titulo: "MISC",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵐⁱˢᶜ·",
    emoji: "🤍",
    iconoIndice: "⚡",
    desc: "Varios, juegos y extras",
    lineas: [
      "> ⏤͟͟͞͞⊱🤍 *.anime* — Busca información o recomendaciones de anime.",
      "> ⏤͟͟͞͞⊱🤍 *.audiocanal* — Envía o gestiona un audio para canal.",
      "> ⏤͟͟͞͞⊱🤍 *.base64* — Codifica o decodifica texto en Base64.",
      "> ⏤͟͟͞͞⊱🤍 *.calc* — Resuelve operaciones y cálculos matemáticos.",
      "> ⏤͟͟͞͞⊱🤍 *.fact* — Envía un dato curioso o información aleatoria.",
      "> ⏤͟͟͞͞⊱🤍 *.fetch* — Consulta o descarga datos desde una URL.",
      "> ⏤͟͟͞͞⊱🤍 *.nave* — Muestra información o minijuego de nave.",
      "> ⏤͟͟͞͞⊱🤍 *.pvt* — Envía un mensaje o acción privada.",
      "> ⏤͟͟͞͞⊱🤍 *.reverse* — Invierte el orden de un texto.",
      "> ⏤͟͟͞͞⊱🤍 *.ship* — Calcula el porcentaje de compatibilidad entre dos personas.",
      "> ⏤͟͟͞͞⊱🤍 *.sudoku* — Inicia o juega un tablero de Sudoku.",
      "> ⏤͟͟͞͞⊱🤍 *.translate* — Traduce un texto a otro idioma.",
      "> ⏤͟͟͞͞⊱🤍 *.weather* — Consulta el clima actual de una ciudad.",
      "> ⏤͟͟͞͞⊱🤍 *.ajedrez* — Juega una partida de ajedrez.",
      "> ⏤͟͟͞͞⊱🤍 *.chisme* — Noticiero mundial en vivo con actualidad, espectáculo y deportes.",
      "> ⏤͟͟͞͞⊱🤍 *.get* — Obtiene o descarga contenido desde una URL.",
      "> ⏤͟͟͞͞⊱🤍 *.reacciones* — Envía reacciones rápidas en el chat.",
      "> ↳🖤 *.dedicatoria* - Crea un diseño romántico con nombre, corazones y frase (alias: .amor)."
    ]
  },
  {
    num: 2,
    key: "group",
    titulo: "GROUP",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵖᵃʳᵃ ᵍᵉˢᵗⁱᵒⁿᵃʳ ᵍʳᵘᵖᵒˢ·",
    emoji: "🖤",
    iconoIndice: "🛡️",
    desc: "Administracion y moderacion de grupos",
    lineas: [
      "> ⏤͟͟͞͞⊱🖤 *.abrir* — Abre el chat para que todos los miembros envíen mensajes.",
      "> ⏤͟͟͞͞⊱🖤 *.antilink* — Activa o desactiva el bloqueo de enlaces en el chat.",
      "> ⏤͟͟͞͞⊱🖤 *.cerrar* — Cierra el chat para que solo los admins puedan escribir.",
      "> ⏤͟͟͞͞⊱🖤 *.del* — Elimina un mensaje del chat al que respondas.",
      "> ⏤͟͟͞͞⊱🖤 *.delprimary* — Elimina el bot o configuración primaria asignada.",
      "> ⏤͟͟͞͞⊱🖤 *.delwarn* — Elimina una advertencia acumulada de un usuario.",
      "> ⏤͟͟͞͞⊱🖤 *.demote* — Quita el rol de administrador a un miembro.",
      "> ⏤͟͟͞͞⊱🖤 *.desfijar* — Quita un mensaje fijado del chat.",
      "> ⏤͟͟͞͞⊱🖤 *.efimero* — Configura o consulta los mensajes efímeros del grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.evento* — Crea, consulta o gestiona un evento en el grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.fijar* — Fija un mensaje importante en el chat.",
      "> ⏤͟͟͞͞⊱🖤 *.join* — Une al bot a un grupo mediante un enlace de invitación.",
      "> ⏤͟͟͞͞⊱🖤 *.kick* — Expulsa a uno o varios usuarios del grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.linkgc* — Obtiene el enlace de invitación del grupo actual.",
      "> ⏤͟͟͞͞⊱🖤 *.listwarn* — Muestra la lista de advertencias de los miembros.",
      "> ⏤͟͟͞͞⊱🖤 *.modoadmin* — Restringe el uso de comandos solo a administradores.",
      "> ⏤͟͟͞͞⊱🖤 *.promote* — Otorga permisos de administrador a un usuario.",
      "> ⏤͟͟͞͞⊱🖤 *.add* — Agrega un usuario al grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.adminlog* — Muestra el registro de administradores del grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.revokelink* — Restablece y anula el enlace de invitación anterior.",
      "> ⏤͟͟͞͞⊱🖤 *.salir* — Hace que el bot abandone el grupo actual.",
      "> ⏤͟͟͞͞⊱🖤 *.setprimary* — Establece la configuración o bot principal del grupo.",
      "> ⏤͟͟͞͞⊱🖤 *.tag* — Menciona a todos los miembros con un mensaje oculto.",
      "> ⏤͟͟͞͞⊱🖤 *.tagall* — Etiqueta a todos los participantes del grupo en una lista.",
      "> ⏤͟͟͞͞⊱🖤 *.warn* — Agrega una advertencia a un usuario por incumplir reglas."
    ]
  },
  {
    num: 3,
    key: "info",
    titulo: "INFO",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵈᵉ ⁱⁿᶠᵒʳᵐᵃᶜⁱᵒ́ⁿ·",
    emoji: "❤️",
    iconoIndice: "ℹ️",
    desc: "Estado del bot, perfil e informacion",
    lineas: [
      "> ⏤͟͟͞͞⊱❤️ *.delgenero* — Borra el género registrado en tu perfil.",
      "> ⏤͟͟͞͞⊱❤️ *.divorciar* — Finaliza tu matrimonio o pareja registrada en el bot.",
      "> ⏤͟͟͞͞⊱❤️ *.info* — Muestra información general y versión del bot.",
      "> ⏤͟͟͞͞⊱❤️ *.marry* — Propone o registra matrimonio con otro usuario.",
      "> ⏤͟͟͞͞⊱❤️ *.menu* — Despliega el menú principal de comandos disponibles.",
  "> ⏤͟͟͞͞⊱💖 *.creador* — Historia del creador y origen de Nova-Bot (alias: .historia, .dev).",
      "> ⏤͟͟͞͞⊱❤️ *.owner* — Muestra el contacto y datos de los creadores del bot.",
      "> ⏤͟͟͞͞⊱❤️ *.perfil* — Consulta tu perfil, datos, nivel o estadísticas.",
      "> ⏤͟͟͞͞⊱❤️ *.runtime* — Indica cuánto tiempo lleva activo el bot sin reiniciarse.",
      "> ⏤͟͟͞͞⊱❤️ *.setgenero* — Guarda o actualiza tu género en el perfil.",
      "> ⏤͟͟͞͞⊱❤️ *.system* — Muestra el estado del sistema, memoria y entorno.",
      "> ⏤͟͟͞͞⊱❤️ *.botinfo* — Muestra estadísticas y detalles técnicos del bot.",
      "> ⏤͟͟͞͞⊱❤️ *.sistema* — Muestra información del sistema operativo y recursos.",
      "> ⏤͟͟͞͞⊱❤️ *.uptime* — Muestra el tiempo activo del bot."
    ]
  },
  {
    num: 4,
    key: "owner",
    titulo: "OWNER",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵈᵉ ᵒʷⁿᵉʳ·",
    emoji: "💜",
    iconoIndice: "👑",
    desc: "Ajustes y control exclusivo del dueno",
    lineas: [
      "> ⏤͟͟͞͞⊱💜 *.bc* — Difunde un mensaje masivo a chats o grupos.",
      "> ⏤͟͟͞͞⊱💜 *.check* — Revisa valores, configuraciones o estados del sistema.",
      "> ⏤͟͟͞͞⊱💜 *.chetar* — Otorga beneficios, recursos o mejoras de prueba/dueño.",
      "> ⏤͟͟͞͞⊱💜 *.cleartmp* — Limpia archivos temporales para liberar espacio y memoria.",
      "> ⏤͟͟͞͞⊱💜 *.eval* — Evalúa código JavaScript directamente (uso exclusivo dueño).",
      "> ⏤͟͟͞͞⊱💜 *.pvtcanal* — Envía o configura publicaciones privadas en canal.",
      "> ⏤͟͟͞͞⊱💜 *.r* — Ejecuta una recarga o acción rápida de dueño.",
      "> ⏤͟͟͞͞⊱💜 *.randm* — Envía contenido aleatorio con formato personalizado.",
      "> ⏤͟͟͞͞⊱💜 *.reload* — Recarga los plugins y comandos sin apagar todo.",
      "> ⏤͟͟͞͞⊱💜 *.restart* — Reinicia el proceso del bot desde el chat.",
      "> ⏤͟͟͞͞⊱💜 *.saveplugin* — Guarda o crea un archivo de plugin desde el chat.",
      "> ⏤͟͟͞͞⊱💜 *.test* — Ejecuta pruebas internas o diagnósticos del bot.",
      "> ⏤͟͟͞͞⊱💜 *.tono* — Ajusta o prueba configuraciones de tono o estilo.",
      "> ⏤͟͟͞͞⊱💜 *.update* — Actualiza el bot o descarga cambios del repositorio.",
      "> ⏤͟͟͞͞⊱💜 *.modeowner* — Activa o desactiva el modo exclusivo para el dueño.",
      "> ⏤͟͟͞͞⊱💜 *.scanal* — Envía o gestiona publicaciones en canal.",
      "> ⏤͟͟͞͞⊱💜 *.shell* — Ejecuta comandos de consola en el sistema (solo dueño).",
      "> ⏤͟͟͞͞⊱💜 *.ttsearch* — Busca contenido o videos en TikTok."
    ]
  },
  {
    num: 5,
    key: "herramientas",
    titulo: "HERRAMIENTAS",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ·",
    emoji: "🧡",
    iconoIndice: "🔧",
    desc: "Inspeccion, QR y consultas de red",
    lineas: [
      "> ⏤͟͟͞͞⊱🧡 *.inspect* — Inspecciona detalles de enlaces, grupos, canales o mensajes.",
      "> ⏤͟͟͞͞⊱🧡 *.qr* — Genera un código QR a partir de un texto o enlace.",
      "> ⏤͟͟͞͞⊱🧡 *.whois* — Consulta información pública básica de un dominio o IP."
    ]
  },
  {
    num: 6,
    key: "utils",
    titulo: "UTILS",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵘᵗⁱˡᵉˢ·",
    emoji: "💛",
    iconoIndice: "🧰",
    desc: "Herramientas utiles, encuestas y busquedas",
    lineas: [
      "> ⏤͟͟͞͞⊱💛 *.adivinanza* — Lanza una adivinanza para jugar en el chat.",
      "> ⏤͟͟͞͞⊱💛 *.autoresponder* — Configura respuestas automáticas a palabras o frases.",
      "> ⏤͟͟͞͞⊱💛 *.cdn* — Sube o genera enlace en servidor/CDN compatible.",
      "> ⏤͟͟͞͞⊱💛 *.contar* — Cuenta mensajes, palabras o actividad según la función.",
      "> ⏤͟͟͞͞⊱💛 *.definir* — Busca la definición de una palabra o concepto.",
      "> ⏤͟͟͞͞⊱💛 *.elige* — Elige una opción al azar entre varias alternativas.",
      "> ⏤͟͟͞͞⊱💛 *.equipos* — Forma equipos aleatorios con los participantes.",
      "> ⏤͟͟͞͞⊱💛 *.frase* — Envía una frase célebre, motivadora o aleatoria.",
      "> ⏤͟͟͞͞⊱💛 *.google* — Realiza una búsqueda rápida en Google.",
      "> ⏤͟͟͞͞⊱💛 *.hd* — Mejora la calidad o resolución de una imagen.",
      "> ⏤͟͟͞͞⊱💛 *.hora* — Muestra la hora actual configurada.",
      "> ⏤͟͟͞͞⊱💛 *.invertir* — Invierte texto o valores según el uso del comando.",
      "> ⏤͟͟͞͞⊱💛 *.ip* — Consulta información de red de una dirección IP.",
      "> ⏤͟͟͞͞⊱💛 *.mayus* — Convierte un texto a letras mayúsculas.",
      "> ⏤͟͟͞͞⊱💛 *.pareja* — Empareja aleatoriamente a miembros del grupo.",
      "> ⏤͟͟͞͞⊱💛 *.ping* — Mide la velocidad de respuesta y latencia del bot.",
      "> ⏤͟͟͞͞⊱💛 *.reactcanal* — Envía una reacción a una publicación de canal.",
      "> ⏤͟͟͞͞⊱💛 *.readviewonce* — Revela y reenvía contenido de ver una sola vez.",
      "> ⏤͟͟͞͞⊱💛 *.report* — Envía un reporte o sugerencia a los administradores/dueño.",
      "> ⏤͟͟͞͞⊱💛 *.ruleta* — Gira una ruleta para seleccionar o jugar.",
      "> ⏤͟͟͞͞⊱💛 *.sorteo* — Realiza un sorteo entre participantes o opciones.",
      "> ⏤͟͟͞͞⊱💛 *.spoiler* — Oculta un texto detrás de un formato de spoiler.",
      "> ⏤͟͟͞͞⊱💛 *.toimg* — Convierte un sticker en imagen normal.",
      "> ⏤͟͟͞͞⊱💛 *.top* — Genera un top divertido o ranking entre miembros.",
      "> ⏤͟͟͞͞⊱💛 *.traducir* — Traduce un texto al idioma indicado.",
      "> ⏤͟͟͞͞⊱💛 *.votacion* — Crea una encuesta o votación rápida en el chat.",
      "> ⏤͟͟͞͞⊱💛 *.ytsearch* — Busca videos en YouTube según un término.",
      "> ⏤͟͟͞͞⊱💛 *.read* — Lee o extrae contenido de mensajes o archivos.",
      "> ⏤͟͟͞͞⊱💛 *.yts* — Busca videos en YouTube."
    ]
  },
  {
    num: 7,
    key: "dl",
    titulo: "DL",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵈᵉ ᵈᵉˢᶜᵃʳᵍᵃˢ·",
    emoji: "💚",
    iconoIndice: "📦",
    desc: "Descarga musica, videos y archivos",
    lineas: [
      "> ⏤͟͟͞͞⊱💚 *.facebook* — Descarga videos públicos de Facebook.",
      "> ⏤͟͟͞͞⊱💚 *.instagram* — Descarga fotos, reels o videos de Instagram.",
      "> ⏤͟͟͞͞⊱💚 *.mediafire* — Descarga archivos desde enlaces de MediaFire.",
      "> ⏤͟͟͞͞⊱💚 *.mega* — Descarga archivos o enlaces compartidos de MEGA.",
      "> ⏤͟͟͞͞⊱💚 *.pinterest* — Busca o descarga imágenes desde Pinterest.",
      "> ⏤͟͟͞͞⊱💚 *.play* — Busca y envía música o video solicitado.",
      "> ⏤͟͟͞͞⊱💚 *.play2* — Busca y descarga contenido multimedia o video/audio alternativo.",
      "> ⏤͟͟͞͞⊱💚 *.reddit* — Descarga videos o multimedia de publicaciones de Reddit.",
      "> ⏤͟͟͞͞⊱💚 *.scdl* — Descarga pistas o audio desde SoundCloud.",
      "> ⏤͟͟͞͞⊱💚 *.scsearch* — Busca canciones o resultados en SoundCloud.",
      "> ⏤͟͟͞͞⊱💚 *.tiktok* — Descarga videos de TikTok sin marca de agua (si aplica).",
      "> ⏤͟͟͞͞⊱💚 *.y2mate* — Descarga audio o video desde enlaces de YouTube.",
      "> ⏤͟͟͞͞⊱💚 *.apk* — Busca y descarga aplicaciones APK desde Aptoide."
    ]
  },
  {
    num: 8,
    key: "economy",
    titulo: "ECONOMY",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵈᵉ ᵉᶜᵒⁿᵒᵐⁱᵃ·",
    emoji: "💙",
    iconoIndice: "💰",
    desc: "Monedas, tienda, trabajo y banco",
    lineas: [
      "> ⏤͟͟͞͞⊱💙 *.baltop* — Muestra el ranking de usuarios con mayor saldo/monedas.",
      "> ⏤͟͟͞͞⊱💙 *.buychar* — Compra o desbloquea un personaje disponible.",
      "> ⏤͟͟͞͞⊱💙 *.comprar* — Adquiere un objeto o mejora disponible en la tienda.",
      "> ⏤͟͟͞͞⊱💙 *.crimen* — Intenta ganar o perder monedas arriesgándote en un crimen.",
      "> ⏤͟͟͞͞⊱💙 *.daily* — Reclama tu recompensa diaria de monedas o puntos.",
      "> ⏤͟͟͞͞⊱💙 *.depositar* — Guarda dinero de tu mano al banco o depósito.",
      "> ⏤͟͟͞͞⊱💙 *.donar* — Transfiere monedas o recursos a otro usuario.",
      "> ⏤͟͟͞͞⊱💙 *.equipar* — Equipa un ítem o personaje de tu inventario.",
      "> ⏤͟͟͞͞⊱💙 *.inventario* — Muestra los objetos y recursos que posees.",
      "> ⏤͟͟͞͞⊱💙 *.mendigar* — Pide monedas y recibe una pequeña cantidad aleatoria.",
      "> ⏤͟͟͞͞⊱💙 *.monthly* — Reclama tu recompensa mensual de economía.",
      "> ⏤͟͟͞͞⊱💙 *.nivel* — Consulta tu nivel y experiencia acumulada.",
      "> ⏤͟͟͞͞⊱💙 *.rob* — Intenta robar monedas a otro usuario del chat.",
      "> ⏤͟͟͞͞⊱💙 *.rt* — Realiza una acción o recompensa en el sistema económico.",
      "> ⏤͟͟͞͞⊱💙 *.saldo* — Consulta tu saldo actual disponible y en banco.",
      "> ⏤͟͟͞͞⊱💙 *.tienda* — Muestra los artículos disponibles para comprar en la tienda.",
      "> ⏤͟͟͞͞⊱💙 *.weekly* — Reclama tu recompensa semanal del sistema económico.",
      "> ⏤͟͟͞͞⊱💙 *.work* — Trabaja para ganar monedas de forma segura.",
      "> ⏤͟͟͞͞⊱💙 *.banco* — Gestiona o consulta tu cuenta bancaria en la economía.",
      "> ⏤͟͟͞͞⊱💙 *.comprarpersonaje* — Compra o desbloquea un personaje disponible.",
      "> ⏤͟͟͞͞⊱💙 *.robar* — Intenta robar monedas a otro usuario."
    ]
  },
  {
    num: 9,
    key: "anime",
    titulo: "ANIME",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ·",
    emoji: "🩷",
    iconoIndice: "🎌",
    desc: "Reacciones y acciones de anime",
    lineas: [
      "> ⏤͟͟͞͞⊱🩷 *.angry* — Envía una reacción anime de enojo o molestia.",
      "> ⏤͟͟͞͞⊱🩷 *.bath* — Envía una reacción anime tomando un baño.",
      "> ⏤͟͟͞͞⊱🩷 *.bite* — Envía una reacción anime mordiendo a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.bleh* — Envía una reacción anime sacando la lengua.",
      "> ⏤͟͟͞͞⊱🩷 *.blush* — Envía una reacción anime sonrojándose.",
      "> ⏤͟͟͞͞⊱🩷 *.bored* — Envía una reacción anime de aburrimiento.",
      "> ⏤͟͟͞͞⊱🩷 *.clap* — Envía una reacción anime aplaudiendo.",
      "> ⏤͟͟͞͞⊱🩷 *.coffee* — Envía una reacción anime tomando café.",
      "> ⏤͟͟͞͞⊱🩷 *.cry* — Envía una reacción anime llorando.",
      "> ⏤͟͟͞͞⊱🩷 *.cuddle* — Envía una reacción anime acurrucándose.",
      "> ⏤͟͟͞͞⊱🩷 *.dance* — Envía una reacción anime bailando.",
      "> ⏤͟͟͞͞⊱🩷 *.drunk* — Envía una reacción anime como ebrio o mareado.",
      "> ⏤͟͟͞͞⊱🩷 *.eat* — Envía una reacción anime comiendo.",
      "> ⏤͟͟͞͞⊱🩷 *.facepalm* — Envía una reacción anime tapándose la cara.",
      "> ⏤͟͟͞͞⊱🩷 *.happy* — Envía una reacción anime de alegría.",
      "> ⏤͟͟͞͞⊱🩷 *.hug* — Envía una reacción anime dando un abrazo.",
      "> ⏤͟͟͞͞⊱🩷 *.kill* — Envía una reacción anime de ataque/simulación.",
      "> ⏤͟͟͞͞⊱🩷 *.kiss* — Envía una reacción anime dando un beso.",
      "> ⏤͟͟͞͞⊱🩷 *.laugh* — Envía una reacción anime riéndose.",
      "> ⏤͟͟͞͞⊱🩷 *.lick* — Envía una reacción anime lamiendo.",
      "> ⏤͟͟͞͞⊱🩷 *.love* — Envía una reacción anime de amor o cariño.",
      "> ⏤͟͟͞͞⊱🩷 *.pat* — Envía una reacción anime acariciando la cabeza.",
      "> ⏤͟͟͞͞⊱🩷 *.poke* — Envía una reacción anime picando o tocando.",
      "> ⏤͟͟͞͞⊱🩷 *.pout* — Envía una reacción anime haciendo puchero.",
      "> ⏤͟͟͞͞⊱🩷 *.punch* — Envía una reacción anime dando un golpe.",
      "> ⏤͟͟͞͞⊱🩷 *.run* — Envía una reacción anime corriendo.",
      "> ⏤͟͟͞͞⊱🩷 *.sad* — Envía una reacción anime de tristeza.",
      "> ⏤͟͟͞͞⊱🩷 *.scared* — Envía una reacción anime asustado.",
      "> ⏤͟͟͞͞⊱🩷 *.shy* — Envía una reacción anime tímido.",
      "> ⏤͟͟͞͞⊱🩷 *.slap* — Envía una reacción anime dando una bofetada.",
      "> ⏤͟͟͞͞⊱🩷 *.sleep* — Envía una reacción anime durmiendo.",
      "> ⏤͟͟͞͞⊱🩷 *.smoke* — Envía una reacción anime fumando.",
      "> ⏤͟͟͞͞⊱🩷 *.think* — Envía una reacción anime pensando.",
      "> ⏤͟͟͞͞⊱🩷 *.peek* — Espía a alguien o curiosea.",
      "> ⏤͟͟͞͞⊱🩷 *.comfort* — Consuela a alguien en un mal momento.",
      "> ⏤͟͟͞͞⊱🩷 *.thinkhard* — Piensa intensamente en algo o alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.curious* — Muestra curiosidad por lo que hace alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.sniff* — Olfatea a alguien con curiosidad.",
      "> ⏤͟͟͞͞⊱🩷 *.stare* — Mira fijamente a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.trip* — Tropieza accidentalmente con alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.blowkiss* — Lanza un beso a alguien o al aire.",
      "> ⏤͟͟͞͞⊱🩷 *.snuggle* — Se acurruca dulcemente con alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.cold* — Siente frío o se congela por alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.sing* — Canta para alguien o solo.",
      "> ⏤͟͟͞͞⊱🩷 *.tickle* — Hace cosquillas a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.scream* — Grita o desahoga en el chat.",
      "> ⏤͟͟͞͞⊱🩷 *.push* — Empuja a alguien en broma.",
      "> ⏤͟͟͞͞⊱🩷 *.nope* — Dice que no con actitud anime.",
      "> ⏤͟͟͞͞⊱🩷 *.jump* — Salta de alegría con alguien o solo.",
      "> ⏤͟͟͞͞⊱🩷 *.heat* — Siente calor o se sofoca.",
      "> ⏤͟͟͞͞⊱🩷 *.gaming* — Juega videojuegos con alguien o solo.",
      "> ⏤͟͟͞͞⊱🩷 *.draw* — Dibuja inspirado en alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.call* — Llama por broma a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.seduce* — Lanza una mirada seductora.",
      "> ⏤͟͟͞͞⊱🩷 *.bonk* — Da un bonk anime a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.impregnate* — Broma anime de embarazo.",
      "> ⏤͟͟͞͞⊱🩷 *.waifu* — Envía una imagen aleatoria de waifu anime.",
      "> ⏤͟͟͞͞⊱🩷 *.ppcp* — Obtiene imágenes de pareja (profile picture couple).",
      "> ⏤͟͟͞͞⊱🩷 *.bully* — Molesta o hace bullying de juego a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.cringe* — Reacción anime de cringe.",
      "> ⏤͟͟͞͞⊱🩷 *.dramatic* — Hace drama exagerado.",
      "> ⏤͟͟͞͞⊱🩷 *.handhold* — Toma de la mano a alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.highfive* — Choca los cinco con alguien.",
      "> ⏤͟͟͞͞⊱🩷 *.kisscheek* — Da un beso en la mejilla."
    ]
  },
  {
    num: 10,
    key: "sockets",
    titulo: "SOCKETS",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵖᵃʳᵃ ˢᵘᵇᵇᵒᵗˢ·",
    emoji: "🤎",
    iconoIndice: "🔌",
    desc: "Vinculacion y gestion de subbots",
    lineas: [
      "> ⏤͟͟͞͞⊱🤎 *.bots* — Lista los subbots activos o conectados.",
      "> ⏤͟͟͞͞⊱🤎 *.code* — Genera código de vinculación para conectar un subbot.",
      "> ⏤͟͟͞͞⊱🤎 *.delbot* — Elimina o desconecta una sesión de subbot.",
      "> ⏤͟͟͞͞⊱🤎 *.self* — Cambia el modo propio o visibilidad del subbot.",
      "> ⏤͟͟͞͞⊱🤎 *.setbanner* — Cambia la imagen o banner del subbot.",
      "> ⏤͟͟͞͞⊱🤎 *.setname* — Cambia el nombre asignado al subbot."
    ]
  },
  {
    num: 11,
    key: "stickers",
    titulo: "STICKERS",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵖᵃʳᵃ ᵍᵉˢᵗⁱᵒⁿᵃʳ ˢᵗⁱᶜᵏᵉʳˢ·",
    emoji: "🩶",
    iconoIndice: "🎨",
    desc: "Crear y editar stickers",
    lineas: [
      "> ⏤͟͟͞͞⊱🩶 *.brat* — Crea un sticker estilo brat con el texto indicado.",
      "> ⏤͟͟͞͞⊱🩶 *.bratv* — Crea un sticker animado estilo brat con texto.",
      "> ⏤͟͟͞͞⊱🩶 *.delmeta* — Borra los metadatos personalizados de stickers.",
      "> ⏤͟͟͞͞⊱🩶 *.s* — Convierte una imagen, video o GIF en sticker.",
      "> ⏤͟͟͞͞⊱🩶 *.setmeta* — Configura el autor y paquete de tus stickers.",
      "> ⏤͟͟͞͞⊱🩶 *.wm* — Cambia la marca de agua (autor/pack) de un sticker.",
      "> ⏤͟͟͞͞⊱🩶 *.spack* — Crea o envía paquetes de stickers.",
      "> ⏤͟͟͞͞⊱🩶 *.stickers* — Gestiona o busca stickers.",
      "> ⏤͟͟͞͞⊱🩶 *.qc* — Crea una cita estilo quote con el texto indicado.",
      "> ⏤͟͟͞͞⊱🩶 *.emojimix* — Combina dos emojis (ej: .emojimix 😂+🔥)."
    ]
  },
  {
    num: 12,
    key: "ia",
    titulo: "IA",
    subtitulo: "ᶜᵒᵐᵃⁿᵈᵒˢ ᵈᵉ ⁱⁿᵗᵉˡⁱᵍᵉⁿᶜⁱᵃ ᵃʳᵗⁱᶠⁱᶜⁱᵃˡ·",
    emoji: "💖",
    iconoIndice: "🤖",
    desc: "Asistentes y consultas con IA",
    lineas: [
      "> ⏤͟͟͞͞⊱💖 *.chatgpt* — Conversa o haz preguntas a la inteligencia artificial.",
      "> ⏤͟͟͞͞⊱💖 *.cristina* — IA agresiva con Gemini, autoresponder al nombrarla y control on/off.",
      "> ⏤͟͟͞͞⊱💖 *.géminis* — Consulta con Gemini usando la API y el autoresponder.",
      "> ⏤͟͟͞͞⊱💖 *.ia* — Consulta rápida con asistente de inteligencia artificial.",
      "> ⏤͟͟͞͞⊱💖 *.investigar* — Investiga y explica un tema a fondo con Gemini.",
      "> ⏤͟͟͞͞⊱💖 *.nova* — Consulta o interacción directa con el asistente Nova.",
      "> ⏤͟͟͞͞⊱💖 *.resumen* — Resume un texto largo en puntos clave.",
      "> ⏤͟͟͞͞⊱💖 *.wiki* — Busca resúmenes o artículos en Wikipedia.",
      "> ⏤͟͟͞͞⊱💖 *.gemini* — Consulta o conversa con Gemini.",
      "> ⏤͟͟͞͞⊱💖 *.ia_gemini* — Asistente de inteligencia artificial con Gemini.",
  "> ⏤͟͟͞͞⊱💖 11. *.explain* — Explica temas complejos de forma simple (alias: .eli5).",
  "> ⏤͟͟͞͞⊱💖 12. *.quiz* — Genera un mini quiz rápido sobre un tema (alias: .preguntas).",
  "> ⏤͟͟͞͞⊱💖 13. *.caso* — Genera un caso práctico con dilema (alias: .escenario).",
  "> ⏤͟͟͞͞⊱💖 14. *.debate* — Argumentos a favor, en contra y matices (alias: .posturas).",
  "> ⏤͟͟͞͞⊱💖 15. *.plan* — Plan por bloques con prioridades y entregables (alias: .cronograma).",
  "> ⏤͟͟͞͞⊱💖 16. *.analogia* — Explica conceptos con analogías cotidianas (alias: .comparar).",
  "> ⏤͟͟͞͞⊱💖 17. *.objeciones* — Críticas probables y cómo responderlas (alias: .contra).",
    ]
  }
];

function construirIndice() {
  const total = 246;
  const items = SECTORES.map((s) =>
    [
      `| ${s.iconoIndice} *.menu${s.num}* → *${s.titulo}* (${s.lineas.length} cmds)`,
      `|    ↳ ${s.desc}`,
      "|"
    ].join("\n")
  ).join("\n");

  return [
    "┌───〔 🤖 *NOVA* 〕───┐",
    `| ✨ Total de comandos: ${total}`,
    "| 👑 Dueños:",
    "|    • 584162725862",
    "|    • 584147054112",
    "├────────────────────┤",
    "| 📌 *ÍNDICE DE NOVA*",
    "| Escribe el comando correspondiente:",
    "|",
    items,
    "└────────────────────┘"
  ].join("\n");
}

function construirSector(sector) {
  const enumeradas = sector.lineas.map((linea, idx) => {
    const numCmd = idx + 1;
    const conNumero = linea.replace(/(\*\.[a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ]+\*)/, `${numCmd}. $1`);
    return `${conNumero}\n|`;
  });

  return [
    `𓆩◇𓆪 ⸙ SECTOR│ *${sector.titulo}* ·°ᰍ.•`,
    `✐꒷ ${sector.subtitulo}`,
    "|",
    ...enumeradas
  ].join("\n");
}

export default {
  name: [
    "menu",
    "help",
    "comandos",
    "menu1",
    "menu2",
    "menu3",
    "menu4",
    "menu5",
    "menu6",
    "menu7",
    "menu8",
    "menu9",
    "menu10",
    "menu11",
    "menu12",
    ...SECTORES.map((s) => s.key)
  ],
  description: "Muestra el índice de comandos o la categoría seleccionada",
  category: "info",
  ownerOnly: false,
    async run({ sock, from, msg, cmdName, command, cmd, body, text }) {
    const rawBody =
      msg?.message?.conversation ||
      msg?.message?.extendedTextMessage?.text ||
      body ||
      text ||
      "";
    const matchMsg = String(rawBody).trim().match(/^[.!#/]?([a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ]+)/);
    const detected = cmdName || command || cmd || (matchMsg ? matchMsg[1] : "menu");
    const limpio = String(detected).replace(/^[.!#/]+/, "").toLowerCase().trim();

    let texto = construirIndice();
    let esSector = false;

    const matchNum = limpio.match(/^menu([1-9]|1[0-2])$/);
    if (matchNum) {
      const num = Number(matchNum[1]);
      const sector = SECTORES.find((s) => s.num === num);
      if (sector) {
        texto = construirSector(sector);
        esSector = true;
      }
    } else {
      const sectorByKey = SECTORES.find((s) => s.key === limpio);
      if (sectorByKey) {
        texto = construirSector(sectorByKey);
        esSector = true;
      }
    }

    const imgPath = "/data/data/com.termux/files/home/Nova-Bot/assets/nova.jpg";
    if (!esSector && fs.existsSync(imgPath)) {
      try {
        await sock.sendMessage(from, { image: fs.readFileSync(imgPath), caption: texto }, { quoted: msg });
        return;
      } catch {}
    }

    await sock.sendMessage(from, { text: texto }, { quoted: msg });
  }
};
