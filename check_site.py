import sys
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
root=Path(sys.argv[1] if len(sys.argv)>1 else 'dist').resolve()
class Page(HTMLParser):
 def __init__(self): super().__init__();self.urls=[];self.ids=[];self.h1=0;self.lang=False;self.dir=False
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='html': self.lang=a.get('lang')=='ar';self.dir=a.get('dir')=='rtl'
  if tag=='h1': self.h1+=1
  if 'id' in a: self.ids.append(a['id'])
  for key in ('href','src'):
   if a.get(key): self.urls.append(a[key])
pages={}
for p in sorted(root.rglob('*.html')):
 o=Page();o.feed(p.read_text(encoding='utf-8'));pages[p]=o
 errors=[]
for p,o in pages.items():
 if not (o.lang and o.dir and o.h1==1): errors.append(f'{p}: heading/lang/dir')
 if len(o.ids)!=len(set(o.ids)): errors.append(f'{p}: duplicate IDs')
 for u in o.urls:
  q=urlsplit(u)
  if q.scheme or q.netloc: continue
  dest=(p.parent/unquote(q.path)).resolve() if q.path else p
  if dest.is_dir(): dest=dest/'index.html'
  if not dest.is_relative_to(root) or not dest.is_file(): errors.append(f'{p}: missing {u}')
  elif q.fragment and dest in pages and unquote(q.fragment) not in pages[dest].ids: errors.append(f'{p}: missing fragment {u}')
if errors:
 print('\n'.join(errors));raise SystemExit(1)
print(f'PASS: {len(pages)} HTML pages, unique IDs, RTL, all local links and referenced files.')
