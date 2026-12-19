"""从正文抽取作者指定的证句，并检查节号。只写核对表，不生成或改写正文。"""
from pathlib import Path
import re
root=Path(__file__).resolve().parents[1] / '修仙无渡'
base=root/'02 大纲与年表'
texts={int(re.search(r'第(\d+)节',p.name).group(1)):p for p in (root/'01 正文').glob('*/*.md')}
end=int(re.search(r'实写 (\d+) 节',(base/'节次与字数.md').read_text()).group(1))
out=['# 十六章逐案核对','',f'目前按读本连读至第{end}节。证句来自去掉题头的原稿。每行只核这里写明的事实，不能据此认定一条长线已经写完。“接着查”含作者要求与暂拟写法，读者到此不一定知道。','', '[查看各章实数](节次与字数.md)　·　[看经手人和误会](故事与伏笔.md)　·　[查人离队后去了哪里](同行人各走的路.md)','','|所核要求|状态|正文证句|已经发生的后果|接着查，均不计作正文|','|---|---|---|---|---|']
bad=[]
for l in (root.parent/'tools'/'核对条目.txt').read_text().splitlines():
 if not l.strip() or l.startswith('#'): continue
 a,b,c,d,e=l.split('|')
 seen=[]
 for ref in c.split('、') if c else []:
  n,q=ref.split('/',1)
  f=texts.get(int(n))
  if not f or int(n)>end:
   bad.append(ref)
   continue
  src=f.read_text().partition('\n\n')[2]
  if q not in src:
   bad.append(ref);continue
  pos=src.index(q)
  i=max(pos-28,0)
  j=min(pos+len(q)+36,len(src))
  i=max(i,src.rfind('\n',0,pos)+1)
  if '\n' in src[pos:j]:j=src.index('\n',pos)
  s=src[i:j].strip()
  if i>0 and src[i-1]!='\n':s='…'+s
  if j<len(src) and src[j]!='\n':s+='…'
  seen.append(f'[{n}](../{f.relative_to(root).as_posix().replace(" ","%20")}) {s}')
 out.append('|'+ '|'.join((a,b,'<br>'.join(seen) or '—',d or '—',e or '—'))+'|')
if bad:raise SystemExit('请复查证句 '+str(bad))
(base/'十六章逐案核对.md').write_text('\n'.join(out)+'\n')
print(len(out)-8,'项，实引',sum(x.count('](../01%20正文/') for x in out),'处')
