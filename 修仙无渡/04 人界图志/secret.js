/* 三幅别图。只使用画布坐标，器内拟图和遗址剖视都不参与凡土的面积、里程统计。 */
window.secretMap = function (ctx, {id, year = 0, month = 0}) {
  const c = ctx, points = [], TAU = Math.PI * 2
  const ink = '#183e3c', red = '#9e3d2a', gilt = '#93662e', paper = '#f3ead1'
  const slate = '#47685e', sea = '#548986', pale = '#fffae8'
  let seed = 2403 + Number(id)
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const between = (a,b) => a + (b-a)*rand()
  const pick = a => a[Math.floor(rand()*a.length)]
  function place(x,y,s,f,rotation = 0) {
    c.save()
    c.translate(x,y)
    c.scale(s,s)
    if (rotation) c.rotate(rotation)
    f()
    c.restore()
  }
  function grad(y0,y1,...stops) {
    const g = c.createLinearGradient(0,y0,0,y1)
    stops.forEach((v,i) => g.addColorStop(i/(stops.length-1),v))
    return g
  }
  function draw(p,fill,stroke,w=1) {
    if (fill) { c.fillStyle=fill; c.fill(p) }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=w; c.stroke(p) }
  }
  const path = (d,...a) => draw(new Path2D(d),...a)
  const line = (pts,stroke,w=1) => path('M'+pts.join('L'), null,stroke,w)
  const poly = (pts,...a) => path('M'+pts.join('L')+'Z',...a)
  const box = (x,y,w,h,...a) => {
    const p = new Path2D()
    p.rect(x,y,w,h)
    draw(p,...a)
  }
  function oval(x,y,w,h,...a) {
    const p = new Path2D()
    p.ellipse(x,y,w,h,0,0,TAU)
    draw(p,...a)
  }
  function clip(d,fn) {
    c.save()
    c.clip(new Path2D(d))
    fn()
    c.restore()
  }
  function label(t,x,y,size=20,col=ink,align='left',bold=false,halo=0) {
    c.font = (bold?'700 ':'')+size+'px "Songti SC","STSong","SimSun","Noto Serif CJK SC",serif'
    c.textAlign=align
    c.textBaseline='middle'
    if (halo) { c.lineWidth=halo; c.strokeStyle='#f9f0d9e8'; c.strokeText(t,x,y) }
    c.fillStyle=col
    c.fillText(t,x,y)
  }
  function point(name,x,y,kind,desc,color=red) {
    const obj = {name, x:x+960, y, kind, desc, color}
    points.push(obj)
    return obj
  }
  // 大幅插图中，点图签和点对应的物件同样可查。
  function hotspot(name, left, top, w, h) {
    const p = points.find(p=>p.name===name)
    if (p) p.rect = [960+left, top, w, h]
  }
  function leader(name,x,y,tx,ty,desc,kind='旧稿遗迹 · 图志推定') {
    const dir = tx>x ? 1 : -1
    const pts = [[x,y],[tx-dir*7,ty],[tx,ty]]
    line(pts,paper,3)
    line(pts,red,1.35)
    oval(x,y,4,4,red,pale,1.6)
    label(name,tx+dir*4,ty,20,ink,dir>0?'left':'right',true,4)
    point(name,x,y,kind,desc)
    const w = name.length*20+8
    hotspot(name,dir>0?tx:tx-w,ty-14,w,28)
  }
  function rule(y) {
    line([[28,y],[610,y]],'#94774d91',1)
    for (const x of [32,606]) poly([[x-5,y],[x,y-3],[x+5,y],[x,y+3]],gilt)
  }
  function heading(name,sub,seal) {
    box(30,22,30,49,red)
    box(32,24,26,45,null,'#f5d89b',1)
    label(seal[0],45,37,18,paper,'center',true)
    label(seal[1],45,57,18,paper,'center',true)
    label(name.split('').join(' '),77,48,34,ink,'left',true)
    label(sub,605,49,19,gilt,'right',true)
    rule(84)
  }

  // 凿线随山脊走向分叉，远山留白。
  function ridge(x,y,w,h,tint,alpha=1) {
    place(x,y,1,()=>{
      c.globalAlpha *= alpha
      const ridgeLine = []
      let t=0
      for (let i=-14;i<=14;i++) {
        t=t*.45+between(-.6,.6)
        const f=Math.abs(i)/14
        ridgeLine.push([i*w/28 + Math.sin(f*7)*h*.07,-h*(1-f)*(1+t*.15)])
      }
      const rock='M'+ridgeLine.join('L')+'Z'
      path(rock,grad(-h,0,tint,'#e8ddbc00'))
      clip(rock,()=>{
        path('M0 '+(-h)+' q'+[-.04*w,h*.16,-.1*w,h*.36]+'l'+[.09*w,h*.06,-.21*w,h*.4,-.36*w,h*.18,-w,0,0,-2*h]+'Z','#ffefc05b')
        for (let i=0;i<20;i++) {
          const [a,b]=ridgeLine[Math.floor(between(4,25))]
          const dx=(a>0?1:-1)*between(0,.18)*w, dy=between(.12,.72)*h
          const r=between(-.07,.07)*w
          line([[a,b],[a+dx*.6+r,b+dy*.4],[a+dx*.55+r,b+dy*.54],[a+dx,b+dy]],i%4?'#294b4447':'#fff7dc83',between(.4,1.4))
        }
      })
      line(ridgeLine,'#2a534f92',1)
    })
  }
  function bough(x,y,r,dark) {
    const p=[]
    for (let i=0;i<19;i++) {
      const a=TAU*i/19, k=r*between(.68,1.18)
      p.push([x+Math.cos(a)*k,y+Math.sin(a)*k*.46])
    }
    poly(p,dark,'#25483b',.6)
    for (let j=0;j<5;j++) line([[x+between(-.3,.3)*r,y],[x+between(-1,1)*r,y-between(.2,.6)*r]],'#cecf897c',.7)
  }
  function pine(x,y,s=1) {
    place(x,y,s,()=>{
      path('M-5 0 Q3 -10 -1 -20 T4 -42 L6 -70 L7 -41 Q-1 -35 3 -20 T6 0Z','#735137',ink,1.3)
      for (let i=0;i<7;i++) {
        const a=i%2?-1:1, b=-24-i*7
        const dx=a*(7-i)*between(3,5)+i
        line([[i*.6,b+4],[dx*.7,b+2],[dx,b-6]],'#3c4e39',2)
        bough(dx,b-8,between(10,16),pick(['#345e4f','#4b7257','#5a7752']))
      }
      bough(6,-71,14,'#416549')
    })
  }
  function water(x,y,w,h,n,col='#eee7c883') {
    for (let i=0;i<n;i++) {
      const a=between(x,x+w), b=between(y,y+h)
      path('M'+[a,b]+'q5 -2 11 0t'+[between(5,17),0],null,col,between(.45,1.5))
    }
  }
  function boat(x,y,s) {
    place(x,y,s,()=>{
      path('M-28 -8Q-5 -3 27 -8L19 0H-18Z','#734730','#4e3b27',1.3)
      line([[-3,-39],[-3,-5]],'#492c19',1.7)
      path('M0 -36Q20 -28 15 -10L1 -8Z','#e4ba75','#654829',1.3)
      for(let i=0;i<4;i++) line([[1,i*5-26],[10+i*2,i*5-26]],'#846442',.8)
      path('M-34 1Q-20 -1 -4 2T31 0',null,pale,1.6)
    })
  }
  function roof(x,y,s,color=ink) {
    place(x,y,s,()=>{
      path('M-79 -8 Q-52 4 -11 -25 L-3 -30 L9 -25 Q50 4 80 -8L68 0 Q0 9 -68 0Z',color,ink,1.5)
      for (let i=-16;i<=16;i++) {
        const y=-25*(1-Math.abs(i/15))**2
        line([[i*3.6,y+1],[i*4.1,3-.014*i*i]],'#eddfb789',.9)
      }
      path('M-79 -8Q-49 3 -12 -25L-2 -29L10 -25Q48 3 80 -8',null,'#cab77c',2)
      line([[-69,1],[0,6],[69,1]],'#623f28',2)
      oval(-2,-30,3,3,gilt,ink)
    })
  }
  function house(x,y,s=1) {
    place(x,y,s,()=>{
      box(-15,-15,30,15,'#efe2bc','#654531',1)
      box(-3,-8,6,8,'#76442a')
      roof(0,-15,.28)
      for (const k of [-11,7]) box(k,-10,4,5,slate)
    })
  }
  function pavilion(x,y,s) {
    place(x,y,s,()=>{
      box(-61,-8,122,8,'#b29976',ink)
      box(-56,-13,112,6,'#ded3a9',ink)
      for(const i of [-47,-28,28,47]) {
        box(i-2,-68,5,55,'#864832',ink)
        box(i-4,-21,9,8,'#8a7660',ink)
        box(i-4,-67,10,7,'#9b6939',ink)
      }
      box(-55,-73,110,7,'#834323',ink)
      box(-49,-70,98,1,'#d9ab6b')
      box(-15,-68,30,11,ink,'#cca461')
      for (const i of [-9,0,9]) box(i-2,-65,5,5,'#d4b66e')
      roof(0,-76,1)
      path('M-5 -103L-2 -116L1 -103Z',gilt,ink)
      for (let i=-41;i<=41;i+=82) {
        line([[i,-60],[i,-51]],ink)
        oval(i,-48,4,6,red,'#87401c')
        line([[i,-42],[i,-39]],red)
      }
    })
  }
  function bowl(x,y,s) {
    place(x,y,s,()=>{
      oval(1,86,84,9,'#63301726')
      oval(0,81,52,7,slate,ink)
      box(-51,71,102,11,'#598074',ink)
      const shell='M-111 0Q-90 84 0 80Q89 84 111 0Z'
      path(shell,grad(2,79,'#99b19a','#b5cab3','#749486','#395d55'),ink,2)
      clip(shell,()=>{
        for (let i=-6;i<=6;i++) {
          place(i*18,39-i*i*.26,1,()=>{
            path('M0 24Q-17 10 0 -7Q16 12 0 24Z','#dee1be87',slate,1.05)
            path('M0 20Q3 8 0 0Q-6 8 0 20',null,slate)
          },-.11*i)
        }
        for(let i=0;i<3;i++) oval(0,-7+i*4,116,28,null,slate,1.3)
        oval(0,60,72,11,null,'#d1d6aa',1.3)
        path('M-102 8Q-86 58 -43 54Q-73 25 -58 1Z','#ffffeb3b')
      })
      oval(0,0,112,19,'#e9d8a3',ink,1.5)
      oval(0,0,106,15,grad(-14,13,'#32615e','#98b6a5','#dadcad'),ink)
      oval(0,5,87,7,'#507e73aa')
      path('M-65 6Q-33 4 -9 6M-26 9Q31 7 42 9',null,pale,1.5)
      path('M75 12 L70 23 L77 27 L69 33',null,'#576d61')
    })
  }

  function pocket() {
    heading('一钵山河','器外与洞中分尺拟绘','拟设')
    label('亭外',36,116,23,red,'left',true)
    label('凡人眼中，路旁只有一只茶钵。',107,116,19)
    clip('M26 134H613V323H26Z',()=>{
      for (let i=0;i<12;i++) ridge(20+i*27,252,140,between(43,110),slate,.45)
      path('M24 257Q91 223 173 249T322 255V302Q193 317 109 290L24 306Z',grad(250,302,'#acaf79','#d1bb82','#f2e6cc44'))
      path('M80 314Q297 300 198 275Q178 268 177 264Q217 268 240 279Q300 304 80 321Z','#b38d5e60')
      for(let i=0;i<42;i++) {
        let a=between(25,310),b=between(263,287)
        if(a<103 || a>240) line([[a-3,b-8],[a,b],[a+4,b-6]],'#76763b9e',1.25)
      }
      pine(73,277,1.62)
      pine(44,294,1)
      pine(275,260,1.03)
      pavilion(171,275,1.13)
      box(148,238,47,5,'#b79453',ink)
      for (const a of [152,185]) box(a,243,4,17,'#965325',ink)
      bowl(171,231,.09)
      oval(171,235,16,16,null,red,1.6)
      // 两虚线表示器物局部放大。
      c.setLineDash([5,5])
      line([[174,219],[359,174]],red,1.3)
      line([[177,250],[410,260]],red,1.3)
      c.setLineDash([])
      bowl(474,176,1.06)
      line([[355,157],[355,144],[594,144],[594,157]],gilt)
      for(let j=0;j<=6;j++) line([[355+j*239/6,144],[355+j*239/6,150]],gilt)
    })
    label('路旁歇脚处',169,310,19,ink,'center',true,3)
    label('拟径六寸',474,294,21,gilt,'center',true)
    point('歇脚亭',170,216,'凡土 · 图志推定','旅人坐下喝茶，走时放回碗钵。亭子的方位和器形只作绘图示例。')
    point('路亭茶钵',474,198,'洞天 · 作者规划','一钵可藏天地。路人只见器物，何人得见其中山河、如何进入，尚未定下。六寸钵径和钵内国度均为图志拟设。')
    rule(333)
    label('钵内',36,363,23,red,'left',true)
    label('漱玉国志',107,363,23,ink,'left',true)
    label('地名、里程拟设，不计入凡土国数',601,363,18,gilt,'right')
    const coast='M22 377H620V487C528 488 566 541 554 564Q543 594 514 611Q492 623 510 632Q526 638 539 658Q550 666 512 679Q507 694 458 676Q436 675 433 690Q437 706 459 712L495 724Q503 741 479 744Q468 744 450 761L454 785Q450 803 412 794Q381 782 346 810H22Z'
    const mid='M94 516C136 525 139 565 171 564Q192 568 210 592T275 618Q309 607 343 617Q397 624 441 610Q502 596 519 614'
    clip('M26 388H614V812H26Z',()=>{
      box(25,380,595,440,grad(386,810,'#cedac0','#8eb6aa','#81a9a5'))
      water(448,483,160,350,175)
      for (let i=0;i<4;i++) path(coast,null,i%2?'#f4edcb80':'#365e604c',40-i*10)
      path(coast,grad(360,840,'#869979','#d2c792','#e4d8a4','#9fa879'),slate,2.3)
      for(const [a,b,w] of [[563,704,24],[529,748,12],[583,545,8],[512,777,26],[481,769,8]]) {
        oval(a,b,w,w*.46,'#b9b17e',slate,1.3)
        ridge(a,b,w*2,w*.85,ink,.85)
      }
      clip(coast,()=>{
        for(let i=0;i<460;i++){
          const x=between(34,593),y=between(424,812)
          line([[x,y],[x+between(1,5),y+between(-2,4)]],'#76672b32',1.2)
        }
        // 依河湾分布的条田。
        for(const [a,b,n] of [[158,611,3],[298,644,4],[396,636,3],[231,529,3]]) {
          place(a,b,1,()=>{
            for(let i=0;i<n;i++) for(let j=0;j<4;j++) {
              box(i*18,j*8,17,7,pick(['#baa54b6b','#81945266','#c9a85b6a']),'#8e783968',.5)
            }
          },between(-.4,.4))
        }
        for(const [a,b,W,H] of [[45,507,11,99],[131,484,8,88],[346,516,7,130],[22,810,13,107]]) {
          for(let i=0;i<W;i++) ridge(a+i*31,b+between(-12,18),between(60,151),between(.36,1)*H,ink,between(.5,.96))
        }
        for(const [a,b,n] of [[25,561,6],[320,500,10],[48,733,7],[288,749,7],[107,520,6],[205,497,8],[480,543,5]]) {
          for(let i=0;i<n;i++) pine(a+i*between(5,10),b+between(-12,13),between(.21,.5))
        }
        function river(d,w) {
          path(d,null,'#f4e7bd',w+3)
          path(d,null,'#355f5c',w+1)
          path(d,null,'#6c9f93',w)
        }
        river('M244 483Q253 522 308 520C352 516 330 554 339 572Q345 595 372 618',3.4)
        river('M422 484Q390 504 417 541Q440 580 421 613',3.5)
        river('M130 756C130 723 191 706 238 708Q289 708 309 680Q322 669 307 614',4.6)
        river('M237 698Q199 680 162 683Q121 686 107 667',2.1)
        river(mid,7)
        river('M470 606Q474 625 489 636T517 681',4)
        path('M111 567Q136 548 158 556Q185 566 206 552Q233 532 219 560Q230 580 207 592Q204 614 174 596Q158 584 135 588Q102 594 111 567Z',sea,ink,1.4)
        water(121,559,73,28,18)
        for (const d of ['M60 649Q69 597 107 615T176 662Q212 677 234 657T280 597Q342 571 400 594T460 622','M191 448Q171 479 198 520T282 601','M234 656Q229 681 314 690T402 735']){
          path(d,null,'#f8e9bb',4.5)
          c.setLineDash([6,4])
          path(d,null,'#885329',2.1)
          c.setLineDash([])
        }
        // 城郭。
        place(280,586,1,()=>{
          poly([[-50,10],[-43,-20],[41,-20],[53,10],[37,23],[-45,24]],'#8a7650',ink,1.4)
          for(let i=0;i<3;i++) for(let j=0;j<4;j++) house(-29+j*19+i*2,-13+i*11,.52)
          pavilion(0,8,.36)
          box(-45,11,88,11,'#c0a673',ink)
          for(let j=-44;j<=43;j+=7) box(j,8,4,4,'#d2b878',slate,.7)
          box(-6,15,12,8,ink)
          roof(0,11,.18)
        })
        for(const [x,y] of [[110,619],[171,662],[334,558],[391,596],[450,634],[245,686],[341,696],[392,704]]) {
          house(x-9,y-4,.53); house(x+8,y,.64)
        }
        for(const a of [0,1]) {
          box(178+a*22,474,8,20,'#9b6138',ink)
          roof(182+a*22,473,.1)
        }
        box(179,476,28,5,'#9f5a39',ink)
        roof(193,475,.23)
      })
      path('M500 605L527 613L528 622L506 620Z','#80a99b')
      path('M498 606Q508 606 518 614',null,'#6c9f93',7)
      path('M506 677L516 670L525 685L512 692Z','#80a99b')
      path('M506 664Q512 672 517 681',null,'#6c9f93',4)
      boat(553,635,.87)
      boat(588,620,.52)
      boat(177,579,.41)
      label('漱玉国',275,540,27,red,'center',true,5)
      label('藏 雾 岭',358,445,23,ink,'center',true,4)
      label('青螺湖',161,534,20,ink,'center',true,4)
      label('灯浦',451,660,21,ink,'center',true,4)
      label('松关',127,469,21,ink,'center',true,4)
      label('南  岫',126,744,22,ink,'center',true,4)
      label('外汀',391,728,20,ink,'center',true,4)
      label('月汐海',563,675,22,'#224e55','center',true,4)
      for (const [x,y] of [[193,485],[279,604],[451,633],[388,699]]) oval(x,y,4,4,red,pale,1.4)
      label('北',577,412,19,ink,'center',true,4)
      poly([[577,430],[566,467],[577,461],[588,467]],pale,ink,1.4)
      poly([[577,430],[566,467],[577,461]],ink)
      box(41,763,203,38,'#fbf1d0ce')
      for(let i=0;i<4;i++) box(53+i*24,779,24,7,i%2?paper:ink,ink)
      label('百里',168,782,20,ink,'left',true)
    })
    label('钵沿只有一圈釉色，里头的船，逆水要走好些日子。',320,853,20,ink,'center')
    const kind='漱玉国 · 图志拟设'
    point('漱玉国',279,604,kind,'钵中另有一国。城建在湖水东流的第一道河弯上。百里尺只在内图通用，器外移钵一寸，不能推算城里舟车的去向。')
    point('藏雾岭',358,445,kind,'北岭挡住海上来的湿风。两支溪水出山后分灌山麓，越过田塍才在下游汇合。',slate)
    point('松关',193,485,kind,'通往北岭的驮道。松关一封，挑盐的人得去湖边等船。')
    point('青螺湖',161,563,kind,'小船横渡湖面，冬日水浅，驮队改走南岸。',slate)
    point('灯浦',451,633,kind,'两汊之间的港口，晚船认灯入汊。')
    point('外汀',388,699,kind,'南路最后一村。这里用木桩记潮，桩上刻的是村里的水位，量不出亭外一钵水的深浅。')
    point('月汐海',563,675,kind,'洞中自有海潮。没有证据表明它和人界外洋相通。',sea)
    point('南岫',126,744,kind,'南部山岭，西坡溪水向北注入河湾。',slate)
    hotspot('歇脚亭',98,149,150,175)
    hotspot('路亭茶钵',352,143,244,168)
    hotspot('漱玉国',229,522,100,90)
    hotspot('藏雾岭',307,425,102,40)
    hotspot('松关',99,455,103,44)
    hotspot('青螺湖',110,515,105,76)
    hotspot('灯浦',426,620,51,55)
    hotspot('外汀',365,690,51,53)
    hotspot('月汐海',525,657,76,36)
    hotspot('南岫',82,730,87,28)
  }

  // 岩层剖面。截面是展示工序的拟绘，不从剖面推算实际里程。
  function strata(d,col,y0,y1) {
    path(d,col,'#64533e',1.7)
    clip(d,()=>{
      for (let i=y0;i<y1+35;i+=7) {
        const p=[]
        for (let j=0;j<=15;j++)
          p.push([j*46,i+Math.sin(i*.04+j*.79)*7+Math.cos(j*.53)*13+between(0,4)])
        line(p,rand()<.3?'#fff3c184':'#654c3659',between(.65,2.5))
      }
      for(let i=0;i<480;i++) {
        const a=rand()*640,b=between(y0,y1)
        line([[a,b],[a-3,b+4]],pick(['#5c352548','#ffe5a181','#33292263']),between(.6,1.25))
      }
    })
  }
  function beam(x,y,w,h,vert=false) {
    box(x,y,w,h,'#955e35','#423621',1.4)
    if (vert) {
      for (let i=2;i<w;i+=3) line([[x+i,y+2],[x+i+1,y+h-5]],'#deb7709c',1.25)
      box(x-2,y+h-9,w+4,9,'#8a745b','#423621')
      box(x-2,y+2,w+4,7,'#573621','#423621')
    } else {
      for(let i=1;i<h;i+=3) line([[x+1,y+i],[x+w-3,y+i]],'#ddaf6494',.75)
    }
  }
  function flake(x,y,s) {
    place(x,y,s,()=>{
      poly([[-12,2],[-14,-7],[-4,-14],[8,-11],[13,-3],[8,0]],'#8b8368','#554930')
      poly([[-12,2],[-4,-14],[2,-5],[8,0]],'#d7c694')
    })
  }
  function lamp(x,y,r) {
    const glow=c.createRadialGradient(x,y,2,x,y,r)
    glow.addColorStop(0,'#ffc15d9e')
    glow.addColorStop(1,'#ffbb5b00')
    oval(x,y,r,r,glow)
  }
  function chest(x,y,s) {
    place(x,y,s,()=>{
      box(-28,-36,55,35,'#b47840','#392c1e',1.5)
      for (let i=-32;i<0;i+=6) line([[-27,i],[26,i]],'#75462b',1.5)
      box(-31,-41,61,9,'#734126','#382516')
      for(const i of [-26,18]) box(i,-41,7,39,'#a28147','#41311e')
      box(-6,-34,11,11,'#f4c86f','#382516')
      oval(0,-28,1.7,1.7,ink)
      for(const i of [-23,21]) for(const j of [-36,-10]) oval(i,j,1.45,1.45,pale)
    })
  }
  function remains() {
    heading('两地遗存','旧稿拟案 · 剖视无比例','推定')
    label('青岚山中工房',34,114,23,ink,'left',true)
    label('拟在第七年春分 · 山脚开裂',606,114,20,red,'right',true)
    clip('M26 135H614V392H26Z',()=>{
      for (let i=0;i<15;i++) ridge(i*46,210,135,between(32,87),slate,.45)
      const outcrop='M23 234L50 218L61 194L83 184L90 177L118 193L131 189L149 193L181 181L193 170L217 164L237 173L263 170L295 189L327 177L347 183L379 162L418 160L462 172L489 149L503 155L547 149L564 175L618 180V398H20Z'
      strata(outcrop,grad(145,280,'#6b7355','#a89769','#92765b'),149,390)
      for(const [a,b] of [[103,188],[154,193],[245,174],[411,167],[445,173],[588,181]]) pine(a,b,.5)
      const cave='M15 262L58 256L98 273L139 254L155 219L189 210L207 220L228 212L241 235L263 235L292 216L360 215L388 226L429 204L470 210L496 200L563 197L590 220L593 281L579 309L526 319L363 318L333 345L264 342L235 317L176 321L128 305L99 323L25 309Z'
      path(cave,grad(198,340,'#223633','#634e33','#a68855'),'#422f24',2)
      clip(cave,()=>{
        for(let i=0;i<55;i++){
          const a=rand()*600,b=between(208,280)
          path('M'+[a,b]+'l-3 18 8 19 -3 9 5 5',null,'#eac58034',1.1)
        }
        for(const x of [120,252,401,558]) lamp(x,270,99)
        path('M0 313L120 284L220 291L386 275L499 287L602 273V361H0Z','#c7a975','#594029')
        for(let i=0;i<50;i++){
          const x=between(50,583),y=between(282,328)
          path('M'+[x,y]+'l19 -1',null,'#6841288c',1.2)
        }
        // 窄门、门后的灾民名册。
        box(167,229,51,66,'#1a2723','#bd9158',2)
        beam(165,227,9,72,true)
        beam(211,227,9,72,true)
        beam(158,221,68,10)
        for(let i=0;i<3;i++) line([[176+i*6,227],[180+i*6,224]],'#ffddb1',1.2)
        box(185,239,19,30,'#e1c684','#8b6031')
        for (let i=188;i<=202;i+=4) line([[i,242],[i,between(257,267)]],'#503627',1)
        for (let i=0;i<4;i++) beam(175-i*2,293+i*4,39+i*4,4)
        for(const x of [272,339,396,568]) beam(x,206,8,86,true)
        beam(263,216,330,7)
        // 残卷和药架。
        for(const y of [248,268,286]) beam(271,y,78,5)
        for(let i=0;i<5;i++) {
          box(284+i*10,235,7,13,i%2?'#d9b76f':'#956932','#553428')
          oval(287+i*10,234,4,1.5,pale)
        }
        for(let i=0;i<8;i++) oval(between(285,330),between(258,264),3.4,2.6,pale,'#9e723b')
        path('M296 269L321 269L331 289L311 289Z','#efe2a5','#765531')
        for(let i=302;i<319;i+=4) line([[i,273],[i+7,286]],'#865f41')
        for (const x of [246,425,551]) {
          line([[x,220],[x,237]],ink,1.4)
          lamp(x,246,43)
          oval(x,244,5,9,'#ffd366',gilt)
          box(x-7,251,14,3,'#522f1b')
        }
        // 石棺中只有历代守阵人留下的旧衣。
        poly([[441,270],[533,270],[550,285],[427,285]],'#9a9273',ink)
        box(427,285,123,18,'#786f54',ink)
        box(432,288,112,10,'#9e977c','#584836')
        path('M446 267L476 256L493 256L520 270L510 279L500 274L505 293L463 293L466 272L453 281Z','#a16a45','#462e1e',1.3)
        path('M476 257L493 271M493 257L477 275V293M466 286H504',null,'#f6d896',1.7)
        for(let j=0;j<9;j++) line([[466+j*4,288],[467+j*4,291]],'#edd7a3')
        // 水槽接暗渠。
        path('M4 257Q72 267 99 301Q122 332 221 310Q250 305 293 330L267 364H25Z','#74a095','#365557',2)
        water(29,317,198,30,37)
        beam(140,316,123,6)
        beam(140,306,123,6)
        path('M256 311L285 320L285 336L249 318Z','#80aaa0')
        // 借尺案。
        beam(308,297,7,33,true)
        beam(390,297,7,33,true)
        beam(295,296,112,7)
        box(336,291,51,5,'#e3bc63','#5c4826')
        for(let j=0;j<11;j++) line([[338+j*4,292],[338+j*4,294]],'#473a1c')
        for(let i=0;i<10;i++) flake(between(53,139),between(269,296),between(.36,1.15))
      })
      path('M69 185L79 208L62 230L84 255L87 267L89 239L75 228L91 205Z','#483a2e')
      leader('暗渠',94,307,86,365,'流沙塌入暗渠，陆槐、任小满先跌入。陆槐在门口记绳长和岔道，小满先去找淡水。')
      leader('窄门',192,225,164,166,'白额背上的旧伤和门楣相对。门后名单上写的是八十年前没有领到赈粮的人。')
      leader('养虫札记',316,263,322,170,'半卷被水泡烂。旧稿设想由闻秋抄录残卷，再拿谢梨找到的废卵壳比对。两人入门、相识和进山的年岁尚待重排。')
      leader('换班工衣',484,270,513,174,'传为金仙之墓，旧稿拟作衣冠冢。打开石棺，里面只有一件旧工衣。换班人把名字绣在里面，小满辨出父亲的针脚。')
      leader('水槽',202,315,213,363,'借用工房公尺，须留借据。小满依旧规补好水槽，当晚便拿尺校了第一块船板。')
      leader('双面校船尺',363,294,409,361,'前朝左手船匠用废钟铜所铸。背面为反向刻度。第7年小满借走，至第42年归还，附上干湿两把木尺。')
    })
    // 历代校船尺，正反两面刻线交错。
    label('校尺拟案',34,424,22,red,'left',true)
    box(154,410,451,25,grad(410,435,'#b78342','#d6b774','#ae804b'),'#755133',1.2)
    for(let i=0;i<=108;i++) {
      const x=163+i*4,h=i%9?(i%3?3:6):10
      line([[x,411],[x,411+h]],'#644321',1.2)
      line([[x,434],[x,434-h]],'#78572b',1)
    }
    label('第七年立据借尺。第四十二年归还，附干湿木尺各一把。',34,465,20)
    label('简舟的徒孙随船运走旧柜，借据、铜尺和木样一同入坞。',34,495,20)
    rule(523)
    label('赤沙洲沉舟坞',34,554,23,ink,'left',true)
    label('第三百年倒潮 · 拟露旧坞',606,554,20,red,'right',true)
    clip('M26 577H614V804H26Z',()=>{
      box(26,577,590,231,grad(577,760,'#f5e6ba','#d5b582','#7d9181'))
      oval(254,607,23,23,'#f9ecc2')
      for(let i=0;i<12;i++) ridge(36+i*56,671,between(148,198),between(41,86),'#8d6f48',.63)
      path('M10 659Q173 669 621 657V818H10Z',grad(655,780,'#77a099','#42746e'))
      water(30,661,560,144,220)
      boat(248,667,.66)
      // 两岸盐壳和井道。
      const ledge='M22 648L58 643L75 650L147 648L173 655L199 674L222 713L191 766L175 791L121 821H10Z'
      strata(ledge,'#b98c56',638,820)
      path('M24 647L68 641L92 648L145 646L167 654L202 681L170 667L115 669L47 663L22 666Z',pale,'#ac9061')
      const pier='M410 687L434 669L459 671L477 649L490 648L513 623L578 626L616 613V810H464L409 783Z'
      strata(pier,'#b88b5c',610,800)
      path('M420 685L438 667L459 667L475 647L488 645L507 620L567 624L616 609V624L578 637L523 633L501 654L485 657L461 680Z','#f6e7be','#af9263')
      box(515,625,25,118,'#483e31',ink)
      box(430,696,139,57,'#544631','#463120')
      lamp(475,715,82)
      for (let i=0;i<16;i++) line([[518,633+6*i],[537,633+6*i]],'#bc9354',1.6)
      for (const a of [520,535]) line([[a,622],[a,727]],'#d1a567',2.5)
      for (const a of [500,548]) beam(a,588,6,39,true)
      beam(492,588,72,7)
      oval(527,600,8,8,'#a88a54','#624722')
      line([[532,600],[532,635]],'#e3b875',2)
      roof(527,586,.45)
      chest(474,748,1)
      beam(432,691,9,71,true)
      beam(560,690,9,71,true)
      beam(423,692,153,6)
      // 蓄池和封泉。
      poly([[34,670],[137,668],[180,700],[69,704]],'#c1a779',ink)
      poly([[45,676],[134,674],[164,696],[74,698]],sea,slate)
      poly([[34,670],[69,704],[180,700],[180,713],[69,718],[34,689]],'#8d704e','#51351f')
      water(75,678,44,15,8)
      oval(123,758,43,17,'#547a71',ink,1.3)
      for(let i=0;i<17;i++) {
        let a=between(93,156), b=between(747,761)
        poly([[a,b],[a-5,b-8],[a+1,b-between(12,29)],[a+4,b-2]],'#d8e3d1','#608981',.85)
      }
      flake(122,765,1.22)
      // 干坞的滑道与船肋。
      poly([[239,678],[375,676],[446,797],[144,804]],'#c4a375','#6b4f31',2)
      for(let i=0;i<13;i++){
        const y=686+i*9
        beam(236-i*6,y,143+i*11,4)
      }
      line([[271,678],[222,802]],'#573b22',6)
      line([[350,678],[383,802]],'#573b22',6)
      for(let i=0;i<7;i++) {
        const y=687+i*11, a=270-i*8, b=347+i*7
        path('M'+[a,y-29]+'Q'+[304,y+41,b,y-29],null,'#4d331e',6)
        path('M'+[a,y-29]+'Q'+[304,y+41,b,y-29],null,'#c18f54',2.8)
      }
      for (let side of [-1,1]) line([[309+39*side,658],[306+85*side,728]],'#693f21',4.3)
      leader('蓄池',100,685,80,607,'沈阿棠依木尺校法找出漏处，先救井水。她拒把船坞交给出资宗门，柳雁回带着地契堵在外面。')
      leader('结晶泉',123,758,117,785,'修池后阿棠封泉，另试挖三口浅池。两口失败，剩下一口的年产还不抵工钱。')
      leader('旧船台',307,698,327,615,'盐壳下旧船台要等倒潮才会露出。图中船肋和滑道依修船用途拟绘。古海沟不能供活人抄近道。')
      leader('井道',527,653,554,645,'安朔、方葵与沈阿棠从井道入场。守井人发现有人把墓地画作荒地。')
      leader('旧柜',473,730,505,780,'旧柜随船运到赤沙。柜中留有借据、铜尺与木样。铜尺刻度已磨浅，木样却保存着两套校法。')
    })
    const focus = year<7?'图志推定，遗址尚未揭开。':year<42?'按旧稿拟案，铜尺仍在借期。':year<300?'按旧稿拟案，尺已还，坞仍埋在盐壳下。':'第三百年倒潮，拟由阿棠用木尺校法修池。'
    label(year<0?'开篇前 '+(-year)+' 年':'第 '+year+' 年',35,850,21,red,'left',true)
    label(focus,186,850,20)
  }

  function ring(x,y,r,w,s,e,col,weight) {
    const p=new Path2D()
    p.ellipse(x,y,r,w,0,s,e)
    draw(p,null,col,weight)
  }
  function star(x,y,r) {
    poly([[x-r,y],[x-.2*r,y-.2*r],[x,y-r*1.4],[x+.2*r,y-.2*r],[x+r,y],[x+.2*r,y+.2*r],[x,y+r*1.4],[x-.2*r,y+.2*r]],'#fff3bc')
  }
  function stars(n) {
    for (let i=0;i<n;i++) star(between(0,256),between(0,125),between(.7,2.7))
  }
  function altar() {
    box(0,0,256,138,grad(0,134,'#133738','#426765','#9eb297'))
    stars(30)
    for (let i=0;i<9;i++) ridge(i*32,91,74,between(18,66),'#c3c499',.62)
    // 断续弧纹只刻在阵盘之内，无出阵方向。
    for (let k=0;k<3;k++) {
      const y=100-k*5, r=97-k*9
      oval(102,y,r,r*.32,'#415246','#102f2e',1.2)
      oval(102,y-5,r,r*.32,k===2?'#355454':'#948c67','#f9d385',1.2)
      for(let i=0;i<18;i++) {
        const a=i*Math.PI/18
        const x=102+Math.cos(a)*r, yy=y+Math.sin(a)*r*.32
        line([[x,yy-4],[x,yy]],'#112926',1)
      }
    }
    for (let i=0;i<8;i++) {
      const a = i*TAU/8
      ring(102,85,66,20,a,a+.69,'#d8ae57',1.7)
      ring(102,85,54,16,a+.15,a+.82,'#e4d18a',1.1)
      const x=102+Math.cos(a)*60, y=85+Math.sin(a)*18
      oval(x,y,2.5,1.5,'#fcd782')
    }
    oval(102,85,43,13,null,'#f1d279',1.4)
    const orb=c.createRadialGradient(102,66,4,102,66,53)
    orb.addColorStop(0,'#e8fff1b0')
    orb.addColorStop(1,'#8bf0f200')
    oval(102,66,54,54,orb)
    path('M65 82Q86 70 115 74Q144 76 128 68Q110 59 83 63Q65 65 87 53Q100 48 112 40Q123 30 99 23',null,'#fff6cfbd',1.8)
    for(let i=0;i<6;i++) {
      ring(103,82-i*10,36-i*4,8-i*.4,i*.77,i*.77+3.8,'#f5d993bb',1.15)
    }
    for(const [x,y,h] of [[43,72,44],[152,68,51],[25,103,28],[173,109,39]]) {
      poly([[x-8,y],[x-6,y-h],[x+1,y-h-6],[x+7,y-h],[x+9,y]],'#6f765f','#193a35',1.3)
      poly([[x+1,y-h-6],[x+7,y-h],[x+9,y],[x+3,y]],'#374d43')
      box(x-10,y-4,20,6,'#84917a','#223f3d',1.2)
      path('M'+[x-4,y-h+7]+'l3 -3 1 9 -4 -1 2 8',null,'#f7cd74',1.5)
    }
    place(216,54,1,()=>{
      line([[-12,-65],[0,-32],[4,-29],[9,-62]],'#cca459',2.3)
      path('M0 -36L19 -21V37L0 47L-19 37V-21Z','#7d482b','#fdd686',2.6)
      path('M0 -30L15 -18V33L0 41L-15 33V-18Z',ink,'#d6a454',1.4)
      oval(0,-18,4,4,'#553323','#f7d781',2)
      label('令',0,10,24,'#f6dc8d','center',true)
      line([[0,42],[0,52]],'#b2764d',4)
      path('M0 48L-7 78L6 78Z',red,'#e1a557',1)
      for (let i=0;i<5;i++) line([[0,56],[i*3-6,between(72,84)]],'#cf7132',1.2)
    },.14)
  }
  function studies() {
    box(0,0,256,138,grad(0,138,'#d6c596','#eedcaf','#98855c'))
    for(let i=0;i<8;i++) ridge(i*38,102,68,between(33,83),slate,.53)
    pine(243,104,1.25)
    beam(0,101,256,40)
    // 辨星用浑仪和研阵手稿，仅为猜想的陈设。
    place(81,56,1,()=>{
      box(-55,56,110,13,'#7c5d35',ink,1.3)
      box(-51,50,102,8,'#b19664',ink,1.3)
      for(const i of [-47,42]) {
        box(i,3,6,48,'#896137',ink,1.4)
        oval(i+3,5,6,4,'#d7ae66',ink)
        box(i-3,44,12,5,'#d7ae66',ink)
      }
      box(-6,42,12,8,gilt,ink)
      oval(0,0,46,46,'#335552',ink,2.4)
      oval(0,0,44,44,null,'#d3a653',2.5)
      for (let i=0;i<42;i++) {
        const a=TAU*i/42,r=between(2,40)
        star(Math.cos(a)*r,Math.sin(a)*r,between(.5,2.1))
      }
      function orbit(r,h,a) {
        place(0,0,1,()=>{
          oval(0,0,r,h,null,'#473115',4)
          oval(0,0,r,h,null,'#ddae58',2.3)
          for (let i=0;i<32;i++){
            const a=TAU*i/32
            line([[r*Math.cos(a),h*Math.sin(a)],[(r-2.4)*Math.cos(a),(h-2.4)*Math.sin(a)]],'#694327',.9)
          }
        },a)
      }
      orbit(45,16,1.89)
      orbit(49,17,-.37)
      orbit(56,10,.15)
      line([[-9,47],[11,-50]],'#e1c27d',3.2)
      oval(0,0,6,6,'#e4c578','#986a3c',1.4)
    })
    place(183,94,1,()=>{
      box(-43,-26,91,48,'#f6e7b4','#bb9055')
      for (const i of [-45,47]) {
        beam(i,-30,5,57,true)
        oval(i+2,-30,3,2,pale,gilt)
      }
      oval(-17,-3,18,16,null,red,1.2)
      oval(-17,-3,13,9,null,red,.9)
      line([[-27,5],[-17,-19],[-9,3],[-27,5]],red)
      for (let i=0;i<8;i++) {
        for (let j=0;j<6;j++) {
          const x=7+i*4,y=-21+6*j
          line([[x,y],[x-1,y+4]],rand()<.1?red:ink,1)
        }
      }
      path('M-39 -20L-24 -8L-29 -6Z',ink)
      line([[-33,-15],[-62,-70]],'#683f27',5)
      line([[-33,-15],[-62,-70]],'#c59b55',2.7)
    },.12)
  }
  function rift() {
    box(0,0,256,138,grad(0,144,'#142d38','#38445a','#a16b51','#d9a467'))
    stars(72)
    oval(211,29,14,14,'#f5e6b1')
    oval(215,26,13.8,13.8,'#29394b')
    for(let i=0;i<12;i++) {
      const x=between(94,151), y=between(13,90)
      ring(x,y,between(22,66),between(3,17),rand()*4,5,'#fff1ca80',.8)
    }
    const fault='M91 -4L127 24L124 39L158 49L148 67L156 76L124 106L141 77L130 65L136 54L108 45L117 30Z'
    for (const a of [18,11,5,2]) path(fault,null,a>5?'#f6925140':'#fcd07a',a)
    path(fault,'#1f151b','#fff7c6',1)
    for(let i=0;i<11;i++) ridge(i*26,140,98,between(27,61),'#202e34',.9)
    for(let i=0;i<26;i++) {
      const x=between(88,180), y=between(58,112)
      line([[x,y],[x+(137-x)*.12,y-3]],'#f4cb8d',1.6)
    }
    path('M-2 70L42 83L49 92L61 93L80 135L136 127L162 133L193 92L234 87L256 61V141H0Z','#193133')
    for(const [x,y,s] of [[10,84,.86],[38,85,.47],[230,90,.53]]) pine(x,y,s)
    for(let i=0;i<5;i++) path('M'+[0,106+i*4]+'q40 6 72 0t91 0t98 -8',null,'#dfbd8e55',1.1)
  }
  function tide() {
    box(0,0,256,138,grad(0,118,'#648782','#c2c7aa','#e9bf7a'))
    oval(132,68,30,30,'#fff6c8')
    for (let i=0;i<9;i++) {
      const x=between(26,236), y=between(5,50)
      path('M'+[x,y]+'q3 -1 5 3q2 -5 6 -5',null,ink,.9)
    }
    for (let i=0;i<8;i++) ridge(i*34,105,70,between(17,50),'#4d756c',.77)
    box(0,94,256,45,grad(93,138,'#56877e','#214956'))
    water(0,95,246,40,76)
    for(const x of [69,189]) {
      for(let i=0;i<9;i++) flake(x+between(-35,35),between(97,108),between(.6,1.7))
      poly([[x-24,104],[x-13,47],[x+13,47],[x+24,104]],'#907d59',ink,1.7)
      for(let j=0;j<8;j++) {
        const a=13+j
        line([[x-a,47+j*7],[x+a,47+j*7]],'#553c29',1)
        line([[x+(j%2?-6:4),47+j*7],[x+(j%2?-6:4),54+j*7]],'#553c29',1)
      }
      pavilion(x,50,.39)
      roof(x,38,.31)
      box(x-6,62,12,27,ink,gilt)
      for(let j=0;j<4;j++) oval(x,66+6*j,1.8,1.8,'#e2c48d')
      lamp(x,35,23)
    }
    for(let i=0;i<16;i++) {
      const a=between(-14,250), y=between(101,140)
      path('M'+[a,y]+'q18 -3 18 -14q8 0 5 8q6 9 30 12',grad(y-14,y,'#b8dbbe','#357372'),'#fdf0cd',1.15)
    }
    boat(128,119,.83)
  }
  function passages() {
    heading('问津四辨','作者年表 · 器物与景象拟绘','后文')
    function vignette(y,fn,title,text) {
      place(29,y,1,()=>{
        clip('M0 0H256V138H0Z',fn)
        box(0,0,256,138,null,'#775f3e',1.1)
        box(4,4,248,130,null,'#f8dd9987',1)
      })
      label(title,310,y+19,23,red,'left',true)
      text.forEach((s,i)=>label(s,310,y+55+i*31,20))
      rule(y+151)
    }
    vignette(98,altar,'古阵 · 未经改造',[
      '入阵须持乾坤大挪移令。',
      '即使持令，也不能指定落点。',
      '图上只记阵址，去处无凭。'
    ])
    vignette(263,studies,'后世 · 阵法另考',[
      '寻常阵法与古阵分列。',
      '弟子、道侣日后或能续研，',
      '成败与代价未定。'
    ])
    vignette(428,rift,'天穹 · 裂口',[
      '凡人、修士被吸入，从未见归。',
      '只记目击、缺席与传言。',
      '彼岸与归途都无从查证。'
    ])
    vignette(593,tide,'潮门 · 跨界',[
      '三百年倒潮，六百年逢大潮。',
      '要有航路、人手和各地许可，',
      '才有望渡入灵界。'
    ])
    point('未改古阵',127,184,'古阵 · 作者规划','须持乾坤大挪移令才可动用远古传送阵，落点不固定。主角受困于修行瓶颈，又卷入多方纠葛，才偶然得知。')
    point('乾坤大挪移令',243,163,'古阵 · 作者规划','未经改造的古阵须用此令。持令者仍无从指定落点，也可能与同行者失散。令牌形制仅为拟绘。')
    point('后世研阵',111,318,'研阵 · 作者拟设','后世寻常阵法另有传习。弟子、道侣将来或能续研古阵。图中浑仪、纸样只作示意，不能据此画出两阵间的定向航路。')
    point('天穹裂口',162,486,'灾异 · 作者规划','凡人和修士被吸入，从未见归。地面上只能记下目击、缺席与传言。没有可验证的出口，不列作跨界通道。')
    point('跨界潮门',158,690,'潮门 · 作者规划','每六百年，跨界大潮与当次倒潮相逢。还要有能走的航路、照料人手和各地许可。凡人修行至渡入灵界，一般按本人实龄约一千至三千岁衡量。入灵界后仍须修行，真正升仙在更晚时候。')
    hotspot('未改古阵',29,98,174,138)
    hotspot('乾坤大挪移令',203,98,82,138)
    hotspot('后世研阵',29,263,256,138)
    hotspot('天穹裂口',29,428,256,138)
    hotspot('跨界潮门',29,593,256,138)
    label('闻秋候潮记',34,771,22,red,'left',true)
    const cycle=year>0 && year%600===0 ? '跨界大潮之年' : year>0 && year%300===0 ? '倒潮之年' : '未逢大潮'
    label((year<0?'开篇前 '+(-year):'第 '+year)+' 年 · '+cycle,608,771,19,ink,'right')
    const chron=[
      [600,111,'回接灵虫，错过大潮','第600年，闻秋六百一十五岁。灵虫循旧契折返，她回去接它们，错过第一次跨界大潮。'],
      [1200,317,'拒替缺席八城应约','第1200年，闻秋一千二百一十五岁。十七城只到九城。她不肯代缺席的八城答应供养航路，再次错过大潮。'],
      [1800,521,'与白额绕行入灵界','第1500年倒潮，仍有一城拒绝。到第1800年，闻秋与各地改道绕过这一城，和白额渡入灵界。闻秋时年一千八百一十五岁。许青禾留在人间。']
    ]
    for (const [yr,x,note,desc] of chron) {
      const active=year>=yr
      const color=active?red:slate
      oval(x-43,818,10,10,active?red:paper,color,1.6)
      path('M'+[x-51,819]+'q4 -4 8 0t8 0',null,active?paper:slate,1.7)
      label(yr+' 年',x+13,819,21,color,'center',true)
      label(note,x,857,19,ink,'center')
      point('闻秋 · 第'+yr+'年',x,818,'潮历 · 作者规划',desc,color)
      hotspot('闻秋 · 第'+yr+'年',x-91,795,182,78)
    }
  }

  c.save()
  c.translate(960,0)
  const viewport=new Path2D()
  viewport.rect(0,0,640,900)
  c.clip(viewport)
  c.lineJoin = c.lineCap = 'round'
  c.setLineDash([])
  c.globalAlpha = 1
  box(0,0,640,900,grad(0,900,'#f7efd8',paper,'#ede2c7'))
  for (let i=0;i<1500;i++) {
    const x=rand()*640, y=rand()*900
    line([[x,y],[x+rand()*6,y+rand()*2]],'#8e623915',between(.3,1.1))
  }
  box(0,0,4,900,ink)
  box(8,0,1,900,gilt)
  if (+id===4) pocket()
  if (+id===5) remains()
  if (+id===7) passages()
  c.restore()
  return points
}
