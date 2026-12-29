"""Read-only preflight of unique, content-addressed Spawn card images."""
import concurrent.futures
import hashlib
import io
import json
import re
import sys
import urllib.request
from PIL import Image

def check(url):
    if not re.fullmatch(r'cdn/value\.[0-9a-f]{64}\.(png|webp)', url):
        return '引用格式錯誤'
    for _ in range(2):
        try:
            with urllib.request.urlopen('https://www.spawn.co/' + url, timeout=10) as response:
                data = response.read(4194305)
            if hashlib.sha256(data).hexdigest() not in url:
                return '雜湊不符'
            with Image.open(io.BytesIO(data)) as im:
                if not im.convert('RGBA').getbbox():
                    return '全透明'
            return None
        except Exception:
            continue
    return '下載或解碼失敗'

urls = sorted(set(json.load(sys.stdin)))
with concurrent.futures.ThreadPoolExecutor(6) as pool:
    print(json.dumps({u: error for u, error in zip(urls, pool.map(check, urls)) if error}))
