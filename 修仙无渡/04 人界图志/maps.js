/* 人界图志 · 经纬底版、专题叠印。所有地理坐标使用地貌.py 的同一图分。 */
const MAPS = [
 null,
 ['人界全境','洲陆与海盆','七洲四十八国，赤道周长约四万公里。国名、疆域和远方地形含制图拟设。','凡土'],
 ['列国行商图','治所与商路','开篇四十八国。治所与疆域按地形拟定，留白处含冰陆、险山和自治群岛。','凡土'],
 ['群兽归途','栖地与季徙','春走高岭，秋下河谷。箭头随季候换向，阴影标活动范围，不作领土。','作者'],
 ['山门与洞天','青岚北境','外图记山门与灵脉。路亭里一只旧钵，另有天地，内外两图不可通量。','作者'],
 ['遗府传灯','海沟两端','工房与沉舟坞分在两洲。地点、开启年代、人物和代价据旧稿拟绘，未列为现行行踪。','作者'],
 ['异海灾历','海陆与天隙','每三百年倒潮，每六百年叠逢跨界大潮。其余灾期为推演，裂口无归例。','作者'],
 ['古阵与潮门','雁归海东','旧阵落点无定，后世试阵另考。潮门候大潮，所标仅为遗址与海域。','作者'],
 ['洄水两岸','渚州洄水县','雍宁二十六年二月初七，陆家出殡。循西水巷出西门，过浅滩上西山。','凡土'],
 ['十七城水陆程图','栖梁国与丹岫国','十七城沿洄水东下。边地驻防与行军线为拟设旧史、推演，开篇没有战事。','凡土'],
 ['行路月簿','人物行踪','按节次收录所见地点。不同节次之间的空白不补路程，未详月份的事只记入年鉴。','行踪']
]
const INK='#173e3e', SEA='#155569', SAND='#855020', RUBY='#9b3425', FOREST='#31553d', PAPER='#f5ebce', CREAM='#fff8db', GOLD='#e9bd66'
const FONT='"Songti SC","STSong","Noto Serif CJK SC","SimSun","Microsoft YaHei",serif'
const months='正 二 三 四 五 六 七 八 九 十 冬 腊'.split(' ')
const fmt=(y,m)=> (y<0?'开篇前 '+(-y)+' 年':'第 '+y+' 年')+(m?' · '+months[m-1]+'月':' · 全年')
const capitals=EARTH.countries
const locationOf=name=>capitals.find(n=>n[0]===name)?.slice(1,3)
const powers = [
 [-18,'北关旧防','戍卒由上陵出发，取北驿、石梁关，轮守铜岭南麓。','拟设旧史'],
 [-6,'山口改市','丹岫、栖梁两边各收半程脚税，旧戍道改作互市驮道。','拟设旧史'],
 [0,'州县治河','渚州治民，船行管船。河口认港印，出了港要看岛盟的引航旗。','开篇背景'],
 [5,'乡里接渡','二月借小驳，十月议定渡帖，十一月大渡开张。渡权一年，县境未改。','正文'],
 [18,'上游转粮','假设北驿断粮，由渚州溯河至桐城，改驮北送。河城仅共管粮运。','作者推演'],
 [32,'河城共议','假设河城共立水牌，临潮仍自管税关。陆上郡县隶属留待正文。','作者推演']
]
function era(env) {
  const {year:y,month:m}=env
  if(y===4&&m===12)return [4,'旧渡停摆','廿七日，严家渡船上岸。鱼篓湾过不得河，滞客在桑园村过年。','正文']
  if(y===5&&m===1)return [5,'三村寻路','初二借船渡人，十五日沿双井坡查旧路，大渡船仍在岸上。','正文']
  if(y===5&&m>=2&&m<7)return [5,'小驳接渡','三村借小驳“带去”试渡。大渡船未复航，渡帖未定。','正文']
  if(y===5&&m>=7&&m<10)return [5,'小驳待还','苏家索回陪嫁小驳，新渡尚未开张。不能据此逐日推算通船。','正文']
  if(y===5&&m===10)return [5,'议定渡帖','廿四日，田家以三亩田作保。渡帖从下月初一起算。','正文']
  if(y===5&&m===11)return [5,'大渡开张','初一开渡，初三石工传话说邻县欲改水。河道尚未据此改绘。','正文']
  if(y===5&&m===12||y===6&&m&&m<11)return [5,'渡帖期内','渡帖到第六年十月末。具体行船须分月查证。','正文']
  if(y===6&&!m)return [5,'渡帖将满','按第五年所立渡帖，十月末到期。到期后的去留另查当事人行迹。','正文']
  if(y>5&&y<18)return [5,'渡帖期后','原渡帖到期，三亩田不再担保，县界未因此改变。','正文']
  return powers.filter(i=>i[0]<=y).at(-1)||[-99,'失考','这一年的路权无记载。','未详']
}
const realms=[
 ['青岚洲',893,245,'洄水越过十七座河城，在临潮港汇入雁归海。栖梁与丹岫隔山相邻。'],
 ['赤沙洲',490,205,'西北隔海。古海沟深入内陆，盐镜大漠的车辙有时只走到半截。'],
 ['南蒲洲',600,563,'南岸久隔。领航人记潮差编历，外来人须先学当地话。'],
 ['岁寒洲',180,188,'北坡常积雪，海湾冬封。铁锭由春融时的第一批筏子带走。'],
 ['黛屿洲',218,522,'东西两脊夹一片背风荒原。海桐的小船在林间水网收漆。'],
 ['鲸背洲',1407,243,'一道长岭从海道拔起，向南沉入礁群。望见三重雪峰才能进风庭。'],
 ['溟火洲',1241,578,'两列火山交错。北湾织火浣布，西岸船家用黑石磨成压舱砣。']]
const waters=[
 ['雁归海',1180,379,'从临潮港东航入海，候风到千帆群岛。错过一班船，有时要等半年。'],
 ['望乡洋',417,440,'西北季风落下时，南行船队才过无灯的深水。'],
 ['回星洋',913,507,'两洲间暗礁密布，南蒲船师按月影判别潮头。'],
 ['长夜海',1162,63,'极昼过后浮冰南下，老船主只肯结伴探路。'],
 ['渡鲸洋',1436,472,'鲸群随着冷流北上。风停时，海面先浮起一串白沫。'],
 ['暮云海',177,717,'南来的船靠一横排灰云辨认冰缘。'],
 ['流霜洋',904,707,'冰山漂移，旧海图每隔数年便要重钞。'],
 ['断棹海',310,302,'环礁散碎，急潮退时水面只够没过半根短棹。']]
const ports=[[1084,302],[1122,319],[1158,313],[1199,310],[1232,288]]
const channel=EARTH.hui
// 原折点固定，分段加密河弯。主河经过每一座河城，支流在岸边收束。
function riverCurve(path,amount=1){
  const a=[]
  for(let i=0;i<path.length;i++){
    const [x,y]=path[i],q=path[i+1]
    a.push([x,y])
    if(!q)continue
    const d=q[0]-x,h=q[1]-y,l=Math.hypot(d,h),n=Math.ceil(l/.85)
    for(let j=1;j<n;j++){
      const t=j/n,u=x+d*t,v=y+h*t
      const w=amount*Math.sin(Math.PI*t)*(.78*Math.sin(.85*u+.28*v)+.43*Math.cos(1.76*v-.35*u)+.23*Math.sin(u*2.3)+.14*Math.cos(v*3.5))
      a.push([u-h*w/l,v+d*w/l])
    }
  }
  return a
}
const stream=riverCurve(channel)
function course(nodes){
  const path=nodes.map(([x,y],i)=>{
    if(!i||i===nodes.length-1)return [x,y]
    return [x+.36*Math.sin(y*1.26+x*.26),y+.37*Math.cos(x*1.73+y*.46)]
  })
  return path
}
function road(points){
  // 平滑路径穿过全部驿站。
  const out=[]
  for(let i=0;i<points.length-1;i++){
    const p=points[i-1]||points[i],a=points[i],b=points[i+1],q=points[i+2]||b
    for(let j=0;j<14;j++){
      const t=j/14
      out.push(a.map((v,k)=>v+.5*t*(b[k]-p[k]+t*(2*p[k]-5*v+4*b[k]-q[k]+t*(3*(v-b[k])+q[k]-p[k])))))
    }
  }
  return [...out,points.at(-1)]
}
const spines=[[764,161],[807,163],[873,179],[915,155],[964,175],[990,198],[1014,187],[1044,215]]
const trunk=[[873,248],[917,257],[946,244],[973,278],[1007,269],[1048,273],[1084,302]]
const north=[[973,278],[957,259],[965,246],[960,232],[971,205]]
const seaRoad=[[1084,302],[1100,287],[1118,297],[1145,315],[1177,299],[1200,311],[1224,323]]
const fieldNames=[
 '上陵城，王都。州县管辖洄水两岸，南北镖路在河渡会合。','北部富矿。矿石出山要借栖梁的船，粮价随关口开闭而动。',
 '冰湖边用木牌记草场，开春第一匹驮马送的是去年欠下的药。','蓟原平旷，牧民送生皮入山，回程换盐。','雪线下产杉，巨筏须解开才能过峡。','瀚川卖骆驼，过沙前向井户押下半车货。','山国，靠替两边商旅换骡子起家。','出产松脂，东湾冬日仍可补船。','梯田间多石堰，沿驿路北运晚稻。','半岛船师熟看暗礁，潮前点三盏长灯。','竹排出峡有专门的拆筏人。','河源各村轮着守渠，米行按水面宽窄开价。',
 '熬盐须从山北运薪，春汛时一捆柴抵一袋盐。','北岸马帮给矿城送冬衣。','井图由向导背熟，从不肯借人抄。','出海的丝绸在这里换成不怕潮的细陶。','陶工按井口制瓮，无一口同宽。','芦苇席垫在盐船底，能多保半舱干货。','家家在盐层下凿淡水窖，远客拿木料换水。','商道向东折入沙海，铃铺替各家打出不同的声音。',
 '潮历传习地，行船先缴三年学费。','百家分守木筏，整条街随雨季搬迁。','采珠船只在小潮出海，遇长浪便掉头。','山村把潮高刻在石壁，代代接长一道刻痕。','夜短风强，晒鱼需连架钉进岩缝。',
 '针叶林中伐大木，留一截作来年雪标。','西岸拿晒干的海草喂马。','炉户就近烧炭，入冬前铁坯随筏南送。','鹿群沿河谷来去，冬市换皮也换干草。','不冻泉眼旁有一座终年冒烟的磨坊。',
 '朱砂调漆，漆器由西湾出海。','夏雨连月，运米的小船从楼下穿过。','海船等月升才过东口白礁。','淡水少，驼队从井市绕南坡。','海商收购硬木，船舱常夹带树种。',
 '三峰辨向，风停便闭港。','北牧南耕，马皮在秋市换麦种。','小岛守潮，出港前先缴一束粗绳。','漆船众多，船尾画本家云纹。','绿洲盛产碱，烧出来的玻璃杯比酒贵。','海沟旁捕乌鱼，雾日严禁单船。','山口结云，雨后商道须临时换脚夫。',
 '织造户沿山脚聚居，水车带动长坊。','贝壳磨印，货单一拆两半。','山上橡林给北岸船坞供应栓木。','海湾地热可煮盐，盐栈入冬才开。','堤塘层层蓄水，旱年按田付粮。','南坡以毛毡换粮，秋天送马过岭。']
const center=(x,y,w,h)=>[x-w/2,y-h/2,w,h]
function drawing(c) {
  c.lineJoin=c.lineCap='round'
  const fill=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  function line(pts,col,w=1,dash=[],smooth=true,closed=false,fc='') {
    c.beginPath();c.moveTo(...pts[0])
    for(let i=1;i<pts.length;i++){
      let [x,y]=pts[i],n=pts[i+1]
      if(n&&smooth)c.quadraticCurveTo(x,y,(n[0]+x)/2,(n[1]+y)/2)
      else c.lineTo(x,y)
    }
    if(closed)c.closePath()
    if(fc){c.fillStyle=fc;c.fill()}
    if(w){c.lineWidth=w;c.strokeStyle=col;c.setLineDash(dash);c.stroke();c.setLineDash([])}
  }
  function circle(x,y,r,fc,sc,w=1.5){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    if(fc){c.fillStyle=fc;c.fill()}
    if(sc){c.strokeStyle=sc;c.lineWidth=w;c.stroke()}
  }
  function word(t,x,y,sz,col=INK,align='center',halo='',weight=700,limit=1800){
    c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+sz+'px '+FONT
    if(halo){c.lineWidth=sz*.17;c.strokeStyle=halo;c.strokeText(t,x,y,limit)}
    c.fillText(t,x,y,limit)
  }
  function arrow(pts,color,size){
    let [x,y]=pts.at(-1),[a,b]=pts.at(-2)
    c.save();c.translate(x,y);c.rotate(Math.atan2(y-b,x-a))
    line([[2,0],[-size,size*.45],[-size*.72,0],[-size,-size*.45]],color,1,[],false,true,color);c.restore()
  }
  return {fill,line,circle,word,arrow}
}

function compose(c,env,art) {
  const {id,year,month}=env, {fill,line,circle,word,arrow}=drawing(c)
  let points=[],labels=[],errors=[],block=[],todo=[],legend=[],subtitle=MAPS[id][2],view,features=[]
  const out=()=>({points,labels,errors,legend,subtitle,features})
  const overlap=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1]
  const screen=([x,y])=>[view.l+(x-view.x)*view.z,view.t+(y-view.y)*view.z]
  function inView(x,y,margin=0){return x>view.l+margin&&y>view.t+margin&&x<view.l+view.w-margin&&y<view.t+view.h-margin}
  function feature(name,x,y,kind,desc,opt={}){
    const [a,b]=screen([x,y])
    if(!inView(a,b,4))return
    const obj={name,kind,desc,x:a,y:b,color:opt.color||INK,world:[x,y],...opt}
    points.push(obj)
    if(opt.hide)return obj
    if(!opt.area)block.push(center(a,b,16,16))
    todo.push(obj)
    return obj
  }
  function mark(x,y,color,type){
    c.save();c.translate(x,y)
    circle(0,0,9,'#fffae7df',color,1.4)
    if(type==='square'){fill(-5,-5,10,10,color);fill(-2,-2,4,4,CREAM)}
    else if(type==='diamond')line([[0,-7],[6,0],[0,7],[-6,0]],color,1,[],false,true,color)
    else if(type==='peak')line([[-7,4],[-3,-3],[0,1],[3,-5],[7,4]],color,2,[],false,true,color)
    else if(type==='boat'){line([[-6,1],[0,2],[7,0],[3,5],[-3,5]],color,1,[],false,true,color);line([[-1,1],[-1,-7],[4,-1]],color,1,[],false,true,color)}
    else if(type==='seal'){circle(0,0,5,null,color,2);circle(0,0,1.8,color)}
    else circle(0,0,4.8,color)
    c.restore()
  }
  // 兽迹用剪影辨种。避开图签，和迁徙方向分绘。
  function silhouette(x,y,shape,color,scale=1){
    const [a,b]=screen([x,y])
    c.save();c.translate(a,b);c.scale(scale,scale)
    const p=new Path2D(shape)
    c.strokeStyle='#f4ebcd';c.lineWidth=2.8;c.stroke(p)
    c.fillStyle=color;c.fill(p)
    c.restore()
    block.push(center(a,b,88*scale,55*scale))
  }
  function letter(){
    for(const obj of todo){
      const {x,y,name,area,size=21,color,symbol,sea,dx=0,dy=0}=obj
      let title=obj.label||name
      c.font='700 '+size+'px '+FONT
      let w=c.measureText(title).width+11,h=size+9,side=w/2+10,up=h/2+10
      let options=area?[[0,0]]:[[side,0],[-side,0],[0,-up],[0,up],[side*.76,up],[-side*.76,-up],[side*.76,-up],[-side*.76,up]]
      if(dx||dy)options.unshift([dx,dy])
      for(let j=1;j<=6;j++)for(let i=0;i<14;i++)options.push([Math.cos(i*Math.PI/7)*(side+j*11),Math.sin(i*Math.PI/7)*(up+j*12)])
      const free=options.find(([u,v])=>inView(x+u-w/2,y+v-h/2,6)&&inView(x+u+w/2,y+v+h/2,6)&&!block.some(r=>overlap(center(x+u,y+v,w,h),r)))
      if(!free){errors.push('未能排字 '+name);continue}
      const [u,v]=free,r=center(x+u,y+v,w,h)
      block.push(r);labels.push({...obj,rect:r})
      if((!area||obj.leader)&&(Math.abs(u)>side+4||Math.abs(v)>up+4)){
        const leader=[[x,y],[x+u-Math.sign(u)*Math.min(w*.46,Math.abs(u)),y+v-Math.sign(v)*Math.min(h*.42,Math.abs(v))]]
        line(leader,CREAM,3);line(leader,color,1.4)
      }
      Object.assign(obj,{rect:r})
    }
    for(const p of todo)if(!p.area)mark(p.x,p.y,p.color,p.symbol)
    for(const p of todo)if(p.rect){
      const [x,y,w,h]=p.rect
      word(p.label||p.name,x+w/2,y+h/2,p.size||21,p.sea?CREAM:p.color,'center',p.sea?'#164456cf':'#fff5d8e8')
    }
    todo=[]
  }
  function drawRoute(path,col,w,dash=[],tip=false,halo=true,smooth=true){
    const pts=path.map(screen)
    if(halo)line(pts,'#fff2c698',w+2.5,[],smooth)
    line(pts,col,w,dash,smooth)
    if(tip)arrow(pts,col,Math.max(12,w*3.3))
  }
  function wash(path,col,opacity=.24){
    c.save();c.globalAlpha=opacity
    line(path.map(screen),col,3,[],true,true,col)
    c.restore();line(path.map(screen),col,2,[7,5],true,true)
  }
  function panel(x,y,z,w=1600,h=900,l=0,t=0,opacity=1){
    view={l,t,w,h,x,y,z}
    c.save();c.beginPath();c.rect(l,t,w,h);c.clip()
    fill(l,t,w,h,PAPER)
    c.globalAlpha=opacity
    c.drawImage(art,l-x*z,t-y*z,1600*z,800*z);c.globalAlpha=1
    // 地理经纬辅助线。世界图每 30 度，分图每 10 度。
    let step=(z<=1.5?30:10)*1600/360
    for(let u=800-Math.floor(800/step)*step;u<1600;u+=step)line([screen([u,0]),screen([u,800])],'#eaf0d84a',1,[3,5])
    for(let v=400-Math.floor(400/step)*step;v<800;v+=step)line([screen([0,v]),screen([1600,v])],'#fff6d53f',1,[3,5])
    for(const river of EARTH.rivers){
      const path=[]
      for(let i=0;i<river.length;i+=2)path.push([river[i],river[i+1]])
      const w=(.37+Math.min(.8,path.length/85))*Math.sqrt(z)
      drawRoute(course(path),'#285d70b8',w,[],false,false)
    }
    drawRoute(stream,'#155469',z<2?2.8:4.6,[],false,true,false)
    drawRoute(stream,'#a6e4da',z<2?1:1.8,[],false,false,false)
  }
  function end(){letter();c.restore()}
  function border(full=false){
    const colors=['#edb440','#a55743','#77588a','#67a2a5','#608434','#f39563','#508989','#c57691','#9c7756','#ad9b36','#1d897c','#7764ac']
    EARTH.polys.forEach((loops,k)=>{
      const [,a]=capitals[k]
      if(view.z>1&&Math.abs(a-view.x-view.w/view.z/2)>view.w/view.z/2+155)return
      c.beginPath()
      for(const loop of loops){
        for(let i=0;i<loop.length;i+=2){
          let j=(i+2)%loop.length
          const soften=(m)=>((loop[m]+loop[(m+2)%loop.length])*2+loop[(m+loop.length-2)%loop.length]+loop[(m+4)%loop.length])/6
          const [x,y]=screen([soften(i),soften(i+1)])
          if(!i)c.moveTo(x,y);else c.lineTo(x,y)
        }
        c.closePath()
      }
      c.globalAlpha=full?.56:.18;c.fillStyle=colors[k%colors.length];c.fill('evenodd')
      c.globalAlpha=.84;c.strokeStyle=full?'#5c3826':'#713930';c.lineWidth=full?1.5:1.9;c.setLineDash(full?[]:[6,5]);c.stroke();c.setLineDash([]);c.globalAlpha=1
    })
  }
  function rose(a,b){
    block.push(center(a,b-9,92,115))
    c.save();c.translate(a,b)
    circle(0,0,35,'#faefd4e8',INK);circle(0,0,30,'',SAND,1)
    for(let i=0;i<8;i++){
      let r=i%2?21:36
      line([[0,-r],[-5,0],[0,0]],INK,.8,[],false,true,i===0?RUBY:INK)
      line([[0,-r],[5,0],[0,0]],INK,.8,[],false,true,i===0?'#d77e46':CREAM)
      c.rotate(Math.PI/4)
    }
    circle(0,0,5,GOLD,INK);word('北',0,-49,19,INK,'center',CREAM);c.restore()
  }
  function rule(a,b,km){
    const lat=90-(view.y+view.h/2/view.z)*.225
    let w=km/25*view.z/Math.cos(Math.PI*lat/180)
    block.push([a-12,b-24,w+186,48])
    fill(a-10,b-20,w+176,40,'#fff2d2e6')
    for(let i=0;i<4;i++)fill(a+i*w/4,b-4,w/4,8,i%2?SAND:INK)
    for(let i=0;i<=4;i++)line([[a+i*w/4,b-7],[a+i*w/4,b+7]],INK,1)
    word(km+' 公里 · '+(view.z===1?'赤道':'中纬'),a+w+10,b,17,INK,'left')
  }
  function globe(alpha=1){
    panel(0,0,1,1600,800,0,50,alpha)
    rose(1550,738);rule(24,810,4000)
    for(let i=1;i<6;i++){
      let lat=90-30*i, y=450-lat*800/180
      word((lat===0?'赤道':Math.abs(lat)+'°'+(lat>0?'北':'南')),9,y,15,CREAM,'left',SEA)
      block.push([0,y-12,50,24])
    }
  }
  function worldEnds(top,bottom){
    fill(0,0,1600,50,INK);fill(0,850,1600,50,INK)
    word(top,28,26,21,CREAM,'left')
    word(bottom,28,876,20,CREAM,'left')
    word('等 距 圆 柱 投 影',1570,26,18,GOLD,'right')
    word('一 图 分 约 二 十 五 公 里   ·   赤 道',1570,876,16,GOLD,'right')
  }
  function heading(x,y,t,w=258){
    fill(x,y,w,44,'#113637ee');block.push([x-3,y-3,w+6,50]);word(t,x+16,y+22,21,CREAM,'left')
  }
  function atRealm([n,a,b,d],opt={}){
    let k=capitals.filter(c=>c[3]===n).length
    feature(n,a,b,'洲陆 · '+k+' 国',d,{size:32,area:true,...opt})
  }
  function water([n,a,b,d],size=25){
    feature(n,a,b,'海域',d,{sea:true,area:true,size})
  }
  function realmIndex(){
    capitals.forEach(([n,x,y,g],i)=>feature(n,x,y,g+' · '+(i<2?'旧图国名':'拟设国名'),fieldNames[i],{size:19,color:i<2?RUBY:INK,symbol:'square',label:n.slice(0,-1),hide:id===1}))
  }
  if(id===1){
    globe()
    realms.forEach(p=>atRealm(p))
    waters.forEach(p=>water(p))
    for(const [n,x,y] of [['盐镜大漠',522,224],['旱海',771,239],['赤砾原',238,542],['金风沙海',1254,593],['砚沙',1447,236],['北白山',952,176],['玉弓岭',423,155],['日沉山',573,527],['长鲸岭',1368,183],['双火山',1322,535]]){
      let m=/山|岭/.test(n)
      feature(n,x,y,m?'分水岭':'干旱盆地',n==='盐镜大漠'?'赤沙洲腹地。盐壳下留有旧海沟，车马在入夜前赶往淡水井。':m?'迎风一侧多雨雪，溪流自山脊分向两坡。':'山地挡住海风，商旅随水井和季节迁移。',{area:true,size:18,color:m?INK:SAND})
    }
    feature('栖梁国',973,278,'青岚洲 · 洄水沿岸','上陵为王都。渚州洄水县在西段，洄水一路向东。',{color:RUBY,symbol:'square'})
    feature('洄水',945,299,'栖梁国 · 渚州','上游柳湾村开闸，洄水县西门便要收摊换渡。沿岸船货下行至海。',{color:SEA})
    feature('临潮港',1084,302,'洄水入海口','过了港口，看方向靠星，看时辰要问梨木桩上水淹到了第几格。',{symbol:'boat'})
    feature('千帆群岛',1175,285,'雁归海 · 岛盟','岛与岛各有船旗，港口各有旧例。过峡要人认得自家船。',{symbol:'boat',dy:-38})
    realmIndex()
    end();worldEnds('七 洲 海 陆　｜　青岚十二国　赤沙八国　南蒲五国　岁寒五国　黛屿五国　鲸背七国　溟火六国','开篇在青岚洲的洄水。西北隔海有赤沙，沿东岸出临潮港，越雁归海便是千帆群岛。')
    legend=[['海盆','#2c6179'],['浅海','#74aba7'],['河网',SEA],['平原','#aec083'],['沙漠','#dfad63'],['雪岭','#b8aea0'],['开篇国度',RUBY]]
  }
  if(id===2){
    globe(.86);border(true)
    const trade=[['雪满','蓟原','苍郁','瀚川','乌垒','竹南','云津','湄阳','栖梁','丹岫','雪满'],['平昭','丹岫','石罗','瀚川'],['栖梁','石罗','蓟原'],['兰台','赤泉','平虏','朔庭','苇泽'],['兰台','陶丘','驼铃','井方','苇泽'],['百筏','蒲阴','蒲丘','采珠'],['长昼','蒲丘'],['松梁','白松','铁原','鹿川','冻泉'],['朱砂','海桐','金椰','荣浦'],['海桐','望月'],['射潮','风庭','远岫','逐日','岚泽','射潮'],['临渊','岚泽','织云'],['南圭','火浣','栎山','玄谷','金陂','飞烟','栎山']]
    for(const arr of trade)drawRoute(arr.map(v=>locationOf(v+'国')),SAND,1.7,[4,3],false,true,false)
    let nav=[[[255,237],[320,235],[370,206]],[[606,236],[637,287],[709,285]],[[783,390],[752,449],[711,497]],[[340,494],[391,462],[478,512]],[[975,423],[1028,510],[1080,553]],[[1368,540],[1423,486],[1435,391]],[[266,268],[325,359],[303,420]],seaRoad,[[1200,311],[1254,339],[1324,315]]]
    for(const path of nav)drawRoute(month>=7?[...path].reverse():path,'#ffdf87',2.6,[8,5],true,false)
    if(year>=18)drawRoute(stream.filter(p=>p[0]>=876&&p[0]<1084),RUBY,4,[],true)
    drawRoute(road(north),year< -6?RUBY:INK,3,[4,3],true)
    realmIndex()
    for(const [i,dx,dy] of [[0,-5,210],[1,0,-135],[2,0,167],[3,-45,151],[4,-100,-149],[5,-42,-158],[6,-120,143]]){
      const p=realms[i];atRealm(p,{area:true,size:20,sea:true,dx,dy,label:p[0]+' · '+capitals.filter(row=>row[3]===p[0]).length+'国'})
    }
    feature('千帆岛盟',1175,285,'自治群岛 · 不计入列国','港主管埠，岛盟掌引航，不将各座停泊地合算成王国。',{symbol:'boat'})
    end();worldEnds('列 国 四 十 八　｜　方印为治所，图内省去「国」字　　·　　岛盟、散部与未定之地另计','栖梁纪事　｜　'+era(env).slice(1).join('　·　'))
    legend=[['治所',INK],['疆界','#603825'],['驿商道',SAND],['季风航路','#d6a434'],['栖梁与丹岫',RUBY]]
  }
  if(id===3){
    panel(668,109,2.73);rose(1530,88);rule(26,860,1000)
    const back=month>=8||month===1
    const beasts=[
      ['风翼群',843,181,'#672e58','高岭 · 乘风','翎尖察风压。湿雾会压低翅尖，雾季改沿东侧低口绕行。',[[752,149],[832,144],[899,173],[971,150],[1026,188],[943,215],[870,194],[810,203],[752,149]],[[1044,236],[987,181],[934,172],[882,186],[812,168],[773,152]]],
      ['白额与幼兽',981,208,RUBY,'山兽 · 旧稿拟设','第七年，白额为幼兽找回乡的窄路。即使能驮人，一次也过不了整群。',[[924,195],[999,184],[1035,208],[1004,241],[971,244],[931,213],[924,195]],[[1039,277],[1010,251],[988,229],[964,221],[947,203],[925,172]]],
      ['松背熊',801,341,'#714326','溪谷 · 冬眠','掌底能察空坝。冰未封实时，幼熊须绕开卸力的沙洲。',[[714,287],[775,264],[829,301],[860,376],[778,382],[762,342],[714,287]],[[755,329],[791,351],[832,333],[846,297],[862,258]]],
      ['竹岭虎',940,384,'#883a17','林缘 · 伏行','能辨灌木里细小的震动。宽河截去大半追踪线，幼虎沿林带转入上游。',[[852,357],[896,321],[964,328],[997,357],[952,425],[911,354],[852,357]],[[970,396],[959,361],[935,353],[894,351],[874,332]]],
      ['探潮獭',1042,295,'#00587a','回水 · 浅滩','由旧木读暗流。改水道以后，窄渠容不得它转身。',[[890,266],[946,288],[1031,276],[1090,301],[1056,320],[979,311],[937,315],[890,266]],stream.filter(p=>p[0]>=888&&p[0]<=1084).reverse()],
      ['负灯鲸',1180,366,'#f0c262','近海 · 育幼','群鲸在南湾换气。幼鲸困在浅礁时，船户从背鳍之间撤网。',[[1057,405],[1144,346],[1190,316],[1240,309],[1239,396],[1155,416],[1057,405]],[[1067,420],[1157,378],[1210,347],[1228,281],[1191,211]]]]
    for(const [n,x,y,col,k,d,poly,route] of beasts){
      wash(poly,col,.19)
      drawRoute(back?[...route].reverse():route,col,4,[13,7],true,true,n!=='探潮獭')
      feature(n,x,y,k,d,{color:col===GOLD||n==='负灯鲸'?SAND:col,size:25,symbol:'diamond'})
    }
    silhouette(794,156,'M-2 0 Q-13 -14 -47 -12 Q-27 -7 -21 -2 L-30 -4 L-16 2 L-24 1 L-11 7 L-5 7 L-10 16 L0 12 L9 16 L5 7 Q12 6 23 1 L15 2 L30 -4 L21 -2 Q30 -9 46 -13 Q15 -15 3 0 L2 -6 L7 -8 Q-4 -12 -2 0Z','#5b284a',.86)
    silhouette(1195,384,'M-48 -5 Q-44 -12 -29 -11 Q-8 -13 11 -4 Q21 1 30 -4 L35 -14 L45 -17 L43 -7 L48 -2 L34 -1 Q22 13 -9 11 Q-3 18 6 19 Q-10 23 -22 12 Q-49 10 -48 -5Z','#804321',1.04)
    silhouette(788,317,'M-35 3 L-31 -5 L-29 -11 L-24 -11 Q-21 -20 -16 -13 Q-4 -20 4 -13 Q21 -14 25 -7 L30 -8 L31 -4 L26 0 L27 8 L33 17 L22 17 L12 6 L11 13 L5 15 L4 4 L-8 5 L-15 18 L-26 17 L-20 11 L-21 0 L-30 6Z','#633927')
    silhouette(944,364,'M-29 -6 L-25 -14 L-21 -9 Q-4 -5 8 -9 L23 -6 Q36 -12 35 -19 Q46 -15 36 -6 L26 -3 L20 6 L27 15 L19 15 L10 7 L9 15 L1 15 L3 5 L-9 2 L-24 16 L-34 16 L-29 12 L-22 2 L-31 3 L-37 -3Z','#803b1b',.82)
    silhouette(1011,206,'M-30 -5 L-39 -10 L-34 -9 L-37 -20 L-28 -10 L-25 -16 L-21 -9 L-17 -18 L-15 -7 Q0 -15 15 -8 L24 -5 L34 -11 L30 1 L23 1 L20 16 L13 18 L13 5 L7 2 L-7 5 L-16 17 L-23 17 L-19 5 L-24 -2 L-36 3 L-39 -3Z',RUBY,.82)
    drawRoute([[803,304],[859,291],[906,261],[970,243],[1021,252],[1072,277],[1094,330]],INK,2.5,[3,7])
    feature('北山围栏',970,243,'人兽交界 · 拟设','矿户围起料场，挤掉一段缓坡。幼兽绕行时会踏进另一村的田里。',{symbol:'square'})
    feature('钉山矿',1005,222,'丹岫国 · 旧道受阻','镇山阵护住矿镇，也截住幼兽每年归山的路。',{symbol:'peak'})
    feature('洄水',945,299,'河谷 · 人居','村舍和渡口沿水而生。枯季浅滩露出，人兽会在此争路。',{color:SEA})
    feature('雁归海',1143,205,'近洋','夏季多海雾，风翼贴水的日子比春季少。',{area:true,sea:true,size:36})
    feature('千帆群岛',1185,314,'礁群 · 避风','木桩拦网与旧鲸道相交，岛民会在幼鲸换气的地方留一段空。',{symbol:'boat'})
    heading(22,20,(back?'秋 冬　归入低地':'春 夏　沿岭北迁')+' · 拟绘',258)
    end()
    legend=[['风翼','#672e58'],['山兽',RUBY],['熊','#714326'],['虎','#883a17'],['水栖',SEA],['鲸群','#ddac43'],['人兽交界',INK]]
  }
  if(id===4){
    panel(839,126,3.82,960);rose(896,88);rule(625,856,750)
    heading(20,20,'山 门　｜　表里两重',232)
    let qi=[[840,269],[873,220],[879,180],...spines.slice(3),[1060,244],[1080,298]]
    const branch=[[906,163],[922,196],[966,224],[978,267],[948,301],[919,338],[883,346]]
    for(const path of [qi,branch,[[944,212],[899,242],[873,316],[838,348]],[[986,198],[1029,230],[1022,281],[992,321]]]){
      drawRoute(road(path),'#194443ad',13,[],false,false);drawRoute(road(path),'#ffdf87',3.7,[12,5],true,false)
    }
    drawRoute(road(north),SAND,2,[3,5])
    for(const [n,x,y,k,d,icon] of [
      ['栖霞门',965,182,'丹岫 · 山门','元婴老祖坐镇。长老分守矿区，炼气弟子轮班送讯。','peak'],
      ['钉山矿',1005,222,'镇山阵','矿城要保住山基，旧山道却被截断。春分积压的灵气只得另觅出路。','seal'],
      ['山中工房',947,203,'青岚 · 旧居','春分山裂，暗渠之外还有六日的旧账。见第五图。','diamond'],
      ['照泉观',966,270,'上陵城外','栖霞门只派一人驻守。顾岑出山借骡，仍需向驿丞补递送文书。','peak'],
      ['上陵城',973,278,'王都','州县归廷，修士只问越界与异术。','square'],
      ['路亭旧钵',927,274,'驿道 · 洞天拟设','路人借它喝茶。碗沿一寸阴影投下去，里面的人要赶上半日路。内国不计入凡土四十八国。','diamond'],
      ['寒药谷',900,244,'药园 · 拟设','以冰窖留种。求药须守满一个解冻季，错过山口开市的日子。','peak'],
      ['玉蚕坞',875,318,'育虫 · 拟设','虫房借出卵匣，只收褪壳时辰和三冬饲养簿。','peak'],
      ['石匠院',1016,284,'船阵 · 拟设','院里修船阵的学徒先得会认湿木、干木的刻度。','peak'],
      ['雾井别府',992,321,'井中洞天 · 拟设','井中水落，方见沿壁石梯。井外一刻与井内一刻等长，井底步程另计。','diamond'],
      ['临潮港',1084,302,'薄灵地 · 出海','空石由此转船，天气误一日，城中便要另找储处。','boat']]){
      feature(n,x,y,k,d,{color:icon==='diamond'?RUBY:INK,symbol:icon,size:23})
    }
    feature('丹岫国',924,148,'北山','山门与矿镇相依。',{area:true,size:32})
    feature('栖梁国',946,321,'薄灵河谷','一山的灵潮由船队分运，不是人人均能修行。',{area:true,size:32})
    end();legend=[['山门',INK],['灵脉','#c18b33'],['洞天与遗址',RUBY],['驿道',SAND],['河流',SEA]]
  }
  if(id===5){
    panel(383,144,3.15,960,445)
    heading(18,17,'赤沙洲　｜　第三百年倒潮',311);rule(18,412,700);rose(900,84)
    drawRoute([[480,191],[508,206],[536,209],[556,229],[573,246],[609,266],[664,302]],SEA,6,[11,5])
    for(const [n,x,y,d] of [
      ['盐镜大漠',506,199,'盐皮下藏着先民的泊地。风磨淡了铜尺，干湿木样还能用。'],
      ['沉舟坞',552,229,'第300年倒潮，旧坞露出。沈阿棠先救漏水蓄池，封住了还能生晶的泉眼。'],
      ['井道',532,246,'阿棠、安朔和方葵由此入场，堵门的人拿着旧地契。'],
      ['封柜滩',587,242,'拟设海岸卸货点。简舟徒孙把旧柜运到海那一头，路上拆过三回车船。'],
      ['荒墓',500,251,'安朔认出墓地被写成荒地。一口井若向西挪，旧坟便保不住。']]){
      feature(n,x,y,'赤沙遗存 · 旧稿拟设',d,{size:22,symbol:'diamond',color:RUBY})
    }
    end()
    fill(0,445,960,10,INK)
    panel(827,158,3.8,960,445,0,455)
    heading(18,474,'青岚洲　｜　第七年春分',284);rule(18,862,600);rose(900,534)
    drawRoute([[851,188],[891,219],[937,210],[947,203],[974,222],[1009,222]],SEA,5,[12,5])
    for(const [n,x,y,k,d] of [
      ['山中工房',947,203,'旧稿拟设 · 第7年','暗渠崩开才露出入口。陆槐留绳长，小满补水槽，借据须留到第四十二年。'],
      ['济川衣冠冢',929,188,'衣冠 · 传承','石棺里没有遗蜕。缝过三百多回的工衣，针脚里是历任换班人的名字。'],
      ['封门石窟',975,222,'拟设 · 封存期','只凭家属写下的真名比对名册，起初约封十年。早开一天，在世的人都可能受累。'],
      ['山脚粮棚',956,240,'拟设 · 守候','程渡用最后的粮留住船工。散伙容易，再要凑出这许多熟手，得花几年。'],
      ['九曲药窖',890,218,'拟设 · 失之交臂','罗逢春救石九时错过采期，后来石家替医馆维护药窖。'],
      ['钉山矿',1005,222,'丹岫 · 矿村','守矿的人怕门开后山脚先裂。入口在此洲，去海那端还得等船。']]){
      feature(n,x,y,k,d,{size:22,symbol:n==='钉山矿'?'peak':'diamond',color:n==='钉山矿'?INK:RUBY})
    }
    end();legend=[['遗址与线索',RUBY],['古海沟遗迹',SEA],['矿山',INK],['海陆分幅','#b09155']]
  }
  if(id===6){
    globe(.82)
    const hazards=[
      ['盐镜倒潮',540,221,300,0,110,56,'#8f2f1f','盐壳退水，露出沉舟坞。井道积沙，蓄池一旦渗漏，全城先断淡水。','潮历'],
      ['雁归大潮',1214,301,600,0,121,74,'#8f2f1f','千帆群岛停航，潮门才有重开之机。候潮不等于获准跨界。','潮历'],
      ['走山',953,199,1,0,111,40,'#6e451c','每逢春分群山走一夜。矿脉被钉住以后，旧道积压的灵潮须另寻去处。','春分'],
      ['白昼焚潮',1285,558,420,96,122,78,'#8b4216','热泉喷入内海，盐场冒白雾。两列火山之间的井最先尝出苦味。','拟设'],
      ['飞盐风',235,535,360,132,72,91,'#8b4216','旱盆盐尘翻过南岭，雨水冲咸田畦。南港来年要多留一季种粮。','拟设'],
      ['夜潮倒雪',184,198,480,215,95,68,'#49336e','暖潮钻入冰下，海口浮冰逆流压上河滩。驮路被迫北移。','拟设'],
      ['乌灯海雾',930,530,330,47,124,75,'#422c59','两处洋流交界，冷雾吞灯，船户结缆停航。漂船常在南岸搁浅。','拟设'],
      ['长鲸翻涌',1418,251,540,352,79,102,'#49336e','鲸背洲东岸连遇涌浪。险礁露出前，近岸渔港先见井水漫过灶台。','拟设']]
    for(const [n,x,y,cycle,start,u,v,col,d,k] of hazards){
      const active=year>=start&&(year-start)%cycle===0&&(year>0||cycle===1)
      const next=year<start?start:start+(Math.floor((year-start)/cycle)+1)*cycle
      const band=Array.from({length:39},(_,i)=>{
        let a=i*Math.PI/19,r=.92+.16*Math.sin(a*3)+.08*Math.cos(a*7)
        return [x+Math.cos(a)*u*r,y+Math.sin(a)*v*r]
      })
      wash(band,col,active?.48:.23)
      if(active)circle(...screen([x,y]),17,CREAM,RUBY,3)
      feature(n,x,y,k+' · '+(cycle===1?'每年春分':cycle+' 年一遇'),d+' '+(active?'本年逢期。':'')+(cycle===1?'历法未换算到固定月份。':'下一次在第 '+next+' 年，月份未详。'),{label:n+(cycle===1?' · 春分':' · '+(active?'本年':next+'年')),symbol:'seal',color:col,dy:-30,size:21})
    }
    function crack(n,x,y,path){
      drawRoute(path,'#381a39',8,[],false,true,false)
      drawRoute(path,'#ffe0ac',2,[],false,false,false)
      feature(n,x,y,'天穹裂口 · 年代失考','边缘有时映出天外冷光。吞去的凡人和修士从未见归，无法推知另一端。位置为拟设。',{color:'#4d1a45',symbol:'diamond'})
    }
    crack('西天裂口',377,378,[[349,354],[370,365],[363,368],[391,382],[380,386],[401,412]])
    crack('南天裂口',766,648,[[738,606],[771,635],[751,635],[784,659],[775,661],[795,680]])
    for(const p of [realms[1],realms[2],realms[0],realms[5]])atRealm(p,{size:24})
    water(waters[0]);water(waters[2])
    feature('沉舟坞',552,229,'盐镜南缘 · 旧稿拟设','第三百年倒潮时，藏在盐层下的旧坞重见天日。',{color:INK})
    end()
    worldEnds('灾 区 簿　｜　标注下一次逢期年份，描环处为当年逢期。年零作历元，倒潮自第三百年起记。','潮历　｜　300 年倒潮　　600 年叠大潮　　900 年倒潮　　1200 年叠大潮　　1500 年倒潮　　1800 年叠大潮')
    subtitle='盐镜退水露坞，雁归群岛停航。西南盐风伤田，东南热泉坏井，北海浮冰截路。裂口吞人，凡人和修士从未见归。'
    legend=[['倒潮与大潮',RUBY],['走山与热灾',SAND],['寒灾与雾潮','#49336e'],['天隙','#381a39']]
  }
  if(id===7){
    panel(880,85,2.34,960);rose(892,90);rule(24,852,1500)
    heading(18,18,'无 定 之 阵　｜　只记遗址',300)
    for(const [n,x,y,k,d,type] of [
      ['冻湖残台',969,137,'古阵遗址 · 拟设','冰湖退去才露出三块阵石，阵面残缺。旧碑提到海风，未录去处。','seal'],
      ['山中旧台',947,203,'古阵遗址 · 拟设','旧台与暗渠相邻。按古法须持乾坤大挪移令，落点无法指定。','seal'],
      ['千帆残阵',1175,285,'古阵遗址 · 拟设','岛民封阵碑留了两套旧说。去过何地、是否抵达，均无从核实。','seal'],
      ['海崖试场',1040,246,'后世研阵 · 拟设','后人试以潮位校准新阵。研究另记，不能倒推古阵已有定向能力。','square'],
      ['临潮港',1084,302,'海船出港','这里是凡船出海的港口。有关旧阵的消息要等季风才送得到。','boat'],
      ['岛盟灯埠',1158,313,'岛盟 · 拟设','灯埠按各家船签引水，只管船舶靠岸。','boat'],
      ['封阵碑',1200,311,'岛民旧约','一岸说先祖得救，一岸说失去了半座岛的孩子。碑文出土后，岛民先去找双方都承认的证人。','diamond'],
      ['潮门',1249,262,'跨界海域 · 规划','六百年一逢大潮。闻秋第600年折返接灵虫，第1200年拒代八城签约，第1800年才带白额绕行渡界，时年1815岁。通常按一千至三千岁渡入灵界，升仙更晚。','diamond'],
      ['南蒲记事',943,416,'南蒲洲 · 方位索引','南蒲在本图西南画外，传送阵早已失传。记潮的历法仍在用。','index']]){
      if(type==='index')continue
      feature(n,x,y,k,d,{symbol:type,color:type==='seal'?RUBY:type==='diamond'?'#5c3159':INK,size:23})
    }
    water(waters[0],38)
    feature('千帆群岛',1162,246,'岛盟','岛民只知祖辈在这里立碑。',{size:27,area:true,sea:true})
    feature('南蒲洲在西南图外',1081,426,'南岸索引 · 传送阵失传','没有遗址坐标，不绘阵台。南蒲领航人按潮历认路。',{area:true,sea:true,size:20})
    feature('青岚洲',959,310,'薄灵河谷','栖梁朝廷的驿书抵达这里只能转船。',{area:true,size:30})
    const tide=year>0&&year%600===0
    const [gx,gy]=screen([1249,262])
    for(let i=1;i<4;i++)circle(gx,gy,i*18,null,tide?GOLD:'#c8ddd7',tide?3:1.4)
    end()
    legend=[['古阵遗址',RUBY],['后世试场',INK],['潮门与旧碑','#5c3159'],['潮域','#7cb7b9']]
  }
  if([4,5,7].includes(id))points.push(...secretMap(c,env))
  if(id===8)return {...localMap(c,{...env,track:false}),errors,labels,features}
  if(id===9){
    const e=era(env),g=e[0]
    panel(823,178,5.35,1600,757,0,0,.96)
    const posts=[[873,248],[917,257],[946,244],[973,278],[1007,269],[1048,273],[1084,302]]
    border(false)
    heading(18,19,'栖 梁 北 境　｜　'+e[1],290)
    if(g===-18)wash([[940,233],[953,228],[966,211],[980,215],[979,229],[960,234],[940,233]],RUBY,.36)
    wash([[901,281],[921,268],[952,271],[965,288],[962,313],[916,313],[901,281]],'#2f6d57',.15)
    if(g>=18)wash([[865,260],[942,294],[962,284],[1030,281],[1082,288],[1080,314],[947,314],[858,287],[865,260]],'#902b22',.19)
    drawRoute(road(trunk),SAND,4.5,[15,4])
    drawRoute(road(north),SAND,4.5,[15,4])
    for(const a of [[posts[0],[882,259],channel[2]],[posts[1],channel[6]],[posts[3],channel[10]],[posts[4],channel[13]],[posts[5],channel[16]],[[946,244],[931,259],channel[8]]])drawRoute(a,SAND,2,[5,5])
    drawRoute(stream,'#135672',5,[],false,true,false)
    for(let i of [3,8,13,18])arrow(channel.slice(i,i+2).map(screen),SEA,15)
    drawRoute(seaRoad,'#f6d46e',4,[13,8],false,false)
    const oldMarch=[[973,278],[965,263],[961,247],[960,232],[961,218],[972,203]]
    const plan=[[945,299],[921,292],[910,282],[912,266],[917,257],[939,248],[953,245],[960,232]]
    drawRoute(road(g>=18?plan:oldMarch),g>=18||g===-18?RUBY:'#9c463bab',4,[7,7],true)
    for(const [n,x,y,k,d] of [
      ['上陵城',973,278,'栖梁王都','北驿、州道和临潮官道在这里分路。镖局掌柜韩照曾从上陵捎回一杆小戥。'],
      ['石梁关',960,232,'界关 · 拟设','南来驮队在关下卸货。'+e[2]],['铜岭营',972,203,'旧戍地 · 拟设','开篇前十八年戍卒轮防的终点，仅作拟设背景。'],
      ['柏亭驿',873,248,'驿站 · 拟设','过松汀的船客在此换上岸凭。'],['松梁驿',917,257,'驿站 · 拟设','平路至此折向山道，要先换草鞋。'],['北驿',965,246,'北路 · 拟设','上陵通关途中换骡。开篇时兼收官文、山货。'],
      ['青石驿',1007,269,'驿站 · 拟设','早到的舟脚从这里抄驿路追赶下游船队。'],['苇浦关',1048,273,'税关 · 拟设','港货改陆运在此领牌，岛盟的印只管海船。'],
      ['渚州',930,275,'栖梁州界','洄水县属渚州。柳湾至河梁五十八里，在此图上只占一个小点。'],
      ['洄水县',945,299,'开篇 · 渚州','柳湾上游十八里，鱼篓湾下游十二里，船厂下游四十里。详见第八图。']]){
      feature(n,x,y,k,d,{size:n==='渚州'?25:20,symbol:/关|营/.test(n)?'diamond':'square',area:n==='渚州',color:n==='洄水县'?RUBY:INK})
    }
    EARTH.cities.forEach((n,i)=>{
      const j=i===16?19:i+2,[x,y]=channel[j]
      if(n==='洄水')return
      feature(n,x,y,'洄水 · 第'+(i+1)+'城'+(i<16?' · 城名拟设':''),n==='临潮港'?'东行水路在这里换上海船，须等季风。':'水程次序从上游往海口数。'+['来往山货先换浅底船。','出山的木筏在此拆开。','渡口有接驿路的脚店。','过湾要老艄公掌舵。','北路粮草在此转驮。','西来的客船在此换缆。','','东去第一道泊地。','布市有专收返程货的行户。','船工在湾后避风。','桥下雨季要落桅。','竹排与漕船错时下水。','盐运引水人从此上船。','船户祭祖时回此过夜。','淡水与海潮在这一段相接。','卸盐要验港印。'][i],{size:19,color:SEA,symbol:i===16?'boat':undefined,dx:i%2?5:-6,dy:i%2?-31:33})
    })
    rose(1522,78);rule(20,721,500)
    feature('丹岫国',956,195,'北部富矿国','关口互市，朝廷与矿镇各有差事。',{area:true,size:34})
    feature('栖梁国',992,253,'洄水流域','王都上陵，州县治民。',{area:true,size:32})
    feature('石罗国',887,207,'列国 · 拟设','两边商旅在此换骡，南下驿路接栖梁。',{area:true,size:29})
    feature('平昭国',1048,213,'列国 · 拟设','东湾松脂供给临潮修船铺。',{area:true,size:29})
    feature('雁归海',1106,257,'临潮以东','错过一班船，有时要等半年。',{area:true,sea:true,size:24})
    end()
    fill(0,757,1600,143,INK)
    word(e[3]+'　·　'+e[1],26,790,23,GOLD,'left')
    word(e[2],338,790,21,CREAM,'left')
    word(g>=18?'朱线 · 拟议转粮':'朱线 · 旧防轮戍',1565,790,20,GOLD,'right')
    line([[75,826],[1521,826]],'#afad89',1)
    powers.forEach(([y,n,k,d],i)=>{
      let x=132+i*267
      circle(x,826,g===y?8:5,g===y?GOLD:INK,GOLD)
      word((y<0?'前'+(-y):y)+'年  '+n,x,857,19,g===y?GOLD:CREAM)
      points.push({name:n,kind:d,x,y:826,desc:k,goYear:y,rect:[x-108,815,216,68]})
    })
    subtitle='十七城依水程排列，城名与沿革含拟设。平地步行日约五十里，顺流客船日约一百五十里。'
    legend=[['官道与支路',SAND],['水路与河城',SEA],['疆界与关隘','#794333'],['行军旧线或推演',RUBY],['海船航路','#d3a02f']]
  }
  if(id===10){
    const {annals}=env
    let course
    // 闻秋兼有亲历与年记。区间跨到远期时，年鉴留在右栏，不在城内画出潮门。
    const localEntries=env.entries.filter(e=>e.section)
    const later=env.author&&!localEntries.length&&(!RECORDS.readers.includes(env.who)||
      (env.who==='闻秋'&&env.year>RECORDS.sections.at(-1).year))
    const entries=later?env.entries:localEntries
    if(later){
      globe(.9);for(const r of realms)atRealm(r)
      if(entries.length)feature('潮门',1249,262,'候潮海域 · 拟设','只取海域示意。渡入灵界的确切坐标、日期和沿途停泊均未载。',{color:INK})
      end();worldEnds('人 界 行 踪　｜　作者年鉴只到年份，跨界只示候潮海域。',entries[0]?.desc||(annals.length?'年记 · '+annals[0].year+'年　'+annals[0].desc:'未详月份的年记不落入任一单月。'))
    } else {
      const base=localMap(c,{...env,track:true})
      points=base.points;course=base.course
    }
    let prev=null,byPlace=new Map()
    c.save()
    c.beginPath();c.rect(0,0,1600,900)
    for(const pt of points)if(pt.labelBox)c.rect(...pt.labelBox)
    c.clip('evenodd')
    for(const entry of entries){
      const name=entry.point
      const p=points.find(p=>p.name===name)
      if(!p){
        errors.push('行踪缺少地点 '+name)
        prev=null;continue
      }
      if(!byPlace.has(p))byPlace.set(p,new Set())
      byPlace.get(p).add(entry.status)
      if(!later&&prev&&prev.e.section&&entry.group===prev.e.group&&prev.p.panel===p.panel&&prev.p!==p){
        // 只对明确沿洄水行船的场景取河心线。其余两点之间只记叙事先后。
        const a=prev.p
        const water=[5,10,42,46,57,58,71].includes(entry.section)&&a.panel==='river'
        const mid=water?course.filter(([x])=>x>Math.min(a.x,p.x)+10&&x<Math.max(a.x,p.x)-10).map(([x,y])=>[x,y]):[]
        const path=[[a.x,a.y],...(a.x>p.x?mid.reverse():mid),[p.x,p.y]]
        line(path,'#fff4cdac',6);line(path,'#932d20c9',3,[9,5])
        const [x,y]=path.at(-2),d=Math.hypot(x-p.x,y-p.y)
        if(d>25)arrow([[x,y],[p.x+(x-p.x)*12/d,p.y+(y-p.y)*12/d]],'#932d20c9',12)
      }
      prev={e:entry,p}
    }
    c.restore()
    for(const [p,visits] of byPlace){
      const color=visits.has('在地')?RUBY:'#135e8d'
      circle(p.x,p.y,10,CREAM,visits.size>1?'#135e8d':color,3);circle(p.x,p.y,5,color)
      p.active=true
    }
    legend=later?[['年鉴 · 途中','#135e8d'],['候潮海域仅示意',INK]]:[['在地',RUBY],['途中','#135e8d'],['蓝圈朱心 · 兼有两类',SEA],['同段先后','#b86a49'],['底图地点',INK]]
    const focus=env.section?entries[0]?.ref+'　':''
    subtitle=env.who+'　'+env.period+'　｜　'+focus+(entries.length?'共 '+entries.length+' 处次。'+(later?'只标年，未载月日。':'小地点借附近图签定位，虚线仅示同段先后。'):'无位置记录。')+(env.author?' 含作者年鉴。':'')
    features=entries
  }
  return out()
}
