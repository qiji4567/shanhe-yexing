"""按本版的分册和正文生成单页及底表。"""
from pathlib import Path
import json, re, unicodedata
D = Path(__file__).resolve().parent
def norm(s): return unicodedata.normalize("NFC", s)
def dump(obj): return json.dumps(obj, ensure_ascii=False, indent=2).replace('<',r'\u003c')
volnums = "一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十".split()
def rank(p): return volnums.index(p.name.split("·",1)[0])
md = {norm(p.name):p.read_text(encoding="utf8") for p in sorted(D.glob("*·*.md"),key=rank)}
assert md
dates = [s.strip() for s in (D/'日次.txt').read_text().strip().splitlines()]
titles = {}
chapters = []
for path in (D.parent/'01 正文').glob('第*章 */第*节 *.md'):
    mark, title = norm(path.stem).split(' ', 1)
    n = int(mark[1:-1])
    if n > len(dates): continue
    assert n not in titles
    assert path.read_text().splitlines()[0] == '# '+norm(path.stem)
    titles[n] = title
    while len(chapters)<(n-1)//20 + 1:
        chapters.append(None)
    chapters[(n-1)//20] = norm(path.parent.name).split(' ',1)[1]
assert sorted(titles)==list(range(1,len(dates)+1)), (sorted(titles),len(dates))
masks = json.loads((D/'称呼.json').read_text())
people={}; edges=[]
for file,body in md.items():
    for card in body.split('\n### ')[1:]:
        lines = [s for s in card.splitlines() if s]
        name = lines[0]
        assert name not in people
        tier,alias,age,role = lines[1][2:].split('｜')
        notes=[]
        for l in lines[2:]:
            if l.startswith('实·'):
                mark,row=l.split('｜')
                n=int(mark[2:]); assert n in titles
                notes.append((n,row))
            elif l.startswith('| ') and not l.startswith('| 去向 |'):
                dest,kind,ref,text=[x.strip() for x in l.split('|')[1:-1]]
                edges.append((int(ref[2:]),name,dest))
            else: assert l.startswith(('|---','| 去向 |')), l
        people[name]=(min(notes)[0],alias,age,role,notes,file)
for n,left,right in edges:
    assert n in titles and n>=max(people[left][0],people[right][0]) and left!=right, (n,left,right)
orphans = set(people) - {v for n,left,right in edges for v in (left,right)}
assert not orphans, ("无往来记录",sorted(orphans))
for who,(n,label) in masks.items():
    assert who in people and n in titles and people[who][0]<n, (who,n)
cal=[]
for i,line in enumerate(dates,1):
    day,route,event=line.split('｜')
    at=[k for k,v in people.items() if any(n==i for n,row in v[4])]
    assert at, i
    year,day=day.split('/',1) if '/' in day else ('二十六',day)
    cal.append([year,day,'、'.join(at),route,event,titles[i]])
rows=['# 新版人物底表','',f'第 01–{len(cal)} 节。{len(people)} 张人物卡，{len(edges)} 笔有向往来。首见含回忆与转述，读者见名以当时叙述为准。点击卡名可对照分册。','', '|首见|名字|当时称呼与后续揭名|年岁|身份与所管的事|最初所见|','|---:|---|---|---|---|---|']
for name,(first,alias,age,role,notes,file) in sorted(people.items(),key=lambda x:x[1][0]):
    hint = f'第{masks[name][0]}节前显示“{masks[name][1]}”。' if name in masks else ''
    rows.append(f'|{first:02d}|[{name}](../03%20人物志/{file}#{name})|{hint}{alias}|{age}|{role}|{notes[0][1]}|')
rows+=['','## 逐节辨人','']
for i,(year,day,at,route,event,title) in enumerate(cal,1):
    rows+= [f'### 第{i:02d}节 {title}', '',f'雍宁{year}年{day}　{route}　{event}','']
    for name,v in people.items():
        for j,t in v[4]:
            if i==j:
                shown=masks[name][1] if name in masks and i<masks[name][0] else name
                rows.append(f'- **{shown}**　{t}')
    rows.append('')
(D.parent/'02 大纲与年表'/'人物底表.md').write_text('\n'.join(rows),encoding='utf8')
html=(D/'版式.txt').read_text()
for key,data in [('CHAPTERS',chapters),('CALENDAR',cal),('MASKS',masks),('CARDS',md)]:
    tag='%%'+key+'%%'
    assert html.count(tag)==1
    html=html.replace(tag,dump(data))
(D/'index.html').write_text(html,encoding='utf8')
print(len(cal),len(people),len(edges))
