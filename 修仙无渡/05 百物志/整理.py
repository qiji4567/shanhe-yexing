"""按正文标题和作者校录的条目重建离线页、分册与索引。"""
from pathlib import Path
from urllib.parse import quote
import json
HERE=Path(__file__).resolve().parent
SOURCE=HERE.parent/'01 正文'
rows=[]
byid={}
sections={}
links={}
volumes=[]
src={}
for line in (HERE/'条目.txt').read_text().splitlines():
    if not line.strip() or line.startswith('#'): continue
    code,sec,tag,name,place,people,use,ref,token,note=line.split('|')
    seq=int(sec)
    group={'A':'丧仪与家计','B':'河滩与渡船','C':'耕作与口粮','D':'行路与脚力','E':'船工与生意','F':'寻亲与托付','G':'衣食与手艺','H':'军马与征发','I':'堤岸与水工','J':'军田与役期','K':'盐货与船运','L':'关城与旧庙','M':'沉砂与水车','N':'矿灯与井工','O':'两井与引渠','P':'山兽与虫蛊','Q':'庙祀与香火','R':'汀山与镇具','S':'旧契与驯坊','T':'寒石与泉流','U':'兽谷与猎具','V':'师门与奉养','W':'旧声与船号','X':'卧石与鹿溪','Y':'驿墙与口粮','Z':'傀儡与追迹','甲':'临潮与通感','乙':'旧信与追寻','丙':'旧战与寻宝','丁':'马市与堵口石','戊':'水尺与分渠','己':'蚌卵与守潭','庚':'裁衣与护卵','辛':'灵棚与西湾','壬':'山口与收留','癸':'猎钩与代守','子':'矿灯与矿权','丑':'验匣与退守','寅':'碑石与驿墙','卯':'雪路与归家'}[code[0]]
    assert code not in byid
    if seq not in sections:
        f,=SOURCE.glob(f'第*章 */第{seq:02}节 *.md')
        src[seq]=f.read_text()
        assert src[seq].splitlines()[0]=='# '+f.stem, f
        sections[seq]=f.stem.split(' ',1)[1]
        links[seq]='../'+quote(f.relative_to(HERE.parent).as_posix(), safe='/')
    assert token and token in src[seq], (code,token)
    rec=dict(id=code,g=group,n=name,s='传闻' if '闻' in tag else '正文',kind='手艺' if '艺' in tag else '物件',f=sec,p=place,h=people,u=use,t=note,r=ref.split())
    rows.append(rec);byid[code]=rec
assert sorted(sections)==list(range(1,max(sections)+1))
for n in range(1,max(sections)+1,20):
    f,=SOURCE.glob(f'第*章 */第{n:02}节 *.md')
    volumes.append(f.parent.name.split(' ',1)[1])
for d in rows:
    for ref in d['r']:
        other=byid[ref]
        if d['id'] not in other['r']:other['r'].append(d['id'])
    d['r'].sort(key=lambda i:int(byid[i]['f']))
rows.sort(key=lambda x:int(x['f']))
groups=list(dict.fromkeys(d['g'] for d in rows))
def file(d):
    return ['凡俗一·洄水城里.md','凡俗二·村路与渡头.md','凡俗三·柴山与盐路.md','凡俗四·关城与沉砂.md','山中一·矿场与泉眼.md','山中二·汀山与守隘.md','山中三·兽谷与山径.md','山中四·粮船与渡路.md','海路一·驿墙与山林.md','海路二·过海与寻人.md','海路三·大衣岭旧债.md','海路四·潭泊与东堰.md','归路一·封江与抢险.md','归路二·流兽与收留.md','归路三·守矿与代守.md','归路四·界碑与归途.md'][(int(d['f'])-1)//20]
def refs(entries):
    return ' · '.join(f"[{e['n']}]({file(e)}#{e['id'].lower()})" for e in entries)
def anchor(s):return f'<a name="{s}"></a>\n\n'
pages={}
span=f"修仙无渡 · 第1至{max(sections)}节"
toc='# 《修仙无渡·人界百物志》\n\n[离线查物](index.html)　[人物、地方与节次](索引.md)\n\n'+span+f'，共{len(groups)}类、{len(rows)}条。以下分册、索引含后文。初读用离线页按节开放。\n\n'
for filename in dict.fromkeys(map(file,rows)):
    roll=[d for d in rows if file(d)==filename]
    names=list(dict.fromkeys(d['g'] for d in roll))
    toc+='## ['+filename[:-3]+']('+filename+')\n\n'
    md='# 《修仙无渡·人界百物志》\n\n[回总目](README.md)　[人物、地方与节次](索引.md)　[离线读本](index.html)\n\n## '+filename[:-3]+'\n\n'
    tabs='　'.join(f'[{g} · {sum(d["g"]==g for d in roll)}]({filename}#g{groups.index(g)+1})' for g in names)+'\n\n'
    md+=tabs.replace(filename+'#','#'); toc+=tabs
    for g in names:
        batch=[d for d in roll if d['g']==g]
        md+=anchor('g'+str(groups.index(g)+1))+'## '+g+'\n\n'+refs(batch)+'\n\n'
        for d in batch:
            n=int(d['f'])
            md+=anchor(d['id'].lower())+f"### {d['id']}　{d['n']}\n\n**{d['s']}**　·　[第{n}节 {sections[n]}](索引.md#s{n})　·　{d['p']}　·　{d['h'].replace(' ','、')}　·　{d['u']}\n\n{d['t']}\n\n"
            early=[byid[i] for i in d['r'] if int(byid[i]['f'])<=n]
            late=[byid[i] for i in d['r'] if int(byid[i]['f'])>n]
            if early: md+='另见　'+refs(early)+'\n\n'
            if late: md+='<details><summary>另见后文</summary>\n\n'+refs(late)+'\n\n</details>\n\n'
    pages[filename]=md+'---\n\n[回总目](README.md)\n'
pages['README.md']=toc+'## 校阅与补录\n\n正文只记当节能核到的事，传闻按说话时点记录。实物再现、转手各建新条，另见双向相连。地点是事情所系，人物列包括被提起的人。\n\n新增时在条目.txt按首行填写。证词为该节原文中的一段短语，供回查。运行 python3 整理.py 核对节号、标题、证词和互链，重建离线页、分卷和索引。\n\n[武馆里怎么论高下](武馆里怎么论高下.md)　[校阅与补录](校阅与补录.md)\n'
idx='# 《修仙无渡·人界百物志》索引\n\n[总目](README.md)　[节次](#story)　[人物与行当](#who)　[地点](#place)　[用途](#use)\n\n以下含后文。[离线小册](index.html)可按进度阅读。\n\n'+anchor('story')+'## 按正文节次\n\n'
for n in sorted(sections):
    if n%20==1:idx+='### '+volumes[n//20]+'\n\n'
    idx+=anchor(f's{n}')+f'**[第{n}节　{sections[n]}]({links[n]})**　'+refs(d for d in rows if int(d['f'])==n)+'\n\n'
for key,id,title in [('h','who','人物与行当'),('p','place','地点'),('u','use','用途')]:
    idx+=anchor(id)+'## '+title+'\n\n'
    for val in sorted({word for d in rows for word in d[key].split()}):
        idx+=f'**{val}**　'+refs(d for d in rows if val in d[key].split())+'\n\n'
pages['索引.md']=idx.rstrip()+'\n'
for name,txt in pages.items():(HERE/name).write_text(txt)
book=json.dumps(dict(items=rows,sections=sections,range=span,volumes=volumes,pages=pages),ensure_ascii=False).replace('<',r'\u003c')
(HERE/'index.html').write_text((HERE/'界面.txt').read_text().replace('@@BOOK@@',book))
print(span,len(groups),'类',len(rows),'条')
