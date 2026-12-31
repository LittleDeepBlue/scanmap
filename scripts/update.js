/* 從 Sketchfab 同步資料，產生 data/models.json。由 GitHub Actions 執行：每天一次，或手動按 Run workflow。
   規則：
   名稱   20261108_大溪神社_石獅子 → 日期、顯示名稱、分類（有「獅」或「狛」就是石獅子&狛犬）
   說明   位置：GPS 或地址        → 有這一行才會出現在網站上，其餘文字是補充說明
   照片   photos/ 資料夾，由 photos.js 讀取，名稱和位置相同就併到同一件 */
const fs=require('fs'),path=require('path'),{readPhotos,match,metres}=require('./photos.js');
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
const TW='台北市 新北市 桃園市 台中市 台南市 高雄市 基隆市 新竹市 嘉義市 新竹縣 苗栗縣 彰化縣 南投縣 雲林縣 嘉義縣 屏東縣 宜蘭縣 花蓮縣 台東縣 澎湖縣 金門縣 連江縣'.split(' ');
const tai=s=>s.replace(/臺/g,'台');
// 地圖服務傳回的地名有時夾雜簡體字或日文漢字，統一換成正體字。兩個字一組：前面是原字，後面是正體字，遇到新的字加在最後面就好
const SWAP=new Map('县縣県縣东東广廣広廣岛島冈岡爱愛静靜长長叶葉冲沖绳繩縄繩鸟鳥马馬龙龍竜龍儿兒宫宮关關関關泷瀧滝瀧桥橋仓倉徳德贺賀库庫户戶戸戶樱櫻桜櫻条條丰豐豊豐门門见見镰鎌滨濱浜濱泽澤沢澤国國区區乡鄉郷鄉镇鎮鎭鎮芦蘆带帶帯帶气氣気氣湾灣万萬峡峽塩鹽盐鹽会會旧舊稲稻荣榮栄榮恵惠斎齋斋齋须須饭飯铃鈴锦錦钟鐘银銀铁鐵鉄鐵陆陸阳陽阴陰际際隐隱总總総總纪紀绫綾网網罗羅涩澀渋澀浅淺渊淵温溫满滿満滿滩灘泻潟枥栃歧岐师師币幣参參双雙坛壇壱壹声聲寿壽対對専專巻卷庁廳応應拝拜拡擴覇霸横橫歩步毎每涌湧瀬瀨濑瀨焼燒烧燒狭狹狮獅瑶瑤画畫砺礪礼禮蔵藏薬藥药藥蛍螢覚覺読讀軽輕轻輕辺邊边邊逻邏遥遙郑鄭釈釋険險霊靈頼賴赖賴顔顏駅驛驹駒鹤鶴鹰鷹麦麥黒黑齐齊'.match(/../gu).map(p=>[...p]));
const trad=s=>[...s].map(c=>SWAP.get(c)||c).join('').replace(/([^\/;]+)\s*[\/;]\s*\1/g,'$1');   // 最後面：「兵庫縣/兵庫縣神戶市」這種重複的只留一次
// 把地址拆成縣市、鄉鎮市區、路、門牌；郵遞區號、里、鄰對查詢沒有幫助，先拿掉
function splitAddr(raw){
  let s=tai(raw.normalize('NFKC')).replace(/\s+/g,'').replace(/^(台灣|日本)[,、]?/,'').replace(/^〒?\d{3}(-?\d{2,4})?(?=\D)/,'').replace(/^(台灣|日本)/,'');
  const city=TW.find(c=>s.startsWith(c));
  if(!city){
    if(/^.{2,3}縣/.test(s))s=s.replace('縣','県');
    const area=(s.match(/^.{2,3}?[都道府県].+?[市区町村區](?![市区町村區])/)||[])[0]||'';
    return{tw:false,all:s,town:s.replace(/[\d-]+(丁目|番地?|号|號|-|\d)*$/,''),area,num:/\d/.test(s)};
  }
  s=s.slice(city.length);
  const dist=(s.match(/^.{1,3}?[鄉鎮市區](?![鄉鎮市區])/)||[''])[0];
  s=s.slice(dist.length).replace(/^[^\d路街]{2,3}?[里村](?![路街])(?=.)/,'').replace(/^\d+鄰/,'').replace(/(\d)段/,(m,n)=>'零一二三四五六七八九'[n]+'段');
  const road=(s.match(/^.+?(?:大道|路|街)(?:[一二三四五六七八九十]+段)?/)||[''])[0],lane=(s.match(/^.*?\d+巷/)||[''])[0];
  return{tw:true,city,dist,rest:s,road,lane,num:/\d/.test(s)};
}
// 依序查：完整地址 → 名稱裡的地標（例如廟名）→ 巷 → 路 → 鄉鎮市區。前兩種算準確，其他標示為概略
async function toGps(q,title=''){
  const a=splitAddr(q),list=[],add=(text,kind,must)=>{if(text&&!list.some(x=>x.text===text))list.push({text,kind,must})};
  if(a.tw){
    const area=[a.dist,a.city].filter(Boolean).join(', '),must=a.dist||a.city,at=t=>t&&`${t}, ${area}`;
    const spot=tai(title).split(/\s/)[0].replace(new RegExp(`^(${a.city}|${a.city.slice(0,2)})`),'').replace(new RegExp(`^(${a.dist||'-'}|${a.dist.slice(0,-1)||'-'})`),'');
    add(at(a.rest),a.num?'door':'spot',[must]);
    if(spot.length>2)add(at(spot),'spot',[must,spot]);
    add(at(a.lane),'rough',[must]);add(at(a.road),'rough',[must]);add(area,'rough',[must]);
  }else{add(a.all,a.num?'door':'spot',[]);add(a.town,'rough',[]);add(a.area,'rough',[])}
  let near=null;
  for(const {text,kind,must} of list){
    if(near&&kind==='rough')break;
    const all=await ask('search',{q:text,limit:5,addressdetails:1,countrycodes:a.tw?'tw':'jp'});
    const r=all.find(r=>must.every(m=>tai(r.display_name||'').includes(m)));if(!r)continue;
    const hit={at:[+(+r.lat).toFixed(5),+(+r.lon).toFixed(5)],by:text};
    if(kind==='spot'||kind==='door'&&r.address?.house_number)return hit;
    near||={...hit,rough:true};
  }
  return near;
}
// 台灣：依序看各個欄位，挑出鄉鎮市區；層級 14 查不到就查細一點（16、18）
const AREA=['city_district','district','suburb','town','city','municipality','village','county'];
const districtOf=a=>AREA.map(k=>tai(a[k]||'')).find(v=>/^.{1,3}[鄉鎮市區]$/.test(v)&&!TW.includes(v)&&!/社區|園區/.test(v));
async function toAddr([lat,lon]){
  const look=async zoom=>Object.fromEntries(Object.entries((await ask('reverse',{lat,lon,zoom})).address||{}).map(([k,v])=>[k,String(v).split(/[\/;]/)[0].trim()]));   // 有時一個欄位給兩種寫法，例如「兵庫県/兵庫縣」，只取第一種
  let a=await look(14);
  if(a.country_code==='tw'){
    const county=x=>Object.values(x).map(v=>tai(String(v))).find(v=>TW.includes(v));
    let city=county(a),dist=districtOf(a);const seen=[a];
    for(const zoom of [16,18]){if(dist)break;const b=await look(zoom);seen.push(b);city||=county(b);dist=districtOf(b)}
    if(city||dist)return{addr:(city||'')+(dist||''),...(dist?{}:{note:JSON.stringify(seen)})};
  }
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
  const old=read(cache),now={},show=[],hidden=[],warn=[],found=[],models=await allModels();
  // mod：內容最後變動的日期，給 sitemap 用；內容沒變就沿用上次的
  const today=new Date(Date.now()+288e5).toISOString().slice(0,10),before=read(out),past=new Map((Array.isArray(before)?before:[]).map(s=>[s.uid||s.key,s]));
  // 位置 → 座標與地名；label 是紀錄裡顯示的名字
  async function locate(t,name,label){
    const key=t.at?t.at.join(','):t.place;let hit=now[key]||old[key];if(hit&&!hit.at&&!hit.addr)hit=null;   // 以前查不到的，這次重查
    // 台灣地點以前只查到縣市的也重查；查詢失敗就沿用舊的
    const stale=hit;if(t.at&&!now[key]&&TW.includes(hit?.addr))hit=null;
    if(!hit)if(!t.at&&/^https?:/i.test(t.place))hit=null;
      else try{hit=t.at?await toAddr(t.at):await toGps(t.place,name)}catch(e){warn.push(`${label}：${e.message}，下次更新會再試`)}
    hit||=stale;
    if(hit?.note){console.log(`${label} 查不到鄉鎮市區，地圖服務回傳：${hit.note}`);delete hit.note}
    if(t.at&&hit?.addr)hit.addr=trad(hit.addr);   // 只改 GPS 換來的地名，自己填的地址不動
    if(hit?.at||hit?.addr)now[key]=hit;
    if(!t.at&&hit?.at)found.push(`${label}：${hit.rough?'概略位置':'準確位置'}（查到「${hit.by||t.place}」）`);
    const at=t.at||hit?.at||null;
    if(!at)warn.push(`${label}：找不到「${t.place}」的位置，請改寫地址或改填 GPS`);
    return{at,addr:t.at?hit?.addr||'':/^https?:/i.test(t.place)?'':t.place,rough:t.rough||!!hit?.rough};
  }
  for(const m of models){
    const n=readName(m.name),t=readText(m.description);
    if(!t||!t.place){hidden.push(m.name);continue}
    const w=await locate(t,n.name,m.name);
    const im=(m.thumbnails?.images||[]).filter(i=>i.url).sort((a,b)=>a.width-b.width);
    const up=new Date((m.publishedAt||m.createdAt||'').replace(/\.\d+$/,'')+'Z'),day=isNaN(up)?'':new Date(+up+288e5).toISOString().slice(0,10).replace(/-/g,'');
    show.push({uid:m.uid,name:n.name,date:n.date||day,...w,desc:t.desc,kind:n.kind,art:n.art,thumb:(im.find(i=>i.width>=200)||im.at(-1))?.url||'',img:(im.find(i=>i.width>=1000)||im.at(-1))?.url||''});
  }
  // 照片：名稱和位置都相同就併到 3D 模型，否則自己一個地點
  const shots=readPhotos(path.join(root,'photos'),{readName,readText}),models3d=[...show],pics=[];warn.push(...shots.warn);
  for(const p of shots.items){
    const label=`photos/${p.base}.md`;
    let w=null,{hit,same}=match(p,models3d);
    if(!p.photos.length){warn.push(`${label}：沒有照片或影片`);continue}
    if(!hit&&p.place){w=await locate(p,p.name,label);if(!p.at&&w.at)({hit,same}=match({...p,at:w.at},models3d))}
    const count=`${p.photos.length} 個素材`;
    if(hit){hit.photos=[...(hit.photos||[]),...p.photos];if(p.desc&&p.desc!==hit.desc)hit.desc=[hit.desc,p.desc].filter(Boolean).join('\n\n');pics.push(`${p.name}：${count}，併入同名的 3D 模型`);continue}
    if(!p.place){warn.push(`${label}：${same.length?`有 ${same.length} 件同名同日期的 3D 模型，請加上「位置：」才分得出是哪一件`:'找不到同名的 3D 模型；如果是只有照片的地點，請加上「位置：」'}`);continue}
    const far=w.at&&same.filter(m=>m.at).map(m=>metres(w.at,m.at)).sort((a,b)=>a-b)[0];
    if(far)warn.push(`${label}：有同名的 3D 模型，但位置相差約 ${Math.round(far)} 公尺，所以當成另一個地點`);
    show.push({uid:'',key:p.key,name:p.name,date:p.date,...w,desc:p.desc,kind:p.kind,art:p.art,thumb:'',img:'',photos:p.photos});pics.push(`${p.name}：${count}，獨立的地點`);
  }
  for(const s of show){const {mod,...same}=past.get(s.uid||s.key)||{};s.mod=mod&&JSON.stringify(same)===JSON.stringify(s)?mod:today}
  show.sort((a,b)=>b.date.localeCompare(a.date));
  fs.writeFileSync(out,JSON.stringify(show,null,1)+'\n');fs.writeFileSync(cache,JSON.stringify(now,null,1)+'\n');
  const md=[`## 更新結果`,`Sketchfab 共 ${models.length} 件，網站顯示 **${show.length}** 件。`,...(pics.length?['','### 照片與影片',...pics.map(w=>'- '+w)]:[]),...(warn.length?['','### 需要處理',...warn.map(w=>'- '+w)]:[]),...(found.length?['','### 用地址查到的位置',...found.map(w=>'- '+w)]:[]),...(hidden.length?['',`### 說明欄沒有「位置」，所以沒有顯示（${hidden.length} 件）`,...hidden.map(w=>'- '+w)]:[])].join('\n');
  console.log(md);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,md+'\n');
  for(const w of warn)console.log('::warning::'+w);
}
module.exports={readName,readText,splitAddr,trad};
if(require.main===module)main().catch(e=>{console.log(`::error::這次沒有更新，網站保留上次的資料。原因：${e.message}`);process.exitCode=1}).then(()=>{
  // 就算 Sketchfab 連不上，也用上次的資料產生 sitemap 和單頁
  try{console.log(`sitemap 共 ${require('./seo.js').build()} 個網址`)}catch(e){console.log(`::error::sitemap 和 SEO 資訊沒有產生。原因：${e.message}`);process.exitCode=1}
});
