"""Render the editable plan to print-ready HTML using only Python's standard library.
Open docs/game-plan-v2.html in Chrome and print A4 with backgrounds, or use the task's PDF export.
"""
from pathlib import Path
import html,re
root=Path(__file__).resolve().parents[1]
source=(root/'docs/game-plan-v2.md').read_text()
def inline(text):
 text=html.escape(text)
 text=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',text)
 return re.sub(r'`(.+?)`',r'<code>\1</code>',text)
def render(part):
 lines=part.strip().splitlines();out=[];i=0
 while i<len(lines):
  line=lines[i].strip()
  if not line:i+=1;continue
  if line.startswith('|'):
   rows=[]
   while i<len(lines) and lines[i].strip().startswith('|'):
    cells=[c.strip() for c in lines[i].strip().strip('|').split('|')];i+=1
    if all(re.fullmatch(r':?-+:?',c.replace(' ','')) for c in cells):continue
    rows.append(cells)
   out.append('<table><thead><tr>'+''.join('<th>'+inline(x)+'</th>' for x in rows[0])+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+inline(x)+'</td>' for x in row)+'</tr>' for row in rows[1:])+'</tbody></table>');continue
  match=re.match(r'^(#{1,3}) (.*)',line)
  if match:
   n=len(match[1]);out.append(f'<h{n}>'+inline(match[2])+f'</h{n}>');i+=1;continue
  if re.match(r'^(- |\d+\. )',line):
   ordered=not line.startswith('- ');tag='ol' if ordered else 'ul';rows=[]
   while i<len(lines) and re.match(r'^(- |\d+\. )',lines[i].strip()):
    rows.append('<li>'+inline(re.sub(r'^(- |\d+\. )','',lines[i].strip()))+'</li>');i+=1
   out.append('<'+tag+'>'+''.join(rows)+'</'+tag+'>');continue
  paragraph=[line];i+=1
  while i<len(lines) and lines[i].strip() and not re.match(r'^(#|\||- |\d+\. )',lines[i].strip()):paragraph.append(lines[i].strip());i+=1
  out.append('<p>'+inline(' '.join(paragraph))+'</p>')
 return '\n'.join(out)
parts=source.split('<!-- page -->')
css='''@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;color:#263c32;background:#eee9da;font-family:'Noto Sans CJK TC','Noto Sans TC',sans-serif;font-size:10.3pt;line-height:1.72}.page{position:relative;width:210mm;height:296.5mm;padding:16mm 17mm 21mm;background:#fcf9ef;break-after:page}.page:last-child{break-after:auto}.page:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4mm;background:#304f40}.eyebrow{font-size:8pt;letter-spacing:2px;color:#9a8a5a;margin-bottom:10mm}.content h1{font-size:21pt;line-height:1.4;letter-spacing:1px;margin:0 0 7mm;color:#254638}.content h2{font-size:15pt;margin:5mm 0;color:#67714c}.content h3{font-size:11.8pt;margin:6mm 0 2mm;color:#405d46}.content p{margin:0 0 3.5mm}.content strong{font-weight:700;color:#795d2f}.content ul,.content ol{padding-left:5.5mm;margin:2mm 0 4mm}.content li{padding-left:1mm;margin-bottom:2.2mm}.content table{border-collapse:collapse;width:100%;font-size:9.4pt;line-height:1.62;margin:4mm 0 5mm}.content th{text-align:left;background:#e9e2cb;color:#294b3b;font-weight:700;padding:2.5mm 2.8mm}.content td{vertical-align:top;border-bottom:1px solid #d9d2bb;padding:2.5mm 2.8mm}.content td:first-child{color:#3d5844;min-width:23mm}.content tr{break-inside:avoid}.content code{font:9pt monospace;background:#eee8d9;padding:1px 3px}footer{position:absolute;left:17mm;right:17mm;bottom:11mm;border-top:1px solid #cfc8b0;padding-top:3mm;display:flex;justify-content:space-between;color:#8c8d73;font-size:8pt}.cover h1{font-size:30pt;margin-top:11mm}.cover h2{font-size:21pt;margin-bottom:10mm}.cover .eyebrow{color:#aa8849}.cover:before{width:6mm;background:#34523f}@media screen{.page{margin:16px auto;box-shadow:0 3px 20px #263c3220}}'''
pages=[]
for n,part in enumerate(parts,1):
 pages.append(f'<section class="page {"cover" if n==1 else ""}"><div class="eyebrow">AFTERLIGHT HAVEN · DESIGN REVIEW</div><article class="content">'+render(part)+f'</article><footer><span>企劃修訂 v2 · 2026-11-26 · 含劇情設計資料</span><span>{n:02d} / {len(parts):02d}</span></footer></section>')
result='<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>喪屍重生抽卡塔防｜企劃修訂 v2</title><style>'+css+'</style></head><body>'+''.join(pages)+'</body></html>'
(root/'docs/game-plan-v2.html').write_text(result)
print('Generated print-ready plan:',len(parts),'pages')
