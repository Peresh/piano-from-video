# Sheet from Video

Make a printable first draft from a short clip of **solo singing or one instrumental melody**. Hear the notes, correct individual pitches, add your own lyrics, transpose and export MusicXML or MIDI. Your recording stays on your device when using the browser tool.

**[Open the free preview](https://peresh.github.io/piano-from-video/)** · [中文试用](https://peresh.github.io/piano-from-video/zh.html) · [Starter 2.0 download](https://github.com/Peresh/piano-from-video/releases/download/v2.0.1/sheet-from-video-starter-2.0.1.zip) · [Piano tools](#solo-piano)

## Which tool do I need?

| I have | Use | Result |
| --- | --- | --- |
| One singer, flute, violin or other single line | [Browser preview](https://peresh.github.io/piano-from-video/) | Listen to a melody, match lyrics, make a print copy or export MIDI and MusicXML |
| A longer video or a format the browser cannot read | [Local Starter skill](#agent-installation) | Use FFmpeg to select 1–90 seconds and MuseScore for a PDF |
| A two-hand solo piano recording | [Piano from Video](#solo-piano) | An editable piano draft |
| A piano score with fingering | [Practice Copies](https://peresh.github.io/piano-from-video/practice.html) | Keep or remove the existing finger numbers in a new MusicXML file |

## Try the browser demo

1. [Play the four-bar warm-up](https://peresh.github.io/piano-from-video/) or choose a short local recording. Use a solo take without a backing track. This page accepts files your browser can decode up to 48 MB and three minutes. Each excerpt can be up to 90 seconds. Longer takes start with the first 90 seconds. Choose another start time for the rest.
2. Use **Edit** to set the tempo, meter, clef or key signature. A key signature changes note spelling. Transpose changes the sounding pitch. Compare **Original** with **Play score**. Adjust pitches one semitone at a time.
3. Add verified syllables with spaces or hyphens. Chinese characters are handled individually. Use * to skip a note. Select **Print / PDF** for a paper copy with browser headers and footers turned off. Download before you leave the page. Use MusicXML for exact edits and MIDI for a sequencer.

This free personal preview follows one pitch at a time. It uses a steady pulse, a single time signature, concert pitch and a sixteenth-note grid. It treats the first note as the first beat. Slides, repeated notes, breaths, echoes and pickups can require correction. Separate the parts of a mixed recording before using Starter. The private Studio workflow and any paid editorial service are outside this download.

## Agent installation

Download [Sheet from Video Starter 2.0](https://github.com/Peresh/piano-from-video/releases/download/v2.0.1/sheet-from-video-starter-2.0.1.zip). Unzip, open **skills/sheet-from-video/SKILL.md**, and keep the three scripts together. Install that folder in your agent's personal skill directory. If you have another edition with this skill name, use a separate test profile. The repository address still says **piano-from-video** to preserve earlier links.

For a supported skills CLI, review the proposed scope before selecting an agent.

```sh
npx skills add Peresh/piano-from-video --skill sheet-from-video
```

Try asking an agent to check the local commands, print the included scale, or make a melody draft from a supplied unaccompanied recording. The command line works without an agent too.

## Run Starter locally

Use Node.js 20 or newer. From the extracted download or repository directory, these examples work without an account or network connection. The first two commands require only Node.

```sh
node skills/sheet-from-video/scripts/sheet.js --check
node skills/sheet-from-video/scripts/sheet.js --demo --xml-only --output warm-up
```

Install [FFmpeg](https://ffmpeg.org/) to read recordings and [MuseScore Studio 4](https://musescore.org/) for PDF export. On macOS the usual app location works. Otherwise set **SFV_MS** to the MuseScore executable. Example with your own recording and verified text file follows.

```sh
node skills/sheet-from-video/scripts/sheet.js vocal.mp4 --part Voice --title "Vocal study" --meter 6/8 --bpm 108 --lyrics verse.txt --output first-take
```

The local script also selects the first 90 seconds by default. Its report lists the actual start, duration and whether more audio follows. Set **--start 90 --seconds 30** to read the next 30 seconds. Leave out **--lyrics verse.txt** for a line without words. Use **--no-pdf** for MusicXML and MIDI alone. Each run needs a new folder. For a pitch shift use **--shift=-2** to move down two semitones. Use **--fifths=-2** to specify a two-flat key signature. See the [full option guide](skills/sheet-from-video/SKILL.md).

## Solo piano

The original [Piano from Video 1.1 skill](skills/piano-from-video) is a separate Python workflow. You can continue using it alongside the new melody tool. Its own [download](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/piano-from-video-starter-1.1.0.zip) and [lesson](https://practice-copies.pereshcheng.chatgpt.site/) are still available.

### Try the piano lesson

[Try the four-bar piano lesson](https://practice-copies.pereshcheng.chatgpt.site/). Switch between all 48 finger numbers, 24 hints and no numbers. The notes, rhythm and dynamics stay the same. No sign-in is required.

- [Print the one-page exercise (PDF)](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/C-major-practice-sheet.pdf) for your lesson.
- [Open all three versions in a notation editor (MusicXML ZIP)](https://github.com/Peresh/piano-from-video/releases/download/v1.1.0/Practice-Copies-sample.zip). Unzip the folder first.
- [Try removing finger numbers](https://peresh.github.io/piano-from-video/practice.html) from the built-in chord exercise or a trusted score on your device. Starter can keep or remove marks. The middle version in the lesson is a prepared example.

You can print the C major exercise and give the worksheets to your students. The [Starter software terms](LICENSE) cover the tool itself.

### First piano draft

Use a trusted local recording of your own clear, steady solo passage. Video mode needs Python 3.11, [FFmpeg](https://ffmpeg.org/), the [Basic Pitch CLI](https://github.com/spotify/basic-pitch) and [MuseScore Studio 4](https://musescore.org/). Install those separately. Set `PIANO_MS` to the executable if MuseScore is outside the default macOS location or not on PATH. The tested platform is macOS.

```sh
git clone https://github.com/Peresh/piano-from-video.git
cd piano-from-video
python3 skills/piano-from-video/scripts/piano.py my-take.mp4 --start 5 --seconds 20 --output take-01
```

Open `take-01/draft.pdf` and play the bass alone. Compare the first strong beat with the recording. Correct meter, held notes and hand assignment in `draft.musicxml` before working on fingerings. Use `draft.mid` in your DAW. Each run requires a new output folder. Clips default to 30 seconds and can be 1–90 seconds.

### How do I remove finger numbers from MusicXML?

For a single clean copy, use the [browser tool](https://peresh.github.io/piano-from-video/practice.html). To use a local Python script instead, run the following command from the repository folder.

```sh
python3 skills/piano-from-video/scripts/piano.py lesson.musicxml --fingering off --xml-only --output clean-01
```

This needs only Python. It removes MusicXML fingering elements from a new copy and reports counts. Omit `--xml-only` for a MuseScore PDF too. Use `--fingering keep` to preserve existing fingerings. Plain partwise MusicXML is supported. Scans, text labels and compressed MXL are outside this preview.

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

## What stays private?

The site processes audio locally. Local scripts have no upload endpoint or analytics. Use them directly if you do not want an agent host involved. Your files and musical rights stay yours. Only use material you are authorized to process. Do not submit recordings, scores or personal information to public issues.

## Why did my draft get the rhythm wrong?

Backing instruments, reverb, rubato, vibrato and overlapping tones can cause extra or missing notes. Check your clip boundaries and the first strong beat. Confirm the meter, set a known quarter-note tempo and try a shorter passage. If the part is in a different clef or transposition, make the correction before printing.

## Rights and support

Free for personal, noncommercial evaluation under the [Starter terms](LICENSE). Third-party licenses remain in force. [Notices](THIRD-PARTY.md) · [Privacy and support](https://peresh.github.io/piano-from-video/privacy.html) · [Private security report](SECURITY.md) · [Releases](https://github.com/Peresh/piano-from-video/releases) · [Suggest a use case](https://github.com/Peresh/piano-from-video/issues/new?template=pilot.yml)

[中文操作指南](https://peresh.github.io/piano-from-video/zh.html) · 视频音频转人声五线谱、清唱扒谱、歌词对齐、移调、钢琴视频转双手谱及去指法练习。
