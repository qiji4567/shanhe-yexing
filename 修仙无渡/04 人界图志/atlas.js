/* 《修仙无渡》人界图志。经典脚本与内嵌底图可由本地浏览器直接读取。 */
'use strict'
const el=id=>document.getElementById(id)
const stage=el('window'),canvas=el('canvas'),art=new Image(),source=document.createElement('canvas')
const names='全境 列国 群兽 洞天 遗府 灾历 古阵 洄水 水陆 行踪'.split(' ')
const roman='一 二 三 四 五 六 七 八 九 十'.split(' ')
const defaultDate=[null,[0,2],[0,2],[7,3],[7,2],[300,0],[600,0],[1800,0],[0,2],[0,2],[0,2]]
const defaultPoint=['','青岚洲','栖梁国','白额与幼兽','路亭旧钵','沉舟坞','盐镜倒潮','未改古阵','西水巷','洄水县','西水巷']
const state={id:1,year:0,month:2,who:'陆槐',range:false,author:false}
let model,selected,zoom=1,ox=0,oy=0,ratio=1,sw=0,sh=0
const two=i=>String(i).padStart(2,'0')
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a))
const label=(y,m)=>fmt(y,m)
const contains=(r,x,y)=>r&&x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3]
const btn=(s,f,pressed)=>{
  let b=document.createElement('button')
  b.textContent=s;b.onclick=f
  if(pressed!=null)b.setAttribute('aria-pressed',String(pressed))
  return b
}
const txt=(tag,s)=>{let t=document.createElement(tag);t.textContent=s;return t}
function optionList(key,arr){arr.forEach(([n,v])=>el(key).add(new Option(n,String(v))))}
for(const key of ['month','toMonth'])optionList(key,[['全年',0],...months.map((m,i)=>[m+'月',i+1])])
optionList('chapter',RECORDS.sections.map(s=>['第'+s.chapter+'章 · '+two(s.section)+' '+s.title,s.section]))
const years=[[-18,'旧防拟设'],[-6,'互市拟设'],[0,'出殡'],[1,'河梁'],[2,'共兴'],[3,'还债'],[4,'停渡'],[5,'接渡'],[6,'试水'],[7,'旧稿拟设'],[18,'转粮推演'],[32,'共议推演'],[42,'陆槐去世'],[300,'倒潮'],[600,'初潮'],[900,'倒潮'],[1200,'再潮'],[1500,'倒潮'],[1800,'渡界']]
function syncMenu(){
  const people=state.author?RECORDS.people:RECORDS.readers
  const person=el('person')
  if(person.options.length!==people.length){
    const name=person.value
    person.replaceChildren()
    optionList('person',people.map(p=>[p,p]))
    if(people.includes(name))person.value=name
  }
  el('jumpdate').options.length=1
  optionList('jumpdate',years.filter(([y])=>state.author||y<=6||y===18||y===32).map(([y,t])=>[y+' 年 · '+t,y]))
}
syncMenu()
const nav=el('tabs')
names.forEach((name,i)=>{
  let b=btn('',()=>go(i+1))
  b.append(txt('small',two(i+1)),document.createTextNode(name))
  b.title=MAPS[i+1][0];nav.append(b)
})
const dateValue=id=>clamp(Math.trunc(Number(el(id).value)||0),-10000,30000)
function filterRecords(){
  const {year:y,month:m,who,author,range}=state
  let end=range?dateValue('toYear'):y,last=range?+el('toMonth').value:m
  if(end*12+(last||12)<y*12+(m||1)){end=y;last=m;el('toYear').value=y;el('toMonth').value=m}
  state.end=end;state.last=last
  state.period=label(y,m)+(range?' 至 '+label(end,last):'')
  const people=RECORDS.events.filter(e=>e.who===who&&(author||e.layer!=='规划'))
  state.all=people.filter(e=>e.year===y)
  const between=e=>{
    if(e.month===0)return e.year>=y&&e.year<=end
    let month=e.year*12+e.month
    return month>=y*12+(m||1)&&month<=end*12+(last||12)
  }
  state.annals=author&&!state.section?RECORDS.notes.filter(e=>e.who===who&&between(e)):[]
  state.entries=people.filter(e=>(!state.section||e.section===state.section)&&between(e)&&(e.month!==0||((e.year>y||m===0)&&(e.year<end||last===0))))
  state.unknown=people.filter(e=>!state.section&&between(e)&&e.month===0&&!state.entries.includes(e))
}
function go(id,preview=false){
  if(!(id>=1&&id<=10))id=1
  state.id=id
  state.author=MAPS[id][3]==='作者'
  let [y,m]=defaultDate[id]
  if(id===10&&preview){y=5;m=0;el('person').value='田有秧'}
  else if(id===10)el('person').value='陆槐'
  el('year').value=y;el('month').value=m;el('toYear').value=y;el('toMonth').value=0
  el('range').checked=false;el('chapter').value='';el('find').value=''
  if(location.hash!=='#'+id)location.hash=String(id)
  render(true)
}
window.addEventListener('hashchange',()=>{
  if(location.hash==='#notes'){el('notes').open=true;el('notes').scrollIntoView();return}
  if(Number(location.hash.slice(1))!==state.id)go(Number(location.hash.slice(1)))
})
function render(reset=false){
  syncMenu()
  state.section=+el('chapter').value

  state.year=dateValue('year');el('year').value=state.year
  state.month=+el('month').value;state.who=el('person').value
  state.range=el('range').checked&&state.id===10
  let {id,year,month,author}=state
  filterRecords()
  source.width=3200;source.height=1800
  const c=source.getContext('2d')
  c.scale(2,2);model=compose(c,state,art)
  if(model.errors.length)console.warn(model.errors.join('、'))
  el('tracking').hidden=id!==10;el('until').hidden=!state.range
  el('title').textContent='图'+roman[id-1]+'　'+MAPS[id][0]
  el('stamp').textContent=id===10?(author?'正文 · 作者年鉴':'正文 · 一百节'):MAPS[id][3]==='作者'?'作者规划':'凡土 · 含拟设'
  el('author').setAttribute('aria-pressed',String(author))
  el('author').textContent=author?'作者层 · 开':'作者层 · 关'
  el('author').hidden=!([3,4,5,6,7,10].includes(id))
  el('still').href=two(id)+'.png'
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===id)))
  el('legend').replaceChildren()
  for(const [text,color] of model.legend){
    let item=txt('span',text),chip=txt('i','')
    chip.style.background=color;item.prepend(chip);el('legend').append(item)
  }
  el('caption').textContent=model.subtitle
  if(reset){zoom=1;ox=oy=0}
  const prior=reset?defaultPoint[id]:selected?.name
  selected=null
  if(id===10)timeline()
  const lead=id===10?model.points.find(p=>p.active):model.points.find(p=>p.name===prior)
  el('sidebar').scrollTop=0
  show(lead||(id===10?null:model.points[0]),false,true)
  resize()
}
function timeline(){
  const {year,month,range,entries,annals,unknown,all}=state
  const div=el('entries')
  div.replaceChildren()
  el('months').replaceChildren()
  for(let i=1;i<=12;i++){
    const a=all.filter(e=>e.month===i)
    let b=btn(months[i-1]+'月',()=>{el('month').value=i;el('chapter').value='';el('range').checked=false;render()},i===month&&!range&&!state.section)
    b.append(txt('i',a.length?a.length+' 处次':'无记录'))
    b.title=a.map(e=>e.status+' · '+e.place).join(' / ')
    el('months').append(b)
  }
  el('tracknote').textContent=entries.length?entries.length+' 处次　·　点地点定位，月份格显示起始年':'无记录　·　不推断去向'
  if(!entries.length)div.append(txt('p','所选时段无位置记录。'))
  let group=null,article
  for(const e of entries){
    if(!article||group!==e.group){
      group=e.group
      article=document.createElement('article')
      article.append(txt('small',e.year+'年 · '+(e.date||'月未详')+'　'+e.ref))
      if(e.quote)article.append(txt('p','「'+e.quote+'」'))
      article.append(txt('span',e.desc))
      div.append(article)
    }
    const p=pointFor(e)
    let b=btn(e.status+' · '+e.place,()=>{if(p){show(p,true);locate()}})
    if(e.status==='途中')b.className='pass'
    b.title='图上参照　'+e.point
    article.append(b)
  }
  for(const e of [...annals,...unknown])div.append(txt('p','年鉴 · 第'+e.year+'年（月未详）　'+(e.place||'')+' '+e.desc))
}
function pointFor(e){
  return model.points.find(p=>p.name===e.point)
}
function show(p,scroll=false,initial=false){
  selected=p
  el('kind').textContent=p?.kind||'行踪月簿'
  el('place').textContent=p?.name||state.who
  let desc=p?.desc||'该时段没有确切落点，可选全年或其他人物。'
  if(state.id===10&&p){
    const rows=state.entries.filter(e=>pointFor(e)===p)
    desc=rows.length?rows.map(e=>e.ref+' · '+e.layer+'　'+e.status+'　'+e.place).join('\n'):desc
  }
  el('description').textContent=desc
  el('popup').textContent=p?p.name+'　'+p.desc:''
  el('focus').disabled=!p;el('links').replaceChildren()
  if(p){
    const targets=[]
    if(state.id===1&&capitals.some(a=>a[0]===p.name))targets.push([2,p.name])
    if([1,2].includes(state.id)&&['栖梁国','丹岫国','青岚洲','洄水','临潮港'].includes(p.name))targets.push([9,p.name==='洄水'?'洄水县':p.name])
    if([1,9].includes(state.id)&&['洄水县','洄水','渚州','栖梁国'].includes(p.name))targets.push([8,'洄水县'])
    if([3,4,6].includes(state.id)&&['山中工房','钉山矿','沉舟坞','盐镜倒潮','白额与幼兽'].includes(p.name))targets.push([5,state.id===6?'沉舟坞':'山中工房'])
    if(state.id===8)targets.push([10,p.name])
    for(const [id,n] of targets)el('links').append(btn('看'+MAPS[id][0]+' ›',()=>{
      const keepDate=state.id===8&&id===10, {year,month}=state
      go(id)
      if(keepDate){el('year').value=year;el('month').value=month;render()}
      const dest=model.points.find(v=>v.name===n)
      if(dest)show(dest)
    }))
    if(p.goYear!=null)el('links').append(btn('转至第 '+p.goYear+' 年',()=>{el('year').value=p.goYear;el('month').value=0;render()}))
  }
  if(state.id!==10)el('entries').replaceChildren()
  list()
  if(!initial)paint()
  if(scroll&&!document.fullscreenElement){
    el('sidebar').scrollTop=0
    if(innerWidth<=1100&&el('detail').getBoundingClientRect().bottom>innerHeight)el('detail').scrollIntoView({block:'nearest'})
  }
}
function list(){
  const term=el('find').value.trim()
  const matches=state.id===10?new Set(state.entries.filter(e=>[e.ref,e.who,e.place,e.desc,e.quote||''].some(t=>t.includes(term))).map(e=>pointFor(e))):new Set()
  let pts=model.points.filter(p=>matches.has(p)||[p.name,p.kind,p.desc].some(t=>t.includes(term)))
  el('names').replaceChildren()
  el('count').textContent=term?'搜到 '+pts.length+' 项':'本图可查 '+pts.length+' 项'
  for(const p of pts){
    let b=btn(p.name,()=>{show(p,true);if(term||zoom>1||p.hide)locate()},selected===p)
    if(p.active)b.textContent='● '+p.name
    el('names').append(b)
  }
}
function resize(){
  const box=stage.getBoundingClientRect()
  sw=box.width;sh=box.height
  ratio=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.round(sw*ratio);canvas.height=Math.round(sh*ratio);paint()
}
function scale(){return Math.min(sw/1600,sh/900)*zoom}
function paint(){
  if(!model||!sw)return
  const c=canvas.getContext('2d'),z=scale()
  const mx=Math.max(0,800*z-sw/2),my=Math.max(0,450*z-sh/2)
  ox=clamp(ox,-mx,mx);oy=clamp(oy,-my,my)
  c.setTransform(ratio,0,0,ratio,0,0);c.fillStyle='#143935';c.fillRect(0,0,sw,sh)
  c.translate(sw/2+ox,sh/2+oy);c.scale(z,z);c.translate(-800,-450)
  c.drawImage(source,0,0,1600,900)
  if(selected&&!selected.area){
    const {x,y}=selected,r=Math.min(28,Math.max(13,12/z))
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    c.strokeStyle='#fff5cd';c.lineWidth=4/z;c.stroke()
    c.strokeStyle='#a83422';c.lineWidth=2/z;c.stroke()
  }
  el('scale').textContent=Math.round(zoom*100)+'%'
}
function zto(n,x=sw/2,y=sh/2){
  n=clamp(n,1,9)
  ox=(ox+sw/2-x)*n/zoom+x-sw/2
  oy=(oy+sh/2-y)*n/zoom+y-sh/2
  zoom=n;paint()
}
function locate(){
  if(!selected)return
  zoom=Math.max(zoom,sw<640?4:2.2)
  ox=(800-selected.x)*scale();oy=(450-selected.y)*scale();paint()
  if(innerWidth<=1100)stage.scrollIntoView({block:'center'})
}
let touch=new Map(),moved=false,start=null
function xy(e){const r=stage.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function gesture(){
  let [[x,y],[u,v]=[x,y]]=[...touch.values()]
  return [(x+u)/2,(y+v)/2,Math.hypot(x-u,y-v)]
}
function hit(e){
  const [cx,cy]=xy(e),s=scale(),x=(cx-ox-sw/2)/s+800,y=(cy-oy-sh/2)/s+450
  const dist=p=>Math.hypot(p.x-x,p.y-y)
  return model.points.find(p=>contains(p.rect||p.labelBox,x,y))||
    model.points.filter(p=>dist(p)<Math.min(43,Math.max(12,18/s))).sort((a,b)=>dist(a)-dist(b))[0]
}
stage.onpointerdown=e=>{
  if(e.target!==canvas)return
  stage.setPointerCapture(e.pointerId)
  if(!touch.size){moved=false;start=xy(e)}else moved=true
  touch.set(e.pointerId,xy(e))
}
stage.onpointermove=e=>{
  if(!touch.has(e.pointerId)){stage.style.cursor=hit(e)?'pointer':'grab';return}
  const [x,y,d]=gesture();touch.set(e.pointerId,xy(e))
  let [u,v,w]=gesture()
  if(!moved&&Math.hypot(start[0]-u,start[1]-v)<4)return
  moved=true;stage.style.cursor='grabbing'
  if(d&&w)zto(zoom*w/d,x,y)
  ox+=u-x;oy+=v-y;paint()
}
stage.onpointerup=e=>{
  if(!touch.has(e.pointerId))return
  touch.delete(e.pointerId)
  if(!moved){const p=hit(e);if(p)show(p,true)}
  stage.style.cursor='grab'
}
stage.onpointercancel=e=>{touch.delete(e.pointerId);moved=true}
stage.addEventListener('wheel',e=>{e.preventDefault();zto(zoom*Math.exp(-e.deltaY*.0026),...xy(e))},{passive:false})
stage.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','0'].includes(e.key))return
  e.preventDefault()
  if(e.key.startsWith('Arrow')){
    ox+=e.key==='ArrowLeft'?65:e.key==='ArrowRight'?-65:0
    oy+=e.key==='ArrowUp'?65:e.key==='ArrowDown'?-65:0
    paint()
  }else zto(e.key==='0'?1:e.key==='-'?zoom/1.4:zoom*1.4)
}
el('plus').onclick=()=>zto(zoom*1.4)
el('minus').onclick=()=>zto(zoom/1.4)
el('home').onclick=()=>zto(1)
el('focus').onclick=locate
el('full').hidden=!document.fullscreenEnabled
el('full').onclick=()=>stage.requestFullscreen()
el('exit').onclick=()=>document.exitFullscreen()
el('less').onclick=()=>zto(zoom/1.4)
el('more').onclick=()=>zto(zoom*1.4)
for(const field of ['year','toYear'])el(field).onkeydown=e=>{if(e.key==='Enter')el(field).blur()}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)resize()})
el('find').oninput=list
el('find').onkeydown=e=>{if(e.key==='Enter')el('names').firstElementChild?.click()}
function focusSection(){
  const id=+el('chapter').value
  if(!id){render();return}
  const all=RECORDS.events.filter(e=>e.section===id)
  let path=all.filter(e=>e.who===el('person').value)
  if(!path.length)path=all.filter(e=>e.who===all[0].who)
  const first=path[0],last=path.at(-1)
  el('person').value=first.who
  el('year').value=first.year;el('month').value=first.month
  el('toYear').value=last.year;el('toMonth').value=last.month
  el('range').checked=first.year!==last.year||first.month!==last.month
  el('find').value='';render(true)
}
el('chapter').onchange=focusSection
for(let key of ['year','month','range','person','toYear','toMonth'])el(key).onchange=()=>{
  if(key==='person'&&state.section&&RECORDS.events.some(e=>e.section===state.section&&e.who===el('person').value)){
    focusSection();return
  }
  el('chapter').value='';render()
}
el('jumpdate').onchange=()=>{
  if(el('jumpdate').value==='')return
  el('chapter').value='';el('year').value=el('jumpdate').value;el('jumpdate').value='';el('month').value=0;el('range').checked=false;render(true)
}
el('author').onclick=()=>{
  if(state.id!==10){go(1);return}
  state.author=!state.author;render(true)
}
function sheet(k=2){
  const {id,year,month,entries,who,all,period,author}=state
  const page=document.createElement('canvas')
  const h=id===10?1330:1116
  page.width=1680*k;page.height=h*k
  const c=page.getContext('2d');c.scale(k,k)
  const {fill,line,circle,word}=drawing(c)
  fill(0,0,1680,h,'#f4ecd6')
  c.strokeStyle='#9f8653';c.lineWidth=1.5;c.strokeRect(16,16,1648,h-32)
  c.strokeStyle=INK;c.lineWidth=1;c.strokeRect(21,21,1638,h-42)
  fill(41,37,57,57,RUBY);word('图',69,52,21,CREAM);word(roman[id-1],69,79,21,CREAM)
  word(MAPS[id][0],120,65,40,INK,'left')
  word('修 仙 无 渡　·　人 界 图 志',840,62,24,INK)
  word((id===10?who+'　':'')+(id===10?period:label(year,month)),1637,51,23,INK,'right','',700,460)
  word(author?'作 者 层　·　含 后 期 规 划':id===10?'正 文　·　前 五 章 一 百 节':'凡 土　·　含 制 图 拟 设',1637,82,16,RUBY,'right')
  c.drawImage(source,40,110,1600,900);c.strokeStyle=INK;c.strokeRect(40,110,1600,900)
  let x=50
  for(const [s,col] of model.legend){
    circle(x,1040,6,col);word(s,x+17,1040,19,INK,'left')
    x+=s.length*19+57
  }
  word('卷 之 '+roman[id-1]+'　／　十',1636,1040,18,SAND,'right')
  word(model.subtitle,42,1076,20,INK,'left','',600,1590)
  if(id===10){
    fill(40,1109,1600,176,'#ded6b9')
    word(year+' 年　·　'+who+' 全年月簿　　各月标首末所见与节次，详见互动图。起止跨年时，本栏仍列起始年。',53,1132,19,INK,'left')
    for(let i=1;i<=12;i++){
      let pts=all.filter(e=>e.month===i),a=pts[0],b=pts.at(-1),x=40+(i-.5)*1600/12
      if(i>1)line([[x-67,1154],[x-67,1272]],'#9d916d',1)
      word(months[i-1]+'月',x,1166,19,pts.length?RUBY:INK)
      const loc=e=>e.point
      word(a?loc(a):'无记录',x,1197,18,INK,'center','',600,124)
      if(a){
        word(a===b?a.status:loc(a)===loc(b)?'共 '+pts.length+' 处次':'至 '+loc(b),x,1227,16,INK,'center','',500,124)
        const ids=[...new Set(pts.map(e=>e.section))]
        word('第'+(ids.length>4?ids[0]+'–'+ids.at(-1):ids.join('、'))+'节',x,1257,15,RUBY,'center','',500,124)
      }
    }
  }
  return page
}
el('export').onclick=()=>{
  const a=document.createElement('a')
  a.download='修仙无渡·'+two(state.id)+MAPS[state.id][0]+'·'+(state.id===10?state.who:'')+state.period+'.png'
  a.href=sheet().toDataURL('image/png');a.click()
}
window.atlas={goto:go,png:k=>sheet(k).toDataURL('image/png'),get model(){return model},get state(){return state},get selected(){return selected}}
art.onload=()=>{
  const start=Number(location.hash.slice(1))||1
  go(start);new ResizeObserver(resize).observe(stage);window.ready=true
}
art.onerror=()=>{el('description').textContent='底图读取失败，请核对同目录内的 earth.js 或打开静态预览。'}
art.src=EARTH.art
