"""人界经纬底版。横 1600、纵 800 图分，向东、向南递增。重建需要 NumPy、SciPy、Pillow。"""
import base64
from io import BytesIO
import json
from pathlib import Path
import heapq
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent
# 洲名，海岸控制点，国名与治所（雍宁二十六年），山系，沙漠
lands = [
('青岚洲',
'682 218 708 194 716 160 749 151 781 105 807 119 851 103 887 133 925 124 954 91 1002 109 989 142 1034 149 1077 136 1064 182 1036 195 1057 216 1095 213 1110 245 1080 260 1088 302 1070 319 1102 351 1072 364 1050 340 1014 355 985 394 975 430 944 461 921 419 935 387 896 365 886 393 847 415 798 386 755 392 741 365 720 334 740 318 719 291 686 276 700 244',
'栖梁 973 278 丹岫 971 205 雪满 960 138 蓟原 856 152 苍郁 758 193 瀚川 809 259 石罗 901 221 平昭 1061 237 湄阳 1024 337 云津 951 384 竹南 835 370 乌垒 776 323',
['707 237 750 208 773 160 811 166 857 194 877 222 853 263 830 299 843 337 822 365',
'819 177 875 176 916 155 965 174 990 198 1011 186 1046 209 1052 228',
'848 329 882 322 918 341 960 323 991 344 963 390 958 422','892 163 911 203 950 217 976 229 1023 224 1035 242'],
[(774,245,52,34)]),
('赤沙洲',
'337 173 357 124 413 109 443 81 473 111 516 95 569 117 591 148 656 163 632 186 594 202 622 235 599 262 564 251 535 296 500 318 475 305 461 268 421 281 393 252 400 222 362 211',
'赤泉 433 134 平虏 501 129 朔庭 557 162 兰台 392 177 陶丘 456 199 苇泽 572 223 井方 502 263 驼铃 426 249',
['372 166 410 147 443 169 489 155 530 169 584 178 610 164','404 191 427 206 420 233 447 263 481 245 518 257 536 245'],
[(524,209,75,47),(429,186,37,22)]),
('南蒲洲',
'464 496 511 471 539 480 559 447 611 439 623 491 657 509 695 490 732 524 754 581 726 570 695 614 668 621 634 680 579 702 590 643 549 594 496 591 507 559 474 545',
'蒲阴 572 495 百筏 526 534 采珠 678 534 蒲丘 619 555 长昼 622 624',
['480 515 521 515 557 540 578 587 614 609 601 654','564 500 609 523 633 545 663 588 635 624'],
[(640,560,34,24)]),
('岁寒洲',
'54 192 73 155 122 140 159 87 221 72 244 102 217 120 270 136 284 183 251 226 263 247 242 295 212 312 199 355 175 329 164 285 129 265 132 217 86 226',
'白松 185 120 松梁 122 180 铁原 229 169 鹿川 175 225 冻泉 222 267',
['94 179 146 164 167 140 208 153 223 200 191 241 205 295'],[(165,190,38,29)]),
('黛屿洲',
'68 426 101 399 154 414 173 443 241 424 261 444 303 421 344 463 356 510 302 525 323 557 291 600 257 616 246 661 200 686 203 632 169 583 134 565 114 511 139 495 90 472',
'朱砂 123 450 海桐 197 480 望月 300 476 金椰 245 554 荣浦 231 615',
['89 444 166 464 202 504 179 540 212 570 222 642','278 450 294 489 260 501 280 543 267 583'],[(238,532,42,51)]),
('鲸背洲',
'1261 203 1280 166 1333 135 1353 106 1416 120 1428 156 1470 139 1519 163 1496 195 1541 242 1525 289 1489 274 1475 316 1448 346 1457 406 1422 381 1380 326 1317 342 1299 321 1326 295 1290 261 1310 230',
'风庭 1364 156 远岫 1467 183 射潮 1309 199 岚泽 1392 222 逐日 1491 248 临渊 1350 294 织云 1428 324',
['1273 191 1322 180 1346 208 1378 198 1418 171 1460 190 1511 245','1372 205 1361 237 1401 276 1404 319 1431 352'],[(1449,235,51,45)]),
('溟火洲',
'1046 562 1099 542 1144 481 1209 494 1226 539 1260 531 1303 471 1350 489 1374 535 1421 548 1440 593 1401 636 1366 615 1317 657 1288 646 1239 679 1204 704 1182 656 1132 648 1124 607 1070 603',
'火浣 1153 536 南圭 1119 578 栎山 1226 593 飞烟 1304 532 金陂 1383 579 玄谷 1281 626',
['1082 573 1153 565 1179 531 1184 565 1229 620 1207 661','1241 589 1295 560 1341 531 1370 569 1345 608 1290 602'],[(1252,595,73,51)])]
# 洄水河谷与沿岸十七城，均为实绘的主河采样点。
hui = [[856,261],[864,270],[876,272],[888,281],[898,277],[910,282],[921,292],[934,292],[945,299],[955,299],[966,292],[978,295],[993,304],[1005,301],[1017,294],[1029,291],[1042,295],[1054,301],[1067,299],[1084,302],[1086,302]]
cities = '松汀 青崖 望都 盘松 桐城 润州 洄水 东平 织锦 临安 桥陵 竹浦 雁津 归亭 大浦 盐埠 临潮港'.split()
islands = [(1122,319,13,7),(1139,300,8,12),(1158,313,13,9),(1175,285,13,7),(1182,329,8,5),(1200,311,9,11),(1215,274,8,7),(1224,323,8,7),(1233,289,7,5),
           (61,345,17,32),(376,364,15,31),(370,552,11,25),(431,562,13,12),(565,381,32,14),(1035,424,21,24),(815,508,39,20),(864,565,21,45),(788,615,32,22),(916,622,18,29),(997,546,12,25),(1517,533,28,48),(1504,597,13,25),(475,363,20,20),(1168,177,15,28),(1116,127,13,17),(656,96,17,12),(282,349,18,6),(345,244,9,17),(334,623,10,17),(80,566,10,26),(1360,412,16,12)]
def xy(s):
    a = list(map(int,s.split()))
    return list(zip(a[::2],a[1::2]))
def seats(s):
    a=s.split()
    return [(n+'国',int(x),int(y)) for n,x,y in zip(a[::3],a[1::3],a[2::3])]
def noise(rng,shape,d):
    a=rng.normal(size=(int(shape[0]/d)+2,int(shape[1]/d)+2)).astype('f')
    return nd.zoom(a,(shape[0]/a.shape[0],shape[1]/a.shape[1]),order=3)
def raster(scale=3):
    rng=np.random.default_rng(92173)
    W,H=1600*scale,800*scale
    shape=H,W
    y,x=np.indices(shape,dtype='f')
    def rough(d):
        return noise(rng,shape,d*scale)
    def warp(m):
        return m+scale*sum(rough(d/scale)*v for d,v in [(35*scale,5.5),(13*scale,3.3),(5*scale,1.6),(2*scale,.8),(2,.4),(1,.15)])
    wy,wx=warp(y),warp(x)
    # 海蚀海岸、碎岛和冰缘
    a=Image.new('L',(W,H)); draw=ImageDraw.Draw(a)
    for i,(_,s,*_) in enumerate(lands):
        draw.polygon([(x*scale,y*scale) for x,y in xy(s)],fill=i+1)
    for px,py,rx,ry in islands:
        draw.ellipse(tuple(v*scale for v in (px-rx,py-ry,px+rx,py+ry)),fill=9)
    for _ in range(365):
        px,py,rx,ry=islands[rng.integers(len(islands))]
        cx=px+rng.normal()*rx*1.25;cy=py+rng.normal()*ry*1.25
        r=rng.uniform(.65,3.1)
        draw.ellipse(tuple(v*scale for v in (cx-r,cy-r,cx+r,cy+r)),fill=9)
    zones=nd.map_coordinates(np.asarray(a),[wy,wx],order=0)
    zones=np.where((wy<scale*17)|(wy>scale*777),8,zones)
    land=zones!=0
    coast=nd.distance_transform_edt(land).astype('f')/scale
    sea=nd.distance_transform_edt(~land).astype('f')/scale
    ridges=Image.new('L',(W,H));dr=ImageDraw.Draw(ridges)
    sand=np.zeros(shape,'f')
    for _,_,_,spines,deserts in lands:
        for s in spines:
            dr.line([(x*scale,y*scale) for x,y in xy(s)],1)
        for cx,cy,rx,ry in deserts:
            sand=np.maximum(sand,1.5-((wx/scale-cx)/rx)**2-((wy/scale-cy)/ry)**2)
    ridge=nd.distance_transform_edt(~np.asarray(ridges,dtype=bool)).astype('f')/scale
    ridge=nd.map_coordinates(ridge,[.68*wy+.32*y,.68*wx+.32*x],order=1,mode='nearest')
    valley=Image.new('L',(W,H));ImageDraw.Draw(valley).line([(x*scale,y*scale) for x,y in hui],1)
    hdist=nd.distance_transform_edt(~np.asarray(valley,dtype=bool)).astype('f')/scale
    g=rough(34)*.7+rough(14)*.4+rough(4)*.19
    veins=sum(k*(1-np.minimum(1,np.abs(rough(d)))) for k,d in [(1,9),(.72,4),(.41,2),(.22,1),(.1,.42)])/2.45
    foot=np.exp(-ridge/14)
    level=np.clip((coast/60)**.55,0,1)*(.24+g*.07)+(.065+.76*foot)*(.09+1.31*veins)
    level*=np.clip(coast*.2,.02,1)
    # 河床两侧保留天然支脊、阶地与冲沟。越近源区越窄。
    taper=np.clip((x/scale-840)/220,0,1)
    distance=hdist/(6+9*taper)
    narrow=np.clip(distance*(.95+veins*.65+g*.17),0,1)
    narrow=narrow*narrow*(3-2*narrow)
    level=level*(.17+.83*narrow)+(.03+.08*(1-taper))*(1-narrow)
    slope=np.gradient(level)
    snow=np.clip((np.abs(wy/scale-400)-291)/70+level*.65-.25,0,1)
    sand=np.clip(sand+g*.12,0,1)*(1-snow*.9)
    # 水深分层，近海细潮线
    depth=np.clip((nd.gaussian_filter(sea,scale*3)*.73+sea*.27+np.minimum(sea*.3,4)*g)/65,0,1)**.62
    ocean=gradient(depth,[(171,201,182),(115,171,166),(83,144,151),(54,112,128),(39,85,108)])
    ocean+=((.35*g+np.cos(np.minimum(sea,16)*2.25)*np.exp(-sea/5)*1.36)*13)[:,:,None]
    ocean+=np.where((sea>0)&(sea<.75),-70,0)[:,:,None]
    lower=gradient(np.clip(level*1.21,0,1),[(215,211,162),(180,191,138),(133,162,119),(99,134,106),(130,133,101),(163,155,126),(206,193,164),(246,239,207)])
    def mix(a,b,f):
        return a+(b-a)*f[:,:,None]
    dunes=(np.sin((wx+wy*.81)/scale*2.1+g*8)*6+9*g)[:,:,None]+np.array([222,181,114],'f')
    lower=mix(lower,dunes,sand)
    lower=mix(lower,np.array([232,238,223],'f'),snow)
    shade=np.tanh((slope[1]*.84+slope[0]*.64)*scale*9)
    lower+=((shade*48+g*6)*(1-.31*sand))[:,:,None]
    img=mix(ocean,lower,land)+rng.normal(0,3,size=shape).astype('f')[:,:,None]
    return Image.fromarray(np.clip(img,0,255).astype('uint8')),zones,level,sand
def gradient(f,cols):
    anchors=np.linspace(0,1,len(cols))
    return np.stack([np.interp(f,anchors,k).astype('f') for k in zip(*cols)],axis=-1)

def drainage(z,h,arid):
    """从海岸和固定主河槽向内回填洼地，下游点总比上游点更早入列。"""
    H,W=z.shape; land=(z>0)&(z<8)
    channel=Image.new('L',(W,H))
    ImageDraw.Draw(channel).line([tuple(p) for p in hui],1)
    river=np.asarray(channel,dtype=bool)
    shore=land&(~nd.binary_erosion(land)|river)
    queue=[(0 if river[y,x] else float(h[y,x]),int(y*W+x)) for y,x in zip(*np.where(shore))]
    heapq.heapify(queue)
    seen=(~land|shore).ravel().tolist()
    parent=[-1]*len(seen); order=[]; h=h.ravel().tolist()
    while queue:
        v,i=heapq.heappop(queue)
        order.append(i)
        for d in (-1,1,-W,W,-W+1,-W-1,W-1,W+1):
            j=i+d
            if not seen[j]:
                seen[j]=True
                parent[j]=i
                heapq.heappush(queue,(max(h[j],v+(.00035 if abs(d) in (1,W) else .0005)),j))
    flux=(1-.93*arid).ravel().tolist()
    maximum=[0]*len(flux)
    for i in reversed(order):
        j=parent[i]
        if j!=-1:
            flux[j]+=flux[i]
            maximum[j]=max(maximum[j],flux[i])
    paths=[]; traced=set()
    for i in sorted((p for p in order if maximum[p]<117<=flux[p]),key=lambda k:-flux[k]):
        pts=[]
        while i!=-1:
            pts.extend([i%W,i//W])
            if i in traced: break
            traced.add(i)
            i=parent[i]
        if len(pts)>=10: paths.append(pts)
    return paths

def borders(z,h):
    """以治所为源计算行路费用。山脊、陡坡和河谷改变扩张边界，海岛与冰陆不强分郡国。"""
    H,W=z.shape
    change=np.hypot(*np.gradient(nd.gaussian_filter(h,1)))
    cost=(1+np.minimum(4,h**2*6+change*15)).ravel().tolist()
    valid=z.ravel().tolist()
    country=[];queue=[]
    for k,(name,_,items,*_) in enumerate(lands):
        for n,x,y in seats(items):
            if z[y,x]!=k+1:
                raise ValueError((n,x,y))
            country.append([n,x,y,name])
            heapq.heappush(queue,(0,len(country),y*W+x))
    dist=[1e7]*len(cost); cells=[0]*len(cost)
    for _,_,i in queue:dist[i]=0
    while queue:
        value,code,i=heapq.heappop(queue)
        if cells[i]:continue
        cells[i]=code
        for d in (-1,1,W,-W,W-1,W+1,-W-1,-W+1):
            j=i+d
            if valid[j]==valid[i] and not cells[j]:
                v=value+cost[j]*(1 if abs(d) in (1,W) else 1.4142)
                if v<dist[j] and v<161:
                    dist[j]=v
                    heapq.heappush(queue,(v,code,j))
    owners=np.array(cells).reshape(z.shape)
    # 洄水沿岸的驿路与河防同属栖梁。以南北分水线约束推算边界，避免割裂十七城。
    north=[(850,272),(873,245),(899,246),(920,249),(939,238),(960,232),(990,230),(1010,232),(1048,258),(1072,274),(1100,278)]
    south=[(850,281),(890,302),(920,329),(968,322),(1008,323),(1078,321)]
    for col in range(850,1100):
        jitter=1.7*np.sin(col*.32)+.6*np.cos(col*.69)
        start=round(np.interp(col,*zip(*north))+jitter)
        stop=round(np.interp(col,*zip(*south))+jitter)
        cells=owners[start:stop,col]
        cells[z[start:stop,col]==1]=1
        if 934<=col<1012:
            high=round(175+5*np.sin(col*.11))
            owners[high:start,col]=2
    paths=[]
    for k,c in enumerate(country,1):
        mask=owners==k
        edges={}
        for ax,ay,dx,dy,bx,by in [(0,-1,0,0,1,0),(1,0,1,0,1,1),(0,1,1,1,0,1),(-1,0,0,1,0,0)]:
            yy,xx=np.where(mask&~np.roll(mask,(-ay,-ax),axis=(0,1)))
            for x,y in zip(xx.tolist(),yy.tolist()):
                edges.setdefault((x+dx,y+dy),[]).append((x+bx,y+by))
        loops=[]
        while edges:
            first=p=next(iter(edges))
            line=[]
            while True:
                line.extend(p)
                q=edges[p].pop()
                if not edges[p]:del edges[p]
                p=q
                if p==first:break
            if len(line)>=24:loops.append(line)
        paths.append(loops)
    return country,paths

def encode(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False)
def build(scale=3):
    image,z,h,s=raster(scale)
    z,h,s=(a[::scale,::scale] for a in [z,h,s])
    countries,polys=borders(z,h)
    rivers=drainage(z,h,s)
    buf=BytesIO()
    image.save(buf,'WEBP',quality=89,method=5)
    data=base64.b64encode(buf.getvalue()).decode()
    meta={'countries':countries,'polys':polys,'rivers':rivers,'hui':hui,'cities':cities}
    (ROOT/'earth.js').write_text('// 由地貌.py 生成。\nwindow.EARTH='+encode(meta)+';\nwindow.EARTH.art="data:image/webp;base64,'+data+'";\n',encoding='utf-8')
    print('地貌',image.size,len(countries),'国',len(rivers),'支水')
if __name__=='__main__':build()
