#!/usr/bin/env python3
"""Branded 1200x630 social preview card."""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

F = "/workspace/work/fonts/"
A = "/workspace/work/kindergarten-ai-hub/assets/"
W, H = 1200, 630
jua = lambda s: ImageFont.truetype(F + "Jua-Regular.ttf", s)
gow = lambda s: ImageFont.truetype(F + "GowunDodum-Regular.ttf", s)

# ── pastel background: 4-corner gradient upscaled ─────────
corners = Image.new("RGB", (4, 4))
px = corners.load()
pal = {  # (x,y) -> color
    (0, 0): (255, 240, 230), (1, 0): (248, 240, 252),
    (0, 1): (255, 251, 236), (1, 1): (234, 248, 241),
}
for y in range(4):
    for x in range(4):
        px[x, y] = pal[(x // 3, y // 3)]
bg = corners.resize((W, H), Image.BICUBIC).convert("RGBA")

# soft colour blooms
def bloom(color, alpha, cx, cy, r):
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).ellipse([cx - r, cy - r, cx + r, cy + r], fill=alpha)
    mask = mask.filter(ImageFilter.GaussianBlur(r * 0.6))
    layer = Image.new("RGBA", (W, H), color + (255,))
    layer.putalpha(mask)
    return layer

for c, a, cx, cy, r in [((255, 226, 207), 95, 80, 30, 260), ((255, 245, 208), 75, 360, 640, 240)]:
    bg.alpha_composite(bloom(c, a, cx, cy, r))
# soft white glow behind the copy
bg.alpha_composite(bloom((255, 255, 255), 110, 330, 320, 330))

d = ImageDraw.Draw(bg)

# ── right: template collage ──────────────────────────────
def rounded(img, radius=26):
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, img.size[0] - 1, img.size[1] - 1], radius=radius, fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask)
    return out

card = rounded(Image.open(A + "kit-playstory-card-1.jpg").convert("RGB").resize((320, 400), Image.LANCZOS), 22)
wide = rounded(Image.open(A + "kit-graduation-16x9-1.jpg").convert("RGB").resize((430, 242), Image.LANCZOS), 20)

def paste_rot(base, im, xy, angle):
    rot = im.rotate(angle, expand=True, resample=Image.BICUBIC)
    sh = Image.new("RGBA", rot.size, (0, 0, 0, 0))
    sh.putalpha(rot.split()[3].point(lambda v: int(v * 0.22)))
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    base.alpha_composite(sh, (xy[0] + 6, xy[1] + 12))
    base.alpha_composite(rot, xy)

paste_rot(bg, wide, (690, 130), 5)
paste_rot(bg, card, (845, 190), -7)

star = Image.open(A + "sticker-01-star.png").convert("RGBA").resize((88, 88), Image.LANCZOS)
bg.alpha_composite(star, (1102, 42))
sun = Image.open(A + "sticker-09-sun.png").convert("RGBA").resize((72, 72), Image.LANCZOS)
bg.alpha_composite(sun, (640, 470))

d = ImageDraw.Draw(bg)

# ── left text ────────────────────────────────────────────
X = 76
bx0, by0, bx1, by1 = X, 58, X + 392, 108
d.rounded_rectangle([bx0, by0, bx1, by1], radius=25, fill=(255, 255, 255, 245), outline=(246, 227, 200, 255), width=2)
d.ellipse([bx0 + 20, by0 + 19, bx0 + 32, by0 + 31], fill=(236, 134, 99))
d.text((bx0 + 44, by0 + 14), "2026 개정 누리과정 반영", font=gow(23), fill=(122, 91, 60))

def fit(text, font_fn, start, max_w):
    s = start
    while s > 20:
        f = font_fn(s)
        if f.getlength(text) <= max_w:
            return f, s
        s -= 1
    return font_fn(s), s

maxw = 520
l1, s1 = fit("선생님의 퇴근을", jua, 64, maxw)
l2, s2 = fit("앞당기는 업무 도구 4종", jua, 64, maxw)
ls = min(s1, s2)
f1, f2 = jua(ls), jua(ls)
y = 140
d.text((X, y), "선생님의 퇴근을", font=f1, fill=(70, 58, 49))
y += int(ls * 1.16)
d.text((X, y), "앞당기는 업무 도구 4종", font=f2, fill=(47, 110, 94))
y += int(ls * 1.12)
d.line([(X + 4, y), (X + 210, y - 4), (X + 380, y - 1)], fill=(246, 185, 154), width=7, joint="curve")

y += 44
d.text((X, y), "생기부 · 활동지 · 얼굴합성 · 학부모 답장", font=gow(28), fill=(95, 84, 72))
d.text((X, y + 44), "설치 없이 브라우저에서 바로, 무료로 먼저", font=gow(26), fill=(140, 128, 116))

u = "sinyoa777-eng.github.io/kindergarten-ai-hub"
uf = gow(22)
tw = d.textlength(u, font=uf)
d.rounded_rectangle([X, 498, X + tw + 46, 550], radius=26, fill=(47, 110, 94))
d.text((X + 23, 512), u, font=uf, fill=(255, 255, 255))
d.text((X, 566), "다솜쌤", font=jua(28), fill=(120, 104, 90))

bg.convert("RGB").save(A + "og-cover.jpg", "JPEG", quality=90, optimize=True, progressive=True)
print("saved", os.path.getsize(A + "og-cover.jpg") // 1024, "KB", "title size", ls)
