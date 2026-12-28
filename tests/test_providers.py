"""Cursor / Grok Build providers. Run: python -m pytest tests/test_providers.py -q (no PySide6 needed)."""
from __future__ import annotations

import sys
import tomllib
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import sync_skills as core  # noqa: E402


@pytest.fixture()
def env(tmp_path):
    src = tmp_path / "src"
    skill = src / "skills" / "deep-planning"
    skill.mkdir(parents=True)
    (skill / "SKILL.md").write_text("---\ndescription: d\n---\nbody", encoding="utf-8")
    (src / "AGENTS.md").write_text("RULES", encoding="utf-8")
    return src, tmp_path / "home", tmp_path / "out"


def _run(env, keys, **kw):
    src, home, out = env
    return core.run_sync_pipeline(
        src, None, keys, home_dir=home, output_dir=out, log_cb=lambda _m: None, **kw
    )


def _installed(home: Path, root: str) -> bool:
    return (home / root / "skills" / "deep-planning" / "SKILL.md").is_file()


@pytest.mark.parametrize("key,root", [("8", ".cursor"), ("9", ".grok")])
def test_alone_installs(env, key, root):
    res = _run(env, [key])
    assert not res.failed and not res.skipped
    assert _installed(env[1], root)


@pytest.mark.parametrize("dry_run", [False, True])
def test_skipped_when_claude_selected(env, dry_run):
    res = _run(env, ["2", "8", "9"], dry_run=dry_run)
    home = env[1]
    assert not res.failed
    assert res.skipped == ["deep-planning -> Cursor", "deep-planning -> Grok Build"]
    assert [r.provider for r in res.records if r.action == "skipped"] == ["Cursor", "Grok Build"]
    assert _installed(home, ".claude") is not dry_run
    assert not (home / ".cursor").exists() and not (home / ".grok").exists()


@pytest.mark.parametrize("key,root", [("8", ".cursor"), ("9", ".grok")])
def test_existing_own_copy_is_updated_not_left_stale(env, key, root):
    _run(env, [key])
    src, home, _out = env
    (src / "skills" / "deep-planning" / "SKILL.md").write_text("NEW", encoding="utf-8")
    res = _run(env, ["2", key])
    assert not res.failed and not res.skipped
    assert (home / root / "skills" / "deep-planning" / "SKILL.md").read_text(encoding="utf-8") == "NEW"


@pytest.mark.parametrize("keys", [["9"], ["2", "9"]])
def test_full_writes_grok_and_antigravity_rules(env, keys):
    res = _run(env, keys, mode="full")
    home = env[1]
    assert not res.failed
    for rel in (".grok/rules", ".gemini/config/rules"):
        expected = core.ANTIGRAVITY_FRONTMATTER + "RULES" if "gemini" in rel else "RULES"
        assert (home / rel / "global_agents.md").read_text(encoding="utf-8") == expected
    assert {r.provider for r in res.records if r.item == "rules:global_agents.md"} == {
        "Antigravity IDE",
        "Grok Build",
    }


def test_folder_without_skill_md_never_replaces_installed_skill(env):
    _run(env, ["2"])
    src, home, _out = env
    skill = src / "skills" / "deep-planning"
    (skill / "SKILL.md").unlink()  # e.g. another branch checked out, only ignored files left
    (skill / "node_modules" / "dep").mkdir(parents=True)
    (skill / "node_modules" / "dep" / "SKILL.md").write_text("not ours", encoding="utf-8")
    res = _run(env, ["2"])
    assert not res.failed
    assert [r.action for r in res.records] == ["skipped"]
    assert _installed(home, ".claude")


def test_full_without_grok_writes_no_grok_rules(env):
    _run(env, ["2", "8"], mode="full")
    home = env[1]
    assert not (home / ".grok").exists()
    assert (home / ".gemini" / "config" / "rules" / "global_agents.md").is_file()


@pytest.mark.parametrize("mode", ["skills", "full"])
def test_dry_run_writes_nothing(env, mode):
    res = _run(env, ["8", "9"], mode=mode, dry_run=True)
    assert not res.failed
    assert not env[1].exists() and not env[2].exists()


def test_aliases_and_keys():
    assert core.parse_provider_selection("cursor,grok,grok-build") == ["8", "9"]
    assert [(p.key, p.slug) for p in core.PROVIDERS] == [
        ("1", "antigravity"),
        ("2", "claude"),
        ("3", "opencode"),
        ("4", "qwen"),
        ("5", "zcode"),
        ("6", "codex"),
        ("7", "lmstudio"),
        ("8", "cursor"),
        ("9", "grok"),
    ]


def _backups(home: Path) -> list[Path]:
    root = home / ".skill-agents-backup"
    return sorted(p for p in root.rglob("*") if p.is_file()) if root.exists() else []


def _installed_dir(env) -> Path:
    """Install once into Claude and return the installed skill folder."""
    _run(env, ["2"])
    return env[1] / ".claude" / "skills" / "deep-planning"


def _tree(folder: Path) -> dict[str, bytes]:
    return {p.relative_to(folder).as_posix(): p.read_bytes() for p in folder.rglob("*") if p.is_file()}


def test_lost_and_changed_files_are_backed_up(env):
    dst = _installed_dir(env)
    (dst / "SKILL.md").write_text("LOCAL EDIT", encoding="utf-8")
    (dst / "sub").mkdir()
    (dst / "sub" / "only-here.md").write_text("MINE", encoding="utf-8")
    res = _run(env, ["2"])
    assert not res.failed
    home = env[1]
    saved = {p.relative_to(home / ".skill-agents-backup").parts[1:]: p.read_text(encoding="utf-8") for p in _backups(home)}
    assert saved == {
        ("claude", "deep-planning", "SKILL.md"): "LOCAL EDIT",
        ("claude", "deep-planning", "sub", "only-here.md"): "MINE",
    }
    assert "2 ไฟล์" in res.records[0].message and ".skill-agents-backup" in res.records[0].message


@pytest.mark.parametrize("installed_is_dir", [False, True])
def test_file_directory_swap_is_backed_up(env, installed_is_dir):
    dst = _installed_dir(env)
    skill = env[0] / "skills" / "deep-planning"
    as_dir, as_file = (dst, skill) if installed_is_dir else (skill, dst)
    (as_dir / "x").mkdir()
    (as_dir / "x" / "inner").write_text("body", encoding="utf-8")
    (as_file / "x").write_text("body", encoding="utf-8")
    assert not _run(env, ["2"]).failed
    assert [p.name for p in _backups(env[1])] == ["inner" if installed_is_dir else "x"]


def test_case_only_rename(env):
    dst = _installed_dir(env)
    (env[0] / "skills" / "deep-planning" / "Note.md").write_text("same", encoding="utf-8")
    (dst / "note.md").write_text("same", encoding="utf-8")
    assert not _run(env, ["2"]).failed
    # case-insensitive filesystems keep the content under the new name; elsewhere the old file really goes
    insensitive = (dst / "NOTE.MD").exists()
    assert [p.name for p in _backups(env[1])] == ([] if insensitive else ["note.md"])


def test_unchanged_crlf_junk_and_node_modules_make_no_backup(env):
    skill = env[0] / "skills" / "deep-planning"
    (skill / "a.md").write_bytes(b"one\ntwo\n")
    dst = _installed_dir(env)
    _run(env, ["2"])
    (dst / "a.md").write_bytes(b"one\r\ntwo\r\n")
    for rel in ("node_modules/dep/index.js", "__pycache__/x.pyc", "graphify-out/g.json"):
        (dst / rel).parent.mkdir(parents=True)
        (dst / rel).write_text("junk", encoding="utf-8")
    assert not _run(env, ["2"]).failed
    assert not (env[1] / ".skill-agents-backup").exists()


def test_binary_line_ending_difference_is_backed_up(env):
    (env[0] / "skills" / "deep-planning" / "a.bin").write_bytes(b"\0\n")
    dst = _installed_dir(env)
    (dst / "a.bin").write_bytes(b"\0\r\n")
    _run(env, ["2"])
    assert [p.read_bytes() for p in _backups(env[1])] == [b"\0\r\n"]


def test_dry_run_reports_count_and_writes_nothing(env):
    dst = _installed_dir(env)
    (dst / "mine.md").write_text("MINE", encoding="utf-8")
    before = _tree(env[1])
    res = _run(env, ["2"], dry_run=True)
    assert "1 ไฟล์" in res.records[0].message
    assert _tree(env[1]) == before
    assert not (env[1] / ".skill-agents-backup").exists()


def test_failed_backup_leaves_install_untouched(env):
    dst = _installed_dir(env)
    (dst / "mine.md").write_text("MINE", encoding="utf-8")
    (env[1] / ".skill-agents-backup").write_text("a file blocks the folder", encoding="utf-8")
    before = _tree(dst)
    res = _run(env, ["2"])
    assert res.failed and [r.action for r in res.records] == ["failed"]
    assert _tree(dst) == before


@pytest.mark.parametrize("dry_run", [False, True])
def test_category_without_router_skill_md_keeps_installed_router(env, dry_run):
    skill = env[0] / "skills" / "deep-planning"
    dst = _installed_dir(env)
    (skill / "sub").mkdir()
    (skill / "SKILL.md").rename(skill / "sub" / "SKILL.md")  # router gone, sub-skill remains
    before = _tree(dst)
    res = _run(env, ["2"], dry_run=dry_run)
    assert not res.failed and res.skipped == ["deep-planning -> Claude Code"]
    assert [r.action for r in res.records] == ["skipped"]
    assert _tree(dst) == before


def test_category_without_router_on_either_side_syncs(env):
    skill = env[0] / "skills" / "deep-planning"
    (skill / "sub").mkdir()
    (skill / "SKILL.md").rename(skill / "sub" / "SKILL.md")
    _run(env, ["2"])
    res = _run(env, ["2"])
    assert not res.failed and [r.action for r in res.records] == ["updated"]


def test_two_runs_in_the_same_second_keep_both_backups(env, monkeypatch):
    class Frozen(core.datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(2026, 1, 2, 3, 4, 5)

    monkeypatch.setattr(core, "datetime", Frozen)
    dst = _installed_dir(env)
    for text in ("first", "second"):
        (dst / "mine.md").write_text(text, encoding="utf-8")
        assert not _run(env, ["2"]).failed
    assert sorted(p.read_text(encoding="utf-8") for p in _backups(env[1])) == ["first", "second"]


RULE_FILES = {
    ".gemini/config/rules/global_agents.md": "antigravity/rules/global_agents.md",
    ".grok/rules/global_agents.md": "grok/rules/global_agents.md",
    ".gemini/config/agents/architect.md": "antigravity/agents/architect.md",
}


def _expected(rel: str, rules: bytes) -> bytes:
    head = core.ANTIGRAVITY_FRONTMATTER.encode() if rel.endswith("config/rules/global_agents.md") else b""
    return head + rules


def _custom_rules(env, data: bytes):
    """Full sync once, then replace every installed rules/agent file with data."""
    agents = env[0] / ".agents" / "agents"
    agents.mkdir(parents=True)
    (agents / "architect.md").write_bytes(b"RULES")
    _run(env, ["9"], mode="full")
    for rel in RULE_FILES:
        (env[1] / rel).write_bytes(data)


def test_custom_rules_and_agents_are_backed_up(env):
    _custom_rules(env, b"MINE")
    res = _run(env, ["9"], mode="full")
    home = env[1]
    assert not res.failed
    runs = list((home / ".skill-agents-backup").iterdir())
    assert len(runs) == 1  # one folder for the whole pipeline call
    assert {p.relative_to(runs[0]).as_posix(): p.read_bytes() for p in _backups(home)} == {
        saved: b"MINE" for saved in RULE_FILES.values()
    }
    assert all((home / rel).read_bytes() == _expected(rel, b"RULES") for rel in RULE_FILES)
    for record in res.records:
        if record.item.startswith(("rules:", "agent:")):
            assert ".skill-agents-backup" in record.message


@pytest.mark.parametrize("data", [b"RULES", b"RULES\r\n"])
def test_same_or_crlf_only_rules_make_no_backup(env, data):
    _custom_rules(env, data)
    antigravity = env[1] / ".gemini" / "config" / "rules" / "global_agents.md"
    antigravity.write_bytes(_expected(antigravity.as_posix(), data.replace(b"\r\n", b"\n")).replace(b"\n", b"\r\n"))
    for src in (env[0] / "AGENTS.md", env[0] / ".agents" / "agents" / "architect.md"):
        src.write_bytes(data.replace(b"\r\n", b"\n"))
    assert not _run(env, ["9"], mode="full").failed
    assert not (env[1] / ".skill-agents-backup").exists()


def test_rules_dry_run_reports_and_writes_nothing(env):
    _custom_rules(env, b"MINE")
    before = _tree(env[1])
    res = _run(env, ["9"], mode="full", dry_run=True)
    messages = [r.message for r in res.records if r.item.startswith(("rules:", "agent:"))]
    assert len(messages) == 3 and all(".skill-agents-backup" in m for m in messages)
    assert _tree(env[1]) == before


def test_blocked_rules_backup_leaves_old_files(env):
    _custom_rules(env, b"MINE")
    (env[1] / ".skill-agents-backup").write_text("a file blocks the folder", encoding="utf-8")
    res = _run(env, ["9"], mode="full")
    assert len(res.failed) == 3
    assert [r.action for r in res.records if r.item.startswith(("rules:", "agent:"))] == ["failed"] * 3
    assert all((env[1] / rel).read_bytes() == b"MINE" for rel in RULE_FILES)


# --- Work log delivery ---

WORKLOG_AGENTS = """# AGENTS

## Work log (all models and tools)

Keep a log.

```markdown
## Doing now
## Decided
```

## Model routing

architect
"""


@pytest.fixture()
def wl(env):
    (env[0] / "AGENTS.md").write_text(WORKLOG_AGENTS, encoding="utf-8")
    return env


def _full(env, keys, **kw):
    return _run(env, keys, mode="full", **kw)


def _target(env, key: str) -> Path:
    return env[1] / core.WORKLOG_TARGETS[key][0]


BLOCK_KEYS = [k for k, (_rel, header) in core.WORKLOG_TARGETS.items() if header is None]


def test_every_target_gets_the_whole_section_only(wl):
    res = _full(wl, [p.key for p in core.PROVIDERS])
    assert not res.failed
    for key, (_rel, header) in core.WORKLOG_TARGETS.items():
        text = _target(wl, key).read_text(encoding="utf-8")
        assert "## Decided\n```" in text and "Model routing" not in text
        assert text.startswith(core.WORKLOG_START if header is None else header + "## Work log")
    antigravity = wl[1] / ".gemini" / "config" / "rules" / "global_agents.md"
    assert antigravity.read_text(encoding="utf-8") == core.ANTIGRAVITY_FRONTMATTER + WORKLOG_AGENTS
    lmstudio = [r for r in res.records if r.provider == "LM Studio" and r.item == "rules:work-log"]
    assert [r.action for r in lmstudio] == ["skipped"]


@pytest.mark.parametrize("key", BLOCK_KEYS)
@pytest.mark.parametrize("bom", [b"", b"\xef\xbb\xbf"])
@pytest.mark.parametrize("nl", [b"\n", b"\r\n"])
def test_user_text_survives(wl, key, bom, nl):
    dst = _target(wl, key)
    dst.parent.mkdir(parents=True)
    before = bom + "กฎของฉัน".encode() + nl + b"keep me  "  # no final newline
    dst.write_bytes(before)
    assert not _full(wl, [key]).failed
    first = dst.read_bytes()
    assert first.startswith(before + nl * 2 + core.WORKLOG_START.encode() + nl)
    assert first.count(b"\n") == first.count(nl)  # no mixed line endings
    assert [p.read_bytes() for p in _backups(wl[1])] == [before]

    assert not _full(wl, [key]).failed
    assert dst.read_bytes() == first and len(_backups(wl[1])) == 1

    after = nl + b"added later" + nl
    dst.write_bytes(first + after)
    agents = wl[0] / "AGENTS.md"
    agents.write_text(WORKLOG_AGENTS.replace("Keep a log.", "Keep a new log."), encoding="utf-8")
    assert not _full(wl, [key]).failed
    assert dst.read_bytes() == first.replace(b"Keep a log.", b"Keep a new log.") + after


@pytest.mark.parametrize(
    "data",
    [
        core.WORKLOG_START.encode() + b"\nmine\n",
        f"{core.WORKLOG_START}\n{core.WORKLOG_END}\n".encode() * 2,
        f"{core.WORKLOG_END}\nmine\n{core.WORKLOG_START}\n".encode(),
        f"see {core.WORKLOG_START} and {core.WORKLOG_END}\n".encode(),
        "mine".encode("utf-16"),
        "mine".encode("utf-16-le"),
    ],
)
@pytest.mark.parametrize("dry_run", [False, True])
def test_unsafe_file_is_left_untouched(wl, data, dry_run):
    dst = _target(wl, "6")
    dst.parent.mkdir(parents=True)
    dst.write_bytes(data)
    res = _full(wl, ["6"], dry_run=dry_run)
    assert [r.action for r in res.records if r.item == "rules:work-log"] == ["failed"]
    assert res.failed and dst.read_bytes() == data and not _backups(wl[1])


def test_opencode_is_skipped_when_it_would_hide_claude_md(wl):
    claude_md = wl[1] / ".claude" / "CLAUDE.md"
    claude_md.parent.mkdir(parents=True)
    claude_md.write_text("my rules", encoding="utf-8")
    res = _full(wl, ["3"])
    assert not res.failed and "rules:work-log -> OpenCode Interpreter" in res.skipped
    assert not _target(wl, "3").exists()
    # an existing AGENTS.md already hides CLAUDE.md, so adding the block changes nothing there
    _target(wl, "3").parent.mkdir(parents=True)
    _target(wl, "3").write_text("x\n", encoding="utf-8")
    _full(wl, ["3"])
    assert core.WORKLOG_START in _target(wl, "3").read_text(encoding="utf-8")


def test_codex_override_is_reported(wl):
    override = wl[1] / ".codex" / "AGENTS.override.md"
    override.parent.mkdir(parents=True)
    override.write_text("mine", encoding="utf-8")
    lines: list[str] = []
    core.run_sync_pipeline(wl[0], None, ["6"], mode="full", home_dir=wl[1], output_dir=wl[2], log_cb=lines.append)
    assert _target(wl, "6").is_file() and any("AGENTS.override.md" in line for line in lines)


def test_missing_section_writes_no_work_log(env):
    res = _full(env, ["2", "6"])
    assert [r.action for r in res.records if r.item == "rules:work-log"] == ["skipped"]
    assert not any(_target(env, k).exists() for k in core.WORKLOG_TARGETS)


@pytest.mark.parametrize("kw", [{"mode": "skills"}, {"mode": "full", "dry_run": True}])
def test_skills_mode_and_dry_run_write_no_rules(wl, kw):
    assert not _run(wl, list(core.WORKLOG_TARGETS), **kw).failed
    assert not any(_target(wl, k).exists() for k in core.WORKLOG_TARGETS)


def test_unselected_tools_get_nothing(wl):
    _full(wl, ["4"])
    assert [k for k in core.WORKLOG_TARGETS if _target(wl, k).exists()] == ["4"]


def test_real_agents_md_section_is_whole():
    text = (Path(__file__).resolve().parent.parent / "AGENTS.md").read_text(encoding="utf-8")
    section = core._worklog_section(text)
    assert section and "## Decided\n```\n" in section and "### Sub-agents: ask before big work" in section
    assert "## Model routing" not in section


def test_app_version_matches_pyproject():
    pyproject = Path(__file__).resolve().parent.parent / "pyproject.toml"
    assert core.APP_VERSION == tomllib.loads(pyproject.read_text(encoding="utf-8"))["project"]["version"]
