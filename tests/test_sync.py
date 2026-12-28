"""Regression tests for the sync GUI freezes. Run: python -m pytest tests -q (needs PySide6 + pytest)."""
from __future__ import annotations

import os
import shutil
import sys
import threading
import time
from pathlib import Path

import pytest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import sync_skills as core  # noqa: E402

pytest.importorskip("PySide6")
from PySide6.QtWidgets import QApplication  # noqa: E402

import sync_gui  # noqa: E402


@pytest.fixture(scope="module")
def app():
    return QApplication.instance() or QApplication([])


@pytest.fixture()
def window(app, monkeypatch, tmp_path):
    monkeypatch.chdir(ROOT)  # find_local_repo_root() -> this repo, so no network
    for var in ("USERPROFILE", "HOME"):  # an empty home: comparing real installed skills can outlast _spin
        monkeypatch.setenv(var, str(tmp_path))
    # closing mid-sync opens this modal box; with nobody to click it, a failed test would hang the run
    monkeypatch.setattr(sync_gui.QMessageBox, "information", lambda *a, **k: None)
    win = sync_gui.SkillSyncWindow()
    win._select_all_providers()
    yield win
    win.close()


def _spin(cond, seconds=8.0):
    end = time.time() + seconds
    while time.time() < end:
        QApplication.processEvents()
        if cond():
            return True
        time.sleep(0.01)
    return False


def test_window_title_shows_version(window):
    assert window.windowTitle() == f"Skill-Agents Sync {core.APP_VERSION}"


def test_sync_finish_runs_on_gui_thread(window, monkeypatch):
    seen: list[threading.Thread] = []
    monkeypatch.setattr(
        sync_gui.SkillSyncWindow,
        "_on_sync_finished",
        lambda self, res, dry_run: seen.append(threading.current_thread()),
    )
    window._start_sync(dry_run=True)
    assert _spin(lambda: seen), "finished handler never ran"
    assert seen[0] is threading.main_thread()


def test_worker_error_releases_busy_state(window, monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("disk exploded")

    monkeypatch.setattr(core, "run_sync_pipeline", boom)
    window._start_sync(dry_run=True)
    assert _spin(lambda: not window._busy), "UI stayed busy after a worker error"
    assert "disk exploded" in window.banner_text.text()


class _Endless:
    def read(self, n=-1):
        return b"x" * (n if n and n > 0 else 10**9)

    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def test_fetch_refuses_oversized_download(monkeypatch, tmp_path):
    monkeypatch.setattr(core.urllib.request, "urlopen", lambda *a, **k: _Endless())
    with pytest.raises(RuntimeError, match="ใหญ่เกิน"):
        core.fetch_repo_from_github(dest_dir=tmp_path, max_bytes=1000)


def _skill(tmp_path: Path, text: str) -> Path:
    src = tmp_path / "src" / "skills" / "demo"
    src.mkdir(parents=True)
    (src / "SKILL.md").write_text(text, encoding="utf-8")
    return src.parent.parent


def test_failed_copy_keeps_old_skill(tmp_path, monkeypatch):
    home = tmp_path / "home"
    old = home / ".claude" / "skills" / "demo"
    old.mkdir(parents=True)
    (old / "SKILL.md").write_text("OLD", encoding="utf-8")
    src_root = _skill(tmp_path, "NEW")

    real = shutil.copytree

    def half_copy(src, dst, *a, **k):
        Path(dst).mkdir(parents=True)
        raise OSError("disk full")

    monkeypatch.setattr(core.shutil, "copytree", half_copy)
    res = core.sync_skills(src_root, ["demo"], ["2"], home_dir=home, log_cb=lambda _m: None)
    monkeypatch.setattr(core.shutil, "copytree", real)

    assert res.failed
    assert (old / "SKILL.md").read_text(encoding="utf-8") == "OLD"
    assert [p.name for p in old.parent.iterdir()] == ["demo"], "temp folder left behind"


def test_copy_replaces_old_skill(tmp_path):
    home = tmp_path / "home"
    old = home / ".claude" / "skills" / "demo"
    old.mkdir(parents=True)
    (old / "SKILL.md").write_text("OLD", encoding="utf-8")
    (old / "stale.txt").write_text("x", encoding="utf-8")
    src_root = _skill(tmp_path, "NEW")

    res = core.sync_skills(src_root, ["demo"], ["2"], home_dir=home, log_cb=lambda _m: None)

    assert not res.failed
    assert (old / "SKILL.md").read_text(encoding="utf-8") == "NEW"
    assert not (old / "stale.txt").exists()
    assert [p.name for p in old.parent.iterdir()] == ["demo"]
