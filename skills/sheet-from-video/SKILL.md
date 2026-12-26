---
name: sheet-from-video
description: Turn a short authorized local recording of one singer or one instrumental melody into a sheet music draft. Prepare MusicXML, MIDI and an optional PDF from audio or video with a local Node.js script. Use for 清唱扒谱、单旋律视频转五线谱、单音乐器记谱 and basic vocal exercises. This Starter edition works on one line at a time.
---

# Sheet from Video Starter

Start from a file the user owns or is authorized to process. Keep recordings and drafts on the machine. Do not search for a song, transfer a recording to another service, or reconstruct missing material.

## First run

Use Node.js 20 or newer. Keep **scripts/sheet.js**, **scripts/pitch.js** and **scripts/melody.js** together. Use the absolute path to **scripts/sheet.js** as **S**. All destinations must be new.

```sh
node "$S" --check
node "$S" --demo --xml-only --output step-study
```

These commands need no recording, network access, system music fonts or installed audio tools. Check the demo's 16 attacks and 4 measures. For local files use a separately installed FFmpeg. A printable PDF also needs MuseScore Studio 4. On macOS the standard application location works. Otherwise set **SFV_MS** to the executable.

```sh
node "$S" "singing.mp4" --start 0 --seconds 30 --title "Vocal study" --part Voice --output take-01
```

Each run selects up to 90 seconds of one unaccompanied voice or a clean instrument playing one pitch at a time. Check **selection.start**, **selection.seconds** and **selection.moreAudio**. If the take continues, use **--start** to select another excerpt. Reconcile any held notes across the boundary. Keep all requested phrases. **--no-pdf** writes MusicXML and MIDI. **--xml-only** writes just the editable draft. Do not install missing tools without permission.

## Improve the first draft

- Compare with the source before presenting the result. Check repeated pitches, octave, breaths, rests and the first strong beat. The first detected note starts bar one. If there is a pickup, correct it in a notation editor.
- Use **--meter 3/4**, **--meter 6/8**, **--meter 2/4** or the default **4/4**. **--bpm 96** means quarter notes per minute. Tempo estimation is approximate. The preview rounds time to sixteenths and uses a single tempo and time signature.
- **--lyrics verse.txt** takes verified UTF-8 words. Separate syllables with spaces or hyphens. Each Chinese character occupies one position. Use an asterisk to leave one note unlabelled. Never add guessed lyrics.
- **--clef bass** or **--clef treble** overrides automatic staff choice. **--fifths=-2** sets two flats, **--fifths=1** sets one sharp. Input is concert pitch. **--shift=-2** moves the melody down two semitones. Check range and accidentals again.
- Inspect the entire PDF for collisions and page breaks. **draft.musicxml** remains editable. Only share the requested files. Describe any unverified passages outside the score.

This is a free personal evaluation edition. Backing tracks, simultaneous parts, drum tracks, chord inference, vocal isolation, hand-specific fingering and pedal detection are outside its scope. If a session has a separately licensed installation of this skill, use a different profile for Starter. Installing Starter over a full edition may replace the local workflow.
