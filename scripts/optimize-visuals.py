"""Optional authoring utility: encode embedded PNGs as mobile WebP; keep dimensions and alpha, never resize artwork."""
import base64,io,json
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
cache={}
def optimize(source):
 if not source.startswith('data:image/png;base64,'):return source
 if source in cache:return cache[source]
 original=Image.open(io.BytesIO(base64.b64decode(source.split(',',1)[1]))).convert('RGBA')
 stream=io.BytesIO();original.save(stream,format='WEBP',lossless=False,quality=78,method=4,exact=True,alpha_quality=100)
 compressed=stream.getvalue();restored=Image.open(io.BytesIO(compressed)).convert('RGBA')
 if original.size!=restored.size or original.getchannel('A').tobytes()!=restored.getchannel('A').tobytes():raise RuntimeError('Image size / transparency verification failed')
 result='data:image/webp;base64,'+base64.b64encode(compressed).decode()
 if len(result)>=len(source):result=source
 cache[source]=result
 print(f'{len(source):,} -> {len(result):,} bytes',flush=True)
 return result
def walk(value):
 if isinstance(value,dict):return {k:walk(v) for k,v in value.items()}
 if isinstance(value,list):return [walk(v) for v in value]
 return optimize(value) if isinstance(value,str) else value
def fingerprint(source):
 n=2166136261
 for ch in source:n=((n^ord(ch))*16777619)&0xffffffff
 return format(n,'x')
paths=['content/art.json','content/characters.json','content/visuals.json']
data={name:walk(json.loads((ROOT/name).read_text())) for name in paths}
art=data['content/art.json'];characters=data['content/characters.json'];pack=data['content/visuals.json']
pack['bindings'].update(traveler=fingerprint(art['portraits']['traveler']),gardener=fingerprint(art['portraits']['linmu']),survivor=fingerprint(next(c for c in characters['characters'] if c['id']=='npc_02')['portrait']))
for name,value in data.items():(ROOT/name).write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n')
