import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const FRASES = [
  "Eres ese detalle bonito que ilumina mis días sin siquiera intentarlo.",
  "Si tuviera que elegir mil veces a alguien especial, mil veces te elegiría a ti.",
  "Tu nombre suena bonito hasta en silencio; gracias por existir y hacerme tan feliz.",
  "Hay personas que pasan por la vida y otras que se vuelven el mejor lugar para quedarse.",
  "Contigo hasta los días comunes se sienten mágicos y llenos de paz.",
  "Te quiero hoy, mañana y en cada momento donde tu sonrisa me acompaña."
];

export default {
  name: ["dedicatoria", "amor", "nombrecorazon"],
  category: "misc",
  description: "Genera un diseño romántico diferente con el nombre indicado y una frase bonita",

  async run({ sock, from, msg, args, body, text, reply }) {
    const raw =
      (Array.isArray(args) && args.length ? args.join(" ") : "") ||
      String(body || text || "").replace(/^[.!#/]?(dedicatoria|amor|nombrecorazon)\s*/i, "");

    const nombre = raw.trim().slice(0, 28);
    if (!nombre) {
      const aviso = "💖 Escribe un nombre para crear el diseño.\nEjemplo: *.dedicatoria Cristina*";
      if (typeof reply === "function") return reply(aviso);
      await sock.sendMessage(from, { text: aviso }, { quoted: msg });
      return;
    }

    const frase = FRASES[Math.floor(Math.random() * FRASES.length)];
    const estiloIdx = Math.floor(Math.random() * 4);
    const outPath = path.join(
      "/data/data/com.termux/files/home/Nova-Bot/tmp",
      `ded_${Date.now()}_${Math.floor(Math.random() * 10000)}.png`
    );

    const pyCode = `
import math, random, sys
from PIL import Image, ImageDraw, ImageFont

nombre = sys.argv[1]
frase = sys.argv[2]
estilo_idx = int(sys.argv[3])
out_path = sys.argv[4]

W, H = 1080, 1080
estilos = [
    ((42, 8, 24), (110, 16, 52), (255, 105, 165), (255, 65, 130), "doble"),
    ((24, 10, 48), (88, 24, 112), (245, 150, 255), (255, 95, 190), "estrellas"),
    ((58, 12, 18), (145, 32, 42), (255, 195, 140), (255, 75, 95), "clasico"),
    ((16, 24, 46), (68, 28, 86), (255, 165, 205), (255, 105, 155), "ondas"),
]
c1, c2, acento, cor_col, marco = estilos[estilo_idx % len(estilos)]

img = Image.new("RGB", (W, H), c1)
draw = ImageDraw.Draw(img)

for y in range(H):
    t = y / float(H - 1)
    r = int(c1[0] + (c2[0] - c1[0]) * t)
    g = int(c1[1] + (c2[1] - c1[1]) * t)
    b = int(c1[2] + (c2[2] - c1[2]) * t)
    draw.line([(0, y), (W, y)], fill=(r, g, b))

def dibujar_corazon(cx, cy, tam, fill, outline=None, width=2):
    pts = []
    for i in range(60):
        ang = 2 * math.pi * i / 60.0
        hx = 16 * (math.sin(ang) ** 3)
        hy = -(13 * math.cos(ang) - 5 * math.cos(2*ang) - 2 * math.cos(3*ang) - math.cos(4*ang))
        pts.append((cx + hx * tam, cy + hy * tam))
    draw.polygon(pts, fill=fill, outline=outline)

rng = random.Random()
for _ in range(rng.randint(14, 24)):
    rx = rng.randint(90, W - 90)
    ry = rng.randint(90, H - 90)
    if 240 < rx < W - 240 and 330 < ry < 740:
        continue
    tam = rng.uniform(1.1, 2.8)
    tono = tuple(min(255, max(0, v + rng.randint(-25, 25))) for v in cor_col)
    dibujar_corazon(rx, ry, tam, tono)

if marco == "doble":
    draw.rounded_rectangle([48, 48, W - 48, H - 48], radius=48, outline=acento, width=5)
    draw.rounded_rectangle([68, 68, W - 68, H - 68], radius=36, outline=cor_col, width=2)
elif marco == "estrellas":
    draw.rounded_rectangle([52, 52, W - 52, H - 52], radius=60, outline=acento, width=4)
    for sx, sy in [(110, 110), (W - 110, 110), (110, H - 110), (W - 110, H - 110)]:
        draw.ellipse([sx - 12, sy - 12, sx + 12, sy + 12], fill=acento)
elif marco == "clasico":
    draw.rectangle([55, 55, W - 55, H - 55], outline=acento, width=5)
    draw.line([(160, 260), (W - 160, 260)], fill=acento, width=3)
    draw.line([(160, 740), (W - 160, 740)], fill=acento, width=3)
else:
    for i in range(0, W, 36):
        draw.ellipse([i - 10, 38, i + 10, 58], fill=acento)
        draw.ellipse([i - 10, H - 58, i + 10, H - 38], fill=acento)

dibujar_corazon(W // 2, 235, 5.2, cor_col, outline=(255, 235, 242), width=3)

def cargar_fuente(size):
    rutas = [
        "/system/fonts/Roboto-Bold.ttf",
        "/system/fonts/NotoSans-Bold.ttf",
        "/system/fonts/DroidSans-Bold.ttf",
    ]
    for r in rutas:
        try:
            return ImageFont.truetype(r, size)
        except Exception:
            pass
    return ImageFont.load_default()

tam_nombre = 112 if len(nombre) <= 8 else (88 if len(nombre) <= 14 else 68)
f_nombre = cargar_fuente(tam_nombre)
f_frase = cargar_fuente(36)
f_sub = cargar_fuente(28)

def texto_centrado(y, txt, font, fill):
    bbox = draw.textbbox((0, 0), txt, font=font)
    tw = bbox[2] - bbox[0]
    draw.text(((W - tw) // 2, y), txt, font=font, fill=fill)

texto_centrado(395, "PARA TI", f_sub, acento)

bbox_n = draw.textbbox((0, 0), nombre, font=f_nombre)
nw = bbox_n[2] - bbox_n[0]
nx = (W - nw) // 2
ny = 455
draw.text((nx + 4, ny + 4), nombre, font=f_nombre, fill=(20, 5, 12))
draw.text((nx, ny), nombre, font=f_nombre, fill=(255, 250, 252))

palabras = frase.split()
lineas = []
actual = ""
for p in palabras:
    prueba = (actual + " " + p).strip()
    b = draw.textbbox((0, 0), prueba, font=f_frase)
    if b[2] - b[0] <= W - 180:
        actual = prueba
    else:
        if actual:
            lineas.append(actual)
        actual = p
if actual:
    lineas.append(actual)

y_linea = 635
for ln in lineas:
    texto_centrado(y_linea, ln, f_frase, (255, 236, 244))
    y_linea += 52

dibujar_corazon(W // 2, H - 155, 3.0, cor_col)
img.save(out_path, "PNG")
`;

    try {
      await execFileAsync("python3", ["-c", pyCode, nombre, frase, String(estiloIdx), outPath]);
      const caption =
        `💗 *Para ${nombre}* 💗\n\n` +
        `_${frase}_\n\n` +
        `✨ *Laboratorio de Ideas*`;

      await sock.sendMessage(
        from,
        { image: fs.readFileSync(outPath), caption },
        { quoted: msg }
      );
    } catch (err) {
      const errMsg =
        `💗 *Para ${nombre}* 💗\n\n` +
        `_${frase}_\n\n` +
        `⚠️ No pude generar la imagen (${err.message}).`;
      if (typeof reply === "function") return reply(errMsg);
      await sock.sendMessage(from, { text: errMsg }, { quoted: msg });
    } finally {
      try {
        if (fs.existsSync(outPath)) fs.unlinkSync(outPath);
      } catch {}
    }
  }
};
