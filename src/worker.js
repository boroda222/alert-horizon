const RSO = 'https://komunikaty.tvp.pl/komunikatyxml/wszystkie/wszystkie/0?_format=json';
const REGIONS = ['dolnośląskie','kujawsko-pomorskie','lubelskie','lubuskie','łódzkie','małopolskie','mazowieckie','opolskie','podkarpackie','podlaskie','pomorskie','śląskie','świętokrzyskie','warmińsko-mazurskie','wielkopolskie','zachodniopomorskie'];
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z]/g,'');
function regionOf(s) {const t=fold(s);return REGIONS.find(r=>t.includes(fold(r)))||null;}
function dateValue(s) {if(typeof s !== 'string' || !/(Z|[+-]\d\d:\d\d)$/.test(s))return null;const n=Date.parse(s);return Number.isFinite(n)?n:null;}
function stringField(o,keys){for(const k of keys)if(typeof o[k]==='string'&&o[k].trim())return o[k].trim();return '';}
function classify(o){const category=fold(stringField(o,['category','kategoria','categoryName','category_name','type']));const title=fold(stringField(o,['title','tytul','headline','name']));const combined=category+' '+title;const air=/atakzpowietrza|zagrozeniezpowietrza|alarmypowietrzne/.test(combined);const drill=/cwiczen|trening|test|proba/.test(combined);return air&&!drill?'air':'other';}
export function normalizeRSO(raw,now=Date.now()){
  if(!raw || !Array.isArray(raw.newses))throw Error('Unknown RSO JSON schema: expected newses array');
  const alerts=[];let rejected=0;
  for(const row of raw.newses){
    if(!row || typeof row!=='object'){rejected++;continue;}
    const start=dateValue(stringField(row,['validFrom','valid_from','startsAt','start','startDate']));
    const end=dateValue(stringField(row,['validTo','valid_to','expiresAt','end','endDate']));
    // Publication time is NOT necessarily alert start; validity must be explicit.
    if(start===null||end===null||start>now||end<=now||end<=start){rejected++;continue;}
    const r=regionOf(stringField(row,['voivodeship','wojewodztwo','region','province']));
    if(!r){rejected++;continue;}
    const area=stringField(row,['powiat','county','area','district']);
    alerts.push({voivodeship:r,powiat:area,type:classify(row),started_at:new Date(start).toISOString(),expires_at:new Date(end).toISOString(),source:'RSO'});
  }
  // If there are records but none can be interpreted, report uncertainty, not 'all clear'.
  if(raw.newses.length && !alerts.length && rejected)throw Error('RSO validity/region fields not confirmed; refusing to report all clear');
  return alerts;
}
let memory={expires:0,promise:null};
async function load(){
  if(memory.promise && Date.now()<memory.expires)return memory.promise;
  memory.expires=Date.now()+30000;
  memory.promise=(async()=>{
    const response=await fetch(RSO,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('RSO HTTP '+response.status);
    const raw=await response.json();const alerts=normalizeRSO(raw);
    return {alerts,source:'RSO',fetched_at:new Date().toISOString(),verified:true};
  })();return memory.promise;
}
export default {async fetch(request,env){
  const url=new URL(request.url);
  if(url.pathname==='/api/alerts.json'){
    try{return Response.json(await load(),{headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*'}})}
    catch(e){memory.expires=0;return Response.json({alerts:[],verified:false,error:String(e.message||e),fetched_at:new Date().toISOString()},{status:503,headers:{'Cache-Control':'no-store'}})}
  }
  return env.ASSETS.fetch(request);
}};
