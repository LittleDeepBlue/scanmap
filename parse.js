/* 讀 statues.md。網頁和 scripts/locate.js 共用，格式規則只寫在這裡。 */
function parse(md,places={}){
  return md.replace(/\r/g,'').replace(/<!--[\s\S]*?-->/g,'').split(/^##\s+/m).slice(1).map((part,i)=>{
    const [title,...rest]=part.split('\n'),name=title.trim(),f={};
    for(const l of rest){const m=l.match(/^\s*[-*]\s*([^:：]+)[:：]\s*(.*)$/);if(m)f[m[1].trim().toLowerCase()]=m[2].trim()}
    // 位置：GPS、Google 地圖網址、地址都可以；沒填位置就拿「地址」來查
    const p=(f['位置']||f['gps']||'').trim(),num='(-?\\d+(?:\\.\\d+)?)';
    const g=p.match(new RegExp('!3d'+num+'!4d'+num))||p.match(new RegExp('@'+num+','+num))||p.match(new RegExp('^[(（]?\\s*'+num+'\\s*[,，]\\s*'+num));
    const gps=g&&Math.abs(g[1])<=90&&Math.abs(g[2])<=180?[+g[1],+g[2]]:null;
    const typed=!gps&&!/^https?:/i.test(p)?p.replace(/[（(]概略[）)]/g,'').trim():'';
    const query=gps?'':typed||f['地址']||'',key=gps?gps.join(','):query,hit=places[key]||{};
    const day=(f['日期']||'').replace(/\D/g,''),date=/^\d{4}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(day)?day:'';
    const url=f['sketchfab']||'',uid=(url.match(/sketchfab\.com\/.*?([0-9a-f]{32})/i)||[])[1];
    const other=f['分類']?f['分類'].includes('其他'):!/[獅狛]/.test(name);
    return{name,date,uid,key,gps,query,at:gps||hit.at||null,
      addr:f['地址']||typed||hit.addr||'',          // 名稱下方顯示的文字
      needAddr:!!gps&&!f['地址'],                    // 只填 GPS：要換成地名
      rough:p.includes('概略')||!!hit.rough,
      desc:f['說明']||'',thumb:f['縮圖']||'',
      art:name.includes('狛')?'狛犬':name.includes('獅')?'石獅子':'其他',kind:other?'其他':'石獅子&狛犬',id:uid?'m-'+uid:'no-'+(i+1)};
  });
}
if(typeof module!=='undefined')module.exports=parse;
