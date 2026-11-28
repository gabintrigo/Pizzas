from PIL import Image, ImageDraw
S = 2048
k = S / 1024
im = Image.new("RGB", (S, S))
d = ImageDraw.Draw(im)
top, bot = (255, 96, 74), (222, 58, 40)
for y in range(S):
    t = y / (S - 1)
    d.line([(0, y), (S, y)], fill=tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
# talão branco com o fundo em dentes
x0, x1, y0, y1 = 287 * k, 737 * k, 210 * k, 790 * k
r = 54 * k
d.rounded_rectangle([x0, y0, x1, y1], radius=r, fill=(255, 252, 248))
dentes = 7
w = (x1 - x0) / dentes
h = 34 * k
d.rectangle([x0, y1 - r, x1, y1], fill=(255, 252, 248))
pts = [(x0, y1 - 2)]
for i in range(dentes):
    pts += [(x0 + i * w + w / 2, y1 + h), (x0 + (i + 1) * w, y1 - 2)]
d.polygon(pts, fill=(255, 252, 248))
# linhas: a primeira riscada com visto
cinza, escuro, verm = (226, 220, 214), (60, 56, 60), (229, 67, 47)
cx = 372 * k
for i, y in enumerate([350, 470, 590]):
    y *= k
    if i == 0:
        d.ellipse([cx - 30 * k, y - 30 * k, cx + 30 * k, y + 30 * k], fill=verm)
        d.line([(cx - 14 * k, y + 1 * k), (cx - 3 * k, y + 12 * k), (cx + 15 * k, y - 11 * k)], fill=(255, 255, 255), width=int(10 * k), joint="curve")
        d.rounded_rectangle([430 * k, y - 15 * k, 660 * k, y + 15 * k], radius=15 * k, fill=cinza)
    else:
        d.ellipse([cx - 30 * k, y - 30 * k, cx + 30 * k, y + 30 * k], outline=(200, 193, 186), width=int(9 * k))
        d.rounded_rectangle([430 * k, y - 15 * k, (640 if i == 1 else 600) * k, y + 15 * k], radius=15 * k, fill=escuro)
d.rounded_rectangle([340 * k, 690 * k, 684 * k, 702 * k], radius=6 * k, fill=cinza)
big = im.resize((1024, 1024), Image.LANCZOS)
big.save("site/icone-1024.png")
for n, s in [("icone-180.png", 180), ("icone-192.png", 192), ("icone-512.png", 512), ("icone-mascara-512.png", 512)]:
    big.resize((s, s), Image.LANCZOS).save("site/" + n, optimize=True)
print("ok")
