/* 產生給搜尋引擎和分享預覽用的檔案。由 update.js 在每次更新時呼叫，不用自己執行。
   產生：sitemap.xml、sitemap.txt、rss.xml、每件掃描一頁 scans/<編號>/，並把掃描清單寫進首頁。
   這些檔案只會放到網站上，不會存回 GitHub，所以在檔案列表裡看不到是正常的。 */
const fs=require('fs'),path=require('path');
const SITE='https://littledeepblue.github.io/scanmap/',NAME='小深藍的掃描地圖',SUB='石獅子、狛犬和其他';
const root=process.env.SITE_DIR||path.join(__dirname,'..');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
// 說明文字裡的 [文字](網址) 和單獨的網址會變成連結；index.html 有同樣的一份
const LINK=/\[([^\]\n]+)\]\((https?:\/\/(?:[^\s()]|\([^\s()]*\))+)\)|https?:\/\/[^\s<>()「」『』（）【】，。、；！？]+/g;
const plain=t=>String(t||'').replace(LINK,(m,a)=>a||m);
const linked=t=>{let h='',i=0;for(const m of String(t||'').matchAll(LINK)){const u=m[2]||m[0].replace(/[.,;:!?]+$/,'');h+=esc(t.slice(i,m.index))+`<a target="_blank" rel="noopener" href="${esc(u)}">${esc(m[1]||u)}</a>`;i=m.index+(m[2]?m[0]:u).length}return h+esc(String(t||'').slice(i))};
const json=o=>`<script type="application/ld+json">${JSON.stringify(o).replace(/</g,'\\u003c')}</script>`;
const day=(d,c)=>d?d.replace(/(....)(..)(..)/,`$1${c}$2${c}$3`):'';
const cut=(s,n)=>{const a=[...s.replace(/\s+/g,' ').trim()];return a.length>n?a.slice(0,n-1).join('')+'…':a.join('')};
const id=s=>s.uid||s.key,link=s=>`${SITE}scans/${id(s)}/`;
const full=u=>/^https?:/i.test(u)?u:SITE+u,cover=s=>s.img||s.thumb||(s.photos?.[0]?full((s.photos.find(p=>p.cover)||s.photos[0]).src):'');
const what=s=>s.uid?'3D 掃描':'照片';
const about=s=>cut(`${s.name}的${s.uid?' 3D 掃描':'照片'}${s.addr?`，位於${s.addr}`:''}。${plain(s.desc)||(s.uid?'可以線上旋轉、放大檢視，並在地圖上查看位置。':'可以在地圖上查看位置。')}`,150);

const HEAD=`<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-P7KCQ748');</script>
<!-- End Google Tag Manager -->
<script>try{const t=localStorage.getItem('scanmap-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
`;

// 投稿說明的獨立頁面 submit/：內容和示意圖直接取自首頁的投稿燈箱，改首頁那一份就好
function submitPage(h){
  const pick=(re,what)=>{const m=h.match(re);if(!m)throw new Error('首頁找不到'+what);return m[0]};
  const text=pick(/<dialog id="guide"[\s\S]*?<\/dialog>/,'投稿燈箱').match(/<div class="text">[\s\S]*<\/div>(?=\s*<\/dialog>)/)[0];
  const code=pick(/const LT=[\s\S]*?const body=[\s\S]*?<\/svg>`;/,'雕像插圖')+pick(/function shootArt\(\)\{[\s\S]*?\n\}/,'拍攝示意圖');
  const art=new Function(code+';return shootArt()')();
  const css=h.split('\n').filter(l=>/^(#guide (\.text|h3|a)|#shoot)/.test(l)).join('\n');
  const url=SITE+'submit/',title=`投稿說明｜${NAME}`,about='提供台灣和日本的石獅子、狛犬和其他雕像照片：需要什麼資料、怎麼拍、怎麼投稿。';
  return `${HEAD}<title>${title}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${about}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${about}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}og.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="icon" href="../favicon.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Iansui&display=swap">
<link rel="stylesheet" href="../page.css">
<style>
:root{--round:5px;--font:Iansui,"PingFang TC","Microsoft JhengHei",sans-serif}
${css}
#guide .text{white-space:normal;overflow:visible;padding:0;margin-top:12px}
h2,h3{font-weight:400}
</style>
</head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-P7KCQ748"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<header><a href="../"><img src="../favicon.svg" alt="" width="40" height="40">${SUB}</a></header>
<main id="guide">
  <h1>投稿說明</h1>
  ${text.replace('<div id="shoot"></div>',()=>`<div id="shoot">${art}</div>`)}
  <p class="go"><a href="../">回到掃描地圖</a></p>
</main>
</body>
</html>
`;
}

function page(s){
  const title=`${s.name} ${what(s)}｜${NAME}`,img=cover(s),shots=s.photos||[];
  const where=[s.kind,s.addr,day(s.date,'.')].filter(Boolean).join('，');
  const ld={'@context':'https://schema.org','@type':s.uid?'3DModel':'CreativeWork',name:s.name,description:about(s),url:link(s),...(s.uid?{embedUrl:`https://sketchfab.com/models/${s.uid}/embed`,sameAs:`https://sketchfab.com/3d-models/${s.uid}`}:{}),
    ...(shots.some(p=>!p.yt)?{image:shots.filter(p=>!p.yt).map(p=>full(p.src))}:{}),
    ...(img?{thumbnailUrl:img}:{}),...(s.date?{dateCreated:day(s.date,'-')}:{}),inLanguage:'zh-Hant-TW',creator:{'@type':'Person',name:'小深藍',url:'https://sketchfab.com/littledeepblue'},isPartOf:{'@type':'WebSite',name:NAME,url:SITE},
    ...(s.at?{contentLocation:{'@type':'Place',...(s.addr?{name:s.addr}:{}),geo:{'@type':'GeoCoordinates',latitude:s.at[0],longitude:s.at[1]}}}:{})};
  return `${HEAD}<title>${esc(title)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(about(s))}">
<link rel="canonical" href="${link(s)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="zh_TW">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about(s))}">
<meta property="og:url" content="${link(s)}">
<meta property="og:image" content="${esc(img||SITE+'og.png')}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<link rel="icon" href="../../favicon.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="../../apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Iansui&display=swap">
<link rel="stylesheet" href="../../page.css">
${json(ld)}
</head>
<body>
<!-- Google Tag Manager (noscript) -->
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-P7KCQ748"
height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<!-- End Google Tag Manager (noscript) -->
<header><a href="../../"><img src="../../favicon.svg" alt="" width="40" height="40">${SUB}</a></header>
<main>
  <h1>${esc(s.name)}</h1>
  <p class="soft">${esc(where)}</p>
  ${s.uid?`<iframe title="${esc(s.name)} 3D 模型" allow="autoplay; fullscreen; xr-spatial-tracking" allowfullscreen src="https://sketchfab.com/models/${s.uid}/embed?dnt=1"></iframe>`:''}
  ${s.desc?`<p class="text">${linked(s.desc)}</p>`:''}
  ${shots.map((p,i)=>`<figure>${p.yt?`<iframe title="${esc(p.cap||s.name+' 影片')}" loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/${p.yt}${p.start?'?start='+p.start:''}"></iframe>`
    :`<img src="${esc(/^https?:/i.test(p.src)?p.src:'../../'+p.src)}" alt="${esc(s.name+(p.cap?'，'+p.cap:` 照片 ${i+1}`))}" loading="lazy"${/^https?:/i.test(p.src)?' referrerpolicy="no-referrer"':''}>`}${p.cap?`<figcaption>${esc(p.cap)}</figcaption>`:''}</figure>`).join('\n  ')}
  <p class="go"><a href="../../#${s.uid?'m-'+s.uid:'p-'+s.key}">在掃描地圖上查看</a>${s.at?`<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=${s.at}">在 Google 地圖查看</a>`:''}</p>
</main>
<script>document.querySelectorAll('figure img').forEach(i=>{if(i.complete&&i.naturalWidth)return;i.classList.add('wait');i.onload=()=>{i.classList.replace('wait','in')};i.onerror=()=>i.classList.remove('wait')})</script>
</body>
</html>
`;
}

function build(){
  const list=JSON.parse(fs.readFileSync(path.join(root,'data/models.json'),'utf8'));
  const dir=path.join(root,'scans');fs.rmSync(dir,{recursive:true,force:true});
  for(const s of list){fs.mkdirSync(path.join(dir,id(s)),{recursive:true});fs.writeFileSync(path.join(dir,id(s),'index.html'),page(s))}

  // 首頁：放入掃描清單，搜尋引擎不用執行程式也讀得到（網頁載入後會換成互動列表）
  const file=path.join(root,'index.html');let h=fs.readFileSync(file,'utf8');
  const ld={'@context':'https://schema.org','@type':'WebSite',name:NAME,alternateName:SUB,url:SITE,inLanguage:'zh-Hant-TW',image:SITE+'og.png',publisher:{'@type':'Person',name:'小深藍',sameAs:['https://sketchfab.com/littledeepblue','https://littledeepblue.blogspot.com/']},
    mainEntity:{'@type':'ItemList',numberOfItems:list.length,itemListElement:list.map((s,i)=>({'@type':'ListItem',position:i+1,name:s.name,url:link(s)}))}};
  const put=(a,b,c)=>{if(!a.test(h))throw new Error('index.html 找不到要放入'+c+'的位置');h=h.replace(a,()=>b)};
  put(/<!--清單資料-->[\s\S]*?<!--\/清單資料-->/,`<!--清單資料-->${json(ld)}<!--/清單資料-->`,'清單資料');
  put(/<ul id="list">[\s\S]*?<\/ul>/,`<ul id="list">${list.map(s=>`<li><a href="scans/${id(s)}/">${esc(s.name)}${s.addr?`，${esc(s.addr)}`:''}</a></li>`).join('')}</ul>`,'列表');
  fs.writeFileSync(file,h);

  // sitemap：首頁和每件掃描
  fs.mkdirSync(path.join(root,'submit'),{recursive:true});fs.writeFileSync(path.join(root,'submit','index.html'),submitPage(h));

  const newest=list.map(s=>s.mod||'').sort().at(-1);
  const url=(loc,mod,img)=>`<url><loc>${loc}</loc>${mod?`<lastmod>${mod}</lastmod>`:''}${img?`<image:image><image:loc>${esc(img)}</image:loc></image:image>`:''}</url>`;
  const urls=[url(SITE,newest),url(SITE+'submit/')];
  for(const s of list)urls.push(url(link(s),s.mod,cover(s)));
  fs.writeFileSync(path.join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`);
  // 純文字版：一行一個網址。Search Console 讀不到 sitemap.xml 時改交這份
  fs.writeFileSync(path.join(root,'sitemap.txt'),urls.map(u=>u.match(/<loc>(.*?)<\/loc>/)[1].replace(/&amp;/g,'&')).join('\n')+'\n');
  // RSS 版：同一批網址，可以交給 Search Console，也能用 RSS 閱讀器訂閱
  const when=d=>new Date((d||newest)+'T00:00:00+08:00').toUTCString(),byMod=[...list].sort((a,b)=>(b.mod||'').localeCompare(a.mod||''));
  const item=(title,loc,text,mod)=>`<item><title>${esc(title)}</title><link>${loc}</link><guid isPermaLink="true">${loc}</guid><description>${esc(text)}</description><pubDate>${when(mod)}</pubDate></item>`;
  fs.writeFileSync(path.join(root,'rss.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n<title>${NAME}</title>\n<link>${SITE}</link>\n<description>${SUB}</description>\n<language>zh-Hant-TW</language>\n<lastBuildDate>${when(newest)}</lastBuildDate>\n<atom:link href="${SITE}rss.xml" rel="self" type="application/rss+xml"/>\n${[item(NAME,SITE,SUB,newest),...byMod.map(s=>item(s.name,link(s),about(s),s.mod))].join('\n')}\n</channel>\n</rss>\n`);
  return urls.length;
}
module.exports={build};
