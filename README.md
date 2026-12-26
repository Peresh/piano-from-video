# Piano from Video

Turn a short solo piano video into printable **sheet music**, editable **MusicXML** and **MIDI** on your computer. Starter is a free preview for pianists and teachers. It also makes a clean practice copy from a score that already has fingering.

[Starter guide](https://peresh.github.io/piano-from-video/) · [Try the MusicXML tool](https://peresh.github.io/piano-from-video/practice.html) · [Try the command line](#first-draft) · [Install the skill](#agent-installation) · [Suggest a practice feature](https://github.com/Peresh/piano-from-video/issues/new?template=pilot.yml)

## Try it without a recording

[Try the four-bar piano lesson](https://practice-copies.pereshcheng.chatgpt.site/). Switch between all 48 finger numbers, 24 hints and no numbers. The notes, rhythm and dynamics stay the same. No sign-in is required.

- [Print the one-page exercise (PDF)](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/C-major-practice-sheet.pdf) for your lesson.
- [Open all three versions in a notation editor (MusicXML ZIP)](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/Practice-Copies-sample.zip). Unzip the folder first.
- [Try removing finger numbers](https://peresh.github.io/piano-from-video/practice.html) from the built-in chord exercise or a trusted score on your device. Starter can keep or remove marks. The middle version in the lesson is a prepared example.

You can print the C major exercise and give the worksheets to your students. The [Starter software terms](LICENSE) cover the tool itself.

## First draft

Use a trusted local recording of your own clear, steady solo passage. Video mode needs Python 3.11, [FFmpeg](https://ffmpeg.org/), the [Basic Pitch CLI](https://github.com/spotify/basic-pitch) and [MuseScore Studio 4](https://musescore.org/). Install those separately. Set `PIANO_MS` to the executable if MuseScore is outside the default macOS location or not on PATH. The tested platform is macOS.

```sh
git clone https://github.com/Peresh/piano-from-video.git
cd piano-from-video
python3 skills/piano-from-video/scripts/piano.py my-take.mp4 --start 5 --seconds 20 --output take-01
```

Open `take-01/draft.pdf` and play the bass alone. Compare the first strong beat with the recording. Correct meter, held notes and hand assignment in `draft.musicxml` before working on fingerings. Use `draft.mid` in your DAW. Each run requires a new output folder. Clips default to 30 seconds and can be 1–90 seconds.

## How do I remove finger numbers from MusicXML?

For a single clean copy, use the [browser tool](https://peresh.github.io/piano-from-video/practice.html). To use a local Python script instead, run the following command from the repository folder.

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

This uses Peresh’s GitHub marketplace. [Download the Starter skill ZIP](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/piano-from-video-starter-1.1.0.zip) to get just the skill folder and terms. For Codex, install the [skill folder](skills/piano-from-video) in your personal skills directory. Keep its scripts together. Use one edition per agent profile. If you use the [skills CLI](https://skills.sh/docs/cli), select your agent and review the proposed installation before confirming.

```sh
npx skills add Peresh/piano-from-video --skill piano-from-video
```

### Three prompts to try with Python 3.11

1. “Check whether the piano tools are available. Do not open a recording or install anything.”
2. “Make a MusicXML example of the built-in chord with finger numbers. Skip PDF export and use a fresh folder.”
3. “Make another example with all fingers hidden. Skip the PDF and tell me how many noteheads and fingerings remain.”

The command-line demo is a single chord. The two example files have three pitched noteheads each and respectively three and zero finger marks. Run the same checks directly with Python.

```sh
python3 skills/piano-from-video/scripts/piano.py --check
python3 skills/piano-from-video/scripts/piano.py --demo --xml-only --output example-marked
python3 skills/piano-from-video/scripts/piano.py --demo --xml-only --fingering off --output example-clean
```

In Claude, the skill runs diagnostics and the built-in example. For an actual recording or score it gives you the standalone command to run outside the chat. Do not attach recordings or scores. The tool cannot generate audio or video.

## Can it tell which fingers I played?

Starter uses the audio track. It cannot identify your fingers or add new finger numbers. Studio is a private workflow that adds hand-position candidates from calibrated video, suggested fingering, pedal editing and bar-by-bar playback checks. A visible fingertip alone cannot prove a key press. [Register interest without uploading a recording](https://github.com/Peresh/piano-from-video/issues/new?template=pilot.yml). No orders or payments are taken here.

## Does my recording leave my computer?

The script runs local tools with no upload or built-in analytics. An agent host may have its own privacy settings. Use the command line directly for a local workflow. Only process trusted media you have permission to use. Keep recordings, titles, file paths and personal data out of public issues.

## What can go wrong?

Background instruments, heavy reverb, rubato and overlapping notes can cause extra notes, missing notes and wrong beat groupings. A printed draft still needs musical review. If a tool is missing, check `ffmpeg -version`, `basic-pitch --help` and the path to MuseScore. If a clip is silent, select a later starting point.

[Release notes](https://github.com/Peresh/piano-from-video/releases) · [Report a problem without media](https://github.com/Peresh/piano-from-video/issues)

钢琴视频转五线谱 · 从本地独奏视频生成 PDF 初稿、MIDI 和 MusicXML，也可去掉已有谱子的指法数字。

## Rights and support

© Peresh. Use under the [Starter evaluation terms](LICENSE). [Privacy and support](https://peresh.github.io/piano-from-video/privacy.html) · [Report a security issue privately](SECURITY.md) · [中文操作指南](https://peresh.github.io/piano-from-video/zh.html)

No models, binaries or fonts from other projects are bundled. For video use, install the external [Basic Pitch CLI](https://github.com/spotify/basic-pitch) (Apache 2.0), [FFmpeg](https://ffmpeg.org/legal.html) (build-specific terms) and [MuseScore Studio](https://github.com/musescore/MuseScore) (GPLv3) separately. Their own terms apply. The preview grants no rights in music or recordings.
