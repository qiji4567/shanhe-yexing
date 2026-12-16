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
    if state.exists():
        require("tip" not in json.loads(state.read_text(encoding="utf-8")),
                "有待核验的本地提交，请先执行 retry。")
    require(not git("status", "--porcelain", "-uall"), "已有未提交的改动，保留原状。")
    git("fetch", "--no-tags", "--no-recurse-submodules", "origin",
        BRANCH + ":refs/remotes/origin/main")
    target = git("rev-parse", "refs/remotes/origin/main")
    require(git("merge-base", "HEAD", target) == git("rev-parse", "HEAD"),
            "有未推送的提交或历史分叉，不能快进。")
    git("merge", "--ff-only", "--no-overwrite-ignore", target)
    require(git("rev-parse", "HEAD") == target == remote_head()
            and not git("status", "--porcelain", "-uall"), "同步期间版本变化，请重新检查。")
    save(state, base=target)
    print("可以开始写作，main 已对齐", target)


OUTLINES = {"行踪底表.md", "人物底表.md", "总纲与长线年表.md", "四章故事与伏笔.md", "节次与字数.md"}


CHAPTERS = ("第一章 石门无渡", "第二章 替人跑腿", "第三章 一船人的饭", "第四章 谁管这座渡口", "第五章 一河两县",
            "第六章 城南七井", "第七章 关山两头", "第八章 上陵城下")
# 附册只能逐项点名。新增条目或更换工具时，同时复核 .gitignore。
SUPPLEMENTS = {
    "03 人物志": {
        "README.md", "index.html", "一·西水巷.md", "二·洄水两岸.md", "三·十七城.md",
        "四·山居与沙海.md", "五·悬海与故人街.md",
    },
    "04 人界图志": {
        "README.md", "index.html", "单页.html", "图目.png", "行踪说明.md",
        *(f"{n:02d}.png" for n in range(1, 11)),
        "石门无渡行迹.md", "替人跑腿行迹.md", "一船人的饭行迹.md", "谁管这座渡口行迹.md",
        "城南七井行迹.md", "关山两头行迹.md", "上陵城下行迹.md",
        "atlas.js", "earth.js", "local.js", "maps.js", "records.js", "secret.js",
        "校图.js", "地貌.py", "行踪.py",
    },
    "05 百物志": {
        "README.md", "index.html", "索引.md", "校阅与补录.md", "武馆里怎么论高下.md",
        "凡俗一·洄水城里.md", "凡俗二·村路与渡头.md", "凡俗三·跟脚与船工.md",
        "凡俗四·三村一渡.md", "凡俗拾遗·行旅与契约.md", "修行一·根骨与百艺.md",
        "修行二·石脉与潮门.md", "修行三·洞府与群兽.md",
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


def publish(state, base, tip, files, reviewed=None):
    check_repo()
    require(git("rev-parse", "HEAD") == tip and
            git("rev-list", "--parents", "-1", tip) == tip + " " + base,
            "本地历史变化，不能推送。")
    changed = git("diff", "--no-renames", "--name-only", "-z", base, tip).rstrip("\0").split("\0")
    require(set(changed) == set(files), "本次提交文件与指定清单不同。")
    require(git("show", "-s", "--format=%an%n%ae%n%cn%n%ce", tip).splitlines()
            == [AUTHOR, EMAIL, AUTHOR, EMAIL], "提交署名不符合隐私设置。")
    require(not PRIVATE.search(git("show", "-s", "--format=%B", tip).encode("utf-8")),
            "实际提交说明可能含私人信息。")
    # 复查将要发送的版本，避免暂存后文件变化或过滤器替换了内容。
    for name in changed:
        book_name(name)
        require(git("ls-tree", tip, "--", name).startswith("100644 blob "),
                "只能发布普通书稿文件。")
        digest = validate_data(name, git("cat-file", "blob", tip + ":" + name, binary=True))
        require(reviewed and reviewed.get(name) == digest, "提交与审阅内容不一致，请先人工核对。")
    current = remote_head()
    if current != tip:
        require(current == base, "另一台电脑已更新 main，本地提交保留，请先人工核对差异。")
        git("push", "--no-follow-tags", "--recurse-submodules=no", "origin", tip + ":" + BRANCH)
    require(remote_head() == tip, "未能核实远端版本。")
    state.unlink()
    print("已同步并核验 main", tip)
    if git("status", "--porcelain", "-uall"):
        print("另有本地改动未同步。")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="cmd", required=True)
    commands.add_parser("start")
    finish = commands.add_parser("finish")
    finish.add_argument("-m", "--message", required=True)
    finish.add_argument("files", nargs="+")
    commands.add_parser("retry")
    args = parser.parse_args()
    state = check_repo()
    if args.cmd == "start":
        return start(state)
    require(state.exists(), "没有写作记录，请先执行 start。")
    session = json.loads(state.read_text(encoding="utf-8"))
    if args.cmd == "retry":
        require("tip" in session, "本次尚未提交，请检查后执行 finish。")
        return publish(state, **session)
    base = session["base"]
    require("tip" not in session and git("rev-parse", "HEAD") == base,
            "本地版本有变化或有待推送提交，请先核实。")
    require(not git("diff", "--cached", "--name-only"), "暂存区已有其他改动，保留原状。")
    require(not PRIVATE.search(args.message.encode("utf-8")), "提交说明可能含私人信息。")
    approved = {name: book_file(name) for name in dict.fromkeys(args.files)}
    files = [name for name in approved
             if git("status", "--porcelain", "-uall", "--", name)]
    if not files:
        state.unlink()
        print("指定文件没有变化，未提交或推送。")
        return
    git("add", "--", *files)
    staged = git("diff", "--cached", "--no-renames", "--name-only", "-z")
    if not staged:
        state.unlink()
        print("指定文件没有变化，未提交或推送。")
        return
    require(set(staged.rstrip("\0").split("\0")) == set(files),
            "暂存区与实际改动清单不符，请检查。")
    for name in files:
        staged = git("cat-file", "blob", ":" + name, binary=True)
        require(validate_data(name, staged) == approved[name] == book_file(name),
                "暂存稿和审阅的原文不一致，请核对 Git 过滤器与本地版本。")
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
