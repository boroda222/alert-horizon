#!/usr/bin/env python3
"""RSO public feed adapter. Standard library only. Serves index and /api/alerts.json."""
import json, re, threading, time, urllib.request, urllib.error, xml.etree.ElementTree as ET
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path(__file__).resolve().parent
FEED='https://komunikaty.tvp.pl/komunikatyxml/wszystkie/wszystkie/0?_format=xml'
cache={'alerts':[], 'fetched_at':None, 'error':'not fetched'}
lock=threading.Lock()
NAMES=['dolnośląskie','kujawsko-pomorskie','lubelskie','lubuskie','łódzkie','małopolskie','mazowieckie','opolskie','podkarpackie','podlaskie','pomorskie','śląskie','świętokrzyskie','warmińsko-mazurskie','wielkopolskie','zachodniopomorskie']
def normalize(s):
 import unicodedata
 return ''.join(c for c in unicodedata.normalize('NFKD',str(s).lower().replace('ł','l')) if c.isalpha() and not unicodedata.combining(c))
def field(el, names):
 for child in el.iter():
  tag=child.tag.rsplit('}',1)[-1].lower()
  if tag in names and child.text and child.text.strip():return child.text.strip()
 return ''
def fetch():
 req=urllib.request.Request(FEED,headers={'User-Agent':'AlertHorizon/0.1 (public RSO integration)'})
 with urllib.request.urlopen(req,timeout=15) as r: raw=r.read(3000000)
 root=ET.fromstring(raw)
 # Fail closed if the upstream document does not expose recognizable message items.
 items=[e for e in root.iter() if e.tag.rsplit('}',1)[-1].lower() in ('news','komunikat','item')]
 if not items:raise ValueError('RSO XML schema not recognized; inspect upstream before enabling alerts')
 alerts=[];now=datetime.now(timezone.utc)
 for item in items:
  title=field(item,{'title','tytul','name'});body=field(item,{'content','description','tresc','body'});region=field(item,{'wojewodztwo','voivodeship','region'});area=field(item,{'powiat','county','area'});start=field(item,{'date','created','created_at','start','valid_from','publicationdate'});end=field(item,{'valid_to','expires','end'});content=' '.join([title,body]);low=normalize(content)
  if not content.strip():continue
  # Without reliable validity fields, do not assert that a warning is active.
  try:
   from datetime import datetime
   def dt(s):return datetime.fromisoformat(s.replace('Z','+00:00'))
   s=dt(start);s=s if s.tzinfo else s.replace(tzinfo=timezone.utc)
   e=dt(end);e=e if e.tzinfo else e.replace(tzinfo=timezone.utc)
   if not(s<=now<=e):continue
  except (ValueError,TypeError):continue
  air=('atakzpowietrza' in low or 'zagrozeniezpowietrza' in low or 'alarmowypowietrz' in low)
  if 'cwiczen' in low or 'trening' in low or 'test' in low:air=False
  for name in NAMES:
   if normalize(name) in normalize(region+' '+content):alerts.append({'voivodeship':name,'powiat':area,'type':'air' if air else 'other','started_at':s.isoformat()})
 return alerts
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
 def do_GET(self):
  if self.path.startswith('/api/alerts.json'):
   with lock: data=dict(cache)
   payload=json.dumps(data,ensure_ascii=False).encode()
   self.send_response(200 if not data.get('error') else 503);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  return super().do_GET()
def worker():
 while True:
  try:
   alerts=fetch()
   with lock:cache.update(alerts=alerts,fetched_at=datetime.now(timezone.utc).isoformat(),error=None)
  except Exception as e:
   with lock:cache.update(error=str(e),alerts=[])
   print('RSO fetch failed:',e,flush=True)
  time.sleep(30)
if __name__=='__main__':
 threading.Thread(target=worker,daemon=True).start()
 print('Open http://localhost:8000')
 ThreadingHTTPServer(('0.0.0.0',8000),Handler).serve_forever()
