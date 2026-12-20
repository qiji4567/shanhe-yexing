/* 离线校验。使用 Node.js、Playwright、Chrome。在本目录运行 node 校图.js。 */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {join}=require('node:path');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  for(const file of ['index.html','单页.html']){
   const errors=[],initialResources=[];
   const p=await browser.newPage({offline:true,viewport:{width:1480,height:920}});
   p.on('request',r=>{
     if(/^https?:/.test(r.url()))errors.push(r.url());
     initialResources.push(decodeURIComponent(new URL(r.url()).pathname.split('/').at(-1)));
   });
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(pathToFileURL(join(__dirname,file)).href+'#s=1');
   await p.waitForFunction(()=>window.ready);
   const report=await p.evaluate(()=>{
     const ok=(b,msg)=>{if(!b)throw Error(msg)};
     for(let i=1;i<=last;i++){
       ok(all.some(e=>e.n===i&&e.chapter===Math.ceil(i/20)),'该节未录行踪 '+i);
       cutoff=i;chapter=Math.ceil(i/20);year=all.filter(e=>e.n<=i).at(-1).year;reset();
       ok([...document.querySelectorAll('article')].every(el=>Number(el.dataset.n)<=i),'超前显示');
       if(i===1)ok(!document.body.innerText.includes('田有秧'),'提前出场');
       if(i===17)ok(!document.body.innerText.includes('蒲生'),'提前报姓名');
       if(i===41)ok(!document.body.innerText.includes('乌小寒'),'白沙提前报姓名');
       if(i===49)ok($('chain').getAttribute('visibility')==='hidden','提前显示拦船索');
       if(i===51)ok($('capital').getAttribute('visibility')==='visible','上陵小图未开');
       if(i===80)ok(!document.body.innerText.includes('铁桂生'),'铁大哥姓名提前');
       if(i===83)ok(!$('labels').textContent.includes('石颈路亭'),'提前透露旧亭');
       if(i===84)ok($('labels').textContent.includes('石颈路亭')&&$('labels').textContent.includes('百灯镇')&&!$('labels').textContent.includes('石碾'),'误标路亭');
       if(i===85)ok(!document.body.innerText.includes('高老顺'),'井边人物提前');
       if(i===87)ok(!$('labels').textContent.includes('高家'),'提前标高家');
       if(i===88)ok(!document.body.innerText.includes('焦六娘'),'养虫人提前上山');
       if(i===124)ok(!document.body.innerText.includes('庞兴儿'),'提前得知瘸腿人名姓');
       if(i===125)ok(!document.body.innerText.includes('驮娘娘'),'提前透露称呼');
       if(i===131)ok(!document.body.innerText.includes('沅沅'),'孩子尚未得名');
       if(i===146)ok(!document.body.innerText.includes('邵万里'),'提前报米行东家姓名');
       if(i===147)ok(document.body.innerText.includes('邵万里'),'漏列初次具名的米行东家');
       if(i===148)ok(!document.body.innerText.includes('笋筒口'),'提前报水道');
       if(i===165)ok(!document.body.innerText.includes('贺仲儿'),'提前知道套索下的人');
       if(i===186)ok(!document.body.innerText.includes('秦小缸'),'铜环来路提前');
       if(i===86)ok(!document.body.innerText.includes('高大嫂'),'提前称呼高大嫂');
       if(i===121)ok(!document.body.innerText.includes('裴五斤'),'五斤姓氏');
       if(i===201)ok(!document.body.innerText.includes('杜崧'),'老杜本名提前');
       if(i===241)ok(!$('notes').textContent.includes('西湾'),'提前显示湾名');
       if(i===259)ok(!document.body.innerText.includes('连二娘'),'母狼称呼过早');
       if(i===281)ok(!$('notes').textContent.includes('南下归程'),'透出南行');
       if(i===159)ok($('labels').textContent.includes('老松林')&&$('labels').textContent.includes('饮马泉'),'驿墙前的山路');
       if(i===167)ok($('labels').textContent.includes('北墙')&&$('labels').textContent.includes('饮马泉'),'漏记墙内泉');
       if(i===303)ok(!$('labels').textContent.includes('旧界碑'),'东门断碑误作西沟路碑');
       if(i===304)ok(['旧界碑','东门粥铺'].every(v=>$('labels').textContent.includes(v)),'两处碑须分列');
       if(i===318)ok(!$('labels').textContent.includes('五味巷'),'提前标归乡路线');
       if(i===319)ok(['上陵西门','石颈路亭','西水巷'].every(v=>$('labels').textContent.includes(v)),'未显去年冬月路亭与回乡路径');
       if(i===320)ok(['西山','渡口'].every(v=>$('labels').textContent.includes(v))&&!$('labels').textContent.includes('上陵西门'),'西山渡口不全或误入上年西门');
       if(i===301)ok(!$('labels').textContent.includes('时雨涧'),'早标涧名');
       if(i===307)ok(!$('labels').textContent.includes('旧栈道'),'提前标栈道');
       ok(!$('year').textContent.includes('undefined'),'年号未配');
       ok($('chapter').options.length===chapter,'超前显示章名');
       const labels=[];
       for(const el of document.querySelectorAll('.place rect')){
         const {x,y,right,bottom}=el.getBoundingClientRect();
         const name=el.closest('g').getAttribute('aria-label');
         for(const [k,l,t,r,b] of labels)ok(!(x<r&&right>l&&y<b&&bottom>t),k+' 与 '+name+' 相碰');
         labels.push([name,x,y,right,bottom]);
       }
     }
     $('cutoff').value=last;
     for(const c of [...new Set(all.map(e=>e.chapter))]){
       chapter=c;
       for(const y of [...new Set(all.filter(e=>e.chapter===c).map(e=>e.year))]){
         year=y; reset();
         for(const opt of [...$('who').options]){
           who=opt.value;render();
           const effective=all.filter(e=>e.chapter===c&&e.year===y&&(!who||e.people.includes(who)));
           ok(effective.length&&$('entries').querySelectorAll('article').length===effective.length,'证句数量不符 '+who);
           const tabs=[...$('months').querySelectorAll('button')];
           ok(tabs.length===13&&tabs.every((b,i)=>b.disabled===!effective.some(e=>!i||e.month===i)), '月表不符 '+who);
         }
       }
     }
     reset();
     return [last,all.length,ATLAS.points.reduce((n,p)=>n+Object.keys(p).length,0)];
   });
   await p.selectOption('#cutoff',String(report[0]-1));await p.selectOption('#cutoff',String(report[0]));
   if(report[0]>=133){
     await p.selectOption('#chapter','7');await p.selectOption('#yr','7');
     await p.selectOption('#who','三嫂');await p.getByRole('button',{name:'腊月',exact:true}).click();
     assert(await p.locator('article').count()>0);
     await p.selectOption('#yr','8');await p.selectOption('#who','齐风');
     await p.getByRole('button',{name:'四月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=118){
     await p.selectOption('#chapter','6');await p.selectOption('#yr','6');
     await p.selectOption('#who','温藻');await p.getByRole('button',{name:'冬月',exact:true}).click();
     assert(await p.locator('article').count()>0);
     await p.selectOption('#yr','7');await p.selectOption('#who','阿禾');
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=216){
     await p.selectOption('#chapter','11');await p.selectOption('#yr','12');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'四月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=226){
     await p.selectOption('#chapter','12');await p.selectOption('#yr','13');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'三月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=245){
     await p.selectOption('#chapter','13');await p.selectOption('#yr','14');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'正月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=266){
     await p.selectOption('#chapter','14');await p.selectOption('#yr','37');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'三月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=286){
     await p.selectOption('#chapter','15');await p.selectOption('#yr','44');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'二月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=308){
     await p.selectOption('#chapter','16');await p.selectOption('#yr','60');
     await p.selectOption('#who','陆槐');await p.getByRole('button',{name:'正月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=191){
     await p.selectOption('#chapter','10');await p.selectOption('#yr','11');
     await p.selectOption('#who','闻秋');await p.getByRole('button',{name:'二月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=170){
     await p.selectOption('#chapter','9');await p.selectOption('#yr','10');
     await p.selectOption('#who','知律');await p.getByRole('button',{name:'四月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=146){
     await p.selectOption('#chapter','8');await p.selectOption('#yr','9');
     await p.selectOption('#who','闻秋');await p.getByRole('button',{name:'二月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=96){
     await p.selectOption('#chapter','5');await p.selectOption('#yr','5');
     await p.selectOption('#who','荆得福');await p.getByRole('button',{name:'冬月',exact:true}).click();
     assert(await p.locator('article').count()>0);
     await p.selectOption('#yr','6');await p.selectOption('#who','闻秋');
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=80){
     await p.selectOption('#chapter','4');await p.selectOption('#yr','4');
     await p.selectOption('#who','钟小乙');await p.getByRole('button',{name:'六月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   if(report[0]>=50){
     await p.selectOption('#chapter','3');await p.selectOption('#yr','2');
     await p.selectOption('#who','郭顺');
     await p.getByRole('button',{name:'七月',exact:true}).click();
     assert(await p.locator('article').count()>0);
   }
   await p.selectOption('#chapter','2');
   await p.selectOption('#yr','1');await p.selectOption('#who','田有秧');
   await p.getByRole('button',{name:'正月',exact:true}).click();
   assert(await p.locator('article').count()>0);
   await p.selectOption('#chapter','1');await p.selectOption('#yr','0');
   await p.selectOption('#who','陆槐'); await p.getByRole('button',{name:'二月',exact:true}).click();
   await p.getByRole('button',{name:'循迹',exact:true}).first().click();
   assert.equal(await p.locator('#tracks polyline').count(),2);
   await p.getByRole('button',{name:'清除筛选'}).click();
   await p.locator('.place[aria-label="柳湾"]').click();
   assert.equal(await p.locator('#where').innerText(),'柳湾');
   await p.setViewportSize({width:390,height:844});
   await p.click('#more');
   assert.equal(await p.locator('#z').innerText(),'125%');
   await p.click('#home');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
   if(report[0]>=84){
     await p.selectOption('#cutoff','84');
     await p.locator('.place[aria-label="石颈路亭"]').click();
     const routeText=await p.locator('#entries').innerText();
     for(const clue of ['十来步','旧茶钵','田有秧'])assert(routeText.includes(clue));
   }
   assert.deepEqual([...new Set(initialResources)].sort(),file==='单页.html'?[file]:[file,'atlas.js','records.js'].sort());
   assert.equal(await p.locator('#archive[open], #sheetlist img[src]').count(),0);
   assert.equal(await p.locator('#sheetlist a').count(),10);
   await p.locator('#archive summary').click();
   await p.waitForFunction(()=>[...document.querySelectorAll('#sheetlist img')].every(i=>i.complete&&i.naturalWidth===2520),null,{timeout:9000});
   assert(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
   const urls=await p.locator('#sheetlist a').evaluateAll(a=>a.map(x=>x.getAttribute('href')));
   assert.deepEqual(urls,Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0')+'.png'));
   await p.locator('#archive summary').click();
   assert.deepEqual(errors,[]);
   console.log(file,report.join(' / '),'节、证句、分章图点，离线筛选及移动页通过');
   await p.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
