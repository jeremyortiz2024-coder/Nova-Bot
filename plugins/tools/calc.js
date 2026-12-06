function safeMath(expr) {
  const sanitized = expr
    .replace(/\^/g, '**')
    .replace(/sqrt\(/g, 'Math.sqrt(')
    .replace(/cbrt\(/g, 'Math.cbrt(')
    .replace(/abs\(/g, 'Math.abs(')
    .replace(/sin\(/g, 'Math.sin(')
    .replace(/cos\(/g, 'Math.cos(')
    .replace(/tan\(/g, 'Math.tan(')
    .replace(/log\(/g, 'Math.log10(')
    .replace(/ln\(/g, 'Math.log(')
    .replace(/floor\(/g, 'Math.floor(')
    .replace(/ceil\(/g, 'Math.ceil(')
    .replace(/round\(/g, 'Math.round(')
    .replace(/pow\(/g, 'Math.pow(')
    .replace(/min\(/g, 'Math.min(')
    .replace(/max\(/g, 'Math.max(')
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/\be\b/g, String(Math.E));

  const blocked = /[a-zA-Z_$](?!ath\.)(?![0-9])/;
  const mathFunctions = /Math\.[a-z]+/g;
  const cleaned = sanitized.replace(mathFunctions, '');
  if (blocked.test(cleaned)) {
    throw new Error('Expresion no valida — solo operadores y funciones matematicas permitidas');
  }

  if (!/^[\d\s+\-*/%.(),Math.a-zA-Z]+$/.test(sanitized)) {
    throw new Error('Caracteres no validos en la expresion');
  }

  // eslint-disable-next-line no-new-func
  const result = Function(`"use strict"; return (${sanitized})`)();
  if (typeof result !== 'number') throw new Error('El resultado no es un numero');
  if (!isFinite(result)) throw new Error('El resultado es infinito o no es un numero');
  return Number.isInteger(result) ? String(result) : result.toPrecision(10).replace(/\.?0+$/, '');
}

export default {
  name: ['calc', 'math', 'calculate', 'solve'],
  async run({ sock, from, msg, args, text, reply }) {
    const rawArgs = Array.isArray(args) && args.length
      ? args.map(String)
      : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

    const expr = rawArgs.join(' ').trim();

    if (!expr) {
      return reply(
        '🧮 *CALCULADORA*\n\n' +
        '*Uso:* `.calc <expresion>`\n\n' +
        '*Ejemplos:*\n' +
        '• `.calc 2 ** 10` → 1024\n' +
        '• `.calc sqrt(144)` → 12\n' +
        '• `.calc sin(pi / 2)` → 1\n' +
        '• `.calc log(1000)` → 3\n' +
        '• `.calc (3 + 4) * 2` → 14\n' +
        '• `.calc pow(2, 8)` → 256\n\n' +
        '*Funciones:* sqrt, cbrt, abs, sin, cos, tan, log, ln, floor, ceil, round, pow, min, max\n' +
        '*Constantes:* pi, e'
      );
    }

    try {
      const result = safeMath(expr);
      await sock.sendMessage(
        from,
        { text: `🧮 *Calculadora*\n\n📥 *Entrada:* \`${expr}\`\n📤 *Resultado:* \`${result}\`` },
        { quoted: msg }
      );
    } catch (error) {
      await sock.sendMessage(
        from,
        { text: `❌ *Error:* ${error && error.message ? error.message : String(error)}` },
        { quoted: msg }
      );
    }
  },
};
