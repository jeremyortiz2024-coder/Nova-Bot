import axios from 'axios';
import https from 'https';
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { pipeline } from 'stream/promises';
import { Transform } from 'stream';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const TEMP_DIR = path.resolve(__dirname, '../../tmp');
const MAX_INPUT_MB = 500;
const MAX_SIZE_MB = 60;
const MAX_INPUT_BYTES = MAX_INPUT_MB * 1024 * 1024;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;
const DOWNLOAD_TIMEOUT = 120000;

const httpsAgent = new https.Agent({
  keepAlive: false,
  rejectUnauthorized: false
});

function validateTikTokUrl(value) {
  try {
    const parsed = new URL(value);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return hostname === 'tiktok.com' || hostname.endsWith('.tiktok.com');
  } catch {
    return false;
  }
}

function extraerVideoId(urlStr) {
  const m = String(urlStr || '').match(/\/video\/(\d+)/);
  return m ? m[1] : null;
}

function createSizeLimiter(maxBytes) {
  let downloaded = 0;
  return new Transform({
    transform(chunk, encoding, callback) {
      downloaded += chunk.length;
      if (downloaded > maxBytes) {
        return callback(new Error(`El video supera el límite de ${MAX_INPUT_MB} MB.`));
      }
      callback(null, chunk);
    }
  });
}

async function resolveShortUrl(url) {
  try {
    const { stdout } = await execFileAsync('curl', [
      '-k',
      '-s',
      '-L',
      '-o',
      '/dev/null',
      '-w',
      '%{url_effective}',
      '--max-time',
      '12',
      '-A',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
      url
    ]);
    const resolved = stdout.trim();
    return resolved && resolved.startsWith('http') ? resolved : url;
  } catch {
    return url;
  }
}

async function curlFetchPage(targetUrl) {
  const { stdout } = await execFileAsync('curl', [
    '-k',
    '-sS',
    '-L',
    '--max-time',
    '15',
    '-A',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    '-H',
    'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    '-H',
    'Accept-Language: es-ES,es;q=0.9,en;q=0.8',
    targetUrl
  ]);
  return stdout || '';
}

function extraerUrlsVideoHtml(html, videoId) {
  if (typeof html !== 'string' || !html) return [];
  const limpio = html
    .replace(/\\u002F/g, '/')
    .replace(/\\\//g, '/')
    .replace(/&amp;/g, '&');

  // Priorizar URLs cercanas al ID del video si existe
  let segmento = limpio;
  if (videoId) {
    const idx = limpio.indexOf(videoId);
    if (idx !== -1) {
      const start = Math.max(0, idx - 4000);
      const end = Math.min(limpio.length, idx + 12000);
      segmento = limpio.slice(start, end);
    }
  }

  const allUrls = segmento.match(/https?:\/\/[^\s"'<>\\)]+/g) || [];
  const filtradas = allUrls.filter((u) => {
    if (/\.(jpg|jpeg|png|webp|gif|svg|ico|css|js|woff2?|ttf)(\?|$)/i.test(u)) return false;
    if (/cover|avatar|poster|thumb|image|music|sound/i.test(u) && !/\.mp4/i.test(u)) return false;
    return (
      /tiktokcdn|muscdn|byteoversea|ibytedtos|akamaized|v16|v19|v26/i.test(u) &&
      (/\.(mp4)(\?|$)/i.test(u) || /mime_type=video_mp4|\/video\/tos\/|playAddr|downloadAddr/i.test(u))
    );
  });

  return [...new Set(filtradas)];
}

function extraerTituloHtml(html) {
  if (typeof html !== 'string' || !html) return 'Video de TikTok';
  const ogTitle = html.match(/property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
  if (ogTitle?.[1]) return ogTitle[1].trim();
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return titleTag?.[1]?.trim() || 'Video de TikTok';
}

async function getTikTokData(rawUrl) {
  const expandedUrl = await resolveShortUrl(rawUrl);
  const videoId = extraerVideoId(expandedUrl) || extraerVideoId(rawUrl);
  const urlsToTry = [...new Set([expandedUrl, rawUrl])];

  let lastErr = 'No se pudo localizar el video exacto del enlace';
  for (const targetUrl of urlsToTry) {
    try {
      const html = await curlFetchPage(targetUrl);
      const videoUrls = extraerUrlsVideoHtml(html, videoId);
      if (videoUrls.length) {
        return {
          videoUrls,
          title: extraerTituloHtml(html),
          authorNick: 'Desconocido',
          likes: 'N/A',
          shares: 'N/A',
          downloads: 'N/A',
          comments: 'N/A'
        };
      }
      lastErr = html.length < 500 ? 'Respuesta bloqueada o incompleta' : 'No se encontró enlace directo del video';
    } catch (err) {
      const msg = err?.message || String(err);
      if (/EPROTO|SSL/i.test(msg)) lastErr = 'error SSL en página';
      else if (/timed out|28\)/i.test(msg)) lastErr = 'tiempo agotado en página';
      else lastErr = msg.split('\n')[0].slice(0, 60);
    }
  }

  throw new Error(lastErr);
}

async function esVideoValido(filePath) {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=codec_name',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath
    ]);
    return Boolean(stdout && stdout.trim());
  } catch {
    return false;
  }
}

async function downloadWithCurl(videoUrl, outputPath) {
  await execFileAsync('curl', [
    '-k',
    '-L',
    '--fail',
    '--silent',
    '--show-error',
    '--max-time',
    '120',
    '--max-filesize',
    String(MAX_INPUT_BYTES),
    '-A',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    '-e',
    'https://www.tiktok.com/',
    videoUrl,
    '-o',
    outputPath
  ]);

  const stats = await fs.promises.stat(outputPath);
  if (!stats.size || stats.size < 4096) {
    throw new Error('Archivo vacío o demasiado pequeño.');
  }
  if (!(await esVideoValido(outputPath))) {
    throw new Error('El archivo descargado no es un video válido.');
  }
  return stats.size;
}

async function downloadSingleUrl(videoUrl, outputPath) {
  try {
    return await downloadWithCurl(videoUrl, outputPath);
  } catch {
    try { await fs.promises.unlink(outputPath); } catch {}

    const response = await axios.get(videoUrl, {
      responseType: 'stream',
      timeout: DOWNLOAD_TIMEOUT,
      httpsAgent,
      maxContentLength: Infinity,
      maxBodyLength: Infinity,
      maxRedirects: 5,
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        Referer: 'https://www.tiktok.com/',
        Accept: '*/*'
      }
    });

    if (response.status !== 200) {
      response.data.destroy();
      throw new Error(`El servidor de video respondió con HTTP ${response.status}.`);
    }

    const contentLength = Number(response.headers['content-length']);
    if (Number.isFinite(contentLength) && contentLength > MAX_INPUT_BYTES) {
      response.data.destroy();
      throw new Error(`El video supera el límite de ${MAX_INPUT_MB} MB.`);
    }

    await pipeline(
      response.data,
      createSizeLimiter(MAX_INPUT_BYTES),
      fs.createWriteStream(outputPath)
    );

    const stats = await fs.promises.stat(outputPath);
    if (!stats.size || stats.size < 4096) {
      try { await fs.promises.unlink(outputPath); } catch {}
      throw new Error('El archivo descargado está vacío o incompleto.');
    }
    if (!(await esVideoValido(outputPath))) {
      try { await fs.promises.unlink(outputPath); } catch {}
      throw new Error('El stream descargado no contiene un video válido.');
    }
    return stats.size;
  }
}

async function downloadTikTokStream(videoUrls, outputPath) {
  let lastError = null;
  for (const u of videoUrls) {
    try {
      return await downloadSingleUrl(u, outputPath);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error('Ninguna URL encontrada era un video válido.');
}

async function getVideoDuration(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ]);

  const duration = Number(stdout.trim());
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error('No se pudo validar la duración del video.');
  }
  return duration;
}

async function processTikTokVideo(inputPath, outputPath, fileSize) {
  if (fileSize <= MAX_SIZE_BYTES) {
    try {
      await execFileAsync('ffmpeg', [
        '-y',
        '-i',
        inputPath,
        '-c',
        'copy',
        '-avoid_negative_ts',
        'make_zero',
        '-movflags',
        '+faststart',
        outputPath
      ]);
      await getVideoDuration(outputPath);
      return outputPath;
    } catch {}
  }

  let maxWidth = 1920;
  if (fileSize > 150 * 1024 * 1024) {
    maxWidth = 854;
  } else if (fileSize > 100 * 1024 * 1024) {
    maxWidth = 1280;
  }

  const scaleFilter = `scale='if(gt(iw,${maxWidth}),${maxWidth},iw)':-2`;
  await execFileAsync('ffmpeg', [
    '-y',
    '-i',
    inputPath,
    '-vf',
    scaleFilter,
    '-c:v',
    'libx264',
    '-preset',
    'ultrafast',
    '-crf',
    '28',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-threads',
    '2',
    '-movflags',
    '+faststart',
    '-pix_fmt',
    'yuv420p',
    outputPath
  ]);

  await getVideoDuration(outputPath);
  return outputPath;
}

async function safeReact(react, emoji) {
  try {
    if (typeof react === 'function') {
      await react(emoji);
    }
  } catch {}
}

export default {
  name: ['tiktok', 'tt'],
  description: 'Descarga videos de TikTok rápido.',
  category: 'dl',
  groupOnly: false,

  async run({
    sock,
    from,
    msg,
    args,
    usedPrefix,
    cmdName,
    reply,
    react
  }) {
    let inputPath;
    let outputPath;

    try {
      const url = args?.[0]?.trim();
      if (!url) {
        return reply({
          text:
            `🎵 Por favor, ingresa un enlace de TikTok.\n\n` +
            `📝 *Ejemplo:* ${usedPrefix}${cmdName} https://www.tiktok.com/@usuario/video/1234567890`
        });
      }

      if (!validateTikTokUrl(url)) {
        return reply({
          text:
            `❌ URL de TikTok inválida. Por favor verifica el enlace.\n\n` +
            `✅ *URLs válidas:*\n` +
            `• https://www.tiktok.com/@usuario/video/...\n` +
            `• https://vm.tiktok.com/...\n` +
            `• https://vt.tiktok.com/...`
        });
      }

      await safeReact(react, '🔄');
      await reply({
        text: '> ✎...Descargando video.'
      });

      await fs.promises.mkdir(TEMP_DIR, { recursive: true });

      const randomId = crypto.randomBytes(8).toString('hex');
      inputPath = path.join(TEMP_DIR, `tt_${randomId}.mp4`);
      outputPath = path.join(TEMP_DIR, `tt_${randomId}_out.mp4`);

      const result = await getTikTokData(url);
      const fileSize = await downloadTikTokStream(result.videoUrls, inputPath);
      const finalPath = await processTikTokVideo(inputPath, outputPath, fileSize);

      const titulo = result.title;
      let caption = `☑ *Video de TikTok descargado*\n`;
      caption += `─╮\n`;
      caption += `   ╰━━━━━━(☆)━━━━━━─╮\n`;
      caption += `*👤 ᴀᴜᴛᴏʀ:* ${result.authorNick || 'Desconocido'}\n`;
      caption += `*♡ ʟɪᴋᴇs:* ${result.likes ?? 'N/A'}\n`;
      caption += `*⌲ sʜᴀʀᴇ:* ${result.shares ?? 'N/A'}\n`;
      caption += `*⎙ sᴀᴠᴇ:* ${result.downloads ?? 'N/A'}\n`;
      caption += `*○ ᴄᴏᴍᴍᴇɴᴛ:* ${result.comments ?? 'N/A'}\n`;
      caption += `*📹 ᴛɪᴛᴜʟᴏ:* ${titulo}`;

      await sock.sendMessage(
        from,
        {
          video: { url: finalPath },
          mimetype: 'video/mp4',
          fileName: 'tiktok.mp4',
          caption
        },
        {
          quoted: msg
        }
      );

      await safeReact(react, '✅');
    } catch (error) {
      console.error('[TIKTOK DOWNLOAD ERROR]', error);
      await safeReact(react, '❌');
      await reply({
        text: `❌ Error al procesar la descarga: ${error.message}`
      });
    } finally {
      for (const file of [inputPath, outputPath]) {
        if (!file) continue;
        try {
          await fs.promises.unlink(file);
        } catch {}
      }
    }
  }
};
