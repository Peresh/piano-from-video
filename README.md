# Piano from Video

Turn a short solo piano video into printable **sheet music**, editable **MusicXML** and **MIDI** on your computer. Starter is a free preview for pianists and teachers. It also makes a clean practice copy from a score that already has fingering.

[Starter guide](https://peresh.github.io/piano-from-video/) · [Try the command line](#first-draft) · [Install the skill](#agent-installation) · [Tell us what you need in Studio](https://github.com/Peresh/piano-from-video/issues/new?template=pilot.yml)

## First draft

Start with a clear, steady solo passage. Video mode needs Python 3.11, [FFmpeg](https://ffmpeg.org/), the [Basic Pitch CLI](https://github.com/spotify/basic-pitch) and [MuseScore Studio 4](https://musescore.org/). Install those separately. Set `PIANO_MS` to the executable if MuseScore is outside the default macOS location or not on PATH. The tested platform is macOS.

```sh
git clone https://github.com/Peresh/piano-from-video.git
cd piano-from-video
python3 skills/piano-from-video/scripts/piano.py my-take.mp4 --start 5 --seconds 20 --output take-01
```

Open `take-01/draft.pdf` and play the bass alone. Compare the first strong beat with the recording. Correct meter, held notes and hand assignment in `draft.musicxml` before working on fingerings. Use `draft.mid` in your DAW. Each run requires a new output folder. Clips default to 30 seconds and can be 1–90 seconds.

## How do I remove finger numbers from MusicXML?

```sh
python3 skills/piano-from-video/scripts/piano.py lesson.musicxml --fingering off --xml-only --output clean-01
```

This needs only Python. It removes MusicXML fingering elements from a new copy and reports counts. Omit `--xml-only` for a MuseScore PDF too. Use `--fingering keep` to preserve existing fingerings. Plain partwise MusicXML is supported. Scans, text labels and compressed MXL are outside this preview.

## Agent installation

From Claude Code, use the GitHub marketplace directly.

```text
/plugin marketplace add Peresh/piano-from-video
/plugin install piano-from-video@peresh-piano
```

For Codex, install the [skill folder](skills/piano-from-video) in your personal skills directory. Keep its scripts together. If you have Studio, use only one edition in the same agent profile. The external music tools are still required.

Try asking “Turn the first 20 seconds of my local piano take into a draft PDF and editable score.” Review the notes before relying on the result.

## Can it tell which fingers I played?

Starter uses the audio track. It cannot identify your fingers. Studio is a private trial that adds hand-position candidates from calibrated video, suggested fingering, pedal editing and bar-by-bar playback checks. A visible fingertip alone cannot prove a key press. [Register interest without uploading a recording](https://github.com/Peresh/piano-from-video/issues/new?template=pilot.yml). No orders or payments are taken here.

## Does my recording leave my computer?

The script runs local tools with no upload or built-in analytics. An agent host may have its own privacy settings. Use the command line directly for a local workflow. Only process trusted media you have permission to use. Keep recordings, titles, file paths and personal data out of public issues.

## What can go wrong?

Background instruments, heavy reverb, rubato and overlapping notes can cause extra notes, missing notes and wrong beat groupings. A printed draft still needs musical review. If a tool is missing, check `ffmpeg -version`, `basic-pitch --help` and the path to MuseScore. If a clip is silent, select a later starting point.

[Release notes](https://github.com/Peresh/piano-from-video/releases) · [Report a problem without media](https://github.com/Peresh/piano-from-video/issues)

钢琴视频转五线谱 · 从本地独奏视频生成 PDF 初稿、MIDI 和 MusicXML，也可去掉已有谱子的指法数字。

© Peresh. Free to run locally for personal evaluation. All other rights reserved. Third-party tools have their own terms.
