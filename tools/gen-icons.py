"""生成 PWA / 主屏图标：橙底 + 白色「识」。

用法：python tools/gen-icons.py
产物：
  web/icon-192.png            圆角，manifest 的 any 图标
  web/icon-512.png            圆角，manifest 的 any 图标
  web/icon-maskable-512.png   满幅方图，manifest 的 maskable 图标（系统自己裁形）
  web/apple-touch-icon.png    满幅方图，iOS 主屏（iOS 自己加圆角，给方图才对）
"""
from PIL import Image, ImageDraw, ImageFont
import os

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'web')
FONT_CANDIDATES = [
    r'C:\Windows\Fonts\msyhbd.ttc',
    r'C:\Windows\Fonts\msyh.ttc',
    r'C:\Windows\Fonts\simhei.ttf',
    '/System/Library/Fonts/PingFang.ttc',
    '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc',
]


def font(size):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    raise SystemExit('找不到中文字体，装一个 Noto Sans CJK 或改 FONT_CANDIDATES')


def make(size, rounded=True):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    top, bottom = (255, 205, 107), (240, 144, 42)

    # 竖向渐变底
    grad = Image.new('RGBA', (size, size))
    gd = ImageDraw.Draw(grad)
    for y in range(size):
        t = y / (size - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        gd.line([(0, y), (size, y)], fill=c + (255,))

    if rounded:
        mask = Image.new('L', (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
        img.paste(grad, (0, 0), mask)
    else:
        img.paste(grad, (0, 0))

    # 底下一条深一点的土带，暗示工地
    ImageDraw.Draw(img).rounded_rectangle(
        [-size // 8, int(size * 0.78), int(size * 1.125), int(size * 1.2)],
        radius=int(size * 0.12), fill=(214, 138, 60, 70))

    # 中央「识」：留出 maskable 需要的 20% 安全边
    f = font(int(size * 0.52))
    box = ImageDraw.Draw(img).textbbox((0, 0), '识', font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    ImageDraw.Draw(img).text(((size - w) / 2 - box[0], (size - h) / 2 - box[1] - size * 0.01),
                             '识', font=f, fill=(255, 252, 244, 255))
    return img


if __name__ == '__main__':
    for s in (192, 512):
        p = os.path.join(OUT_DIR, f'icon-{s}.png')
        make(s, rounded=True).save(p)
        print(p)

    p = os.path.join(OUT_DIR, 'icon-maskable-512.png')
    make(512, rounded=False).save(p)
    print(p)

    p = os.path.join(OUT_DIR, 'apple-touch-icon.png')
    make(180, rounded=False).convert('RGB').save(p)
    print(p)
