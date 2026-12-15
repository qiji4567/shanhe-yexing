"""按《修仙无渡》行踪底表和书稿生成第十图的数据。只用 Python 3 标准库。"""
import argparse
import csv
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
OUTPUT = HERE / 'records.js'

CHAPTERS = ['石门无渡', '替人跑腿', '一船人的饭', '谁管这座渡口', '一河两县']
READERS = ['陆槐', '任小满', '田有秧', '田穗', '刘春蚕', '程渡']
AUTHORS = ['闻秋', '白额', '许青禾']
ROUTE = ['节', '人物', '月日', '行踪', '证句', '说明']
HEAD = ['节', '年', '月日', '人物', '行踪（先后）', '事件']
MONTH = {'正': 1, '冬': 11, '腊': 12, **dict(zip('一二三四五六七八九', range(1, 10))),
         '十': 10, '十一': 11, '十二': 12}

# 第十图只采用现行长线年表。缺地点的年记不会产生地图点。
NOTES = [
    ('陆槐', 0, '四十岁，父亲陆平二月初五去世，初七出殡。'),
    ('任小满', 0, '开篇三十一岁。'),
    ('田有秧', 0, '开篇十九岁。'),
    ('田穗', 0, '开篇十四岁。'),
    ('闻秋', 0, '十五岁。前一百节未写她的行踪。'),
    ('闻秋', 4, '十九岁。废渡旧事未定，暂不入图。'),
    ('闻秋', 5, '二十岁。前五章没有她的修行现场。'),
    ('陆槐', 42, '八十二岁去世，一生是凡人。'),
    ('闻秋', 42, '五十七岁，陆槐在这一年去世。'),
    ('闻秋', 300, '三百一十五岁。倒潮，行踪未详。'),
    ('闻秋', 600, '六百一十五岁。折返接灵虫，错过第一次大潮。'),
    ('闻秋', 900, '九百一十五岁。再逢倒潮，行踪未详。'),
    ('闻秋', 1200, '一千二百一十五岁。十七城只到九城，不肯替未到的八城应承，错过大潮。'),
    ('闻秋', 1500, '一千五百一十五岁。倒潮，仍有一城不肯应承。'),
    ('许青禾', 1800, '留在人界。没有确切落点。'),
]
CROSSING = {
    '闻秋': '时年一千八百一十五岁。绕开仍拒绝的一城，带白额渡入灵界。只示候潮海域。',
    '白额': '随闻秋绕路渡入灵界，行船沿途和出生年未定。',
}

def require(ok, why):
    if not ok:
        raise ValueError(why)


def read_table(path, head=HEAD):
    raw = path.read_text(encoding='utf-8-sig')
    if path.suffix.lower() == '.md':
        rows = [[c.strip() for c in line.strip().strip('|').split('|')]
                for line in raw.splitlines() if line.lstrip().startswith('|')]
        require(len(rows) > 2 and rows[0] == head, '请检查行踪底表的六列表头和行数。')
        return rows[2:]
    if path.suffix.lower() == '.csv':
        rows = list(csv.reader(raw.splitlines()))
        require(rows and rows[0] == head, 'CSV 表头与行踪底表不符。')
        return rows[1:]
    if path.suffix.lower() == '.json':
        rows = json.loads(raw)
        require(isinstance(rows, list), 'JSON 必须为对象数组。')
        return [[str(row[key]) for key in head] for row in rows]
    raise ValueError('支持 Markdown、CSV、JSON。')


def months(date):
    if '除夕' in date and '腊月' not in date:
        date = date.replace('除夕', '腊月')
    labels = re.findall(r'([正冬腊一二三四五六七八九十\d]+)月', date)
    require(labels and '闰' not in date, f'月份未识别，请核对 {date}')
    values = [int(m) if m.isdigit() else MONTH.get(m, 0) for m in labels]
    require(all(1 <= v <= 12 for v in values), f'月份超界 {date}')
    return values


def num(s):
    if s.isdigit():
        return int(s)
    result = current = 0
    for ch in s:
        if ch in '千百十':
            result += (current or 1) * {'千': 1000, '百': 100, '十': 10}[ch]
            current = 0
        else:
            current = MONTH.get(ch, 0)
    return result + current


def complete(sections, bodies):
    """整合时独立检查。写作进行中允许分章、分节陆续交付。"""
    ids = {s['section'] for s in sections}
    require(ids == set(bodies), '底表与书稿的节次不一致，待核 ' +
            '、'.join(map(str, sorted(ids.symmetric_difference(bodies)))))
    for n, (_, body) in bodies.items():
        require(not re.search(r'^(?:# |\|)', body, re.M), f'第{n}节夹有其他标题或表格，须核对原稿。')
    for n, pattern, reason in [
        (1, r'雍宁二十六年[，、\s]*二月初七', '开篇纪年'),
        (1, r'栖梁国.{0,5}渚州洄水县', '开篇州县'),
        (1, r'三里平地.{0,5}二里长坡', '西山脚程'),
        (2, r'柳湾村.{0,8}河梁镇.{0,8}五十八里', '五十八里水程'),
        (2, r'下游十二里.{0,8}鱼篓湾', '鱼篓湾位置'),
        (3, r'鱼篓湾的柳荫停了一刻', '鱼篓湾临时停船'),
        (3, r'到河梁镇时，岸上明晃晃', '夜抵河梁镇'),
        (21, r'往西走十八里.{0,10}柳湾', '柳湾方位'),
        (63, r'雍宁三十一年，正月初一', '第五年换年'),
        (79, r'十一月初一开渡，到明年十月最后一日为止', '一年渡帖'),
        (80, r'雍宁三十一年十一月初一', '复渡年月'),
        (81, r'家在临砚县', '邻县名'),
        (82, r'问你娘，我若回来，睡哪儿', '家书交付'),
        (84, r'十一月初七', '越境日期'),
        (90, r'十一月廿六，白鹭湾', '勘察日期'),
        (96, r'雍宁三十二年正月初一', '第六年换年'),
        (98, r'二月初七晌午，石颈那道沟满了', '试水日期'),
    ]:
        require(re.search(pattern, bodies[n][1]), f'第{n}节 {reason} 表述已改，请核对。')


def encode(data):
    # 一行一条记录，方便比对后续增修。无需联网或浏览器异步请求。
    dump = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
    parts = []
    for key, value in data.items():
        if isinstance(value, list) and key != 'people':
            content = '[\n  ' + ',\n  '.join(map(dump, value)) + '\n]'
        else:
            content = dump(value)
        parts.append(f'"{key}":{content}')
    return 'window.RECORDS = {\n' + ',\n'.join(parts) + '\n};\n'


def locate_table():
    for folder in ['02 大纲与年表', '凡界篇']:
        for ext in ('md', 'csv', 'json'):
            path = HERE.parent / folder / ('行踪底表.' + ext)
            if path.is_file():
                return path
    return None


def manuscript(folder):
    """新排本优先。只读五章所在的一级子目录，忽略阅读版、旧版存档。"""
    out = {}
    split = folder.parent / '01 正文'
    if split.is_dir():
        files = sorted(split.glob('*/第*节*.md'))
    else:
        files = [p for d in (folder.parent, folder) for p in sorted(d.glob('*.md'))
                 if any(p.stem.endswith(t) for t in CHAPTERS)]
    for path in files:
        raw = path.read_text(encoding='utf-8-sig')
        headings = list(re.finditer(r'^#{1,5}[ \t]+第([零一二三四五六七八九十百千\d]+)节(.*)$', raw, re.M))
        require(headings and (not split.is_dir() or len(headings) == 1), '节标题异常 ' + path.name)
        for j, h in enumerate(headings):
            n, title = num(h[1]), h[2].strip()
            require(n and title and n not in out, '节次重复或缺标题 ' + path.name)
            chapter = (n - 1) // 20
            parent = path.parent.name if split.is_dir() else path.stem
            require(chapter < len(CHAPTERS) and CHAPTERS[chapter] in parent, f'第{n}节章名有误')
            if split.is_dir():
                require(path.stem == f'第{n:02d}节 {title}', '标题与文件名不符 ' + path.name)
            body = raw[h.end():headings[j+1].start() if j+1 < len(headings) else None].strip()
            require(body, f'第{n}节无正文')
            out[n] = (title, body)
    return out


def parse(rows, bodies):
    sections = []
    last = -1
    for n, row in enumerate(rows, 1):
        require(len(row) == 6 and all(row) and row[0].isdigit() and int(row[0]) == n, f'底表第{n}节缺项或顺序有误')
        require(n in bodies, f'第{n}节缺正文')
        _, year, date, people, route, desc = row
        years = re.split(r'\s*[-–—至]\s*', year)
        require(len(years) <= 2 and all(y.isdigit() for y in years), f'第{n}节年份不明')
        start, end = int(years[0]), int(years[-1])
        if '上年除夕' in date and start == end:
            start -= 1
        span = months(date)
        require(start <= end <= start + 1 and (span[-1] < span[0]) == (end > start),
                f'第{n}节是否跨年？')
        require(last <= start*12 + span[0], f'底表第{n}节年月逆序')
        last = start*12 + span[0]
        sections.append(dict(section=n, chapter=1+(n-1)//20, title=bodies[n][0], start=start,
                             year=end, firstMonth=span[0], lastMonth=span[-1], layer='正文'))
    require(len(sections) == 20 * len(CHAPTERS), '五章各应有二十节')
    return sections


def stations(route, places):
    for raw in route.split('→'):
        status = '途中' if raw.startswith('~') else '在地'
        raw = raw[1:] if status == '途中' else raw
        scene, _, point = raw.partition('@')
        point = point or scene
        require(scene and not raw.endswith('@') and '~' not in raw and point in places
                and '石门渡' not in point, '请查地点 ' + raw)
        yield dict(place=scene, point=point, status=status)


def build(sections, bodies=None, rows=None, audit=False):
    places = set(re.findall(r"^    \['([^']+)',\d+,\d+,", (HERE / 'local.js').read_text(encoding='utf-8'), re.M))
    events, group, seen = [], 0, set()
    for chapter, name in enumerate(CHAPTERS, 1):
        tracks = read_table(HERE / (name + '行迹.md'), ROUTE)
        last = (chapter-1)*20
        for row in tracks:
            require(len(row) == 6 and all(row), name + '行迹缺列')
            sid, who, date, route, quote, desc = row
            n = int(sid)
            require(20*(chapter-1) < n <= chapter*20 and n in (last, last+1), f'第{n}节顺序有误')
            last = n
            s = sections[n-1]
            require(who in READERS and tuple(row) not in seen, f'第{n}节人物未收或行迹重复')
            seen.add(tuple(row))
            require(len(months(date)) == 1 and date.startswith(tuple(k+'月' for k in MONTH)), f'第{n}节须按月分行')
            month = months(date)[0]
            span = [s['firstMonth'], s['lastMonth']]
            year = s['start'] if month >= span[0] else s['year']
            require(s['start']*12+span[0] <= year*12+month <= s['year']*12+span[-1],
                    f'第{n}节{date}超出底表月份 {span}')
            if bodies:
                require(6 <= len(quote) <= 18 and quote in bodies[n][1], f'第{n}节证句需复查 {quote}')
            if audit and rows and who not in rows[n-1][3]:
                print(f'底表未单列 {n} {who} · {quote}')
            group += 1
            for station in stations(route, places):
                events.append(dict(who=who, year=year, month=month, date=date, section=n, group=group,
                                   **station, ref=f'第{chapter}章·第{n}节 {s["title"]}', layer='正文',
                                   desc=desc, quote=quote))
        require(last == chapter*20, f'{name}行迹未完')
    for who, desc in CROSSING.items():
        events.append(dict(who=who, year=1800, month=0, date='', section=None, place='潮门', point='潮门',
                           status='途中', ref='长线年表·第三次大潮', layer='规划', desc=desc))
    notes = [dict(who=w, year=y, month=0, desc=d) for w, y, d in NOTES]
    return dict(people=READERS+AUTHORS, readers=READERS, sections=sections, events=events, notes=notes)


def tests(data):
    events = data['events']
    require({e['section'] for e in events if e['section']} == set(range(1, 1+20*len(CHAPTERS))), '有整节未收')
    for name in READERS:
        path = [e for e in events if e['who'] == name]
        seq = [(e['year'], e['month']) for e in path]
        require(seq and seq == sorted(seq) and all(e['layer'] == '正文' and e['month'] for e in path),
                name+'行迹未按年月排列')
    def at(n, who='田有秧'):
        return [e for e in events if e['section'] == n and e['who'] == who]
    def dates(n, who='田有秧'):
        return {(e['year'], e['month']) for e in at(n, who)}
    for name in ('陆槐', '任小满'):
        require([(e['point'], e['status']) for e in at(3,name)[-2:]] == [('鱼篓湾','途中'),('河梁镇','在地')],
                '第3节停船或到达地点有误')
    require(not any(e['who']=='田有秧' and e['section'] < 20 for e in events), '有秧提前出现')
    require(not at(66) and at(66, '刘春蚕') and not at(63, '刘春蚕'), '回忆或物品误作到场')
    require(at(79, '田穗') and at(79, '陆槐') and at(80)[-1]['point']=='鱼篓村北埠', '年末漏记')
    require(at(81) and at(82,'田穗') and at(83,'程渡') and at(100), '第五章交接或章末缺记录')
    require(at(90,'陆槐') and dates(90,'陆槐') == {(5,11)}, '白鹭湾查勘日期')
    require(all(e['point'] not in ('石颈','碓头村') for e in events if e['section'] in (81,82,83)),
            '石工叙说和工地亲见混在一起')
    require(dates(98)=={(6,1),(6,2)}, '做客和试水须分月')
    for n, want in [(44,{(1,2),(1,3)}),(47,{(1,12),(2,1)}),(49,{(2,3),(2,4)}),
                    (63,{(4,12),(5,1)}),(79,{(5,9),(5,10)})]:
        require(dates(n)==want, f'第{n}节跨月或跨年有误')
    require(dates(47,'田穗') == dates(47) and dates(49,'程渡') == dates(49), '同节人物换年或换月错误')
    require([(e['who'],e['year'],e['month']) for e in events if not e['section']] ==
            [('闻秋',1800,0),('白额',1800,0)], '年鉴擅补了月日或落点')
    for bad in ('失载地', '石门渡', '石门渡@', '~', '洄水→'):
        try:
            list(stations(bad, {'石门渡', '洄水'}))
        except ValueError:
            continue
        raise ValueError('非法地名未拦截 ' + bad)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--table', type=Path, help='指定行踪底表，默认读取相邻的 02 大纲与年表')
    parser.add_argument('--check', action='store_true', help='比对现有数据，不写文件')
    parser.add_argument('--self-test', action='store_true', help='运行回归检查，不写文件')
    parser.add_argument('--audit', action='store_true', help='列出底表未单列、正文可核实的人物，不写文件')
    parser.add_argument('--complete', action='store_true', help='核对全部正文节号、标题与地理锚点，不写文件')
    args = parser.parse_args()
    table = args.table or locate_table()
    if table:
        rows, bodies = read_table(table), manuscript(table.parent)
        sections = parse(rows, bodies)
        complete(sections, bodies)
        data = build(sections, bodies, rows, args.audit)
    else:
        require((args.check or args.self_test) and not (args.complete or args.audit),
                '全稿核验需要分节正文和行踪底表，请用 --table 指定底表。')
        print('仅按图册内存档节次和五张行迹表检查，未校书稿。')
        raw = OUTPUT.read_text(encoding='utf-8')
        data = build(json.loads(raw.split(' = ',1)[1].rstrip(';\n'))['sections'])
    tests(data)
    if args.check:
        require(OUTPUT.read_text(encoding='utf-8') == encode(data), '行踪数据需更新，请重新生成。')
    if not (args.check or args.self_test or args.audit or args.complete):
        OUTPUT.write_text(encode(data), encoding='utf-8')
    print('共 %d 节，正文 %d 人、%d 段、%d 处次，另有年鉴 %d 人、%d 处次及 %d 条无定位年记。' % (
        len(data['sections']), len(READERS), len({e['group'] for e in data['events'] if e['section']}),
        sum(bool(e['section']) for e in data['events']), len(AUTHORS), len(CROSSING), len(NOTES)))


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        sys.exit(f'行踪核验失败：{exc}')
