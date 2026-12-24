/* 存檔後由 GitHub 自動執行：
   只填地址的 → 查出座標；只填 GPS 的 → 查出地名。結果存在 data/places.json，查過的不會再查。 */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..'),parse=require('../parse.js');
const file=path.join(root,'data/places.json');
const api=process.env.NOMINATIM||'https://nominatim.openstreetmap.org',gap=+(process.env.GAP??1500);
const agent=`stone-lion-map (https://github.com/${process.env.GITHUB_REPOSITORY||'unknown'})`;
let last=0;
async function ask(kind,params){
  await new Promise(r=>setTimeout(r,Math.max(0,last+gap-Date.now())));last=Date.now();
  const r=await fetch(`${api}/${kind}?${new URLSearchParams({format:'jsonv2','accept-language':'zh-TW,zh-Hant,ja',...params})}`,{headers:{'User-Agent':agent}});
  if(!r.ok)throw new Error('查詢服務回應 '+r.status);
  return r.json();
}
// 地址愈查愈粗：完整地址 → 去掉門牌 → 去掉巷弄 → 鄉鎮市區
function tries(q){
  const s=q.replace(/\s+/g,' ').trim(),out=[[s,false]];
  const add=t=>{t=t.trim();if(t.length>2&&!out.some(o=>o[0]===t))out.push([t,true])};
  add(s.replace(/[\d０-９之\-－]+號.*$/,''));
  add(s.replace(/[\d０-９]+(巷|弄).*$/,''));
  const d=s.match(/^(.*?[縣市都道府県](?:.*?[鄉鎮市區区町村]))/);if(d)add(d[1]);
  return out;
}
async function find(q){
  for(const [t,rough] of tries(q)){
    const [r]=await ask('search',{q:t,limit:1,countrycodes:'tw,jp'});
    if(r)return{at:[+(+r.lat).toFixed(5),+(+r.lon).toFixed(5)],...(rough?{rough:true}:{})};
  }
  return{};
}
async function nameOf([lat,lon]){
  const a=(await ask('reverse',{lat,lon,zoom:14})).address||{};
  const parts=[a.state||a.province||a.county,a.city||a.town||a.municipality||a.village,a.suburb||a.city_district||a.town].filter(Boolean);
  return{addr:[...new Set(parts)].slice(0,2).join('')};
}
(async()=>{
  const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{},now={},miss=[];
  for(const s of parse(fs.readFileSync(path.join(root,'data/statues.md'),'utf8'))){
    if(!s.query&&!s.needAddr)continue;
    if(!now[s.key]){
      if(old[s.key])now[s.key]=old[s.key];
      else try{now[s.key]=s.query?await find(s.query):await nameOf(s.gps)}
      catch(e){miss.push(`${s.name}：${e.message}，下次存檔會再試`);continue}
    }
    if(s.query&&!now[s.key].at)miss.push(`${s.name}：找不到「${s.query}」，請改寫地址或改填 GPS`);
  }
  fs.writeFileSync(file,JSON.stringify(now,null,1)+'\n');
  console.log(`完成，共 ${Object.keys(now).length} 筆轉換結果`);
  for(const m of miss)console.log(`::warning::${m}`);
})();
