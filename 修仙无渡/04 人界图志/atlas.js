/* 《修仙无渡》人界图志。经典脚本与内嵌底图可由本地浏览器直接读取。 */
'use strict'
const el=id=>document.getElementById(id)
const stage=el('window'),canvas=el('canvas'),art=new Image(),source=document.createElement('canvas')
const names='全境 列国 群兽 洞天 遗府 灾历 古阵 洄水 水陆 行踪'.split(' ')
const roman='一 二 三 四 五 六 七 八 九 十'.split(' ')
const defaultDate=[null,[0,2],[0,2],[7,3],[7,2],[300,0],[600,0],[1800,0],[0,2],[0,2],[0,2]]
const defaultPoint=['','青岚洲','栖梁国','白额与幼兽','路亭旧钵','沉舟坞','盐镜倒潮','未改古阵','西水巷','洄水县','西水巷']
const state={id:1,year:0,month:2,who:'陆槐',range:false,author:false}
let atlasPreview=false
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
const years=[[-18,'旧防拟设'],[-6,'互市拟设'],[0,'出殡'],[1,'河梁'],[2,'共兴'],[3,'还债'],[4,'停渡'],[5,'接渡'],[6,'试水'],[7,'出关'],[8,'上陵'],[9,'归路'],[10,'中秋'],[11,'出海'],[12,'岁暮'],[13,'春汛'],[14,'清明'],[15,'水程'],[16,'筏屋'],[18,'转粮推演'],[32,'共议推演'],[42,'陆槐去世'],[300,'倒潮'],[600,'初潮'],[900,'倒潮'],[1200,'再潮'],[1500,'倒潮'],[1800,'渡界']]
// 地名簿只按读至节次取材。行路月簿仍按人、按月，不能把听来的话当作同行。
const lastSection=RECORDS.sections.length
let readTo=1,mode='all',item='',pins=true,view='stories',wanted=null,marks=[],matchesBySite=new Map()
let selectedRows=[],fullRows=[],placesWithItems=new Set()
const local=()=>[8,10].includes(state.id)
const reader=()=>local()&&!state.author
const authorBook=()=>state.author&&!local()
const available=()=>reader()||authorBook()
const pinColor={all:'#1d514b',objects:'#915423',heard:'#735976',tracks:'#235d7e',author:'#893b2d'}
const itemName=id=>RECORDS.items[id].name
const titleOf=n=>'第'+n+'节《'+RECORDS.sections[n-1].title+'》'
const query=()=>el('find').value.trim().toLowerCase()
function isStory(row){return !row.map&&!row.station}
function important(row){
  return row.items.some(code=>placesWithItems.has(code)||['S12','S61','A05','A14','P09','P12','S59'].includes(code))
}
function inkFor(rows){
  if(authorBook())return pinColor.author
  if(mode==='objects')return pinColor.objects
  if(rows.every(r=>r.station))return pinColor.tracks
  if(rows.every(r=>r.kind!=='见闻'))return pinColor.heard
  return pinColor.all
}
function textFor(row){
  return [row.site,row.title,row.people,row.kind,row.text,row.date,row.quote,row.n&&titleOf(row.n),
    ...row.items,...row.items.map(itemName)].join(' ').toLowerCase()
}
function lock(next){
  const d=el('lock')
  if(d.open)return
  d.returnValue='back'
  d.onclose=()=>{
    if(d.returnValue==='enter')next()
    else history.replaceState(null,'','#'+state.id)
  }
  d.showModal()
}
function navigate(id){
  if([3,4,5,6,7].includes(id)&&!state.author){lock(()=>go(id));return}
  go(id)
}
function jumpRead(n){
  readTo=clamp(n,1,lastSection)
  const s=RECORDS.sections[readTo-1]
  el('year').value=s.year;el('month').value=s.lastMonth
  el('chapter').value='';el('range').checked=false;el('find').value=''
  mode='all';view='stories';pins=true;item=''
  if(state.id===10){
    const row=RECORDS.events.find(e=>e.section===readTo)
    el('person').value=row.who
  }
  render(true)
}
function optionsForReading(){
  el('readTo').value=readTo
  for(const option of el('person').options){
    const future=reader()&&!RECORDS.events.some(e=>e.who===option.value&&e.section&&e.section<=readTo)
    option.hidden=future
    option.text=future?'尚无行程':option.value
  }
  for(const s of RECORDS.sections){
    const o=el('chapter').options[s.section]
    o.text='第'+s.chapter+'章 · '+two(s.section)+(s.section<=readTo||state.author?' '+s.title:'')
  }
}
optionList('readTo',RECORDS.sections.map(s=>['第 '+s.section+' 节',s.section]))
el('readTo').onchange=()=>jumpRead(+el('readTo').value)
el('readAll').onclick=()=>jumpRead(lastSection)
el('guide').onclick=()=>{go(8);el('sieve').scrollIntoView({block:'nearest'})}
el('pins').onclick=()=>{pins=!pins;pinButton();paint()}
function pinButton(){
  el('pins').setAttribute('aria-pressed',String(pins))
  el('pins').textContent=pins?'隐去图钉':'显示图钉'
}
function prepareLog(){
  el('sieve').hidden=!available();el('progressBlock').hidden=!reader()
  el('groupKey').hidden=!reader()
  el('find').placeholder=available()?'搜地点、人名、物件或节次':'检索本图地点、人物、物件'
  el('filters').replaceChildren()
  optionsForReading()
  fullRows=[];placesWithItems=new Set()
  el('trail').replaceChildren()
  if(!available()){matchesBySite.clear();selectedRows=[];return}
  const groups=reader()?[['all','全部'],['objects','旧物'],['heard','传闻与回想'],['tracks','行迹']]:
    [['all','本图拟案'],['objects','遗物与物产'],['cave','遗府与洞天'],['vein','灵矿'],['other','其余线索']]
  if(!groups.some(([key])=>key===mode))mode='all'
  if(reader()){
    fullRows=RECORDS.stories.filter(r=>r.n<=readTo)
    const seen=new Set()
    for(const r of fullRows)for(const code of r.items){
      if(seen.has(code))placesWithItems.add(code)
      seen.add(code)
    }
    if(mode==='tracks'){
      fullRows=RECORDS.events.filter(e=>e.section&&e.section<=readTo).map(e=>({
        n:e.section,site:e.point,title:e.place,people:e.who,kind:e.status,text:e.desc,items:[],
        date:'年'+e.year+' · '+e.date,quote:e.quote,station:true
      }))
    }
  }else fullRows=RECORDS.secrets.filter(r=>r.map===state.id)
  for(const [key,label] of groups){
    if(!reader()&&!fullRows.some(r=>inGroup(r,key)))continue
    const b=btn(label,()=>{
      mode=key;item='';pins=true;view='stories';el('find').value=''
      prepareLog();choose()
    },mode===key&&!item)
    b.dataset.group=key
    b.className='key';b.style.setProperty('--pin',pinColor[reader()?key:'author'])
    el('filters').append(b)
  }
  pinButton();indexSites()
}
function inGroup(r,key){
  if(key==='all'||key==='tracks')return true
  if(reader())return key==='heard'?r.kind!=='见闻':r.items.length>0
  const type=/灵矿|矿路/.test(r.kind)?'vein':/洞天|遗府|内境|遗址|遗迹|石窟/.test(r.kind)?'cave':
    /遗物|灵植|残卷|信物|遗碑|旧契|灵虫|药圃|药窖|灵兽/.test(r.kind)?'objects':'other'
  return key===type
}
function indexSites(){
  matchesBySite.clear()
  const term=query()
  selectedRows=fullRows.filter(r=>(!item||r.items.includes(item))&&inGroup(r,mode)&&(!term||textFor(r).includes(term)))
  for(const r of selectedRows){
    if(!matchesBySite.has(r.site))matchesBySite.set(r.site,[])
    matchesBySite.get(r.site).push(r)
  }
  el('summary').textContent=matchesBySite.size+' 地 · '+selectedRows.length+(mode==='tracks'?' 处次':authorBook()?' 条拟案':' 件事')+'　图钉数字为条数'
  el('trail').replaceChildren()
  if(item){
    const close=btn('× '+item+' '+itemName(item),()=>{item='';el('find').value='';prepareLog();choose()})
    close.className='clear';close.title='返回全部地点';el('trail').append(close)
    for(const r of selectedRows){
      const p=model.points.find(p=>p.name===r.site)
      const b=btn((r.n?r.n+' · ':'')+r.site,()=>{wanted=r;show(p,true)})
      b.title=r.title;el('trail').append(b)
    }
    if(authorBook())for(const row of RECORDS.secrets.filter(r=>r.map!==state.id&&r.items.includes(item))){
      const code=item
      el('trail').append(btn('图'+roman[row.map-1]+' · '+row.site,()=>{
        go(row.map);if(!state.author){state.author=true;render()}
        follow(code,row)
      }))
    }
  }
}
function choose(){
  const row=selectedRows.find(r=>r.site===query())||selectedRows.find(r=>r.site===selected?.name)||selectedRows.at(-1)
  const p=model.points.find(p=>p.name===row?.site)
  if(p&&zoom>1&&selected!==p){zoom=1;ox=oy=0}
  wanted=row;show(p,false);el('sidebar').scrollTop=0
}
function follow(code,row){
  item=code;mode='all';view='stories';el('find').value='';pins=true
  prepareLog();wanted=row;show(model.points.find(p=>p.name===row.site),true)
}
function switchLog(){
  const tabs=el('storyMode')
  tabs.replaceChildren();tabs.hidden=!reader()||state.id!==10
  el('entries').hidden=reader()&&state.id===10&&view!=='path'
  el('log').hidden=!available()||(state.id===10&&view==='path')
  if(!tabs.hidden){
    for(const [key,title] of [['path','此人行程'],['stories','此地往事']]){
      tabs.append(btn(title,()=>{view=key;switchLog()},view===key))
    }
  }
}
function drawLog(p){
  const log=el('log')
  log.replaceChildren();switchLog()
  if(!available())return
  const rows=matchesBySite.get(p?.name)||[]
  const r=rows.includes(wanted)?wanted:rows.at(-1)
  wanted=null
  const history=reader()?'读至第'+readTo+'节':'作者拟案 · 非正文'
  el('hint').textContent=''
  if(!p&&view==='path'&&state.id===10)return
  el('kind').textContent=history+(p?'　·　'+p.kind:'')
  el('place').textContent=p?.name||(selectedRows.length?'点图钉查阅':'未找到相符记录')
  const meta=!r?'试试其他地名、节次或类别。':(item?'沿物查事 · ':'')+rows.length+' 条'+(rows.length>1?' · 新近在前':'')
  if(reader()){
    let siteInfo=''
    if(r&&p.name==='芦洲'&&readTo>=10)siteInfo='只记这回泊船的水域，石门渡随船而走。'
    if(r&&p.name==='山脊路亭')siteInfo='石碾村去石颈的山路。图签只指路段。'
    if(r&&p.name==='冬便桥')siteInfo='鱼篓湾往东二里，标的是当时的桥址。'
    if(r&&p.name==='白鹭湾')siteInfo='旧河床上的人家。图签兼记湾里的几处场景。'
    el('description').textContent=siteInfo
    el('hint').textContent=(!r&&p&&readTo===lastSection)?'本次筛选没有事件。':meta
  }else el('hint').textContent=r?'此处据图志与百物志拟设，尚未写到。':meta
  if(reader()&&p&&readTo===lastSection){
    const notes=txt('details','')
    notes.append(txt('summary','底图原注 · '+p.name),txt('p',p.desc))
    if(!r)notes.open=true
    log.append(notes)
  }
  if(!r)return
  el('popup').textContent=p.name+' · '+r.title+'　'+r.text
  const ordered=rows.slice().reverse()
  if(ordered[0]!==r){ordered.splice(ordered.indexOf(r),1);ordered.unshift(r);el('hint').textContent='选中条目置顶 · 共 '+rows.length+' 条'}
  for(const entry of ordered){
    const card=txt('article','');card.className='folio'
    card.style.setProperty('--pin',inkFor([entry]))
    if(entry.n)card.dataset.section=entry.n
    card.append(txt('small',entry.map?'作者拟案　·　'+entry.kind:entry.date+'　·　'+entry.kind),
                txt('h4',entry.title))
    if(entry.people){
      const who=txt('div',entry.people);who.className='who';card.append(who)
    }
    card.append(txt('p',entry.text))
    const objects=txt('div','');objects.className='objects'
    for(const id of entry.items){
      const count=fullRows.filter(row=>row.items.includes(id)).length
      const b=btn(itemName(id)+(count>1?' · '+count:'')+' ›',()=>follow(id,entry))
      b.dataset.code=id;b.title='百物志 '+id+' · 追查同条相关场景';objects.append(b)
    }
    if(entry.items.length)card.append(objects)
    if(entry.n){
      const block=txt('blockquote',entry.quote);card.append(block)
      const label=titleOf(entry.n)
      if(el('still').hidden){
        const ref=txt('span','原句出自'+label);ref.className='via';card.append(ref)
      }else{
        const link=txt('a','回读'+label+' ↗')
        link.href='../修仙无渡·阅读版.html#s'+entry.n
        link.target='_blank';link.rel='noopener';card.append(link)
      }
    }
    log.append(card)
  }
  log.scrollTop=0
}

// 数字签沿引线错开，只画在交互层。以屏幕距离计算，缩放时不变成大块遮挡。
function markSites(c,z){
  marks=[]
  if(!pins||!available()||!matchesBySite.size)return
  const sx=x=>sw/2+ox+(x-800)*z, sy=y=>sh/2+oy+(y-450)*z
  const pts=model.points.filter(p=>matchesBySite.has(p.name)&&sx(p.x)>=0&&sx(p.x)<=sw&&sy(p.y)>=0&&sy(p.y)<=sh)
  const compact=sw<610&&zoom<1.8
  const r=compact?8.5:sw<610?13:11
  const boxes=model.points.filter(p=>p.labelBox).map(({labelBox:[x,y,w,h]})=>[sx(x),sy(y),w*z,h*z])
  const near=(a,b,u,v,d)=>(a-u)**2+(b-v)**2<d*d
  pts.sort((a,b)=>Number(b===selected)-Number(a===selected)||matchesBySite.get(b.name).length-matchesBySite.get(a.name).length)
  for(const p of pts){
    const ax=sx(p.x),ay=sy(p.y),rows=matchesBySite.get(p.name)
    let best=Infinity,spot
    for(let step=0;step<6;step++){
      const radius=r*(1.52+step*1.08)
      for(let i=0;i<16;i++){
        const angle=(i*.125-.25)*Math.PI
        let x=ax+radius*Math.cos(angle),y=ay+radius*Math.sin(angle)
        if(x<r+2||x>sw-r-2||y<r+2||y>sh-r-2)continue
        let cost=step*2+i*.01
        if(marks.some(m=>near(x,y,m.x,m.y,r*2+2)))continue
        if(pts.some(pt=>pt!==p&&near(x,y,sx(pt.x),sy(pt.y),r+3)))cost+=10
        if(boxes.some(([u,v,w,h])=>x>u-r&&x<u+w+r&&y>v-r&&y<v+h+r))cost+=compact?3:7
        if(cost<best){best=cost;spot={x,y}}
      }
      if(best<=(step+1)*2)break
    }
    if(spot)marks.push({...spot,ax,ay,p,rows,r})
  }
  c.save();c.setTransform(ratio,0,0,ratio,0,0)
  for(const {x,y,ax,ay} of marks){
    c.beginPath();c.moveTo(ax,ay);c.lineTo(x,y)
    c.strokeStyle='#fff5d5ec';c.lineWidth=2.7;c.stroke()
    c.strokeStyle='#604522';c.lineWidth=1;c.stroke()
  }
  for(const {x,y,p,rows,r} of marks){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    c.fillStyle=p===selected?'#aa3928':inkFor(rows);c.fill()
    c.lineWidth=1.25;c.strokeStyle='#ffefbf';c.stroke()
    c.font='bold '+(compact?10:13)+'px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#fffbe6';c.fillText(rows.length,x,y+.6,2*r-3)
    if(reader()&&rows.some(important)){
      c.save();c.translate(x+r*.78,y-r*.74);c.rotate(.785)
      c.fillStyle='#e6ad42';c.fillRect(-3,-3,6,6);c.lineWidth=.9;c.strokeStyle='#714521';c.strokeRect(-3,-3,6,6);c.restore()
    }
  }
  c.restore()
}
function pinHit(x,y){
  let best=Infinity,point
  for(const m of marks){
    const d=Math.hypot(m.x-x,m.y-y)
    if(d<best&&d<=m.r+3){best=d;point=m.p}
  }
  return point
}
function listing(){
  const term=query()
  if(available()){
    indexSites()
    const unlocked=reader()&&readTo===lastSection&&mode==='all'&&!item
    const pts=model.points.filter(p=>matchesBySite.has(p.name)||(unlocked&&[p.name,p.kind,p.desc].some(t=>t.includes(term))))
      .sort((a,b)=>Number(b.name===term)-Number(a.name===term)||Number(matchesBySite.has(b.name))-Number(matchesBySite.has(a.name)))
    el('names').replaceChildren()
    el('count').textContent=pts.length?'按图签查阅 · '+pts.length+' 处':'本次没有匹配图签'
    for(const p of pts){
      const rows=matchesBySite.get(p.name)
      const b=btn(p.name,()=>{show(p,true);if(innerWidth>1100&&(term||zoom>1||p.hide))locate()},selected===p)
      if(!rows){b.title='底图原注';el('names').append(b);continue}
      b.style.setProperty('--pin',inkFor(rows));b.append(txt('i',rows.length))
      b.title=rows.at(-1).title;el('names').append(b)
    }
  }else list()
}

function highlights(){
  const base=el('examples')
  base.replaceChildren()
  if(!available())return
  const quick=reader()?[
    [1,'西水巷','三副棺'],[10,'芦洲','随船水街'],[34,'柳湾渡口','柳湾救人'],
    [43,'船厂东场','一口锅'],[84,'山脊路亭','路亭茶钵'],[93,'武馆','试工旧布']
  ]:RECORDS.secrets.filter(r=>r.map===state.id&&
    (state.id!==5||['旧柜','沉舟坞','双面校船尺','结晶泉','钉山矿'].includes(r.site)))
    .slice(0,5).map(r=>[null,r.site,r.site])
  for(const [n,site,label] of quick){
    if(n&&n>readTo)continue
    const row=(reader()?RECORDS.stories:RECORDS.secrets).find(r=>r.site===site&&
      (n?r.n===n&&(n!==93||r.items.includes('S61')):r.map===state.id))
    if(!row)continue
    const b=btn((n?n+' · ':'')+label,()=>{
      mode='all';item='';view='stories';pins=true;el('find').value=''
      prepareLog()
      const p=model.points.find(pt=>pt.name===site)
      wanted=row;show(p,true)
      if(zoom>1&&innerWidth>1100)locate()
    })
    b.dataset.site=site;base.append(b)
  }
}

function areas(){
  const bar=el('areas')
  bar.replaceChildren()
  if(!reader())return
  const zones=[['上游',270,165],['县城',1130,675],['鱼篓湾',880,188],['河梁',1400,180]]
  if(readTo>=84)zones.push(['两县',365,355])
  if(readTo>=107)zones.push(['州城',1230,312])
  if(readTo>=125)zones.push(['北路',1435,312])
  for(const [text,x,y] of zones){
    bar.append(btn(text,()=>{
      stage.classList.add('fine');resize()
      zoom=clamp(610/sw*2.45,2.4,6);ox=(800-x)*scale();oy=(450-y)*scale();paint()
      bar.scrollIntoView({block:'nearest'})
    }))
  }
  bar.append(btn('全图',()=>{stage.classList.remove('fine');resize();zto(1)}))
}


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
  const dates=years.filter(([y])=>state.author||y<=RECORDS.sections.at(-1).year||y===18||y===32)
  optionList('jumpdate',dates.map(([y,t])=>[reader()?y+' 年':y+' 年 · '+t,y]))
}
syncMenu()
const nav=el('tabs')
names.forEach((name,i)=>{
  let b=btn('',()=>navigate(i+1))
  if(i>=2&&i<=6)b.dataset.private='1'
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
  const people=RECORDS.events.filter(e=>e.who===who&&(author||e.layer!=='规划'&&(!local()||e.section<=readTo)))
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
  mode='all';item='';view=id===10?'path':'stories';pins=true;wanted=null
  atlasPreview=preview
  if(preview)readTo=lastSection
  state.author=MAPS[id][3]==='作者'
  let [y,m]=defaultDate[id]
  if(local()&&!preview){const anchor=RECORDS.sections[readTo-1];y=anchor.year;m=anchor.lastMonth}
  if(id===10&&preview){y=5;m=0;el('person').value='田有秧'}
  else if(id===10)el('person').value='陆槐'
  el('year').value=y;el('month').value=m;el('toYear').value=y;el('toMonth').value=0
  el('range').checked=false;el('chapter').value='';el('find').value=''
  if(location.hash!=='#'+id)location.hash=String(id)
  render(true)
}
window.addEventListener('hashchange',()=>{
  if(location.hash==='#notes'){el('notes').open=true;el('notes').scrollIntoView();return}
  if(Number(location.hash.slice(1))!==state.id)navigate(Number(location.hash.slice(1)))
})
function render(reset=false){
  syncMenu()
  state.section=+el('chapter').value

  state.year=dateValue('year');el('year').value=state.year
  state.month=+el('month').value;state.who=el('person').value
  if(reader()&&!RECORDS.events.some(e=>e.who===state.who&&e.section&&e.section<=readTo)){
    state.who='陆槐';el('person').value=state.who
  }
  state.range=el('range').checked&&state.id===10
  let {id,year,month,author}=state
  filterRecords()
  state.cutoff=reader()?readTo:lastSection
  state.restricted=reader()&&readTo<lastSection
  state.preview=!!atlasPreview
  source.width=3200;source.height=1800
  const c=source.getContext('2d')
  c.scale(2,2);model=compose(c,state,art)
  if(model.errors.length)console.warn(model.errors.join('、'))
  el('tracking').hidden=id!==10;el('until').hidden=!state.range
  el('title').textContent='图'+roman[id-1]+'　'+MAPS[id][0]
  el('stamp').textContent=reader()?'已读至第 '+readTo+' 节':author?'作者拟案':'凡土 · 含拟设'
  el('author').setAttribute('aria-pressed',String(author))
  el('author').textContent=author?'作者层 · 开':'作者层 · 关'
  el('author').hidden=id===8
  el('still').href=two(id)+'.png'
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===id)))
  el('legend').replaceChildren()
  for(const [text,color] of model.legend){
    let item=txt('span',text),chip=txt('i','')
    chip.style.background=color;item.prepend(chip);el('legend').append(item)
  }
  el('caption').textContent=model.subtitle
  if(reset){zoom=1;ox=oy=0;stage.classList.remove('fine')}
  const prior=reset?defaultPoint[id]:selected?.name
  selected=null
  prepareLog();highlights();areas()
  if(id===10)timeline()
  const here=readTo>1&&reset?selectedRows.find(r=>r.n===readTo):null
  const lead=id===10?model.points.find(p=>p.active):model.points.find(p=>p.name===(here?.site||prior))
  el('sidebar').scrollTop=0
  let first=lead||(id===10?null:model.points[0])
  if(available()&&view==='stories'&&!matchesBySite.has(first?.name)){
    first=model.points.find(p=>p.name===selectedRows.at(-1)?.site)
  }
  show(first,false,true)
  resize()
}
function timeline(){
  const {year,month,range,entries,annals,unknown,all}=state
  const div=el('entries')
  div.replaceChildren()
  el('months').replaceChildren()
  for(let i=1;i<=12;i++){
    const a=all.filter(e=>e.month===i)
    let b=btn(months[i-1]+'月',()=>{view='path';el('month').value=i;el('chapter').value='';el('range').checked=false;render()},i===month&&!range&&!state.section)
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
  if(!initial&&reader())view='stories'
  el('kind').textContent=p?.kind||'行踪月簿'
  el('place').textContent=p?.name||state.who
  let desc=p?.desc||'该时段没有确切落点，可选全年或其他人物。'
  if(state.id===10&&p){
    const rows=state.entries.filter(e=>pointFor(e)===p)
    desc=rows.length?rows.map(e=>e.ref+' · '+e.layer+'　'+e.status+'　'+e.place).join('\n'):desc
  }
  el('description').textContent=desc
  el('popup').textContent=p?p.name+'　'+p.desc:''
  el('hint').textContent=''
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
      if([3,4,5,6,7].includes(id)&&!state.author){navigate(id);return}
      go(id)
      if(keepDate){el('year').value=year;el('month').value=month;render()}
      const dest=model.points.find(v=>v.name===n)
      if(dest)show(dest)
    }))
    if(p.goYear!=null)el('links').append(btn('转至第 '+p.goYear+' 年',()=>{el('year').value=p.goYear;el('month').value=0;render()}))
  }
  if(state.id!==10)el('entries').replaceChildren()
  drawLog(p);listing()
  if(!initial)paint()
  if(scroll&&!document.fullscreenElement){
    el('sidebar').scrollTop=0
    if(innerWidth<=1100)el('sidebar').scrollIntoView({block:'start'})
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
  markSites(c,z)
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
  const pin=pinHit(cx,cy)
  if(pin)return pin
  const dist=p=>Math.hypot(p.x-x,p.y-y)
  return model.points.find(p=>contains(p.rect||p.labelBox,x,y))||
    model.points.filter(p=>dist(p)<Math.min(43,Math.max(12,18/s))).sort((a,b)=>dist(a)-dist(b))[0]
}
// 移到详情后，浏览器合成的点击可能落到原指尖下刚移来的另一个地名上。
stage.addEventListener('touchstart',e=>{if(e.target===canvas)e.preventDefault()},{passive:false})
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
el('home').onclick=()=>{stage.classList.remove('fine');resize();zto(1)}
el('focus').onclick=locate
el('full').hidden=!document.fullscreenEnabled
el('full').onclick=()=>stage.requestFullscreen()
el('exit').onclick=()=>document.exitFullscreen()
el('less').onclick=()=>zto(zoom/1.4)
el('more').onclick=()=>zto(zoom*1.4)
for(const field of ['year','toYear'])el(field).onkeydown=e=>{if(e.key==='Enter')el(field).blur()}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)resize()})
el('find').oninput=()=>{
  if(!available()){list();return}
  item='';pins=true;view='stories';prepareLog();choose()
}
el('find').onkeydown=e=>{if(e.key==='Enter')el('names').firstElementChild?.click()}
function focusSection(){
  const id=+el('chapter').value
  if(!id){render();return}
  if(reader())readTo=id
  mode='all';item='';view='path';atlasPreview=false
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
  if(state.id===10)view='path'
  if(key==='person'&&state.section&&RECORDS.events.some(e=>e.section===state.section&&e.who===el('person').value)){
    focusSection();return
  }
  el('chapter').value='';render()
}
el('jumpdate').onchange=()=>{
  if(el('jumpdate').value==='')return
  if(state.id===10)view='path'
  el('chapter').value='';el('year').value=el('jumpdate').value;el('jumpdate').value='';el('month').value=0;el('range').checked=false;render(true)
}
el('author').onclick=()=>{
  if([3,4,5,6,7].includes(state.id)){go(8);return}
  const toggle=()=>{
    state.author=!state.author;mode='all';item='';el('find').value=''
    if(state.id===10){view='path';el('chapter').value=''}
    render(true)
  }
  if(!state.author)lock(toggle);else toggle()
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
  word(author?'作 者 层　·　含 后 期 规 划':id===10?'正 文　·　读 至 第 '+readTo+' 节':'凡 土　·　含 制 图 拟 设',1637,82,16,RUBY,'right')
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
  if([3,4,5,6,7].includes(start)){go(1);navigate(start)}else go(start)
  new ResizeObserver(resize).observe(stage);window.ready=true
}
art.onerror=()=>{el('description').textContent='底图读取失败，请核对同目录内的 earth.js 或打开静态预览。'}
art.src=EARTH.art
