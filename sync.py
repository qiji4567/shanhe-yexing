"""《山河夜行》单次写作同步。只用 Python 标准库与 Git。"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
ORIGIN = "https://github.com/qiji4567/shanhe-yexing.git"
BRANCH = "refs/heads/main"
AUTHOR = "qiji4567"
EMAIL = "28770667+qiji4567@users.noreply.github.com"
PRIVATE = re.compile(
    rb"(?i)(?:file:/|/(?:users|home|private/tmp|var/folders)/|[a-z]:[\\/]users[\\/]"
    rb"|[\w.+-]+@[\w.-]+\.[a-z]{2,}|github_pat_|gh[pousr]_[\w]{30,}"
    rb"|-----BEGIN [^\n]*PRIVATE KEY|(?:api[_-]?key|password|token)\s*[:=]\s*\S{8,})"
)


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def git(*args):
    env = os.environ.copy()
    env.update(GIT_TERMINAL_PROMPT="0", GIT_AUTHOR_NAME=AUTHOR, GIT_AUTHOR_EMAIL=EMAIL,
               GIT_COMMITTER_NAME=AUTHOR, GIT_COMMITTER_EMAIL=EMAIL)
    proc = subprocess.run(
        ["git", "--literal-pathspecs", "-c", "http.followRedirects=false",
         "-c", "core.quotePath=false", *args],
        cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=120)
    require(proc.returncode == 0, f"git {args[0]} 失败，请检查网络、登录、权限或版本冲突。")
    return proc.stdout.decode("utf-8").rstrip("\n")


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


def book_name(name):
    require(re.fullmatch(r"山河夜行/[\w·，。、（）《》 -]+\.(md|html|png|pdf)", name),
            "只允许逐个指定书稿文件，无目录、隐藏文件或通配符。")


def book_file(name):
    book_name(name)
    path = ROOT / name
    require(path.is_file() and not path.is_symlink() and not path.parent.is_symlink()
            and path.resolve() == path, "拒绝链接、缺失文件或目录外文件。")
    if path.suffix in {".md", ".html"}:
        require(not PRIVATE.search(path.read_bytes()), f"{name} 可能含私人信息，请先检查。")


def publish(state, base, tip, files):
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
        if name.endswith((".md", ".html")):
            require(not PRIVATE.search(git("cat-file", "blob", tip + ":" + name).encode("utf-8")),
                    "提交中的书稿可能含私人信息。")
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
    for name in args.files:
        book_file(name)
    git("add", "--", *args.files)
    staged = git("diff", "--cached", "--no-renames", "--name-only", "-z")
    if not staged:
        state.unlink()
        print("指定文件没有变化，未提交或推送。")
        return
    require(set(staged.rstrip("\0").split("\0")) == set(args.files),
            "暂存区与实际改动清单不符，请检查。")
    git("commit", "--only", "-m", args.message, "--", *args.files)
    session.update(tip=git("rev-parse", "HEAD"), files=args.files)
    save(state, **session)
    print("本地已提交", session["tip"])
    publish(state, **session)


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired) as error:
        sys.exit(f"未同步或尚未核实，已保留本地工作。{error}")
