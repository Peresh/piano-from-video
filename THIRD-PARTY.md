# Sheet from Video Starter · third-party notices

The following components keep their original licenses. Peresh’s evaluation terms apply to the original Starter implementation. They do not restrict any independent rights granted by these upstream projects.

| Component | Local use |
| --- | --- |
| [Pitchy 4.1.0](https://github.com/ianprime0509/pitchy/tree/d830636bdcd82b4a0648f65a5ebc182e231f8458) | Detects a single fundamental frequency and its clarity. |
| [fft.js 4.0.4](https://github.com/indutny/fft.js/tree/f8be92e1369f684da3e121e4c5b7fbcc8d50f868) | Fourier transform used by Pitchy. |
| [abcjs 6.7.3](https://github.com/paulrosen/abcjs/tree/dfdc22340217bac4504e6f00dd9e0c1635727a4b) | Engraves the website preview. The website includes the original basic distribution and its [MIT notice](https://github.com/Peresh/piano-from-video/blob/main/docs/assets/abcjs-basic-min.js.LICENSE). Starter uses its visual renderer. No sound samples are fetched. |

The Pitchy and fft.js sources are combined with local import and export wrappers for Node and the browser. Their full MIT notices are at the top of **pitch.js**, in both the skill and the website. The upstream files are [Pitchy index.js](https://github.com/ianprime0509/pitchy/blob/d830636bdcd82b4a0648f65a5ebc182e231f8458/index.js), [its license](https://github.com/ianprime0509/pitchy/blob/d830636bdcd82b4a0648f65a5ebc182e231f8458/LICENSE), [fft.js source](https://github.com/indutny/fft.js/blob/f8be92e1369f684da3e121e4c5b7fbcc8d50f868/lib/fft.js) and [its license](https://github.com/indutny/fft.js/blob/f8be92e1369f684da3e121e4c5b7fbcc8d50f868/README.md#license).

The command-line skill calls separate user installations of [Node.js](https://nodejs.org/), [FFmpeg](https://ffmpeg.org/legal.html) and, for PDF output, [MuseScore Studio](https://github.com/musescore/MuseScore). The older piano preview can call an independent installation of [Basic Pitch](https://github.com/spotify/basic-pitch). No external program, model, font package, licensed song or customer recording ships in the Starter skill download.

The website and the command-line draft use [MusicXML 4.0](https://www.w3.org/2021/06/musicxml40/). The browser reads formats supported by its [local audio decoder](https://developer.mozilla.org/en-US/docs/Web/API/BaseAudioContext/decodeAudioData). Upstream maintainers do not endorse this project.
