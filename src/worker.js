// Alert Horizon: conservative adapter for the public Polish RSO feed.
const RSO = 'https://komunikaty.tvp.pl/komunikatyxml/wszystkie/wszystkie/0?_format=json';
const REGIONS = ['dolnośląskie','kujawsko-pomorskie','lubelskie','lubuskie','łódzkie','małopolskie','mazowieckie','opolskie','podkarpackie','podlaskie','pomorskie','śląskie','świętokrzyskie','warmińsko-mazurskie','wielkopolskie','zachodniopomorskie'];
const fold = s => String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z]/g,'');
function regionOf(s){const t=fold(s);return REGIONS.find(r=>t.includes(fold(r)))||null;}
// Convert timezone-less RSO timestamps from Europe/Warsaw, not the visitor's timezone.
export function warsawTimestamp(value){
  if(typeof value!=='string')return null;
  const m=/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(value);
  if(!m)return null;
  const y=+m[1],mo=+m[2],day=+m[3],h=+m[4],mi=+m[5],sec=+m[6];
  const nominal=Date.UTC(y,mo-1,day,h,mi,sec);
  if(!Number.isFinite(nominal)||new Date(nominal).getUTCMonth()!==mo-1||new Date(nominal).getUTCDate()!==day||h>23||mi>59||sec>59)return null;
  const fmt=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const wanted=`${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:${m[6]}`;
  const matches=[];
  for(const hours of [1,2]){
    const candidate=nominal-hours*3600000;
    const p={};fmt.formatToParts(new Date(candidate)).forEach(x=>p[x.type]=x.value);
    if(`${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`===wanted)matches.push(candidate);
  }
  // During the autumn clock rollback the time is ambiguous; prefer the earlier occurrence.
  return matches.length?Math.min(...matches):null;
}
function listNews(raw){
  if(!raw||!raw.newses)throw Error('Missing RSO newses');
  if(Array.isArray(raw.newses))return raw.newses;
  if(typeof raw.newses==='object'&&raw.newses.id)return [raw.newses];
  throw Error('Unsupported RSO newses format');
}
function provinces(row){
  if(!row.provinces||typeof row.provinces!=='object')return [];
  return Object.values(row.provinces).map(p=>regionOf(p&&p.name||p&&p.slug_name)).filter(Boolean);
}
function kind(row){
  const title=fold(row.title),summary=fold(row.shortcut),body=fold(row.content);
  const t=title+' '+summary+' '+body;
  const air=/zagrozenieatak(iem)?zpowietrza|zagrozeniezpowietrza|atakzpowietrza|alarmypowietrzne/.test(t);
  const cancel=/zakonczenie|odwolanozagrozenie|brakzagrozenianatereniepolski|odwolanie/.test(t);
  const drill=/cwiczenia|trening|testsyren|probaalarmu/.test(t);
  if(cancel&&air)return 'cancel';
  if(air&&!drill)return 'air';
  return 'other';
}
function powiats(row){
  const text=String(row.content||'');
  const m=/powiat(?:ów|y|u)\s*:\s*([^\n\r.]+)/i.exec(text);
  return m?m[1].trim().slice(0,350):'';
}
export function normalizeRSO(raw,now=Date.now()){
  const rows=listNews(raw),cancels=new Map(),parsed=[];
  for(const row of rows){
    if(!row||typeof row!=='object')continue;
    const start=warsawTimestamp(row.valid_from),end=warsawTimestamp(row.valid_to);
    if(start===null||end===null||start>now||end<=now)continue;
    const regions=provinces(row),type=kind(row);
    for(const name of regions){
      if(type==='cancel')cancels.set(name,Math.max(cancels.get(name)||0,start));
      else parsed.push({voivodeship:name,powiat:powiats(row),type,started_at:new Date(start).toISOString(),expires_at:new Date(end).toISOString(),source:'RSO',id:row.id});
    }
  }
  // A later cancellation suppresses earlier air alerts in that voivodeship.
  // The source does not always expose machine-readable powiat coverage; do not claim siren state.
  return parsed.filter(a=>a.type!=='air'||Date.parse(a.started_at)>(cancels.get(a.voivodeship)||0));
}
let cache={until:0,promise:null};
async function readRSO(){
  if(cache.promise&&Date.now()<cache.until)return cache.promise;
  cache.until=Date.now()+30000;
  cache.promise=(async()=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
    try{
      const r=await fetch(RSO,{headers:{Accept:'application/json'},signal:controller.signal});
      if(!r.ok)throw Error('RSO HTTP '+r.status);
      const raw=await r.json();
      return {alerts:normalizeRSO(raw),verified:true,source:'RSO',fetched_at:new Date().toISOString()};
    }finally{clearTimeout(timer)}
  })();return cache.promise;
}
export default {async fetch(request,env){
  if(new URL(request.url).pathname==='/api/alerts.json'){
    try{return Response.json(await readRSO(),{headers:{'Cache-Control':'no-store'}})}
    catch(e){cache.until=0;return Response.json({alerts:[],verified:false,error:String(e.message||e),fetched_at:new Date().toISOString()},{status:503,headers:{'Cache-Control':'no-store'}})}
  }
  return env.ASSETS.fetch(request);
}};
