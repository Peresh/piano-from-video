#!/usr/bin/env node
/* Sheet from Video Starter · Node 20+ · trusted local files only. */
"use strict";
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const {parseArgs} = require("node:util");
const {spawnSync} = require("node:child_process");
const M = require("./melody.js");
const usage = [
  "Sheet from Video Starter 2.0 · one voice or solo melody",
  "  node sheet.js --check",
  "  node sheet.js --demo --output study [--xml-only]",
  "  node sheet.js take.mp4 --output take-01 [--start 0 --seconds 90]",
  "       [--title TITLE] [--part Voice] [--meter 4/4] [--bpm 100]",
  "       [--clef auto|treble|bass] [--shift=-2] [--fifths=-2] [--lyrics syllables.txt]",
  "Use a new output folder. FFmpeg reads clips. MuseScore 4 prints drafts.",
  "With --xml-only, write just MusicXML. Use --no-pdf for MusicXML and MIDI."
].join("\n");
function check(ok, message) { if (!ok) throw new Error(message); }
function tool(names) {
  for (const item of names.filter(Boolean)) {
    for(const dir of path.isAbsolute(item)?[""]:(process.env.PATH||"").split(path.delimiter).filter(Boolean)){
      const file=path.resolve(dir,item);
      try {
        fs.accessSync(file,fs.constants.X_OK);
        if(fs.statSync(file).isFile()) return file;
      } catch {}
    }
  }
  return null;
}
function invoke(exe,args,env=process.env) {
  const res=spawnSync(exe,args,{env,timeout:180000,maxBuffer:12*1024*1024,stdio:["ignore","pipe","pipe"],windowsHide:true});
  check(!res.error && res.status===0,path.basename(exe)+" failed. Check the local file, selected range and installation.");
  return res.stdout;
}
function render(ms, source, dest) {
  const env={...process.env};
  const profile=fs.mkdtempSync(path.join(os.tmpdir(),"sheet-preview-"));
  try {
    if(process.platform==="darwin"){
      env.HOME=profile;env.CFFIXED_USER_HOME=profile;
      for(const p of ["Library/Preferences","Library/Application Support","Documents/MuseScore4/SoundFonts"])
        fs.mkdirSync(path.join(profile,p),{recursive:true});
    }
    invoke(ms,["-o",dest,source],env);
    const pdf=fs.readFileSync(dest);
    check(pdf.length>1500 && pdf.toString("ascii",0,5)==="%PDF-" && pdf.includes("%%EOF"),"No printable PDF. Check MuseScore.");
  } finally { fs.rmSync(profile,{recursive:true,force:true}); }
}
function source(p){
  const f=fs.realpathSync(p);
  check(fs.statSync(f).isFile(),"Choose a local file.");
  return f;
}
function main() {
  const options={};
  for(const field of ["check","help","demo","no-pdf","xml-only"])options[field]={type:"boolean"};
  for(const field of ["output","start","seconds","title","part","meter","bpm","clef","shift","lyrics","fifths"])options[field]={type:"string"};
  const {values:o,positionals:files}=parseArgs({allowPositionals:true,options});
  if(o.help){console.log(usage);return;}
  const ffmpeg=tool(["ffmpeg"]);
  const ms=tool([process.env.SFV_MS,process.env.PIANO_MS,"/Applications/MuseScore 4.app/Contents/MacOS/mscore","mscore","musescore4","MuseScore4"]);
  if(o.check){console.log(JSON.stringify({starter:"2.0.1",node:process.versions.node,ffmpeg:!!ffmpeg,musescore4:!!ms},null,2));return;}
  check(files.length===(o.demo?0:1)&&o.output,usage);
  const out=path.resolve(o.output);
  check(!fs.existsSync(out),"Choose a new output folder. Existing files are never replaced.");
  const pdf=!(o["no-pdf"]||o["xml-only"]);
  if(pdf)check(ms,"Install MuseScore 4, set SFV_MS, or add --no-pdf.");
  let raw,selection;
  if(o.demo){
    raw=M.demo();
    o.bpm??="120";o.title??="Stepwise study";o.part??="Voice";
  } else {
    const f=source(files[0]);
    check(/\.(wav|aif|aiff|mp3|aac|flac|ogg|m4a|mp4|mov|mkv|m4v|opus|webm)$/i.test(f),"Select a trusted local recording.");
    const start=Number(o.start??0),seconds=Number(o.seconds??90);
    check(Number.isFinite(start)&&start>=0&&seconds>=1&&seconds<=90,"Use a nonnegative start and 1 to 90 seconds.");
    check(ffmpeg,"Install FFmpeg to read a clip.");
    const data=invoke(ffmpeg,["-v","error","-nostdin","-protocol_whitelist","file,pipe","-i",f,"-map","0:a:0","-vn","-sn","-ss",String(start),"-t",String(seconds+.05),"-ac","1","-ar",String(M.rate),"-f","f32le","pipe:1"]);
    check(data.byteLength>=M.rate*1.28,"Select a passage with audible notes.");
    // Decode a small look-ahead so that a partial excerpt is never mistaken for a complete file.
    const count=Math.min(Math.floor(data.byteLength/4),Math.round(seconds*M.rate));
    selection={start,seconds:count/M.rate,moreAudio:data.byteLength>4*(count+1)};
    const x=new Float32Array(data.buffer.slice(data.byteOffset,data.byteOffset+4*count));
    raw=M.track(x);
  }
  if(o.lyrics){
    const p=source(o.lyrics);
    check(path.extname(p).toLowerCase()===".txt"&&fs.statSync(p).size<=128*1024,"Supply a small UTF-8 .txt file with one syllable per note.");
    o.lyrics=fs.readFileSync(p,"utf8");
  }
  const s=M.arrange(raw,o);
  const xml=M.xml(s);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.mkdirSync(out,{mode:0o700});
  const score=path.join(out,"draft.musicxml");
  fs.writeFileSync(score,xml,{flag:"wx"});
  if(!o["xml-only"]) fs.writeFileSync(path.join(out,"draft.mid"),M.midi(s),{flag:"wx"});
  if(pdf)render(ms,score,path.join(out,"draft.pdf"));
  if(selection?.moreAudio) console.error("Excerpt only. Audio continues after "+(selection.start+selection.seconds).toFixed(2)+" s. Use --start for the next section.");
  console.log(JSON.stringify({folder:out,selection,notes:s.events.length,bars:M.measures(s).length,bpm:s.bpm,meter:s.meter,pdf,tempoEstimated:!o.bpm,review:"Check the first beat, repeated notes, duration, accidental spelling and lyric alignment against the recording."}));
}
try { main(); } catch(e){ console.error("Sheet from Video · "+e.message);process.exitCode=1; }
