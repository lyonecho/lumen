# Generates Lumen PWA/home-screen icons with PIL (no external assets).
# A dark rounded field with the accent ring + pulse — matches the in-app BrandMark.
from PIL import Image, ImageDraw

BG = (19, 22, 27, 255)        # app background, near-black cool
TRACK = (52, 57, 66, 255)     # faint ring track
ACCENT = (86, 190, 245, 255)  # electric azure (matches --accent)

def make(n: int, rounded: bool) -> Image.Image:
    # Supersample 4x for smooth arcs, then downscale.
    s = n * 4
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=int(s * 0.22), fill=BG)
    else:
        d.rectangle([0, 0, s - 1, s - 1], fill=BG)

    cx = cy = s / 2
    r = s * 0.31
    w = int(s * 0.075)
    bbox = [cx - r, cy - r, cx + r, cy + r]
    # Full faint track, then a bright accent arc with a small gap (the brand mark).
    d.arc(bbox, 0, 360, fill=TRACK, width=w)
    d.arc(bbox, -95, 175, fill=ACCENT, width=w)

    # Pulse / ECG line through the middle.
    px = s * 0.17
    pts = [
        (cx - px, cy),
        (cx - px * 0.45, cy),
        (cx - px * 0.12, cy - s * 0.085),
        (cx + px * 0.18, cy + s * 0.10),
        (cx + px * 0.5, cy),
        (cx + px, cy),
    ]
    d.line(pts, fill=ACCENT, width=int(s * 0.028), joint="curve")

    return img.resize((n, n), Image.LANCZOS)

OUT = "/Users/chephrenjennemann/Workspace/lumen/public"
make(512, True).save(f"{OUT}/icon-512.png")
make(192, True).save(f"{OUT}/icon-192.png")
make(180, False).save(f"{OUT}/apple-touch-icon.png")   # iOS rounds it itself
make(32, False).save(f"{OUT}/favicon-32.png")
print("icons written to", OUT)
