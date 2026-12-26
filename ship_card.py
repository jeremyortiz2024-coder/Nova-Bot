import sys, urllib.request, io
from PIL import Image, ImageDraw, ImageOps

out_path, url_a, url_b, percent = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
W, H = 900, 420
img = Image.new("RGB", (W, H), (255, 182, 213))
draw = ImageDraw.Draw(img)

for y in range(H):
    t = y / max(1, H - 1)
    r = int(255 * (1 - t) + 236 * t)
    g = int(165 * (1 - t) + 112 * t)
    b = int(205 * (1 - t) + 170 * t)
    draw.line([(0, y), (W, y)], fill=(r, g, b))

def fetch_circle(url, size=220):
    avatar = Image.new("RGBA", (size, size), (255, 240, 246, 255))
    if url and url != "none":
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                raw = Image.open(io.BytesIO(resp.read())).convert("RGBA")
                avatar = ImageOps.fit(raw, (size, size), method=Image.Resampling.LANCZOS)
        except Exception:
            pass
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size, size), fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(avatar, (0, 0), mask)
    border = Image.new("RGBA", (size + 12, size + 12), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(border)
    bdraw.ellipse((0, 0, size + 11, size + 11), fill=(255, 255, 255, 255))
    border.paste(out, (6, 6), out)
    return border

cA = fetch_circle(url_a, 220)
cB = fetch_circle(url_b, 220)
img.paste(cA, (120, 75), cA)
img.paste(cB, (548, 75), cB)

draw.ellipse((412, 152, 488, 228), fill=(255, 255, 255))
draw.text((442, 182), "<3", fill=(219, 39, 119))

bar_x0, bar_y0, bar_x1, bar_y1 = 180, 342, 720, 374
draw.rounded_rectangle((bar_x0, bar_y0, bar_x1, bar_y1), radius=16, fill=(255, 255, 255))
try:
    pct = max(0, min(100, int(float(percent))))
except Exception:
    pct = 50
fill_w = int((bar_x1 - bar_x0) * (pct / 100.0))
if fill_w > 12:
    draw.rounded_rectangle((bar_x0, bar_y0, bar_x0 + fill_w, bar_y1), radius=16, fill=(219, 39, 119))

img.save(out_path, "PNG")
print("CARD_SCRIPT_OK")
