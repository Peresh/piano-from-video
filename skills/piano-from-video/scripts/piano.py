#!/usr/bin/env python3
"""Piano from Video Starter. Create a local piano draft or prepare a clean MusicXML copy."""

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET


def require(condition, message):
    if not condition:
        raise ValueError(message)


def run(*cmd):
    subprocess.run(cmd, check=True, stdin=subprocess.DEVNULL, timeout=600)


def read_score(src, output, hide):
    data = src.read_bytes()
    require(
        len(data) < 32_000_000 and b"<!ENTITY" not in data.upper(),
        "Use a plain, trusted MusicXML file under 32 MB.",
    )
    root = ET.fromstring(data)
    require(
        root.tag == "score-partwise",
        "Use uncompressed partwise MusicXML without namespaces.",
    )
    notes = root.findall("./part/measure/note[pitch]")
    require(notes, "No pitched notes found. Try a clearer solo excerpt.")
    marks = []
    for technical in root.iter("technical"):
        for item in technical.findall("fingering"):
            marks.append((item.text or "").strip())
            if hide:
                technical.remove(item)
    if hide:
        for parent in root.iter("notations"):
            for tech in parent.findall("technical"):
                if len(tech) == 0:
                    parent.remove(tech)
        ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)
    else:
        shutil.copyfile(src, output)
    return dict(
        pitched_noteheads=len(notes),
        fingerings_in=len(marks),
        fingerings_out=0 if hide else len(marks),
        unusual_fingering_labels=sum(m not in ("1", "2", "3", "4", "5") for m in marks),
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--output", type=Path, required=True, help="A new directory")
    parser.add_argument(
        "--fingering",
        choices=["keep", "off"],
        default="keep",
        help="Keep existing MusicXML fingers or omit them",
    )
    parser.add_argument("--start", type=float, default=0)
    parser.add_argument(
        "--seconds", type=float, default=30, help="Video excerpt in seconds (1–90)"
    )
    parser.add_argument("--xml-only", action="store_true", help="Skip PDF export")
    a = parser.parse_args()
    src = a.input.expanduser().resolve(strict=True)
    dest = a.output.expanduser().absolute()
    require(
        src.is_file() and not dest.exists(),
        "Use an existing local input and a new output directory.",
    )
    score = src.suffix.lower() in (".musicxml", ".xml")
    require(
        score
        or src.suffix.lower() in (".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"),
        "Provide local video or uncompressed MusicXML.",
    )
    require(1 <= a.seconds <= 90 and 0 <= a.start < 86400, "Invalid video range.")
    require(
        not score or (a.start == 0 and a.seconds == 30),
        "Video range options apply to video only.",
    )
    ms = (
        os.environ.get("PIANO_MS")
        or shutil.which("mscore")
        or shutil.which("musescore4")
        or "/Applications/MuseScore 4.app/Contents/MacOS/mscore"
    )
    if not score or not a.xml_only:
        require(shutil.which(ms), "Set PIANO_MS to the MuseScore 4 executable.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as d:
        folder = Path(d)
        result = folder / "result"
        result.mkdir()
        if not score:
            for tool in ("ffmpeg", "basic-pitch"):
                require(shutil.which(tool), f"Install {tool} and add it to PATH.")
            audio = folder / "piano.wav"
            run(
                "ffmpeg",
                "-nostdin",
                "-v",
                "error",
                "-protocol_whitelist",
                "file",
                "-format_whitelist",
                "mov,matroska,webm,avi",
                "-ss",
                str(a.start),
                "-i",
                src,
                "-t",
                str(a.seconds),
                "-vn",
                "-ac",
                "1",
                "-ar",
                "22050",
                audio,
            )
            run("basic-pitch", str(folder), audio)
            files = list(folder.glob("*.mid"))
            require(len(files) == 1, "Expected one MIDI draft.")
            shutil.copyfile(files[0], result / "draft.mid")
            src = folder / "import.musicxml"
            run(ms, "-o", src, files[0])
        out = result / "draft.musicxml"
        report = read_score(src, out, a.fingering == "off")
        if not a.xml_only:
            pdf = result / "draft.pdf"
            run(ms, "-o", pdf, out)
            require(pdf.read_bytes().startswith(b"%PDF-"), "Invalid PDF export.")
        dest.mkdir()
        for path in result.iterdir():
            path.rename(dest / path.name)
        print(json.dumps(report))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, ET.ParseError, subprocess.SubprocessError, OSError) as e:
        raise SystemExit(str(e))
