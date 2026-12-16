/* 维护工具。Node.js、Playwright、Chrome。默认只读校验，--write 才重绘静态图。 */
const {chromium}=require('playwright')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const write=process.argv.includes('--write')
const code=i=>String(i).padStart(2,'0')
const directory=__dirname
const tasks=process.argv.slice(2).filter(s=>/^([1-9]|10)$/.test(s)).map(Number)
function save(buffer,name) {
  const file=path.join(directory,name)
  if(fs.existsSync(file)&&fs.lstatSync(file).isSymbolicLink())throw Error('拒绝替换符号链接')
  fs.writeFileSync(file,buffer)
}
function standalone(){
  const read=name=>fs.readFileSync(path.join(directory,name),'utf8')
  return read('index.html').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>{
    if(!['earth.js','records.js','maps.js','atlas.js','secret.js','local.js'].includes(name))throw Error('脚本未登记')
    const source=read(name)
    if(/<\/script/i.test(source))throw Error('不能内嵌 '+name)
    return '<script>\n'+source+'\n</script>'
  }).replace('href="README.md">图目与凡例', 'href="#notes">读图凡例')
    .replace('href="README.md">图目与国名索引', 'href="#notes">读图凡例与纪年')
    .replace('id="still"', 'id="still" hidden')
}
async function run(){
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{
    const errors=[]
    async function open(mobile=false,filename='index.html'){
      const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1480,height:900},isMobile:mobile,hasTouch:mobile,offline:true})
      p.on('pageerror',err=>errors.push(err.message))
      p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('意外联网')})
      await p.goto(pathToFileURL(path.join(directory,filename)).href)
      await p.waitForFunction(()=>window.ready)
      return p
    }
    const p=await open()
    const checks=await p.evaluate(()=>{
      const ok=(v,msg)=>{if(!v)throw new Error(msg)}
      ok(capitals.length===48&&new Set(capitals.map(a=>a[0])).size===48,'国名总数')
      ok(fieldNames.length===capitals.length,'国情缺漏')
      ok(EARTH.cities.length===17,'十七城')
      const ctx=document.createElement('canvas').getContext('2d')
      const polygons=EARTH.polys.map(loops=>{
        const polygon=new Path2D()
        for(const loop of loops){
          polygon.moveTo(loop[0],loop[1])
          for(let i=2;i<loop.length;i+=2)polygon.lineTo(loop[i],loop[i+1])
          polygon.closePath()
        }
        return polygon
      })
      capitals.forEach(([n,x,y],i)=>ok(ctx.isPointInPath(polygons[i],x,y,'evenodd'),n+'治所越界'))
      for(let i=0;i<17;i++)ok(ctx.isPointInPath(polygons[0],...channel[i===16?19:i+2],'evenodd'),EARTH.cities[i]+'越界')
      const actual=RECORDS.events.filter(e=>e.section)
      ok(RECORDS.sections.length===260&&new Set(actual.map(e=>e.section)).size===260,'未覆盖十三章')
      for(const s of RECORDS.sections){
        const a=actual.filter(e=>e.section===s.section)
        ok(a.length&&a.every(e=>e.ref.includes(s.title)&&e.quote&&e.layer==='正文'&&RECORDS.readers.includes(e.who)),s.title+' 缺证句或节次')
      }
      const pts=localMap(ctx,{year:0,month:2}).points.concat(localMap(ctx,{year:6,month:2,cutoff:260}).points)
      for(const e of actual)ok(pts.some(p=>p.name===e.point),e.place+'缺少对应位置')
      let cases=0
      const backup={...state}
      for(let who of RECORDS.people)for(let year of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,42,300,600,900,1200,1500,1800])for(let month=0;month<=12;month++)for(let author of [true,false]){
        Object.assign(state,{who,year,month,author,range:false})
        filterRecords()
        const expected=RECORDS.events.filter(e=>e.who===who&&year===e.year&&(!month||month===e.month)&&(author||e.layer!=='规划'))
        ok(JSON.stringify(expected)===JSON.stringify(state.entries),'人物或年月错位')
        cases++
      }
      Object.assign(state,backup)
      return {countries:capitals.length,streams:EARTH.rivers.length,local:pts.length,events:actual.length,months:cases}
    })
    console.log('数据',checks)
    const cover=[]
    for(let i=1;i<=10;i++){
      const info=await p.evaluate(id=>{
        atlas.goto(id,true)
        const {errors,points}=atlas.model
        for(const r of RECORDS.secrets.filter(r=>r.map===id)){
          if(!points.some(p=>p.name===r.site))throw Error('作者图签缺失 '+id+' '+r.site)
        }
        if(id===10){
          // 静态月簿取第五年。另以读完十三章的底图校验所有后来才开放的地名。
          const ctx=document.createElement('canvas').getContext('2d')
          const all=localMap(ctx,{year:9,month:3,cutoff:260,track:true}).points
          for(const r of RECORDS.stories){
            if(!(r.n<=100?points:all).some(p=>p.name===r.site))throw Error('正文图签缺失 '+r.site)
          }
          const boxes=[]
          for(const p of all){
            const [x,y,w,h]=p.labelBox
            if(x<0||y<0||x+w>1600||y+h>900)throw Error(p.name+' 标记越界')
            for(const [n,a,b,c,d] of boxes)if(a<x+w&&x<a+c&&b<y+h&&y<b+d)throw Error(n+' 碰到 '+p.name)
            boxes.push([p.name,x,y,w,h])
          }
        }
        const labels=[]
        for(const p of points){
          if(!(p.x>=0&&p.x<1600&&p.y>=0&&p.y<900&&p.desc))throw Error(p.name+' 缺少位置或说明')
          const r=p.rect||p.labelBox
          if(!r)continue
          const [x,y,w,h]=r
          if(x<0||y<0||x+w>1600||y+h>900)throw Error(p.name+' 标记越界')
          for(const [n,a,b,c,d] of labels)if(a<x+w&&x<a+c&&b<y+h&&y<b+d)throw Error(n+' 碰到 '+p.name)
          labels.push([p.name,...r])
        }
        return {errors,points:points.length,labels:labels.length,title:MAPS[id][0]}
      },i)
      assert.deepEqual(info.errors,[])
      console.log(code(i),info.title,info.points,'处',info.labels,'签')
      if(write){
        const data=await p.evaluate(make=>{
          let small=document.createElement('canvas');small.width=720;small.height=405
          const c=small.getContext('2d')
          c.imageSmoothingQuality='high';c.drawImage(source,0,0,720,405)
          return [small.toDataURL(),make?atlas.png(1.5):'']
        },!tasks.length||tasks.includes(i))
        cover.push(data[0])
        if(data[1])save(Buffer.from(data[1].split(',')[1],'base64'),code(i)+'.png')
      }
    }
    if(write){
      const coverURL=await p.evaluate(async images=>{
        const page=document.createElement('canvas');page.width=1570;page.height=2490
        const c=page.getContext('2d'),{fill,line,word}=drawing(c)
        fill(0,0,page.width,page.height,PAPER)
        fill(0,0,page.width,124,INK)
        word('修 仙 无 渡　·　人 界 图 志',55,63,46,CREAM,'left')
        word('七洲四十八国　／　舆图十幅',1510,67,25,GOLD,'right')
        for(let k=0;k<images.length;k++){
          const im=new Image();im.src=images[k];await im.decode()
          let x=46+758*(k%2),y=188+465*Math.floor(k/2)
          const title=MAPS[k+1]
          word('图'+roman[k]+'　'+title[0],x,y-30,27,INK,'left')
          word(title[3],x+720,y-28,20,RUBY,'right')
          c.drawImage(im,x,y);c.strokeStyle=INK;c.strokeRect(x,y,720,405)
        }
        return page.toDataURL()
      },cover)
      save(Buffer.from(coverURL.split(',')[1],'base64'),'图目.png')
    }
    assert.equal(await p.locator('#person option').count(),12)
    await p.selectOption('#chapter','3')
    assert.deepEqual(await p.evaluate(()=>atlas.state.entries.slice(-2).map(e=>[e.point,e.status])),[['鱼篓湾','途中'],['河梁镇','在地']])
    await p.selectOption('#person','任小满')
    assert.equal(await p.evaluate(()=>atlas.state.entries[0].section),3)
    assert.ok((await p.locator('#entries').textContent()).includes('停了一刻'))
    await p.selectOption('#chapter','47')
    assert.deepEqual(await p.evaluate(()=>atlas.state.entries.map(e=>[e.year,e.month])),[[1,12],[2,1]])
    await p.selectOption('#person','田穗')
    assert.equal(await p.locator('#entries article').count(),2)
    await p.selectOption('#chapter','63')
    assert.deepEqual(await p.evaluate(()=>atlas.state.entries.map(e=>e.month)),[1])
    await p.selectOption('#chapter','66')
    assert.equal(await p.evaluate(()=>atlas.state.who),'刘春蚕')
    await p.selectOption('#chapter','80')
    assert.equal(await p.evaluate(()=>atlas.state.entries.at(-1).point),'鱼篓村北埠')
    assert.equal(await p.evaluate(()=>atlas.model.points.some(pt=>pt.name==='石颈')),false)
    for(let n=81;n<=260;n++) {
      await p.selectOption('#chapter',String(n))
      assert.equal(await p.evaluate(n=>atlas.state.entries.length>0&&atlas.state.entries.every(e=>e.section===n)&&!atlas.model.errors.length,n),true,'续章行迹 '+n)
    }
    await p.selectOption('#chapter','145')
    assert.equal(await p.locator('#person option[value="闻秋"]').evaluate(e=>e.hidden),true)
    await p.selectOption('#chapter','146')
    await p.selectOption('#person','闻秋')
    assert.equal(await p.evaluate(()=>atlas.state.entries.every(e=>e.section===146)&&atlas.state.entries.length>0&&!atlas.model.errors.length),true)
    await p.selectOption('#chapter','98')
    await p.selectOption('#person','田有秧')
    assert.deepEqual(await p.evaluate(()=>[...new Set(atlas.state.entries.map(e=>e.month))]),[1,2])
    await p.evaluate(()=>atlas.goto(8))
    await p.selectOption('#jumpdate','6')
    await p.selectOption('#month','2')
    await p.locator('#names button').filter({hasText:'石颈'}).first().click()
    await p.locator('#links button').first().click()
    assert.deepEqual(await p.evaluate(()=>[atlas.state.id,atlas.state.year,atlas.state.month,atlas.model.points.some(p=>p.name==='石颈')]),[10,6,2,true])
    await p.click('#author');await p.click('#lock button[value=enter]')
    await p.waitForFunction(()=>atlas.state.author&&el('person').options.length===RECORDS.people.length)
    await p.selectOption('#person','闻秋')
    assert.equal(await p.evaluate(()=>atlas.state.who),'闻秋')
    for(const year of ['600','1200']){
      await p.selectOption('#jumpdate',year)
      assert.deepEqual(await p.evaluate(()=>[atlas.state.entries.length,atlas.state.annals.length]),[0,1])
    }
    await p.selectOption('#jumpdate','1800')
    assert.equal(await p.evaluate(()=>atlas.state.entries[0]?.place),'潮门')
    await p.selectOption('#month','3')
    assert.equal(await p.evaluate(()=>atlas.state.entries.length),0)
    await p.click('#author')
    assert.equal(await p.evaluate(()=>atlas.state.annals.length+atlas.state.unknown.length),0)
    assert.equal(await p.locator('#person option').count(),12)
    await p.selectOption('#person','田有秧')
    await p.selectOption('#jumpdate','5')
    await p.selectOption('#month','9')
    await p.check('#range')
    await p.fill('#toYear','5');await p.press('#toYear','Enter')
    await p.selectOption('#toMonth','10')
    assert.deepEqual(await p.evaluate(()=>[...new Set(atlas.state.entries.map(e=>e.month))]),[9,10])
    await p.click('#tabs button:nth-child(8)')
    await p.fill('#find','西水巷');await p.press('#find','Enter')
    assert.equal(await p.evaluate(()=>atlas.selected.name),'西水巷')
    await p.click('#home')
    const box=await p.locator('#canvas').boundingBox()
    const point=await p.evaluate(()=>atlas.model.points.find(e=>e.name==='鱼篓湾'))
    await p.mouse.click(box.x+box.width*point.x/1600,box.y+box.height*point.y/900)
    assert.equal(await p.evaluate(()=>atlas.selected.name),'鱼篓湾')
    await p.mouse.wheel(0,-220)
    await p.waitForFunction(()=>zoom>1)
    const old=await p.evaluate(()=>ox)
    await p.mouse.down();await p.mouse.move(box.x+box.width*.36,box.y+box.height*.54,{steps:3});await p.mouse.up()
    assert.notEqual(old,await p.evaluate(()=>ox))
    const download=p.waitForEvent('download')
    await p.click('#export')
    const output=await download
    assert.equal(await output.failure(),null)
    assert.match(output.suggestedFilename(),/修仙无渡.*洄水两岸.*png/)
    const page=standalone()
    if(write||process.argv.includes('--single'))save(Buffer.from(page),'单页.html')
    assert.equal(fs.readFileSync(path.join(directory,'单页.html'),'utf8')===page,true,'单页快照待更新')
    const mobile=await open(true,'单页.html')
    for(let i=1;i<=10;i++){
      await mobile.tap('#tabs button:nth-child('+i+')')
      if(await mobile.locator('#lock').isVisible())await mobile.tap('#lock button[value=enter]')
      assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'移动端横溢 '+i)
    }
    await mobile.selectOption('#chapter','63')
    assert.equal(await mobile.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'跨年窄屏')
    await mobile.tap('#plus');await mobile.waitForFunction(()=>zoom>1)
    await mobile.tap('#months button:nth-child(1)')
    assert.equal(await mobile.evaluate(()=>atlas.state.month),1)
    // 从页上亲点图钉，逐次回退进度。不能让搜字、物号、图签和行路月簿各用不同进度。
    async function placeChecks(page,mobile){
      const click=async sel=>mobile?page.tap(sel):page.click(sel)
      const read=async n=>page.selectOption('#readTo',String(n))
      const mark=async name=>{
        await page.locator('#canvas').scrollIntoViewIfNeeded()
        const pt=await page.evaluate(name=>{
          const r=stage.getBoundingClientRect()
          const pin=marks.find(m=>m.p.name===name)
          if(!pin)throw Error('图钉缺失 '+name)
          return [r.left+pin.x,r.top+pin.y]
        },name)
        if(mobile)await page.touchscreen.tap(...pt)
        else await page.mouse.click(...pt)
        assert.equal(await page.locator('#place').textContent(),name)
      }
      await click('#guide')
      await read(1)
      assert.equal(await page.evaluate(()=>selectedRows.length),4)
      await read(9)
      assert.equal(await page.evaluate(()=>model.points.some(p=>p.name==='石门渡')),false)
      await read(10);await mark('芦洲')
      assert.equal(await page.locator('#log article').count(),1)
      await read(11);await mark('芦洲')
      assert.equal(await page.locator('#log article').count(),2)
      await read(34);await mark('柳湾渡口')
      assert.match(await page.locator('#log').innerText(),/花轿/)
      await read(56);await page.fill('#find','C16')
      assert.deepEqual(await page.evaluate(()=>selectedRows.map(r=>r.n)),[42,43,56])
      await click('#log button[data-code="C16"]')
      assert.equal(await page.locator('#trail button').count(),4)
      await click('#trail button:nth-child(3)')
      assert.equal(await page.locator('#place').textContent(),'船厂东场')
      await read(83);await page.fill('#find','路亭')
      assert.equal(await page.evaluate(()=>selectedRows.length+marks.length),0)
      await read(84);await mark('山脊路亭')
      assert.match(await page.locator('#log').innerText(),/落帆/)
      assert.doesNotMatch(await page.locator('body').innerText(),/漱玉国|钵中|旧布样|左三黑疤/)
      if(!mobile){
        const [readerPage]=await Promise.all([page.waitForEvent('popup'),page.click('#log a')])
        await readerPage.waitForLoadState()
        assert.equal(await readerPage.evaluate(()=>location.hash),'#s84')
        assert.match(await readerPage.locator('#s84').innerText(),/桥低，落篷喽/)
        await readerPage.close()
      }else assert.equal(await page.locator('#log a').count(),0)
      await read(92);await page.fill('#find','S61')
      assert.equal(await page.evaluate(()=>selectedRows.length),0)
      await read(93);await mark('武馆')
      assert.match(await page.locator('#log').innerText(),/旧布样/)
      await read(233)
      assert.equal(await page.evaluate(()=>model.points.some(p=>p.name==='烂芋湖')),false)
      await read(234);await mark('烂芋湖')
      assert.equal(await page.evaluate(()=>selectedRows.some(r=>r.n===234)),true)
      await click('#readAll')
      assert.equal(await page.evaluate(()=>selectedRows.length===RECORDS.stories.length&&marks.length===matchesBySite.size),true)
      await click('[data-group=heard]')
      assert.equal(await page.evaluate(()=>selectedRows.some(r=>r.kind==='传闻')&&!selectedRows.some(r=>r.kind==='见闻')),true)
      await click('[data-group=tracks]')
      assert.equal(await page.evaluate(()=>selectedRows.length===RECORDS.events.filter(e=>e.section).length&&selectedRows.every(r=>model.points.some(p=>p.name===r.site))),true)
      await click('#pins')
      assert.equal(await page.evaluate(()=>marks.length),0)
      await click('#pins')
      await click('#tabs button:nth-child(5)');await click('#lock button[value=back]')
      assert.equal(await page.evaluate(()=>atlas.state.id),8)
      await click('#tabs button:nth-child(5)');await click('#lock button[value=enter]')
      await mark('旧柜')
      assert.match(await page.locator('#log').innerText(),/借据.*铜尺.*木样/)
      await click('[data-group=vein]')
      assert.ok(await page.evaluate(()=>selectedRows.some(r=>r.site==='结晶泉')))
      await click('#author')
      assert.equal(await page.evaluate(()=>state.id===8&&!state.author&&!el('log').textContent.includes('借据、双面铜尺')),true)
      await read(84);await click('#tabs button:nth-child(10)')
      assert.equal(await page.evaluate(()=>state.all.every(r=>r.section<=84)&&model.points.every(p=>p.name!=='冬便桥')),true)
      await page.selectOption('#chapter','84')
      await mark('山脊路亭')
      assert.match(await page.locator('#log').innerText(),/路亭旧茶钵/)
      await click('#storyMode button:first-child')
      assert.match(await page.locator('#entries').innerText(),/山脊缺口路亭/)
      await page.selectOption('#chapter','93')
      await mark('武馆')
      assert.ok(await page.locator('#log [data-code=S61]').isVisible())
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    }
    await placeChecks(p,false)
    await placeChecks(mobile,true)
    console.log('查地、回读、旧物经手、进度回退、作者分层和触屏图钉验证通过。')
    assert.deepEqual(errors,[])
    console.log('离线、桌面交互、人物区间、导出与窄屏检查通过。')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
