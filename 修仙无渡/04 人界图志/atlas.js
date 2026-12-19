'use strict';
const $=id=>document.getElementById(id);
const html=(tag,text,cls='')=>{
  const el=document.createElement(tag); el.textContent=text; el.className=cls; return el;
};
const svg=(tag,attrs,text='')=>{
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  el.textContent=text;return el;
};
const {events:all,points}=ATLAS;
const last=all[all.length-1].n;
const query=new URLSearchParams(location.hash.slice(1));
let cutoff=Math.max(1,Math.min(last,parseInt(query.get('s'),10)||1));
let chapter=Math.ceil(cutoff/20),year=all.filter(e=>e.n<=cutoff).at(-1).year;
let month=0,who='',site='',active=null,scale=1;
const names=['全年','正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
for(let i=1;i<=last;i++)$('cutoff').add(new Option('第 '+String(i).padStart(2,'0')+' 节',i));
$('cutoff').value=cutoff;
function person(e,p){
  // 先用当时听到的称呼，后文才知道的本名不提前揭示。
  if(p==='张家妇人'&&cutoff<68)return '红裤妇人';
  if(p==='铁桂生'&&cutoff<86)return '铁大哥';
  if(p==='庞兴儿'&&cutoff<125)return '齐风带来的瘸腿人';
  if(p==='邵万里'&&cutoff<150)return '大浸米行东家';
  if(p==='蒲生' && cutoff<18)return '冯家孩子';
  if(p==='高大嫂'&&cutoff<87)return '持铁铲的妇人';
  if(p==='裴五斤'&&cutoff<123)return '五斤';
  if(p==='杜崧'&&cutoff<202)return '老杜';
  if(p==='连二娘'&&cutoff<265)return '连家二娘';
  if(p==='连老大'&&cutoff<265)return '卖酒的连大哥';
  return p;
}
function action(label,fn,pressed){
  const b=html('button',label); b.onclick=fn;
  if(pressed!==undefined){b.className=pressed?'active':''; b.setAttribute('aria-pressed',String(pressed));}
  return b;
}
function clearFocus(){site='';active=null;}
function focusPoint(point){site=site===point?'':point;active=null;render();}
function showMap(evs){
  const points=ATLAS.points[chapter-1];
  const sites=new Map();
  for(const e of evs)for(const place of e.route)sites.set(place.site,sites.get(place.site)||!place.through);
  $('branch').setAttribute('visibility',chapter===1&&cutoff>=6?'visible':'hidden');
  $('tracks').replaceChildren();$('labels').replaceChildren();
  if(active){
    const poly=active.route.map(p=>points[p.site].join(',')).join(' ');
    for(const [w,c] of [[10,'#f5dfae'],[5,'#973727']]){
      $('tracks').append(svg('polyline',{points:poly,stroke:c,'stroke-width':w,fill:'none','stroke-linejoin':'round','stroke-dasharray':'10 6'}));
    }
  }
  for(const [name,stop] of sites){
    const [x,y]=points[name];
    const selected=site===name||active?.route.some(p=>p.site===name);
    const g=svg('g',{class:'place',tabindex:0,role:'button','aria-label':name,'aria-pressed':String(selected||false),transform:'translate('+x+' '+y+')'});
    if(active&&!selected)g.setAttribute('opacity','.55');
    const w=26*name.length+20;
    const text=svg('text',{'text-anchor':'middle',y:-19,'font-size':25,fill:selected?'#fff8df':'#1b3835','font-weight':700},name);
    g.append(svg('rect',{x:-w/2,y:-47,width:w,height:38,rx:3,fill:selected?'#843429':'#f7efdbee',stroke:selected?'#892d1f':'#a0926c'}),text);
    g.append(svg('circle',{cx:0,cy:1,r:selected?10:7,fill:stop?'#9a3727':'#fff8df',stroke:stop?'#fff8df':'#26665f','stroke-width':3}));
    g.onclick=()=>focusPoint(name);g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();focusPoint(name);}};
    $('labels').append(g);
  }
}
function follow(e){
  active=active===e?null:e;
  render();
  if(active){const [x]=(ATLAS.points[chapter-1])[e.route[0].site];$('window').scrollLeft=x/1540*$('map').clientWidth-$('window').clientWidth/2;}
}
function render(){
  const visible=all.filter(e=>e.n<=cutoff);
  const chNums=[...new Set(visible.map(e=>e.chapter))];
  if(!chNums.includes(chapter))chapter=chNums.at(-1);
  $('chapter').replaceChildren(...chNums.map(i=>new Option((i<=10?'一二三四五六七八九十'[i-1]:'十'+'一二三四五六'[i-11])+' · '+ATLAS.chapters[i-1],i)));
  $('chapter').value=chapter;
  const current=visible.filter(e=>e.chapter===chapter);
  const years=[...new Set(current.map(e=>e.year))];
  if(!years.includes(year))year=years.at(-1);
  $('yr').replaceChildren(...years.map(i=>new Option('雍宁'+['二十六','二十七','二十八','二十九','三十','三十一','三十二','三十三','三十四','三十五','三十六','三十七','三十八','三十九','四十','四十一','四十二','四十三','四十四'][i]+'年',i)));
  $('yr').value=year;
  $('year').textContent=$('yr').selectedOptions[0].text;
  $('months').setAttribute('aria-label',$('year').textContent+'月表');
  $('mapname').textContent=['洄水两岸','柳湾与北汊','白沙上下游','北关与百灯镇','百灯镇与石颈','大衣岭山路','双藤口与黑羊沟','上陵西郊','斜石驿内外','港口与内河','大衣岭西坡','潭堰与三县','冰封回青潭','平谷与流兽','北院与旧矿','白鹿隘与斜石驿'][chapter-1];
  document.title='修仙无渡 · 人界图志 · '+$('mapname').textContent;
  $('map').setAttribute('aria-label',$('mapname').textContent+'，可点按地名查证句');
  $('first').setAttribute('visibility',chapter===1?'visible':'hidden');
  $('second').setAttribute('visibility',chapter===2?'visible':'hidden');
  $('fourth').setAttribute('visibility',chapter===4?'visible':'hidden');
  $('northcapital').setAttribute('visibility',chapter===4&&cutoff>=71?'visible':'hidden');
  $('greyname').textContent=chapter===4&&cutoff>=62?'灰水 ↓':'';
  $('diary').textContent=chapter===4&&cutoff>=66?'百灯镇与矿场近处放大':'';
  $('tenth').setAttribute('visibility',chapter===10?'visible':'hidden');
  $('farport').setAttribute('visibility',chapter===10&&cutoff>=184?'visible':'hidden');
  $('ninth').setAttribute('visibility',chapter===9?'visible':'hidden');
  $('snow').setAttribute('visibility',chapter===9&&cutoff>=162?'visible':'hidden');
  $('seat').setAttribute('visibility',chapter===9&&cutoff>=174?'visible':'hidden');
  $('eighth').setAttribute('visibility',chapter===8?'visible':'hidden');
  $('oldpier').setAttribute('visibility',chapter===8&&cutoff>=152?'visible':'hidden');
  $('backwest').setAttribute('visibility',chapter===8&&cutoff>=160?'visible':'hidden');
  $('seventh').setAttribute('visibility',chapter===7?'visible':'hidden');
  $('homeward').setAttribute('visibility',chapter===7&&cutoff>=125?'visible':'hidden');
  $('sixth').setAttribute('visibility',chapter===6?'visible':'hidden');
  $('distant').setAttribute('visibility',chapter===6&&cutoff>=114?'visible':'hidden');
  $('fifth').setAttribute('visibility',chapter===5?'visible':'hidden');
  $('flowname').setAttribute('visibility',chapter<=4?'visible':'hidden');
  $('southstrip').setAttribute('visibility',chapter===5&&cutoff>=93?'visible':'hidden');
  $('third').setAttribute('visibility',chapter===3?'visible':'hidden');
  $('capital').setAttribute('visibility',chapter===3&&cutoff>=51?'visible':'hidden');
  $('chain').setAttribute('visibility',chapter===3&&cutoff>=50?'visible':'hidden');
  $('oldbranch').setAttribute('visibility',chapter===2&&cutoff>=30?'visible':'hidden');
  $('ditch').textContent=cutoff>=30?'虚线示回沟与旧沟':'';
  const open=current.filter(e=>e.year===year);
  const people=Array.from(new Set(open.flatMap(e=>e.people.map(p=>person(e,p)))));
  if(!people.includes(who))who='';
  $('who').replaceChildren(new Option('全体',''));
  for(const p of people)$('who').add(new Option(p,p));
  $('who').value=who;
  const subset=open.filter(e=>!who||e.people.some(p=>person(e,p)===who));
  if(month&&!subset.some(e=>e.month===month))month=0;
  $('months').replaceChildren();
  names.forEach((name,i)=>{
    const count=subset.filter(e=>!i||e.month===i).length;
    const b=action(name,()=>{month=i;clearFocus();render();},i===month);
    b.disabled=!count;b.title=count?count+' 条':'未载';$('months').append(b);
  });
  const entries=subset.filter(e=>!month||e.month===month);
  const filtered=entries.filter(e=>!site||e.route.some(p=>p.site===site));
  if(!filtered.includes(active))active=null;
  showMap(entries);
  $('where').textContent=site||'行迹与证句';
  $('count').textContent=(who||'全体')+' · '+names[month]+' · '+filtered.length+' 条';
  $('story').textContent=(active||open[open.length-1]).title;
  $('entries').replaceChildren();
  if(site)$('entries').append(action('查看各处',()=>{clearFocus();render();}));
  // 近节在前，同节保留原行次，跨月行仍按时序。
  for(const e of [...filtered].sort((a,b)=>b.n-a.n)){
    const entry=html('article','');entry.dataset.n=e.n;
    entry.append(html('div',e.date+'　'+e.title,'minor'),html('strong',e.people.map(p=>person(e,p)).join('、')));
    const line=html('p','');
    e.route.forEach((p,i)=>{if(i)line.append(' → ');line.append(action((p.through?'经':'')+p.name,()=>focusPoint(p.site),site===p.site));});
    entry.append(line,html('p',e.note),html('blockquote',e.quote));
    if(e.route.length>1)entry.append(action(active===e?'收起行迹':'循迹',()=>follow(e),active===e));
    $('entries').append(entry);
  }
  $('eleventh').setAttribute('visibility',chapter===11?'visible':'hidden');
  $('twelfth').setAttribute('visibility',chapter===12?'visible':'hidden');
  $('thirteenth').setAttribute('visibility',chapter===13?'visible':'hidden');
  $('fourteenth').setAttribute('visibility',chapter===14?'visible':'hidden');
  $('fifteenth').setAttribute('visibility',chapter===15?'visible':'hidden');
  $('sixteenth').setAttribute('visibility',chapter===16?'visible':'hidden');
  $('notes').textContent=chapter===16?'斜石驿在白鹿隘东二里。'+(cutoff>=304?'驿东断碑下的粥铺与西沟的界碑分开绘出。':'')+(cutoff>=308?'南侧坡道与北壁栈道分开。':'')+(cutoff>=318?'下栏另画上陵。':'')+(cutoff>=319?'右边另列洄水归程。':''):chapter===15?'上栏画出北院、百灯与矿区。'+(cutoff>=284?'下栏列南下经过的地方。':'')+(cutoff>=300?'清源至上陵换乘车船。':''):chapter===14?'山路随雨雪与负重另算脚程。'+(cutoff>=269?'平谷到石腰晴日约一日。':'')+(cutoff>=270?'老酱棚在东口。':'')+(cutoff>=280?'洄水县另标。':''):chapter===13?'东堰一带近处放大。'+(cutoff>=256?'谷雨后几日未载确月。':'')+(cutoff>=260?'下栏另画归家旧道。':''):chapter===12?"龙须水西来东去。"+(cutoff>=230?"右下另列归家路程。":""):chapter===11?"山路就近铺开，南边另列来路。"+(cutoff>=216?"镇中马市与外头各家分列。":""):chapter===10?(cutoff>=182?'上陵向东南九十里到大浦。':'上陵城内外。')+(cutoff>=184?'归亭以下，港内分栏放大。':''):chapter===9?'驿墙向北，东面过松林可接驮道。'+(cutoff>=162?'右上另绘雪岭。':''):chapter===8?'城内各处就近放大。'+(cutoff>=146?'鹿溪自西来。':'')+(cutoff>=152?'下栏另绘河梁一带。':''):chapter===7?'从双藤口向北至黑羊沟。左右分绘山道与村镇。'+(cutoff>=125?'下栏另列洄水。':''):chapter===6?'北院、药舍与石桥就近放大。'+(cutoff>=114?'南边婚宴与木器铺分栏列出。':''):chapter===5?(cutoff>=84?'百灯镇往西北，上石颈。山口路亭至石沟仅十来步，此处放大。':'图上分绘山场与井下。')+(cutoff>=93?'下栏另列上陵与洄水一带。':''):chapter===4?'同一地名的庙、巷与石屋依人物所在分别记。'+(cutoff>=65?'北关西去铁渡六十里。':''):chapter===3?'柳塘在白沙西北，青麂山与镇子隔水。'+(cutoff>=51?'上陵另图只记城中、庙前与近郊。':''):chapter===2?'北汊与洄水分开标示。旧沟的去处只随亲见补录。':'北关失守的消息由丁百顺带来。'+(cutoff>=10?'三岔驿见于回述，当前行程不添该处。':'')+(cutoff>=18?'三月初四过旧河埠，四人留在船上。':'');
}
function reset(){who='';month=0;clearFocus();render();$('panel').scrollTop=0;}
$('cutoff').onchange=()=>{cutoff=Number($('cutoff').value);chapter=Math.ceil(cutoff/20);year=all.filter(e=>e.n<=cutoff).at(-1).year;location.hash='s='+cutoff;reset();};
window.addEventListener('hashchange',()=>{
  const n=Number(new URLSearchParams(location.hash.slice(1)).get('s'));
  if(Number.isInteger(n)&&n>=1&&n<=last&&n!==cutoff){cutoff=n;chapter=Math.ceil(n/20);year=all.filter(e=>e.n<=n).at(-1).year;$('cutoff').value=n;reset();}
});
$('chapter').onchange=()=>{chapter=Number($('chapter').value);year=all.filter(e=>e.chapter===chapter&&e.n<=cutoff).at(-1).year;reset();};
$('yr').onchange=()=>{year=Number($('yr').value);reset();};
$('who').onchange=()=>{who=$('who').value;clearFocus();render();$('panel').scrollTop=0;};
$('reset').onclick=reset;
function zoom(next){
  scale=Math.max(1,Math.min(2.5,next));
  $('map').style.width=(100*scale)+'%';$('map').style.minWidth=760*scale+'px';
  $('z').textContent=Math.round(scale*100)+'%';
}
$('less').onclick=()=>zoom(scale-.25);$('more').onclick=()=>zoom(scale+.25);
$('home').onclick=()=>{zoom(1);$('window').scrollLeft=0;};
reset();
window.ready=true;

$('archive').addEventListener('toggle',()=>{
 if(!$('archive').open)return;
 for(const link of $('sheetlist').querySelectorAll('a')){
   const pic=link.querySelector('img');
   if(pic.hasAttribute('src'))continue;
   pic.onerror=()=>{pic.style.display='none';link.removeAttribute('href');link.append(html('span','原图未随本页保存。'));};
   pic.src=link.getAttribute('href');
 }
});
