export default {
  name: ['sudoku', 'sudokugen', 'sudokusolve', 'sdk'],
  async run({ sock, from, msg, args, text, reply }) {
    const rawArgs = Array.isArray(args) && args.length
      ? args.map(String)
      : (typeof text === 'string' && text.trim() ? text.trim().split(/\s+/) : []);

    const isValidPlacement = (board, row, col, num) => {
      for (let i = 0; i < 9; i++) {
        if (board[row][i] === num || board[i][col] === num) return false;
      }
      const boxRow = Math.floor(row / 3) * 3;
      const boxCol = Math.floor(col / 3) * 3;
      for (let r = boxRow; r < boxRow + 3; r++) {
        for (let c = boxCol; c < boxCol + 3; c++) {
          if (board[r][c] === num) return false;
        }
      }
      return true;
    };

    const solveBoard = (board) => {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] === 0) {
            for (let n = 1; n <= 9; n++) {
              if (isValidPlacement(board, r, c, n)) {
                board[r][c] = n;
                if (solveBoard(board)) return true;
                board[r][c] = 0;
              }
            }
            return false;
          }
        }
      }
      return true;
    };

    const generateSolvedBoard = () => {
      const board = Array.from({ length: 9 }, () => Array(9).fill(0));
      const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9];
      const fill = (r = 0, c = 0) => {
        if (r === 9) return true;
        const nextR = c === 8 ? r + 1 : r;
        const nextC = c === 8 ? 0 : c + 1;
        const shuffled = [...nums].sort(() => Math.random() - 0.5);
        for (const n of shuffled) {
          if (isValidPlacement(board, r, c, n)) {
            board[r][c] = n;
            if (fill(nextR, nextC)) return true;
            board[r][c] = 0;
          }
        }
        return false;
      };
      fill();
      return board;
    };

    const formatGrid = (board) => {
      const lines = [];
      for (let r = 0; r < 9; r++) {
        if (r === 3 || r === 6) lines.push('------+-------+------');
        const rowParts = [];
        for (let c = 0; c < 9; c++) {
          if (c === 3 || c === 6) rowParts.push('|');
          const v = board[r][c];
          rowParts.push(v === 0 ? '.' : String(v));
        }
        lines.push(rowParts.join(' '));
      }
      return lines.join('\n');
    };

    if (!rawArgs.length || rawArgs[0].toLowerCase() === 'help') {
      return reply(
        '🧩 *Sudoku*\n\n' +
        '*Generar tablero:*\n' +
        '`.sudoku generate easy`\n' +
        '`.sudoku generate medium`\n' +
        '`.sudoku generate hard`\n\n' +
        '*Resolver tablero:*\n' +
        '`.sudoku solve 530070000600195000098000060800060003400803001700020006060000280000419005000080079`\n\n' +
        'ℹ️ Usa 81 digitos (0 para vacios).'
      );
    }

    const subCmd = rawArgs[0].toLowerCase();

    if (subCmd === 'generate') {
      const difficulty = (rawArgs[1] || 'medium').toLowerCase();
      const cluesMap = { easy: 40, medium: 32, hard: 25 };
      if (!cluesMap[difficulty]) {
        return reply('❌ Dificultad no valida. Usa: `easy`, `medium` o `hard`.');
      }

      const solved = generateSolvedBoard();
      const puzzleBoard = solved.map((row) => [...row]);
      const positions = [];
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) positions.push([r, c]);
      }
      positions.sort(() => Math.random() - 0.5);

      const targetClues = cluesMap[difficulty];
      let toRemove = 81 - targetClues;
      for (const [r, c] of positions) {
        if (toRemove <= 0) break;
        puzzleBoard[r][c] = 0;
        toRemove--;
      }

      const code81 = puzzleBoard.flat().join('');
      const cluesCount = code81.split('').filter((ch) => ch !== '0').length;
      const emojiMap = { easy: '🟢', medium: '🟡', hard: '🔴' };

      await sock.sendMessage(
        from,
        {
          text:
            `🧩 *Sudoku — ${emojiMap[difficulty]} ${difficulty.toUpperCase()}*\n` +
            `📊 *Pistas:* ${cluesCount}/81\n\n` +
            `\`\`\`\n${formatGrid(puzzleBoard)}\n\`\`\`\n\n` +
            `*Codigo del tablero:*\n\`${code81}\`\n\n` +
            `_Usa \`.sudoku solve ${code81}\` para ver la solucion_`
        },
        { quoted: msg }
      );
    } else if (subCmd === 'solve') {
      const gridStr = (rawArgs[1] || '').trim();
      if (!gridStr) {
        return reply('❌ Envia un codigo de 81 digitos (0 = vacio).\nEjemplo:\n`.sudoku solve 530070000600195000098000060800060003400803001700020006060000280000419005000080079`');
      }
      if (!/^[0-9]{81}$/.test(gridStr)) {
        return reply(`❌ Debe tener exactamente 81 digitos (0-9). Recibi ${gridStr.length} caracteres.`);
      }

      const initialBoard = [];
      const workBoard = [];
      let filled = 0;
      for (let r = 0; r < 9; r++) {
        const rowInit = [];
        const rowWork = [];
        for (let c = 0; c < 9; c++) {
          const val = Number(gridStr[r * 9 + c]);
          if (val !== 0) filled++;
          rowInit.push(val);
          rowWork.push(val);
        }
        initialBoard.push(rowInit);
        workBoard.push(rowWork);
      }

      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const v = initialBoard[r][c];
          if (v !== 0) {
            initialBoard[r][c] = 0;
            if (!isValidPlacement(initialBoard, r, c, v)) {
              return reply('❌ El tablero inicial tiene numeros repetidos en fila, columna o bloque.');
            }
            initialBoard[r][c] = v;
          }
        }
      }

      if (!solveBoard(workBoard)) {
        return reply('❌ No se encontro solucion valida para este Sudoku.');
      }

      await sock.sendMessage(
        from,
        {
          text:
            `🧩 *Sudoku Resuelto!*\n` +
            `✅ *Celdas con pista:* ${filled}/81\n\n` +
            `*Tablero:*\n\`\`\`\n${formatGrid(initialBoard)}\n\`\`\`\n\n` +
            `*Solucion:*\n\`\`\`\n${formatGrid(workBoard)}\n\`\`\``
        },
        { quoted: msg }
      );
    } else {
      return reply(`❌ Subcomando desconocido: *${subCmd}*\nUsa \`generate\` o \`solve\`.`);
    }
  },
};
