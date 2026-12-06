import crypto from 'node:crypto';

const CATALOGO_RECONOCIDO = [
  // Anime
  {
    texto: 'Si no arriesgas nada, no puedes crear el futuro.',
    autor: 'Monkey D. Luffy',
    origen: 'One Piece · Anime'
  },
  {
    texto: 'Aquel que rompe las reglas es escoria, pero aquel que abandona a sus amigos es peor que escoria.',
    autor: 'Kakashi Hatake',
    origen: 'Naruto · Anime'
  },
  {
    texto: 'El trabajo duro supera al talento natural cuando el talento no trabaja duro.',
    autor: 'Rock Lee',
    origen: 'Naruto · Anime'
  },
  {
    texto: 'Las personas no viven perdonando su destino; lo cambian con sus propias manos.',
    autor: 'Edward Elric',
    origen: 'Fullmetal Alchemist · Anime'
  },
  {
    texto: 'Un hombre muere cuando es olvidado, no cuando su corazón se detiene.',
    autor: 'Dr. Hiruluk',
    origen: 'One Piece · Anime'
  },
  {
    texto: 'Si el camino que eliges es difícil, probablemente vas en la dirección correcta.',
    autor: 'Izuku Midoriya',
    origen: 'My Hero Academia · Anime'
  },
  {
    texto: 'No hay nada más patético que quien juzga sin haber intentado.',
    autor: 'Levi Ackerman',
    origen: 'Attack on Titan · Anime'
  },
  {
    texto: 'La verdadera fuerza no está en vencer a otros, sino en proteger lo que amas sin perder tu esencia.',
    autor: 'Tanjiro Kamado',
    origen: 'Demon Slayer · Anime'
  },

  // Videojuegos
  {
    texto: 'La guerra nunca cambia.',
    autor: 'Narrador',
    origen: 'Fallout · Videojuego'
  },
  {
    texto: 'Nada es verdad, todo está permitido.',
    autor: 'Credo de los Asesinos',
    origen: "Assassin's Creed · Videojuego"
  },
  {
    texto: 'El mal es el mal, menor, mayor o del medio; si tengo que elegir entre uno y otro, prefiero no elegir en absoluto.',
    autor: 'Geralt de Rivia',
    origen: 'The Witcher · Videojuego'
  },
  {
    texto: 'No importa lo oscuro que se ponga el camino, siempre hay un motivo para seguir avanzando.',
    autor: 'Joel Miller',
    origen: 'The Last of Us · Videojuego'
  },
  {
    texto: 'Debemos ser mejores. No por venganza, ni por orgullo, sino por lo que viene después.',
    autor: 'Kratos',
    origen: 'God of War · Videojuego'
  },
  {
    texto: 'Un hombre elige, un esclavo obedece.',
    autor: 'Andrew Ryan',
    origen: 'BioShock · Videojuego'
  },
  {
    texto: 'Incluso en los momentos más oscuros, la esperanza es algo que puedes crear tú mismo.',
    autor: 'Arthur Morgan',
    origen: 'Red Dead Redemption 2 · Videojuego'
  },

  // Gente real / Historia / Filosofía / Cultura
  {
    texto: 'El éxito no es definitivo, el fracaso no es fatal: lo que cuenta es el valor para continuar.',
    autor: 'Winston Churchill',
    origen: 'Historia · Real'
  },
  {
    texto: 'La disciplina es el puente entre las metas y los logros.',
    autor: 'Jim Rohn',
    origen: 'Desarrollo personal · Real'
  },
  {
    texto: 'Haz lo que puedas, con lo que tengas, donde estés.',
    autor: 'Theodore Roosevelt',
    origen: 'Historia · Real'
  },
  {
    texto: 'La mente que se abre a una nueva idea jamás vuelve a su tamaño original.',
    autor: 'Albert Einstein',
    origen: 'Ciencia · Real'
  },
  {
    texto: 'No tienes que ver toda la escalera, simplemente da el primer paso.',
    autor: 'Martin Luther King Jr.',
    origen: 'Historia · Real'
  },
  {
    texto: 'El conocimiento habla, pero la sabiduría escucha.',
    autor: 'Jimi Hendrix',
    origen: 'Música · Real'
  },
  {
    texto: 'La constancia vence lo que la dicha no alcanza.',
    autor: 'Proverbio clásico',
    origen: 'Sabiduría popular · Real'
  },
  {
    texto: 'No es lo que te ocurre, sino cómo reaccionas ante lo que te ocurre.',
    autor: 'Epícteto',
    origen: 'Filosofía estoica · Real'
  }
];

const CABECERAS = [
  '⚡ *FRASE RECONOCIDA*',
  '🔥 *CITA PARA RECORDAR*',
  '✨ *PALABRAS CON PESO*',
  '🎯 *EN PUNTO*',
  '💬 *GRAN FRASE*'
];

const CIERRES = [
  '— *{autor}* · _{origen}_',
  'Autor: *{autor}* | _{origen}_',
  '~ *{autor}* ({origen})',
  'Fuente: *{autor}* · _{origen}_'
];

function generarFraseInfinita() {
  const idxA = crypto.randomInt(0, CATALOGO_RECONOCIDO.length);
  const baseA = CATALOGO_RECONOCIDO[idxA];
  const cabecera = CABECERAS[crypto.randomInt(0, CABECERAS.length)];
  const cierre = CIERRES[crypto.randomInt(0, CIERRES.length)];
  const folio = crypto.randomBytes(3).toString('hex').toUpperCase();

  // Cada 3 llamadas también puede combinar dos frases célebres afines para ampliar aún más la variedad
  if (crypto.randomInt(0, 3) === 0 && CATALOGO_RECONOCIDO.length > 1) {
    let idxB = crypto.randomInt(0, CATALOGO_RECONOCIDO.length - 1);
    if (idxB >= idxA) idxB += 1;
    const baseB = CATALOGO_RECONOCIDO[idxB];

    const cierreA = cierre
      .replace('{autor}', baseA.autor)
      .replace('{origen}', baseA.origen);
    const cierreB = cierre
      .replace('{autor}', baseB.autor)
      .replace('{origen}', baseB.origen);

    return (
      `${cabecera} _#${folio}_\n\n` +
      `“${baseA.texto}”\n` +
      `${cierreA}\n\n` +
      `“${baseB.texto}”\n` +
      `${cierreB}`
    );
  }

  const cierreFormateado = cierre
    .replace('{autor}', baseA.autor)
    .replace('{origen}', baseA.origen);

  return (
    `${cabecera} _#${folio}_\n\n` +
    `“${baseA.texto}”\n` +
    `${cierreFormateado}`
  );
}

export default {
  name: ['frase', 'frases', 'quote'],
  description: 'Entrega frases buenas y reconocidas de anime, videojuegos y personas reales de forma infinita.',
  category: 'utils',
  ownerOnly: false,

  async run({ sock, from, msg }) {
    await sock.sendMessage(
      from,
      { text: generarFraseInfinita() },
      { quoted: msg }
    );
  }
};
