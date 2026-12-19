"""《修仙无渡》单次写作同步。只用 Python 标准库与 Git。"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import zlib

ROOT = Path(__file__).resolve().parent
ORIGIN = "https://github.com/qiji4567/shanhe-yexing.git"
BRANCH = "refs/heads/main"
AUTHOR = "qiji4567"
EMAIL = "28770667+qiji4567@users.noreply.github.com"
PRIVATE = re.compile(
    rb"(?i)(?:file:/|/(?:users|home|tmp|private/tmp|var/folders)/|[a-z]:[\\/]users[\\/]"
    rb"|(?<![\w.+-])[\w.+-]+@[\w.-]+\.[a-z]{2,}|github_pat_|gh[pousr]_[\w]{30,}"
    rb"|-----BEGIN [^\n]*PRIVATE KEY|(?:api[_-]?key|password|token)\s*[:=]\s*\S{8,})"
)


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def git(*args, binary=False):
    env = os.environ.copy()
    env.update(GIT_TERMINAL_PROMPT="0", GIT_AUTHOR_NAME=AUTHOR, GIT_AUTHOR_EMAIL=EMAIL,
               GIT_COMMITTER_NAME=AUTHOR, GIT_COMMITTER_EMAIL=EMAIL)
    proc = subprocess.run(
        ["git", "--literal-pathspecs", "-c", "http.followRedirects=false",
         "-c", "core.quotePath=false", *args],
        cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
    require(proc.returncode == 0, f"git {args[0]} 失败，请检查网络、登录、权限或版本冲突。")
    return proc.stdout if binary else proc.stdout.decode("utf-8").rstrip("\n")


def check_repo():
    require(Path(git("rev-parse", "--show-toplevel")).resolve() == ROOT, "目录不是仓库根目录。")
    require(git("symbolic-ref", "-q", "HEAD") == BRANCH, "请先检查当前分支，只允许 main。")
    for flags in ([], ["--push"]):
        require(git("remote", "get-url", "--all", *flags, "origin") == ORIGIN,
                "origin 地址不匹配或有多个目标，停止同步。")
    folder = Path(git("rev-parse", "--absolute-git-dir"))
    for name in ("MERGE_HEAD", "REBASE_HEAD", "CHERRY_PICK_HEAD", "REVERT_HEAD",
                 "rebase-apply", "rebase-merge", "sequencer", "index.lock"):
        require(not (folder / name).exists(), "Git 有未完成的操作或冲突。")
    require(not git("ls-files", "-u"), "请先解决已有冲突。")
    return folder / "shanhe-session.json"


def save(state, **values):
    tmp = state.with_suffix(".tmp")
    tmp.write_text(json.dumps(values), encoding="utf-8")
    tmp.replace(state)


def remote_head():
    ref = git("ls-remote", "--refs", "origin", BRANCH).split()
    require(len(ref) == 2 and ref[1] == BRANCH, "远端没有唯一的 main 分支。")
    return ref[0]


def start(state):
    session = json.loads(state.read_text(encoding="utf-8")) if state.exists() else {}
    require("tip" not in session and "release" not in session,
            "有待核验的本地提交或定稿标签，请先执行 retry。")
    require(not git("status", "--porcelain", "-uall"), "已有未提交的改动，保留原状。")
    git("fetch", "--no-tags", "--no-recurse-submodules", "origin",
        BRANCH + ":refs/remotes/origin/main")
    target = git("rev-parse", "refs/remotes/origin/main")
    if "series" in session:
        require(git("rev-parse", "HEAD") == target == session["base"],
                "分批定稿尚未结束，版本已变化。若已按第 5 步收尾，请核对后执行 finalize。")
    require(git("merge-base", "HEAD", target) == git("rev-parse", "HEAD"),
            "有未推送的提交或历史分叉，不能快进。")
    git("merge", "--ff-only", "--no-overwrite-ignore", target)
    require(git("rev-parse", "HEAD") == target == remote_head()
            and not git("status", "--porcelain", "-uall"), "同步期间版本变化，请重新检查。")
    if "series" in session:
        print("继续本次分批定稿，上一批已核验", target)
        return
    save(state, base=target)
    print("可以开始写作，main 已对齐", target)


OUTLINES = {"人物底表.md", "十六章逐案核对.md", "同行人各走的路.md", "总纲与长线年表.md", "故事与伏笔.md", "节次与字数.md", "行踪底表.md"}

CHAPTERS = (
    "第一章 石门无渡",
    "第二章 淹到谁家田里",
    "第三章 借来的兵占了盐镇",
    "第四章 亡国人照旧赶庙会",
    "第五章 拔掉一根钉，干了两口井",
    "第六章 谁来守这座山",
    "第七章 走进吃人的山谷",
    "第八章 第一船粮到了",
    "第九章 驿墙里的泉",
    "第十章 找人先找虫",
    "第十一章 苍岭王的旧账",
    "第十二章 一潭水许了两家",
    "第十三章 白水君封江",
    "第十四章 谁肯收留流兽",
    "第十五章 替谁守山",
    "第十六章 界碑不在岸上",
)
# 附册逐项列出。新增路径、附册工具与版式须单独审查。
SUPPLEMENTS = {
    "03 人物志": {
        "README.md",
        "index.html",
        "一·西水巷.md",
        "七·北院与山脚.md",
        "三·磨坊与前营.md",
        "九·桥下与粮滩.md",
        "二·洄水两岸.md",
        "五·关内关外.md",
        "八·山谷与归路.md",
        "六·井与渡口.md",
        "十·驿墙里外.md",
        "十一·潮港与蜂巢.md",
        "十七·白鹿隘与归途.md",
        "十三·潭边与西水巷.md",
        "十二·旧营与平谷.md",
        "十五·山口与流兽.md",
        "十六·北院与井口.md",
        "十四·封江与回水.md",
        "四·白沙与上陵.md",
    },
    "04 人界图志": {
        "01.png",
        "02.png",
        "03.png",
        "04.png",
        "05.png",
        "06.png",
        "07.png",
        "08.png",
        "09.png",
        "10.png",
        "README.md",
        "index.html",
        "records.js",
        "一潭水许了两家行迹.md",
        "亡国人照旧赶庙会行迹.md",
        "借来的兵占了盐镇行迹.md",
        "单页.html",
        "图目.png",
        "找人先找虫行迹.md",
        "拔掉一根钉，干了两口井行迹.md",
        "替谁守山行迹.md",
        "淹到谁家田里行迹.md",
        "界碑不在岸上行迹.md",
        "白水君封江行迹.md",
        "石门无渡行迹.md",
        "第一船粮到了行迹.md",
        "苍岭王的旧账行迹.md",
        "行踪说明.md",
        "谁来守这座山行迹.md",
        "谁肯收留流兽行迹.md",
        "走进吃人的山谷行迹.md",
        "驿墙里的泉行迹.md",
    },
    "05 百物志": {
        "README.md",
        "index.html",
        "凡俗一·洄水城里.md",
        "凡俗三·柴山与盐路.md",
        "凡俗二·村路与渡头.md",
        "凡俗四·关城与沉砂.md",
        "山中一·矿场与泉眼.md",
        "山中三·兽谷与山径.md",
        "山中二·汀山与守隘.md",
        "山中四·粮船与渡路.md",
        "归路一·封江与抢险.md",
        "归路三·守矿与代守.md",
        "归路二·流兽与收留.md",
        "归路四·界碑与归途.md",
        "校阅与补录.md",
        "武馆里怎么论高下.md",
        "海路一·驿墙与山林.md",
        "海路三·大衣岭旧债.md",
        "海路二·过海与寻人.md",
        "海路四·潭泊与东堰.md",
        "索引.md",
    },
}
ALLOWED = ({"修仙无渡/修仙无渡·阅读版.html"} |
           {"修仙无渡/02 大纲与年表/" + s for s in OUTLINES} |
           {f"修仙无渡/{folder}/{s}" for folder, names in SUPPLEMENTS.items() for s in names})


def book_name(name):
    if name in ALLOWED:
        return
    match = re.fullmatch(r"修仙无渡/01 正文/([^/]+)/第([0-9]{2,})节 [一-鿿，、？！·]+\.md", name)
    require(match, "只接受逐个列出的分节稿、现行大纲年表、离线读本和已审核的附册文件。")
    n = int(match[2])
    require(1 <= n <= len(CHAPTERS) * 20 and match[2] == f"{n:02d}" and
            match[1] == CHAPTERS[(n-1)//20], "章目录或节号不符，请检查。")


def book_file(name):
    book_name(name)
    path = ROOT / name
    require(path.is_file() and not path.is_symlink() and not path.parent.is_symlink()
            and path.resolve() == path, "拒绝链接、缺失文件或目录外文件。")
    if name.startswith("修仙无渡/01 正文/"):
        prefix = path.name.split(" ", 1)[0] + " "
        require(len(list(path.parent.glob(prefix + "*.md"))) == 1, "节号重复，请先核对原稿。")
    return validate_data(name, path.read_bytes())


def check_png(name, raw):
    # 仅接受校图工具输出的无附加信息 PNG。拒绝文本、EXIF、损坏的块和尾随数据。
    error = f"{name} 含额外数据或格式不符，请核对原图。"
    require(raw.startswith(b"\x89PNG\r\n\x1a\n"), error)
    pos = 8
    stream = zlib.decompressobj()
    remaining = 0
    while pos + 12 <= len(raw):
        size = int.from_bytes(raw[pos:pos+4], "big")
        kind = raw[pos+4:pos+8]
        end = pos + 8 + size
        require(end + 4 <= len(raw) and zlib.crc32(raw[pos+4:end]) ==
                int.from_bytes(raw[end:end+4], "big"), error)
        if pos == 8:
            require(kind == b"IHDR" and size == 13, error)
            width = int.from_bytes(raw[16:20], "big")
            height = int.from_bytes(raw[20:24], "big")
            require(width and height and raw[24:29] == bytes([8, 6, 0, 0, 0]), error)
            stride = 4 * width + 1  # RGBA，每行另有一个过滤字节
            remaining = stride * height
        elif kind == b"IEND":
            require(stream.eof and not remaining and size == 0 and end + 4 == len(raw), error)
            return
        else:
            require(kind == b"IDAT" and size > 0 and not stream.eof, error)
            chunk = raw[pos+8:end]
            try:
                while chunk:
                    rows = stream.decompress(chunk, 256 * 1024)
                    require(all(v <= 4 for v in rows[remaining % stride::stride]), error)
                    remaining -= len(rows)
                    require(remaining >= 0 and not stream.unused_data, error)
                    chunk = stream.unconsumed_tail
            except zlib.error as exc:
                raise RuntimeError(error) from exc
        pos = end + 4
    raise RuntimeError(error)


def validate_data(name, raw):
    if name.endswith(".png"):
        check_png(name, raw)
    else:
        require(b"\0" not in raw, f"{name} 含非文本内容。")
        raw = raw.replace(b"\r\n", b"\n")
        validate_text(name, raw.decode("utf-8"))
    return hashlib.sha256(raw).hexdigest()


def validate_text(name, text):
    require(not PRIVATE.search(text.encode("utf-8")), f"{name} 可能含私人信息，请先检查。")
    if name.startswith("修仙无渡/01 正文/"):
        title, sep, body = text.partition("\n\n")
        require(title == "# " + Path(name).stem and sep and 3300 <= len(re.findall("[一-鿿]", body)) <= 4000,
                f"{name} 题头或字数不符，请先校阅。")
        require(not re.search(r"^\s*[|#>]|出场与称呼|行踪底表|^===|^<<<", body, re.M),
                f"{name} 可能含工作表或冲突标记。")


def checked_changes(base, tip):
    require(git("rev-list", "--parents", "-1", tip) == tip + " " + base,
            "提交父版本不符，请检查是否有未核验的提交。")
    require(git("show", "-s", "--format=%an%n%ae%n%cn%n%ce", tip).splitlines()
            == [AUTHOR, EMAIL, AUTHOR, EMAIL], "提交署名不符合隐私设置。")
    require(not PRIVATE.search(git("show", "-s", "--format=%B", tip).encode("utf-8")),
            "实际提交说明可能含私人信息。")
    return git("diff", "--no-renames", "--name-only", "-z", base, tip).rstrip("\0").split("\0")


BODY = "修仙无渡/01 正文"
# 已按第 5 步另行发布的收尾文件。此处不扩充 finish 的提交权限。
TAIL = ALLOWED | {".gitignore", ".gitattributes", "AGENTS.md", "README.md", "sync.py",
                  "tools/reader.py",
                  "tools/校读.js",
                  "tools/核对.py",
                  "tools/核对条目.txt",
                  "修仙无渡/03 人物志/日次.txt",
                  "修仙无渡/03 人物志/版式.txt",
                  "修仙无渡/03 人物志/称呼.json",
                  "修仙无渡/03 人物志/编志.py",
                  "修仙无渡/04 人界图志/atlas.js",
                  "修仙无渡/04 人界图志/校图.js",
                  "修仙无渡/04 人界图志/行踪.py",
                  "修仙无渡/05 百物志/整理.py",
                  "修仙无渡/05 百物志/条目.txt",
                  "修仙无渡/05 百物志/界面.txt",
                 }


def last_section(paths):
    names = paths.rstrip("\0").split("\0")
    for name in names:
        book_name(name)
    numbers = sorted(int(Path(name).name.split("节", 1)[0][1:]) for name in names)
    require(numbers == list(range(1, len(numbers) + 1)), "正文节号不连续或有重复。")
    return numbers[-1]


def check_revision(*versions):
    # 只计分节稿内容的改动，排除改回原文及仅变更文件权限。
    stats = git("diff", "--no-renames", "--numstat", "--diff-filter=AM", *versions, "--", BODY)
    require(any(not row.startswith("0\t0\t") for row in stats.splitlines()),
            "本次没有实际新增或修订的分节稿，不能打定稿标签。")


def remote_tag(tip, ref):
    rows = git("ls-remote", "--refs", "origin", BRANCH, ref).splitlines()
    refs = {name: oid for oid, name in (row.split() for row in rows)}
    require(refs.get(BRANCH) == tip, "远端 main 已变化，不能确认定稿。")
    require(refs.get(ref, tip) == tip, "远端同名标签指向其他版本，禁止覆盖。")
    return ref in refs


def checked_tail(base, release):
    # 第一项锁定最后一批已核验的书稿，后接逐一审过的维护提交。
    require(release[0] == base and all(re.fullmatch("[0-9a-f]{40}", s) for s in release),
            "请从本次最后一批已核验的书稿开始，按顺序列出完整提交号。")
    tip = release[-1]
    require(git("rev-parse", "HEAD") == tip and not git("status", "--porcelain", "-uall"),
            "本地版本或工作区有变化，不能打定稿标签。")
    for parent, child in zip(release, release[1:]):
        changed = checked_changes(parent, child)
        require(set(changed) <= TAIL,
                "收尾提交包含其他文件，请复查第 5 步清单。")
        entries = git("ls-tree", "-z", child, "--", *changed).rstrip("\0").split("\0")
        require(len(entries) == len(changed) and all(e.startswith("100644 blob ") for e in entries),
                "维护文件缺失或类型变化，请复查末版。")
    if len(release) > 1:
        require(remote_head() == tip, "维护提交尚未在远端核实，保留原分批记录。")
    return tip


def finalize(state, base, series, release, tag=None):
    tip = checked_tail(base, release)
    check_revision(series, tip)
    number = last_section(git("ls-tree", "-r", "--name-only", "-z", tip, "--", BODY))
    name = f"final-s{number:02d}-{tip[:12]}"
    require(tag in (None, name), "待核验的定稿标签名称已变化。")
    save(state, base=base, series=series, release=release, tag=name)
    ref = "refs/tags/" + name
    present = remote_tag(tip, ref)
    local = git("for-each-ref", "--format=%(objectname) %(refname)", ref)
    require(not local or local == tip + " " + ref, "本地同名标签冲突，禁止覆盖。")
    if not present:
        git("push", "--no-follow-tags", "--recurse-submodules=no", "origin", tip + ":" + ref)
    require(remote_tag(tip, ref), "远端定稿标签尚未核实。")
    if not local:
        git("update-ref", "--no-deref", ref, tip, "0" * 40)
    check_repo()
    require(git("rev-parse", "HEAD") == git("rev-parse", ref) == tip
            and not git("status", "--porcelain", "-uall"), "本地状态已变化，请核对定稿。")
    state.unlink()
    print("定稿已同步并核验 main 和标签", name, tip)


def publish(state, base, tip, files, reviewed=None, series=None, final=False):
    check_repo()
    require(git("rev-parse", "HEAD") == tip, "本地历史变化，不能推送。")
    changed = checked_changes(base, tip)
    require(set(changed) == set(files), "本次提交文件与指定清单不同。")
    # 复查将要发送的版本，避免暂存后文件变化或过滤器替换了内容。
    for name in changed:
        book_name(name)
        require(git("ls-tree", tip, "--", name).startswith("100644 blob "),
                "只能发布普通书稿文件。")
        digest = validate_data(name, git("cat-file", "blob", tip + ":" + name, binary=True))
        require(reviewed and reviewed.get(name) == digest, "提交与审阅内容不一致，请先人工核对。")
    if final:
        require(not git("status", "--porcelain", "-uall"), "还有未交付的改动，不能发布定稿。")
        check_revision(series, tip)
        last_section(git("ls-tree", "-r", "--name-only", "-z", tip, "--", BODY))
    current = remote_head()
    if current != tip:
        require(current == base, "另一台电脑已更新 main，本地提交保留，请先人工核对差异。")
        git("push", "--no-follow-tags", "--recurse-submodules=no", "origin", tip + ":" + BRANCH)
    require(remote_head() == tip, "未能核实远端版本。")
    if final:
        print("已核验远端 main，待核验定稿标签", tip)
        return finalize(state, tip, series, [tip])
    if series:
        save(state, base=tip, series=series)
        print("本批已核验 main，定稿尚未打标签", tip)
    else:
        state.unlink()
        print("已同步并核验 main", tip)
    if git("status", "--porcelain", "-uall"):
        print("另有本地改动未同步。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="cmd", required=True)
    commands.add_parser("start")
    finish = commands.add_parser("finish", allow_abbrev=False)
    mode = finish.add_mutually_exclusive_group()
    mode.add_argument("--part", action="store_true", help="定稿的中间批次，只同步 main")
    mode.add_argument("--final", action="store_true", help="最后一批，核验 main 并打定稿标签")
    finish.add_argument("-m", "--message", required=True)
    finish.add_argument("files", nargs="+")
    commands.add_parser("retry")
    for cmd, help_text in (("finalize", "核验分批定稿的末版并打标签"),
                           ("resume", "中途专门维护后继续分批写作，不打标签")):
        action = commands.add_parser(cmd, help=help_text)
        action.add_argument("release", nargs="+", help="最后的 --part 提交号及其后各已审维护提交的完整编号")
    args = parser.parse_args()
    state = check_repo()
    if args.cmd == "start":
        return start(state)
    require(state.exists(), "没有写作记录，请先执行 start。")
    session = json.loads(state.read_text(encoding="utf-8"))
    if args.cmd == "retry":
        if "release" in session:
            return finalize(state, **session)
        require("tip" in session, "本次尚未提交，请检查后执行 finish。")
        return publish(state, **session)
    base = session["base"]
    require("tip" not in session and "release" not in session, "有待核验的提交或标签，请先执行 retry。")
    if args.cmd in ("finalize", "resume"):
        require("series" in session, "没有本次已同步的分批书稿。")
        if args.cmd == "resume":
            tip = checked_tail(base, args.release)
            require(tip != base, "没有后续维护提交，直接继续分批写作。")
            save(state, base=tip, series=session["series"])
            print("已核验中途维护，继续分批定稿", tip)
            return
        return finalize(state, release=args.release, **session)
    require(git("rev-parse", "HEAD") == base, "本地版本有变化，请先核实。")
    require("series" not in session or args.part or args.final, "分批定稿须继续用 --part 或 --final。")
    require(not git("diff", "--cached", "--name-only"), "暂存区已有其他改动，保留原状。")
    require(not PRIVATE.search(args.message.encode("utf-8")), "提交说明可能含私人信息。")
    approved = {name: book_file(name) for name in dict.fromkeys(args.files)}
    files = [name for name in approved
             if git("status", "--porcelain", "-uall", "--", name)]
    if args.part or args.final:
        require(files, "指定文件没有变化，未提交或打标签，保留写作记录。")
        require("series" in session or any(p.startswith(BODY + "/") for p in files),
                "单批定稿或首批 --part 须有分节稿变动。")
        session.setdefault("series", base)
        session["final"] = args.final
    if args.final:
        pending = git("status", "--porcelain", "-z", "-uall").rstrip("\0").split("\0")
        require({s[3:] for s in pending} == set(files), "清单外仍有改动，末批暂不发布。")
        last_section(git("ls-files", "--cached", "--others", "--exclude-standard", "-z", "--", BODY))
    if not files:
        state.unlink()
        print("指定文件没有变化，未提交或推送。")
        return
    git("add", "--", *files)
    staged = git("diff", "--cached", "--no-renames", "--name-only", "-z")
    if not staged:
        require(not (args.part or args.final), "暂存稿没有变化，保留写作记录。")
        state.unlink()
        print("指定文件没有变化，未提交或推送。")
        return
    require(set(staged.rstrip("\0").split("\0")) == set(files),
            "暂存区与实际改动清单不符，请检查。")
    for name in files:
        staged = git("cat-file", "blob", ":" + name, binary=True)
        require(validate_data(name, staged) == approved[name] == book_file(name),
                "暂存稿和审阅的原文不一致，请核对 Git 过滤器与本地版本。")
    if args.final:
        check_revision("--cached", session["series"])
    git("commit", "--only", "-m", args.message, "--", *files)
    session.update(tip=git("rev-parse", "HEAD"), files=files,
                   reviewed={name: approved[name] for name in files})
    save(state, **session)
    print("本地已提交", session["tip"])
    publish(state, **session)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired) as error:
        sys.exit(f"未同步或尚未核实，已保留本地工作。{error}")
