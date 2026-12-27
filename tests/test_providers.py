"""Cursor / Grok Build providers. Run: python -m pytest tests/test_providers.py -q (no PySide6 needed)."""
from __future__ import annotations

import sys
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
        assert (home / rel / "global_agents.md").read_text(encoding="utf-8") == "RULES"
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
