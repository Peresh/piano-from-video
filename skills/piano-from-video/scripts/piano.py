#!/usr/bin/env python3
"""Piano from Video Starter. Create a local piano draft or prepare a clean MusicXML copy."""

import argparse
import json
import math
import os
import shutil
import subprocess
import sys
import tempfile
import xml.etree.ElementTree as ET
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def run(*cmd):
    subprocess.run(cmd, check=True, stdin=subprocess.DEVNULL, timeout=600)


def demo_score(path):
    """A single C major triad for testing. No recording, external file or model is involved."""
    root = ET.Element("score-partwise", version="4.0")
    ET.SubElement(root, "movement-title").text = "Practice Copy"
    parts = ET.SubElement(root, "part-list")
    ET.SubElement(
        ET.SubElement(parts, "score-part", id="P1"), "part-name"
    ).text = "Piano"
    measure = ET.SubElement(ET.SubElement(root, "part", id="P1"), "measure", number="1")
    attributes = ET.SubElement(measure, "attributes")
    ET.SubElement(attributes, "divisions").text = "1"
    time = ET.SubElement(attributes, "time")
    ET.SubElement(time, "beats").text = "4"
    ET.SubElement(time, "beat-type").text = "4"
    clef = ET.SubElement(attributes, "clef")
    ET.SubElement(clef, "sign").text = "G"
    ET.SubElement(clef, "line").text = "2"
    for i, step in enumerate("CEG"):
        note = ET.SubElement(measure, "note")
        if i:
            ET.SubElement(note, "chord")
        pitch = ET.SubElement(note, "pitch")
        ET.SubElement(pitch, "step").text = step
        ET.SubElement(pitch, "octave").text = "4"
        ET.SubElement(note, "duration").text = "4"
        ET.SubElement(note, "type").text = "whole"
        tech = ET.SubElement(ET.SubElement(note, "notations"), "technical")
        ET.SubElement(tech, "fingering").text = "135"[i]
    ET.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)


def read_score(src, output, hide, render=False):
    require(src.stat().st_size < 32_000_000, "MusicXML must be under 32 MB.")
    data = src.read_bytes()
    require(
        len(data) < 32_000_000
        and b"\x00" not in data
        and b"<!ENTITY" not in data.upper(),
        "Use a plain, trusted MusicXML file under 32 MB.",
    )
    root = ET.fromstring(data)
    require(
        root.tag == "score-partwise",
        "Use uncompressed partwise MusicXML without namespaces.",
    )
    if render:
        require(
            not any(
                node.tag.rsplit("}", 1)[-1]
                in ("image", "credit-image", "opus", "include")
                for node in root.iter()
            ),
            "Embedded resources require review. Use --xml-only on trusted scores.",
        )
    notes = root.findall("./part/measure/note[pitch]")
    require(notes, "No pitched notes found. Try a clearer solo excerpt.")
    marks = []
    for note in root.findall("./part/measure/note"):
        for parent in note.findall("notations"):
            changed = False
            for tech in parent.findall("technical"):
                fingers = tech.findall("fingering")
                for item in fingers:
                    marks.append((item.text or "").strip())
                    if hide:
                        tech.remove(item)
                        changed = True
                if (
                    hide
                    and fingers
                    and len(tech) == 0
                    and not (tech.text or "").strip()
                ):
                    parent.remove(tech)
            if changed and len(parent) == 0 and not (parent.text or "").strip():
                note.remove(parent)
    if hide:
        if marks:
            ET.ElementTree(root).write(output, encoding="utf-8", xml_declaration=True)
        else:
            shutil.copyfile(src, output)
    else:
        shutil.copyfile(src, output)
    return {
        "pitched_noteheads": len(notes),
        "fingerings_in": len(marks),
        "fingerings_out": 0 if hide else len(marks),
        "unusual_fingering_labels": sum(
            m not in ("1", "2", "3", "4", "5") for m in marks
        ),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, nargs="?")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Report available tools. No network calls or changes.",
    )
    parser.add_argument(
        "--demo",
        action="store_true",
        help="Use one built-in chord instead of an input file.",
    )
    parser.add_argument("--output", type=Path, help="A new directory")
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
    ms = (
        os.environ.get("PIANO_MS")
        or shutil.which("mscore")
        or shutil.which("musescore4")
        or "/Applications/MuseScore 4.app/Contents/MacOS/mscore"
    )
    if a.check:
        require(not a.input and not a.output and not a.demo, "Run --check separately.")
        tools = {name: bool(shutil.which(name)) for name in ("ffmpeg", "basic-pitch")}
        tools["MuseScore"] = bool(shutil.which(ms))
        print(
            json.dumps(
                {
                    "python": sys.version.split()[0],
                    "xml_only": True,
                    "video_tools_on_path": all(tools.values()),
                    "tools": tools,
                }
            )
        )
        return
    require(a.output is not None, "Choose a new output directory with --output.")
    require(bool(a.demo) != bool(a.input), "Specify a local file or --demo.")
    src = a.input.expanduser().resolve(strict=True) if a.input else None
    dest = a.output.expanduser().absolute()
    require(
        (src is None or src.is_file()) and not dest.exists(),
        "Use an existing local input and a new output directory.",
    )
    score = src is None or src.suffix.lower() in (".musicxml", ".xml")
    require(
        score
        or src.suffix.lower() in (".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"),
        "Provide local video or uncompressed MusicXML.",
    )
    require(
        math.isfinite(a.seconds) and 1 <= a.seconds <= 90 and 0 <= a.start < 86400,
        "Invalid video range.",
    )
    require(
        not score or (a.start == 0 and a.seconds == 30),
        "Video range options apply to video only.",
    )
    if not score or not a.xml_only:
        require(shutil.which(ms), "Set PIANO_MS to the MuseScore 4 executable.")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as d:
        folder = Path(d)
        result = folder / "result"
        result.mkdir()
        if a.demo:
            src = folder / "example.musicxml"
            demo_score(src)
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
        report = read_score(src, out, a.fingering == "off", render=not a.xml_only)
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
