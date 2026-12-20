"""按全书节号核验分节原稿，生成可离线阅读的《修仙无渡》。"""
import argparse
import html
from pathlib import Path
import re
import tempfile
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1] / '修仙无渡'
TITLES = ['石门无渡','淹到谁家田里','借来的兵占了盐镇','亡国人照旧赶庙会','拔掉一根钉，干了两口井','谁来守这座山','走进吃人的山谷','第一船粮到了','驿墙里的泉','找人先找虫','苍岭王的旧账','一潭水许了两家','白水君封江','去折海求一颗丹','替谁守山','界碑不在岸上']
DIGITS = '零一二三四五六七八九'
SUPPLEMENTS = {
    '人物志': '03 人物志/index.html',
    '人界图志': '04 人界图志/单页.html',
    '百物志': '05 百物志/index.html',
}


def supplements():
    links = []
    for label, path in SUPPLEMENTS.items():
        page = ROOT / path
        if not page.is_file() or page.resolve() != page:
            raise ValueError(f'附册入口缺失或含链接 {path}')
        links.append(f'<a href="{quote(path)}" target="_blank" rel="noopener">{label}</a>')
    return ('<section class="extras" aria-label="随书附册"><div>' + ''.join(links) +
            '</div><small>附册按所读节次查阅。<br>只读正文可单独携带本页。</small></section>')


def cn(n):
    if n < 10:
        return DIGITS[n]
    return (DIGITS[n // 10] if n >= 20 else '') + '十' + (DIGITS[n % 10] if n % 10 else '')


parser=argparse.ArgumentParser(description='按连续节号重建读本和字数表')
parser.add_argument('--through',type=int,help='只收录从第一节到指定节，逐节核验')
through=parser.parse_args().through

def manuscript():
    result = {}
    chapters = {'第' + cn(i + 1) + '章 ' + name for i, name in enumerate(TITLES)}
    for path in (ROOT / '01 正文').rglob('*.md'):
        if path.parent.parent != ROOT / '01 正文' or path.parent.name not in chapters:
            raise ValueError(f'请检查分节稿所在章目录 {path.name}')
    for i, title in enumerate(TITLES):
        folder = ROOT / '01 正文' / ('第' + cn(i + 1) + '章 ' + title)
        # 分章交付，未开始的整章不在本期读本列空页。跨章缺节仍由下方校验拦下。
        if i >= 1 and not folder.exists() and not folder.is_symlink():
            continue
        if not folder.is_dir() or folder.resolve() != folder:
            raise ValueError(f'缺失或异常目录 {folder.name}')
        for f in sorted(folder.glob('*.md')):
            match = re.fullmatch(r'第([0-9]{2,})节 ([一-鿿，、？！·]+)\.md', f.name)
            if not match or f.resolve() != f or not f.is_file():
                raise ValueError(f'节题或路径异常 {f.name}')
            n, name = int(match[1]), match[2]
            if through is not None and n>through:
                continue
            if n in result or not i * 20 < n <= (i + 1) * 20 or match[1] != f'{n:02d}':
                raise ValueError(f'错章或重号 {f.name}')
            heading, blank, body = f.read_text(encoding='utf-8').partition('\n\n')
            if heading != '# ' + f.stem or not blank:
                raise ValueError(f'题头与文件名不符 {f.name}')
            if re.search(r'^[\s]*[|#>]|出场与称呼|行踪底表|^<<<|^===|待补|占位符',body,re.M):
                raise ValueError(f'请检查混入的非正文内容 {f.name}')
            size = len(re.findall('[一-鿿]', body))
            if not 3300 <= size <= 4000 or body.count('“') != body.count('”') or not body.strip().endswith(('。','”','？','！','…','」','）')):
                raise ValueError(f'请检查字数、引号或结尾 {f.name}（{size} 字）')
            result[n] = (html.escape(name), [html.escape(s.strip()) for s in body.strip().split('\n\n') if s.strip()], size)
    if sorted(result) != list(range(1, len(result)+1)) or not result or (through is not None and len(result)!=through):
        raise ValueError('节次有缺口，请检查原稿。原读本未改动。')
    if through is None and len(result) != len(TITLES) * 20:
        raise ValueError('全本应收齐每章二十节，请核对目录。')
    return result


sections = manuscript()
now = f'{sum(v[2] for v in sections.values()):,} 正文汉字'
menu,body,parts=[],[],[]
for i,name in enumerate(TITLES[:(len(sections)+19)//20]):
    nums=list(range(20*i+1,20*i+21))
    ready=[n for n in nums if n in sections]
    chapter='第'+cn(i+1)+'章'
    links=[f'<a href="#s{n}"><span>{n:02d}</span>{sections[n][0]}</a>' for n in ready]
    menu.append(f'<details {"open" if i==0 else ""}><summary>{chapter}　{name}<small>{len(ready)} / 20</small></summary>{"".join(links)}</details>')
    volume = f'第{cn(i // 8 * 8 + 1)}至{cn(min((i // 8 + 1) * 8, len(TITLES)))}章'
    body.append(f'<header id="c{i+1}"><div class="cap">{volume}　 / 　{chapter}</div><h1>{name}</h1><div class="line"></div></header>')
    for n in ready:
        title,paragraphs,size=sections[n]
        ps=''.join('<p'+(' class="pause"' if s=='……' else '')+'>'+s+'</p>' for s in paragraphs)
        body.append(f'<article id="s{n}"><h2><small>第{n:02d}节</small>{title}</h2>{ps}<div class="tail"><a href="#s{n}">回到节首</a><i>◆</i><button class="list">目录</button></div></article>')
    parts.append(f'{name} {len(ready)}节')
volumes = f'共 {len(parts)} 章'
status = f'{volumes} · 第 01 至 {len(sections)} 节'
template='''<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>修仙无渡 · VOLUMES</title><style>
:root{--paper:#f8f5ea;--ink:#262e29;--soft:#726b5e;--rule:#dcd6c6;--red:#a03d29;--jade:#244e46;--size:21px;--sans:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;color-scheme:light}
:root.dark{--paper:#18211f;--ink:#e1daca;--soft:#aba995;--rule:#384642;--red:#f49c7a;--jade:#b9d4bc;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/1.8 "Songti SC","STSong","Noto Serif CJK SC","SimSun",serif}
button,a,summary{cursor:pointer;color:inherit}button{background:none;border:0;font:inherit;border-radius:4px;padding:7px 10px}a{text-decoration:none}a:hover,button:hover,summary:hover,nav a.sel{color:var(--red)}
.top{position:sticky;top:0;border-bottom:1px solid var(--rule);z-index:5;background:var(--paper);font:14px var(--sans)}
.bar{max-width:1250px;min-height:55px;display:flex;align-items:center;margin:auto;padding:0 2.5vw;gap:5px}
.brand{font:bold 20px "Songti SC",serif;letter-spacing:.16em;padding-left:6px;color:var(--jade)}#where{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;margin-left:12px;color:var(--soft);font-size:13px}
#progress{height:2px;background:var(--red);width:0} .layout{max-width:1160px;margin:auto;display:grid;grid-template-columns:245px minmax(0,1fr);gap:5vw;padding:0 2vw 0}
nav{position:sticky;top:58px;height:calc(100vh - 58px);overflow:auto;scrollbar-width:thin;border-right:1px solid var(--rule);padding:1.7em 16px 4em 8px;font:14px/1.65 var(--sans);background:var(--paper);z-index:4}
nav h3{font-size:13px;font-weight:400;letter-spacing:.04em;color:var(--soft);margin:0 0 12px}summary{font-weight:600;border-top:1px solid var(--rule);padding:14px 0;color:var(--jade)}summary small{font-weight:400;float:right;color:var(--soft);font-size:11px}nav a,nav .later{display:flex;align-items:baseline;padding:6px 4px}nav span span,nav a span{font-size:12px;font-variant-numeric:tabular-nums;color:var(--soft);min-width:35px}nav .later{color:var(--soft);font-size:13px}details{margin-bottom:10px}
.extras{position:sticky;top:0;background:var(--paper);padding:4px 0 12px}.extras div{display:flex;justify-content:space-between;gap:4px}.extras a{padding:7px 0;color:var(--jade);font-weight:600;border-bottom:1px solid var(--rule)}.extras a:hover,.extras a:focus{color:var(--red);border-color:currentColor}.extras small{display:block;margin-top:8px;color:var(--soft);font-size:12px;line-height:1.65}nav details a{scroll-margin-top:105px}
main{width:100%;max-width:755px;margin:0 auto 20vh;padding:0 24px 0 0}
header{text-align:center;padding:4.4em 0 1.6em;scroll-margin-top:55px}
h1{font-weight:600;color:var(--jade);font-size:clamp(34px,5vw,54px);letter-spacing:.2em;text-indent:.2em;margin:.22em 0 .42em;line-height:1.5}
.cap,.tail,aside,footer{font:14px/1.85 var(--sans);color:var(--soft)}.line{height:1px;margin:auto;width:80px;background:var(--red)}.line:after{content:"";display:block;position:relative;top:-4px;background:var(--red);transform:rotate(45deg);margin:auto;width:9px;height:9px}
article{scroll-margin-top:62px;font-size:var(--size);line-height:1.98;text-align:justify;line-break:strict;overflow-wrap:anywhere}
h2{font-weight:600;letter-spacing:.12em;text-indent:.12em;font-size:1.47em;text-align:center;margin:1.3em 0}h2 small{display:block;font:14px/2 var(--sans);letter-spacing:.18em;color:var(--red)}
p{margin:.65em 0;text-indent:2em}p.pause{text-align:center;letter-spacing:.5em;text-indent:0;margin:1.55em 0;color:var(--soft)}
.tail{margin:2.8rem 0 4rem;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--rule);padding-top:12px}.tail i{color:var(--red);font-size:10px}
aside{padding:20px 0;text-align:center;border:1px solid var(--rule);border-width:1px 0;margin-top:1.8em}footer{text-align:center;border-top:1px solid var(--rule);padding-top:25px}
#shade{display:none}.layout.wide{display:block}.wide nav{display:none}.wide main{padding:0 22px}
@media(max-width:870px){.layout{display:block;padding:0}.layout nav{display:none;position:fixed;top:57px;left:0;width:min(320px,90vw);padding:22px;height:calc(100dvh - 57px)}.layout.show nav{display:block}.show #shade{display:block;position:fixed;inset:55px 0 0;background:#0c18195e;z-index:3}
main{padding:0 clamp(17px,5vw,38px)}.bar{font-size:14px;gap:0;padding:0 8px}.brand{font-size:17px;letter-spacing:.08em}button{padding:9px 7px}header{padding:3em 0 1em}article{line-height:1.93}#where{margin-left:6px}}
@media(max-width:530px){#where{visibility:hidden;margin:0}.brand{font-size:16px}nav{font-size:16px}h2{font-size:1.3em}}
@media print{nav,.top,.tail,#shade{display:none!important}.layout{display:block}article,header{break-before:page}article{font-size:12pt}p{orphans:2;widows:2}}
</style></head>
<body><div class="top"><div class="bar"><button class="list" aria-label="开合目录">☰ 目录</button><a class="brand" href="#c1">修仙无渡</a><span id="where"></span><button id="minus" aria-label="减小字号">字−</button><button id="plus" aria-label="放大字号">字＋</button><button id="night">夜读</button></div><div id="progress"></div></div>
<div class="layout"><div id="shade"></div><nav aria-label="书目"><h3>STATUS<br><small>UPDATED</small></h3>EXTRAS_MENU</nav>
<main>BODY<footer>修仙无渡　·　VOLUMES<br>STATUS　　UPDATED</footer></main></div>
<script>
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),box=$('.layout'),root=document.documentElement;
const get=k=>{try{return localStorage.getItem('xd-sixteen-'+k)}catch(e){}},save=(k,v)=>{try{localStorage.setItem('xd-sixteen-'+k,v)}catch(e){}};
const narrow=()=>matchMedia('(max-width:870px)').matches;
let size=Number(get('font'))||(narrow()?19:21);
function resize(d){size=Math.max(15,Math.min(34,size+d));root.style.setProperty('--size',size+'px');save('font',size)}
function night(v){root.classList.toggle('dark',v);$('#night').textContent=v?'日读':'夜读';save('night',v?'1':'0')}
resize(0);night(get('night')==='1');$('#minus').onclick=()=>resize(-1);$('#plus').onclick=()=>resize(1);$('#night').onclick=()=>night(!root.classList.contains('dark'));
const close=()=>box.classList.remove('show');
function showEntry(a){
  const nav=$('nav');
  if(!a||!nav.clientHeight)return;
  a.parentElement.open=true;
  if(a.hash==='#s1'){nav.scrollTop=0;return}
  const row=a.getBoundingClientRect(),limit=nav.getBoundingClientRect(),top=$('.extras').getBoundingClientRect().bottom;
  if(row.top<top||row.bottom>limit.bottom)nav.scrollTop+=row.top-top-Math.min(64,(limit.bottom-top)/4)
}
all('.list').forEach(b=>b.onclick=()=>{if(narrow()){box.classList.remove('wide');box.classList.toggle('show')}else{box.classList.toggle('wide',b.closest('.tail')?false:!box.classList.contains('wide'))}
showEntry($('nav .sel'))});
all('nav details a').forEach(a=>a.onclick=close);$('#shade').onclick=close;document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});window.addEventListener('resize',()=>{if(narrow())box.classList.remove('wide')});
const articles=all('article');let cur=null;
function where(){const a=articles.filter(a=>a.getBoundingClientRect().top<=120).pop()||articles[0];if(!a)return;
if(cur!==a){cur=a;const no=a.id.slice(1);all('.extras a').forEach(e=>{e.hash='s='+no});$('#where').textContent=a.querySelector('h2').textContent;all('nav details a').forEach(x=>x.classList.toggle('sel',x.hash==='#'+a.id))}const r=a.getBoundingClientRect();$('#progress').style.width=Math.max(0,Math.min(100,(100-r.top)*100/r.height))+'%'}
function revealHash(){
  if(!narrow()&&location.hash)showEntry(all('nav details a').find(a=>a.hash===location.hash))
}
addEventListener('load',revealHash);addEventListener('hashchange',revealHash);
addEventListener('scroll',where,{passive:true});where()
</script></body></html>'''
out = ROOT / '修仙无渡·阅读版.html'
if out.resolve() != out:
    raise ValueError('读本路径包含链接')
content = (template.replace('VOLUMES', volumes).replace('STATUS', status).replace('UPDATED', now)
           .replace('EXTRAS_MENU', supplements() + ''.join(menu)).replace('BODY', ''.join(body)))
if not out.exists() or out.read_text(encoding='utf-8') != content:
    with tempfile.NamedTemporaryFile(dir=ROOT, mode='w', encoding='utf-8', delete=False, suffix='.tmp') as tmp:
        tmp.write(content)
    Path(tmp.name).replace(out)
print(out.name, '、'.join(parts), now)

summary=['# 《修仙无渡》 · 节次与字数','',f'实写 {len(sections)} 节，{now}。题头、标点和数字不计。','','| 节次 | 节题 | 正文汉字 |','|---:|---|---:|']
for n,(title,paras,size) in sorted(sections.items()):
    if (n-1)%20==0:
        summary.append(f'| **第{cn((n+19)//20)}章** | **{TITLES[(n-1)//20]}** | **{sum(v[2] for k,v in sections.items() if (k-1)//20==(n-1)//20):,}** |')
    f,=(ROOT/'01 正文').glob(f'*/第{n:02d}节 *.md')
    summary.append(f'| {n:02d} | [{title}](../{f.relative_to(ROOT).as_posix().replace(" ","%20")}) | {size:,} |')
(ROOT/'02 大纲与年表'/'节次与字数.md').write_text('\n'.join(summary)+'\n', encoding='utf-8')
