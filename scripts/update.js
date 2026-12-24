/* 從 Sketchfab 同步資料，產生 data/models.json。由 GitHub Actions 執行：每天一次，或手動按 Run workflow。
   規則：
   名稱   20261108_大溪神社_石獅子 → 日期、顯示名稱、分類（有「獅」或「狛」就是石獅子&狛犬）
   說明   位置：GPS 或地址        → 有這一行才會出現在網站上，其餘文字是補充說明 */
const fs=require('fs'),path=require('path');
const USER='littledeepblue';
const root=path.join(__dirname,'..'),out=path.join(root,'data/models.json'),cache=path.join(root,'data/places.json');
const SF=process.env.SKETCHFAB||'https://api.sketchfab.com',NM=process.env.NOMINATIM||'https://nominatim.openstreetmap.org',GAP=+(process.env.GAP??1500);
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- 名稱 ---------- */
const okDay=d=>/^20\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(d);
function readName(raw){
  const date=(raw.match(/(?<!\d)\d{8}(?!\d)/g)||[]).find(okDay)||'';
  let n=raw.normalize('NFC').replace(date||/$^/,' ').split(/\s+\/\s*|\s*\/\s+/).find(t=>/\S/.test(t.replace(/[_\-]/g,'')))||raw;
  const han=/[\u3400-\u9fff]/;
  if(han.test(n))n=n.replace(/[\s_]*[(（][\x00-\x7f]+[)）]/g,'').replace(/[\s_]+[A-Za-z][\x20-\x7eÀ-ɏ]*$/,'');   // 拿掉結尾的英文
  n=n.replace(/_/g,' ').replace(/(^|[^\x21-\x7e])\s*-|-\s*(?=[^\x21-\x7e]|$)/g,'$1 ').replace(/\s+/g,' ').trim()||raw;
  const lion=/獅|lion/i.test(raw),koma=/狛|komainu|guardian dog/i.test(raw);
  return{name:n,date,art:koma?'狛犬':lion?'石獅子':'其他',kind:lion||koma?'石獅子&狛犬':'其他'};
}

/* ---------- 說明 ---------- */
function readText(raw){
  const lines=(raw||'').replace(/<br\s*\/?>|<\/p>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\r\n?/g,'\n').split('\n');
  const i=lines.findIndex(l=>/^[\s*_#>-]*位置[\s*_]*[:：]/.test(l));
  if(i<0)return null;
  let place=lines[i].replace(/^[\s*_#>-]*位置[\s*_]*[:：][\s*_]*/,'').replace(/[*_]+\s*$/,'').trim(),rough=false;
  place=place.replace(/\s*[（(]概略[）)]/,()=>{rough=true;return ''});
  const n=place.normalize('NFKC'),num='(-?\\d+(?:\\.\\d+)?)';
  const g=n.match(new RegExp('!3d'+num+'!4d'+num))||n.match(new RegExp('@'+num+','+num))||n.match(new RegExp('^[(]?\\s*(?:GPS\\s*:?\\s*)?'+num+'\\s*°?\\s*[NS]?\\s*[,、]\\s*'+num,'i'));
  const at=g&&Math.abs(g[1])<=90&&Math.abs(g[2])<=180?[+g[1],+g[2]]:null;
  return{at,place,rough,desc:[...lines.slice(0,i),...lines.slice(i+1)].join('\n').replace(/\n{3,}/g,'\n\n').trim()};
}

/* ---------- 地址與 GPS 互換（OpenStreetMap Nominatim），查過的存在 places.json ---------- */
let last=0;
async function ask(kind,params){
  await wait(Math.max(0,last+GAP-Date.now()));last=Date.now();
  const r=await fetch(`${NM}/${kind}?${new URLSearchParams({format:'jsonv2','accept-language':'zh-TW,zh-Hant,ja',...params})}`,{headers:{'User-Agent':`scanmap (https://github.com/${process.env.GITHUB_REPOSITORY||'unknown'})`}});
  if(!r.ok)throw new Error('地址查詢服務回應 '+r.status);
  return r.json();
}
function tries(q){   // 愈查愈粗：完整地址 → 去掉門牌 → 去掉巷弄 → 鄉鎮市區
  const s=q.replace(/\s+/g,' ').trim(),o=[[s,false]],add=t=>{t=t.trim();if(t.length>2&&!o.some(x=>x[0]===t))o.push([t,true])};
  add(s.replace(/[\d０-９之\-－]+號.*$/,''));add(s.replace(/[\d０-９]+(巷|弄).*$/,''));
  const d=s.match(/^(.*?[縣市都道府県](?:.*?[鄉鎮市區区町村]))/);if(d)add(d[1]);
  return o;
}
async function toGps(q){
  for(const [t,rough] of tries(q)){const [r]=await ask('search',{q:t,limit:1,countrycodes:'tw,jp'});if(r)return{at:[+(+r.lat).toFixed(5),+(+r.lon).toFixed(5)],...(rough?{rough:true}:{})}}
  return{};
}
async function toAddr([lat,lon]){
  const a=(await ask('reverse',{lat,lon,zoom:14})).address||{};
  const p=[a.state||a.province||a.county,a.city||a.town||a.municipality||a.village,a.suburb||a.city_district||a.town].filter(Boolean);
  return{addr:[...new Set(p)].slice(0,2).join('').replace(/臺/g,'台')};
}

/* ---------- Sketchfab ---------- */
async function get(url,n=0){
  const r=await fetch(url);
  if((r.status===429||r.status>=500)&&n<4){await wait(GAP*4*(n+1));return get(url,n+1)}
  if(!r.ok)throw new Error('Sketchfab 回應 '+r.status);
  return r.json();
}
async function allModels(){
  const list=new Map();let url=`${SF}/v3/models?user=${USER}&sort_by=-createdAt&count=24`;
  for(let i=0;url&&i<100;i++){const p=await get(url);for(const m of p.results)if(!m.user||m.user.username===USER)list.set(m.uid,m);url=p.next}
  if(!list.size)throw new Error('Sketchfab 沒有回傳任何模型');
  return[...list.values()];
}

async function main(){
  const read=f=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){return{}}};
  const old=read(cache),now={},show=[],hidden=[],warn=[],models=await allModels();
  // mod：內容最後變動的日期，給 sitemap 用；內容沒變就沿用上次的
  const today=new Date(Date.now()+288e5).toISOString().slice(0,10),before=read(out),past=new Map((Array.isArray(before)?before:[]).map(s=>[s.uid,s]));
  for(const m of models){
    const n=readName(m.name),t=readText(m.description);
    if(!t||!t.place){hidden.push(m.name);continue}
    const key=t.at?t.at.join(','):t.place;let hit=now[key]||old[key];
    if(!hit)if(!t.at&&/^https?:/i.test(t.place))hit=null;
      else try{hit=t.at?await toAddr(t.at):await toGps(t.place)}catch(e){warn.push(`${m.name}：${e.message}，下次更新會再試`)}
    if(hit)now[key]=hit;
    const at=t.at||hit?.at||null;
    if(!at)warn.push(`${m.name}：找不到「${t.place}」的位置，請改寫地址或改填 GPS`);
    const im=(m.thumbnails?.images||[]).filter(i=>i.url).sort((a,b)=>a.width-b.width);
    const up=new Date((m.publishedAt||m.createdAt||'').replace(/\.\d+$/,'')+'Z'),day=isNaN(up)?'':new Date(+up+288e5).toISOString().slice(0,10).replace(/-/g,'');
    const item={uid:m.uid,name:n.name,date:n.date||day,at,addr:t.at?hit?.addr||'':/^https?:/i.test(t.place)?'':t.place,rough:t.rough||!!hit?.rough,desc:t.desc,kind:n.kind,art:n.art,thumb:(im.find(i=>i.width>=200)||im.at(-1))?.url||'',img:(im.find(i=>i.width>=1000)||im.at(-1))?.url||''};
    const {mod,...same}=past.get(m.uid)||{};
    show.push({...item,mod:mod&&JSON.stringify(same)===JSON.stringify(item)?mod:today});
  }
  show.sort((a,b)=>b.date.localeCompare(a.date));
  fs.writeFileSync(out,JSON.stringify(show,null,1)+'\n');fs.writeFileSync(cache,JSON.stringify(now,null,1)+'\n');
  const md=[`## 更新結果`,`Sketchfab 共 ${models.length} 件，網站顯示 **${show.length}** 件。`,...(warn.length?['','### 需要處理',...warn.map(w=>'- '+w)]:[]),...(hidden.length?['',`### 說明欄沒有「位置」，所以沒有顯示（${hidden.length} 件）`,...hidden.map(w=>'- '+w)]:[])].join('\n');
  console.log(md);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+'\n');
  for(const w of warn)console.log('::warning::'+w);
}
module.exports={readName,readText};
if(require.main===module)main().catch(e=>{console.log(`::error::這次沒有更新，網站保留上次的資料。原因：${e.message}`);process.exitCode=1}).then(()=>{
  // 就算 Sketchfab 連不上，也用上次的資料產生 sitemap 和單頁
  try{console.log(`sitemap 共 ${require('./seo.js').build()} 個網址`)}catch(e){console.log(`::error::sitemap 和 SEO 資訊沒有產生。原因：${e.message}`);process.exitCode=1}
});
