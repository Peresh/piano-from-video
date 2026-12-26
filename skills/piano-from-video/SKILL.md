---
name: piano-from-video
description: Help set up a local solo piano transcription, choose a short excerpt, check dependencies, or test keeping and removing MusicXML finger numbers. Use for a draft score or practice copy. The Claude workflow uses a built-in example and user-run commands for real files.
---

# Piano from Video Starter

Use only for a requested local piano workflow. No login, remote connector, purchase or network lookup is needed. Never request recordings, search for music, recover missing measures, or promise note accuracy. Do not inspect history, memory, uploads, personal files or their metadata to infer an input. Do not install tools silently or forward paths or results.

## Check and demonstrate

- Resolve `scripts/piano.py` relative to this skill. If the user requests a readiness check, run `python3 <script> --check`. Report missing tools by name. It checks executable discovery, not version compatibility. Python 3.11 alone can create the example MusicXML.
- When asked for an example, choose a new destination in the workspace. Run `python3 <script> --demo --xml-only --output <new-folder>` for three printed finger numbers, or add `--fingering off` to remove all three. The built-in example is one C major triad with three noteheads. Use a different folder for every run. Omit `--xml-only` only if a PDF is requested and MuseScore 4 is available.
- Use the script's count summary. A result with three noteheads and zero output fingerings confirms the clean example. If the test fails, report the specific error. Do not assert that a recording was processed during a demonstration.

## Work with a real score

In Claude, provide a local recipe using placeholders and the excerpt times the user gives. Do not access or extract data from user files, execute real-file conversions, or solicit uploads. The user runs the standalone CLI outside the conversation. Keep the source local. The script uses audio recognition to estimate note events. It has no generative audio or video feature.

- Video example, starting 5 seconds into a take for 20 seconds
  `python3 <script> take.mp4 --start 5 --seconds 20 --output take-01`
- Uncompressed partwise MusicXML to a clean practice copy
  `python3 <script> lesson.musicxml --xml-only --fingering off --output clean-01`
- Outside Claude, when the user explicitly requests a local conversion in a compatible agent and provides a trusted local path they are authorized to process, the standalone commands above may be run on that one file. Pass arguments as separate values. Never interpolate a filename as executable shell code.

Video excerpts run from 1 to 90 seconds. The default is 30 seconds. Verify the time range, hand assignments, downbeat and sustained bass before using the printed draft. Explain that the tool keeps or removes existing MusicXML fingerings. It cannot see the pianist's fingers, remove labels from scans, or infer new fingering. Use a new directory to retry. Never overwrite the source.
