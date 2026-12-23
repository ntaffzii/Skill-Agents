"""Reusable Thai-safe word-timestamp-locked caption aligner for Remotion.

Works on any Thai product voiceover (Edge TTS, ElevenLabs, or cloned voice) with or without
--cues-json / --sentence-bounds. Aligns verified Thai display phrases directly against
faster-whisper word timestamps via phonetic-normalized SequenceMatcher mapping and snaps
sentence/breath boundaries to real 20ms RMS silences.

Examples:
  # Full-auto (no cues.json or sentence-bounds needed — works for Edge TTS / ElevenLabs):
  .venv\\Scripts\\python.exe scripts\\align_captions_auto.py `
    --audio remotion\\public\\product\\vo_niwat.mp3 `
    --phrases-json scripts\\product_phrases.json `
    --out-json remotion\\public\\product\\captions_phrases.json `
    --print-ts

  # Per-sentence mode (with cues.json from stitch_voice_auto.py):
  .venv\\Scripts\\python.exe scripts\\align_captions_auto.py `
    --audio remotion\\public\\my_voice\\vo_myvoice.mp3 `
    --phrases-json scripts\\product_phrases.json `
    --cues-json remotion\\public\\my_voice\\cues.json `
    --out-json remotion\\public\\my_voice\\captions_phrases.json `
    --print-ts
"""
from __future__ import annotations

import argparse
import difflib
import json
import math
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

import numpy as np


THAI_COMBINING_MARKS = {
    0x0E31,  # ั
    0x0E34, 0x0E35, 0x0E36, 0x0E37, 0x0E38, 0x0E39, 0x0E3A,  # ิ ี ึ ื ุ ู ฺ
    0x0E47, 0x0E48, 0x0E49, 0x0E4A, 0x0E4B, 0x0E4C, 0x0E4D, 0x0E4E,  # ็ ่ ้ ๊ ๋ ์ ํ ๎
}

ABBREV_REPLACEMENTS = [
    (re.compile(r"ซม\.?"), "เซน"),
    (re.compile(r"มม\.?"), "มิล"),
    (re.compile(r"กม\.?"), "กิโล"),
    (re.compile(r"(?i)\bml\b"), "เอ็มแอล"),
    (re.compile(r"(?i)\bcm\b"), "เซน"),
    (re.compile(r"(?i)\bmm\b"), "มิล"),
]

THAI_FOLD_MAP = str.maketrans({
    "ใ": "ไ",
    "ล": "ร",
    "ศ": "ส",
    "ษ": "ส",
    "ญ": "ย",
    "ณ": "น",
    "ฉ": "ช",
    "ข": "ค",
    "ฆ": "ค",
    "ฑ": "ท",
    "ฒ": "ท",
    "ธ": "ท",
    "ฐ": "ถ",
    "ภ": "พ",
    "ผ": "พ",
    "ฎ": "ด",
    "ฏ": "ต",
    "ฬ": "ร",
})


def load_f32_mono(path: Path, sr: int = 16000) -> np.ndarray:
    proc = subprocess.run(
        [
            "ffmpeg", "-v", "error",
            "-i", str(path),
            "-f", "f32le",
            "-ac", "1",
            "-ar", str(sr),
            "-",
        ],
        stdout=subprocess.PIPE,
        check=True,
    )
    return np.frombuffer(proc.stdout, np.float32)


def normalize_for_align(text: str) -> str:
    """Fold Thai spelling/tone variations & expand common units for robust ASR alignment."""
    s = text.lower()
    for pat, repl in ABBREV_REPLACEMENTS:
        s = pat.sub(repl, s)
    out: list[str] = []
    for ch in s:
        if ch.isspace() or ch in ".,·-!?()\"'/:;":
            continue
        if unicodedata.combining(ch) or ord(ch) in THAI_COMBINING_MARKS:
            continue
        out.append(ch)
    return "".join(out).translate(THAI_FOLD_MAP)


def detect_silences(
    audio: np.ndarray,
    sr: int,
    win_s0: float = 0.0,
    win_s1: float | None = None,
    threshold_db: float = -42.0,
    hop_s: float = 0.02,
    min_sil_s: float = 0.10,
) -> tuple[float, float, list[tuple[float, float]]]:
    """Return (first_active_s, last_active_s, silences>=min_sil_s) inside [win_s0, win_s1]."""
    dur_s = len(audio) / sr
    if win_s1 is None:
        win_s1 = dur_s
    s_idx = max(0, int(round(win_s0 * sr)))
    e_idx = min(len(audio), int(round(win_s1 * sr)))
    hop = max(1, int(round(hop_s * sr)))

    first_active: float | None = None
    last_active: float | None = None
    silences: list[tuple[float, float]] = []
    in_sil = False
    sil_start_s = win_s0

    pos = s_idx
    while pos < e_idx:
        chunk = audio[pos : min(e_idx, pos + hop)]
        if len(chunk) == 0:
            break
        rms = float(np.sqrt(np.mean(chunk ** 2)) + 1e-12)
        db = 20.0 * math.log10(rms)
        t_s = pos / sr
        t_e = min(e_idx, pos + hop) / sr
        if db > threshold_db:
            if first_active is None:
                first_active = t_s
            last_active = t_e
            if in_sil:
                in_sil = False
                if t_s - sil_start_s >= min_sil_s:
                    silences.append((sil_start_s, t_s))
        else:
            if not in_sil:
                in_sil = True
                sil_start_s = t_s
        pos += hop

    if in_sil:
        end_t = e_idx / sr
        if end_t - sil_start_s >= min_sil_s:
            silences.append((sil_start_s, end_t))

    if first_active is None or last_active is None:
        return win_s0, win_s1, silences
    return first_active, last_active, silences


def transcribe_char_timeline(
    model,
    audio_slice: np.ndarray,
    offset_s: float = 0.0,
) -> tuple[str, list[tuple[float, float]], str]:
    """Run faster-whisper with word_timestamps and distribute times evenly across normalized chars."""
    segs, _ = model.transcribe(
        audio_slice,
        language="th",
        vad_filter=False,
        word_timestamps=True,
        condition_on_previous_text=False,
        temperature=0.0,
    )
    hyp_chars: list[str] = []
    hyp_times: list[tuple[float, float]] = []
    raw_texts: list[str] = []

    for seg in segs:
        raw_texts.append(seg.text.strip())
        if not seg.words:
            continue
        for w in seg.words:
            norm = normalize_for_align(w.word)
            if not norm:
                continue
            ws = offset_s + float(w.start)
            we = offset_s + float(w.end)
            if we < ws:
                we = ws
            n = len(norm)
            step = (we - ws) / n
            for k, ch in enumerate(norm):
                hyp_chars.append(ch)
                hyp_times.append((ws + k * step, ws + (k + 1) * step))

    return "".join(hyp_chars), hyp_times, " ".join(raw_texts)


def build_ref_to_hyp_mapper(ref_full: str, hyp_chars: str):
    """Build monotone piecewise-linear map from ref char index -> hyp char index."""
    n_ref = len(ref_full)
    n_hyp = len(hyp_chars)
    if n_ref == 0 or n_hyp == 0:
        return lambda r: 0.0

    matcher = difflib.SequenceMatcher(None, ref_full, hyp_chars, autojunk=False)
    all_blocks = [b for b in matcher.get_matching_blocks() if b.size > 0]
    # Ignore accidental 1-char anchor matches (e.g. stray Thai vowels) when multi-char blocks exist
    blocks = [b for b in all_blocks if b.size >= 2] or all_blocks

    anchors: list[tuple[float, float]] = [(0.0, 0.0)]
    for b in blocks:
        # Keep only strictly non-decreasing anchors (SequenceMatcher guarantees this)
        if b.a > anchors[-1][0] and b.b >= anchors[-1][1]:
            anchors.append((float(b.a), float(b.b)))
        end_a = float(b.a + b.size)
        end_b = float(b.b + b.size)
        if end_a > anchors[-1][0] and end_b >= anchors[-1][1]:
            anchors.append((end_a, end_b))
    if anchors[-1][0] < float(n_ref):
        anchors.append((float(n_ref), float(n_hyp)))

    xs = [a[0] for a in anchors]
    ys = [a[1] for a in anchors]

    def map_idx(ref_idx: float) -> float:
        return float(np.interp(ref_idx, xs, ys))

    return map_idx


def align_phrases_to_timeline(
    phrases: list[str],
    hyp_chars: str,
    hyp_times: list[tuple[float, float]],
    first_active_s: float,
    last_active_s: float,
    silences: list[tuple[float, float]],
    audio_dur_s: float,
    fps: int = 30,
    min_frames: int = 12,
    anticipate_s: float = 0.03,
    tail_hold_s: float = 0.08,
    min_snap_sil_s: float = 0.14,
    snap_radius_s: float = 0.12,
    base_frame: int = 0,
    label_prefix: str = "",
) -> list[dict[str, object]]:
    """Map display phrases onto hyp_times and snap boundaries to real RMS silences."""
    if not phrases:
        return []

    norm_parts = [normalize_for_align(p) for p in phrases]
    ref_spans: list[tuple[int, int]] = []
    cursor = 0
    for part in norm_parts:
        length = max(0, len(part))
        ref_spans.append((cursor, cursor + length))
        cursor += length
    ref_full = "".join(norm_parts)

    if not hyp_times or not ref_full:
        # Rare fallback: proportional to active speech window
        span = max(0.01, last_active_s - first_active_s)
        total_w = max(1, sum(max(1, len(p)) for p in norm_parts))
        raw_starts, raw_ends = [], []
        acc = 0.0
        for p in norm_parts:
            w = max(1, len(p))
            raw_starts.append(first_active_s + (acc / total_w) * span)
            acc += w
            raw_ends.append(first_active_s + (acc / total_w) * span)
    else:
        map_idx = build_ref_to_hyp_mapper(ref_full, hyp_chars)
        max_h = len(hyp_times) - 1
        raw_starts = []
        raw_ends = []
        for rs, re_idx in ref_spans:
            hs = int(round(map_idx(rs)))
            he = int(round(map_idx(re_idx))) - 1
            hs = max(0, min(max_h, hs))
            he = max(hs, min(max_h, he))
            raw_starts.append(hyp_times[hs][0])
            raw_ends.append(hyp_times[he][1])

    # Only use internal silences strictly inside the active utterance
    internal_sils = [
        (ss, se)
        for (ss, se) in silences
        if se - ss >= min_snap_sil_s and ss > first_active_s + 0.08 and se < last_active_s - 0.08
    ]

    # Resolve phrase [start_s, end_s] pairs with silence-aware snapping
    n = len(phrases)
    phrase_starts = [0.0] * n
    phrase_ends = [0.0] * n
    phrase_starts[0] = max(0.0, first_active_s - anticipate_s)
    phrase_ends[-1] = min(audio_dur_s, last_active_s + tail_hold_s)

    used_sils: set[int] = set()
    for i in range(n - 1):
        est_boundary = 0.5 * (raw_ends[i] + raw_starts[i + 1])
        best_sil_idx: int | None = None
        best_dist = snap_radius_s

        for s_i, (ss, se) in enumerate(internal_sils):
            if s_i in used_sils:
                continue
            # Never snap to a silence that clearly sits inside phrase i or phrase i+1
            if ss > raw_starts[i + 1] + 0.08 or se < raw_ends[i] - 0.08:
                continue
            mid = 0.5 * (ss + se)
            # Distance to silence midpoint or nearest edge
            if ss <= raw_ends[i] <= se or ss <= raw_starts[i + 1] <= se:
                dist = 0.0
            else:
                dist = min(abs(mid - est_boundary), abs(ss - raw_ends[i]), abs(se - raw_starts[i + 1]))
            if dist <= best_dist and ss > phrase_starts[i] + 0.12 and se < phrase_ends[-1] - 0.12:
                best_dist = dist
                best_sil_idx = s_i

        if best_sil_idx is not None:
            ss, se = internal_sils[best_sil_idx]
            used_sils.add(best_sil_idx)
            end_i = ss + 0.04
            start_next = max(end_i, se - anticipate_s)
            phrase_ends[i] = end_i
            phrase_starts[i + 1] = start_next
        elif raw_starts[i + 1] - raw_ends[i] >= min_snap_sil_s:
            # Breath/phrase pause caught by Whisper even if room tone stays above RMS threshold
            end_i = max(phrase_starts[i] + 0.05, raw_ends[i] + 0.04)
            start_next = max(end_i, raw_starts[i + 1] - anticipate_s)
            phrase_ends[i] = end_i
            phrase_starts[i + 1] = start_next
        else:
            t_cut = max(phrase_starts[i] + 0.05, raw_starts[i + 1] - anticipate_s)
            phrase_ends[i] = t_cut
            phrase_starts[i + 1] = t_cut

    # Convert to strictly ordered integer frames
    cues: list[dict[str, object]] = []
    prev_end_f = base_frame
    for i, text in enumerate(phrases):
        f_from = max(prev_end_f, int(round(phrase_starts[i] * fps)))
        f_to = int(round(phrase_ends[i] * fps))
        if f_to - f_from < min_frames:
            f_to = f_from + min_frames
        if i == n - 1:
            max_to = int(round(phrase_ends[-1] * fps))
            if f_to > max_to and max_to - f_from >= min_frames:
                f_to = max_to
        cues.append({"from": f_from, "to": f_to, "text": text})
        prev_end_f = f_to
        tag = f"{label_prefix}{i+1}" if label_prefix else f"P{i+1:02d}"
        print(f"  {tag:6s}: {f_from/fps:5.2f}s->{f_to/fps:5.2f}s (f{f_from:3d}->f{f_to:3d})  {text}")

    return cues


def load_phrases_input(path: Path) -> tuple[list[dict] | None, list[str]]:
    """Support either flat list[str] or grouped [{line, phrases}] JSON."""
    payload = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(payload, list) and all(isinstance(x, str) for x in payload):
        return None, payload
    if isinstance(payload, list) and all(isinstance(x, dict) and "phrases" in x for x in payload):
        flat: list[str] = []
        for item in payload:
            flat.extend(item["phrases"])
        return payload, flat
    raise ValueError("phrases JSON must be list[str] or list[{line, phrases}]")


def main() -> int:
    parser = argparse.ArgumentParser(description="Word-timestamp-locked Thai caption aligner.")
    parser.add_argument("--audio", required=True, help="Voiceover MP3/WAV file")
    parser.add_argument("--phrases-json", required=True, help="JSON list[str] or [{line, phrases}]")
    parser.add_argument("--cues-json", default="", help="Optional cues.json from stitch_voice_auto.py")
    parser.add_argument("--sentence-bounds", default="", help="Optional comma-separated start:end seconds")
    parser.add_argument("--out-json", required=True, help="Output caption cue JSON")
    parser.add_argument("--model", default="small", help="faster-whisper model size (default: small)")
    parser.add_argument("--fps", type=int, default=30)
    parser.add_argument("--min-frames", type=int, default=12, help="Minimum frames per phrase")
    parser.add_argument("--threshold-db", type=float, default=-42.0, help="RMS silence threshold (dB)")
    parser.add_argument("--anticipate-s", type=float, default=0.03, help="Show caption slightly before onset")
    parser.add_argument("--tail-hold-s", type=float, default=0.08, help="Keep last phrase briefly after speech stops")
    parser.add_argument("--print-ts", action="store_true", help="Print ready-to-paste TypeScript CaptionCue[] lines")
    args = parser.parse_args()

    audio_path = Path(args.audio).resolve()
    grouped, flat_phrases = load_phrases_input(Path(args.phrases_json).resolve())

    sr = 16000
    audio = load_f32_mono(audio_path, sr=sr)
    audio_dur_s = len(audio) / sr

    bounds: list[tuple[float, float]] = []
    if args.cues_json.strip():
        cues_payload = json.loads(Path(args.cues_json).read_text(encoding="utf-8"))
        for c in cues_payload["cues"]:
            bounds.append((float(c["start_s"]), float(c["end_s"])))
    elif args.sentence_bounds.strip():
        for pair in args.sentence_bounds.split(","):
            s_str, e_str = pair.strip().split(":")
            bounds.append((float(s_str), float(e_str)))

    from faster_whisper import WhisperModel

    model = WhisperModel(args.model, device="cpu", compute_type="int8")

    output_cues: list[dict[str, object]] = []
    if bounds and grouped is not None:
        if len(bounds) != len(grouped):
            print(f"ERROR: bounds count ({len(bounds)}) != grouped lines ({len(grouped)})", file=sys.stderr)
            return 1
        print(f"Mode: per-sentence word-timestamp alignment ({len(bounds)} lines, {audio_dur_s:.3f}s)")
        prev_end_f = 0
        for item, (win_s0, win_s1) in zip(grouped, bounds):
            win_s0 = max(0.0, win_s0)
            win_s1 = min(audio_dur_s, win_s1)
            first_a, last_a, sils = detect_silences(
                audio, sr, win_s0, win_s1, threshold_db=args.threshold_db
            )
            sl = audio[int(round(win_s0 * sr)) : int(round(win_s1 * sr))]
            hyp_chars, hyp_times, _ = transcribe_char_timeline(model, sl, offset_s=win_s0)
            line_cues = align_phrases_to_timeline(
                phrases=item["phrases"],
                hyp_chars=hyp_chars,
                hyp_times=hyp_times,
                first_active_s=first_a,
                last_active_s=last_a,
                silences=sils,
                audio_dur_s=audio_dur_s,
                fps=args.fps,
                min_frames=args.min_frames,
                anticipate_s=args.anticipate_s,
                tail_hold_s=args.tail_hold_s,
                base_frame=prev_end_f,
                label_prefix=f"L{item['line']}.",
            )
            output_cues.extend(line_cues)
            if line_cues:
                prev_end_f = int(line_cues[-1]["to"])
    else:
        print(f"Mode: full-track word-timestamp alignment ({len(flat_phrases)} phrases, {audio_dur_s:.3f}s)")
        first_a, last_a, sils = detect_silences(
            audio, sr, 0.0, audio_dur_s, threshold_db=args.threshold_db
        )
        hyp_chars, hyp_times, _ = transcribe_char_timeline(model, audio, offset_s=0.0)
        output_cues = align_phrases_to_timeline(
            phrases=flat_phrases,
            hyp_chars=hyp_chars,
            hyp_times=hyp_times,
            first_active_s=first_a,
            last_active_s=last_a,
            silences=sils,
            audio_dur_s=audio_dur_s,
            fps=args.fps,
            min_frames=args.min_frames,
            anticipate_s=args.anticipate_s,
            tail_hold_s=args.tail_hold_s,
            base_frame=0,
        )

    out_path = Path(args.out_json).resolve()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(output_cues, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(output_cues)} phrase cues to {out_path}")

    if args.print_ts:
        print("\n--- TypeScript CaptionCue[] ---")
        for c in output_cues:
            txt = json.dumps(c["text"], ensure_ascii=False)
            print(f"  {{ from: {c['from']}, to: {c['to']}, text: {txt} }},")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
