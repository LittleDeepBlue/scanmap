/* 讀 photos/ 裡的照片與影片，由 update.js 呼叫。寫法說明在 photos/README.md。
   一個地點一個 md；自己的照片放在同一個資料夾，檔名以 md 的檔名開頭：
     photos/20261108_大溪神社_石獅子.md
     photos/20261108_大溪神社_石獅子_1.webp */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
// 網址右邊加 ◀，這張就是左側列表的縮圖；長得像的左向符號也接受
const MARK='◀◄◁◅←⬅👈';
const IMAGE=/\.(webp|jpe?g|png|gif|avif)$/i,SAME=30;   // 相差幾公尺內算同一個位置

// YouTube 的各種網址：watch?v=、youtu.be/、shorts/、live/、embed/，也認得開始秒數
function youtube(u){
  let url;try{url=new URL(u)}catch(e){return null}
  const host=url.hostname.replace(/^(www|m|music)\./,'');let id='';
  if(host==='youtu.be')id=url.pathname.split('/')[1];
  else if(host==='youtube.com'||host==='youtube-nocookie.com')id=url.searchParams.get('v')||(url.pathname.match(/^\/(?:shorts|live|embed|v)\/([^/]+)/)||[])[1]||'';
  if(!/^[\w-]{11}$/.test(id))return null;
  const t=(url.searchParams.get('t')||url.searchParams.get('start')||'').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/),start=t?(+t[1]||0)*3600+(+t[2]||0)*60+(+t[3]||0):0;
  return{src:`https://i.ytimg.com/vi/${id}/hqdefault.jpg`,yt:id,...(start?{start}:{})};
}

function readPhotos(dir,{readName,readText}){
  if(!fs.existsSync(dir))return{items:[],warn:[]};
  const warn=[],names=new Map(fs.readdirSync(dir).map(f=>[f.normalize('NFC'),f])),files=[...names.keys()];
  const mds=files.filter(f=>/\.md$/i.test(f)&&!/^readme\.md$/i.test(f)).map(f=>f.replace(/\.md$/i,'')),used=new Set();
  const items=mds.map(base=>{
    let text=fs.readFileSync(path.join(dir,names.get(base+'.md')||names.get(base+'.MD')),'utf8').replace(/^\ufeff/,'').replace(/\r\n?/g,'\n');
    const own=text.match(/^[ \t]*名稱[ \t]*[:：][ \t]*(.+)$/m);if(own)text=text.replace(own[0],'');
    const list=[];
    const add=(cap,to,mark)=>{const n=list.length;put(cap,to);if(mark&&list.length>n)list.at(-1).cover=true};
    const put=(cap,to)=>{
      to=to.trim().replace(/^<|>$/g,'').replace(/\s+["'].*["']$/,'');cap=cap.trim();
      if(/^https?:\/\//i.test(to)){
        const y=youtube(to);if(y)return list.push({...y,cap});
        if(/^http:/i.test(to))warn.push(`${base}.md：外部照片要用 https 開頭的網址，瀏覽器才會顯示：${to}`);
        return list.push({src:to,cap});
      }
      let f=to.replace(/^(\.\/|\/?photos\/)/,'');try{f=decodeURIComponent(f)}catch(e){}f=f.normalize('NFC');
      if(!names.has(f)||!IMAGE.test(f))return warn.push(`${base}.md：photos 資料夾裡找不到照片「${f}」`);
      used.add(f);list.push({file:f,src:'photos/'+encodeURIComponent(names.get(f)),cap});
    };
    // ![說明](檔名或網址)，或整行只放一個網址；[說明](網址) 只有 YouTube 才當成影片，其他留在說明文字裡
    text=text.split('\n').map(l=>{
      l=l.replace(new RegExp(`(!?)\\[([^\\]]*)\\]\\(((?:[^()]|\\([^()]*\\))+)\\)(?:[ \\t\u3000]*([${MARK}])\\ufe0f?)?`,'gu'),(m,img,cap,to,mark)=>{if(!img&&!youtube(to.trim()))return m;add(cap,to,mark);return '\u0000'});
      const bare=l.match(new RegExp(`^\\s*(?:[-*+]\\s+)?<?(https?://[^\\s<>${MARK}]+)>?\\s*(?:([${MARK}])\\ufe0f?)?\\s*$`,'iu'));if(bare){add('',bare[1],bare[2]);return '\u0000'}
      return l;
    }).filter(l=>!(l.includes('\u0000')&&!l.replace(/[\u0000\s*+-]/g,''))).join('\n').replace(/\u0000/g,'');
    // 沒有寫在 md 裡的照片，照編號接在後面；檔名較長的 md 優先，避免「石獅子」拿走「石獅子2」的照片
    const mine=files.filter(f=>IMAGE.test(f)&&f.startsWith(base)&&!mds.some(o=>o.length>base.length&&f.startsWith(o))).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
    for(const f of mine)if(!list.some(x=>x.file===f)){used.add(f);list.push({src:'photos/'+encodeURIComponent(names.get(f)),cap:''})}
    // 縮圖只能有一張，標了好幾張就用第一張
    const marked=list.filter(x=>x.cover);if(marked.length>1){warn.push(`${base}.md：有 ${marked.length} 張照片標了 ◀，縮圖用第一張`);marked.slice(1).forEach(x=>delete x.cover)}
    const t=readText(text);
    return{key:crypto.createHash('sha1').update(base).digest('hex').slice(0,12),base,...readName(own?own[1].trim():base),at:t?.at||null,place:t?.place||'',rough:!!t?.rough,
      desc:(t?t.desc:text).replace(/\n{3,}/g,'\n\n').trim(),photos:list.map(({file,...x})=>x)};
  });
  for(const f of files)if(IMAGE.test(f)&&!used.has(f))warn.push(`photos/${f}：沒有對應的 md 檔，所以沒有顯示`);
  return{items,warn};
}

const metres=(a,b)=>{const k=Math.PI/180;return Math.hypot((a[0]-b[0])*k,(a[1]-b[1])*k*Math.cos(a[0]*k))*6371000};
// 名稱（含日期）相同，位置也相同，就是同一件；md 沒寫位置時只看名稱，但同名的要剛好只有一件
function match(p,models){
  const same=models.filter(m=>m.name===p.name&&(!p.date||m.date===p.date));
  if(!p.place)return{hit:same.length===1?same[0]:null,same};
  return{hit:same.filter(m=>p.at&&m.at?metres(p.at,m.at)<=SAME:m.addr===p.place).sort((a,b)=>p.at&&a.at&&b.at?metres(p.at,a.at)-metres(p.at,b.at):0)[0]||null,same};
}
module.exports={readPhotos,match,metres,youtube};
