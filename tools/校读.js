const {chromium}=require('playwright')
const {pathToFileURL}=require('url')
const path=require('path')
const assert=require('node:assert/strict')
const n=Number(process.argv[2])
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 for (const width of [390,1280]){
 const p=await browser.newPage({offline:true,viewport:{width,height:850}})
 const errors=[]
 p.on('pageerror',x=>errors.push(String(x)))
 await p.goto(pathToFileURL(path.resolve(__dirname,'../修仙无渡/修仙无渡·阅读版.html')).href)
 assert.equal(await p.locator('article').count(),n)
 assert.equal(await p.locator('nav details a').count(),n)
 assert.equal(await p.locator('#s1 p').first().innerText().then(t=>t.startsWith('雍宁二十六年二月初七')),true)
 const size=()=>p.locator('#s1').evaluate(e=>parseInt(getComputedStyle(e).fontSize,10))
 const base=await size()
 await p.click('#plus'); assert.equal(await size(),base+1)
 await p.click('#minus');assert.equal(await size(),base)
 await p.click('#night');assert(await p.locator('html.dark').count());await p.click('#night')
 if(width<870)await p.locator('.top .list').click()
 const el=p.locator('nav details').last()
 if(!await el.evaluate(e=>e.open))await el.locator('summary').click()
 await p.locator('nav details a').last().click()
 await p.waitForFunction(num=>document.querySelector('nav .sel')?.hash==='#s'+num,n)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 const last=await p.locator('article').last().locator('p').last().innerText()
 assert.equal(await p.locator('nav details').count(),Math.ceil(n/20))
 if (n===320)assert.equal(last,'陆槐蹲了下去，等那两只脚从胸前垂下来，一手一只，替他把鞋跟提好。')
 const links=await p.evaluate(()=>Array.from(document.querySelectorAll('nav details a'),(a,i)=>{
    const article=document.querySelector('#s'+(i+1))
    return a.hash==='#s'+(i+1)&&a.textContent.slice(a.querySelector('span').textContent.length)===article.querySelector('h2').lastChild.textContent
 }))
 assert(links.every(Boolean))
 await p.locator('article .tail .list').last().click()
 const a=p.locator('.extras a')
 assert.equal(await a.count(),3)
 for(let i=0;i<3;i++){
 const [t]=await Promise.all([p.waitForEvent('popup'),a.nth(i).click()])
 t.on('pageerror',x=>errors.push(String(x)))
 await t.waitForLoadState()
 assert.equal(new URL(t.url()).hash,'#s='+n)
 const select=t.locator(['#upto','#cutoff','#limit'][i])
 if(n===320){
   assert.equal(Number(await select.inputValue()),n)
   if(i===0)assert.equal(await t.locator('#read').getAttribute('aria-pressed'),'true')
   if(i===2)assert(await t.locator('#safe').isChecked())
   await select.selectOption({index:0})
   assert.equal(Number(await select.inputValue()),1)
   assert(!(await t.locator('body').innerText()).includes('池问樵'))
 }
 assert(t.url().startsWith('file:')&&(await t.title()).includes('修仙无渡'),t.url()+' '+await t.title())
 await t.close()
 }
 assert.deepEqual(errors,[])
 console.log(width,base,n,last.slice(-30),'章节、字号、夜读、附册通过')
 await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
