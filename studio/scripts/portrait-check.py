"""Read-only image checks for portraits and its CDN reference."""
import io
import hashlib
import json
import sys
import urllib.request
from PIL import Image

limit = 4 * 1024 * 1024
card = '--card' in sys.argv
if card:
    sys.argv.remove('--card')
remote = len(sys.argv) > 1
try:
    if remote:
        with urllib.request.urlopen("https://www.spawn.co/" + sys.argv[1], timeout=15) as response:
            data = response.read(limit + 1)
    else:
        data = sys.stdin.buffer.read(limit + 1)
    if not 0 < len(data) <= limit:
        sys.exit("圖檔須介於 1 位元組與 4 MiB。")
    with Image.open(io.BytesIO(data), formats=["PNG", "WEBP"]) as image:
        w, h = image.size
        if card:
            if not (220 <= w <= 2200 and 220 <= h <= 3000 and .55 <= w/h <= 1.6) or image.is_animated:
                sys.exit("卡圖請用寬 220–2200、高 220–3000、寬高比 0.55 至 1.6 的靜態圖。")
        elif not (220 <= w <= 2200 and (w * 15 == h * 11 or w * 4 == h * 3 or w == h)) or image.is_animated:
            sys.exit("請用 寬 220 至 2200 的 11:15、3:4 或 1:1 靜態圖。")
        image.load()
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        if alpha.getextrema()[1] < 128 or not card and (any(alpha.getpixel(p) > 10 for p in
                [(0, 0), (0, h-1), (w-1, 0), (w-1, h-1)]) or alpha.histogram()[0] < w*h*.01):
            sys.exit("需要可見人物、透明四角和至少 1% 全透明像素。")
        print(json.dumps(dict(width=w, height=h, ext=image.format.lower(),
                              sha=hashlib.sha256(data).hexdigest(),
                              pixels=hashlib.sha256(rgba.tobytes()).hexdigest())))
except Exception:
    sys.exit("無法讀取 CDN 圖片或解碼失敗，請檢查網路及引用。" if remote else "無法解碼，請使用有效的 PNG 或 WebP。")
