/* Regression tests for the free single-line tool. No recordings or npm downloads. */
const assert = require("node:assert/strict");
const {test} = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const dir = path.join(__dirname,"..","skills","sheet-from-video","scripts");
const M = require(path.join(dir,"melody.js"));

test("the web and local versions use the same detector and timing code",()=>{
  for(const f of ["melody.js","pitch.js"])assert.deepEqual(fs.readFileSync(path.join(dir,f)),fs.readFileSync(path.join(__dirname,"..","docs","assets",f)));
});
test("the warm-up has four complete bars, a repeated note and a MIDI header",()=>{
  const s=M.arrange(M.demo());
  assert.equal(s.events.length,16);
  assert.equal(s.bpm,120);
  assert.equal(s.events[4].p,s.events[5].p);
  assert.equal(M.measures(s).length,4);
  assert.equal(Buffer.from(M.midi(s)).toString("ascii",0,4),"MThd");
});
test("two strikes of the same pitch have independent onsets",()=>{
  const x=new Float32Array(2*M.rate);
  for(let i=0;i<x.length;i++){
    const t=i/M.rate,sub=t%.5;
    const p=[48,48,50,51][Math.floor(t/.5)],hz=440*2**((p-69)/12);
    if(sub<=.43)x[i]=Math.min(1,sub/.02,(.43-sub)/.02)*.75*Math.sin(2*Math.PI*hz*t);
  }
  const raw=M.track(x);
  assert.deepEqual(raw.map(n=>n.midi),[48,48,50,51]);
  assert.equal(M.arrange(raw).clef,"bass");
  raw.forEach((n,i)=>assert(Math.abs(n.start-i*.5)<.05));
});
test("time signature, spelling and pitch shifts are independent",()=>{
  for(const [meter,w]of Object.entries(M.meters))for(const fifths of [-5,-2,0,2,5]) {
    const s=M.arrange(M.demo(),{meter,fifths,shift:-1});
    assert.equal(s.events[0].p,59);
    for(const b of M.measures(s))assert.equal(b.reduce((v,n)=>v+n.d,0),w);
    const xml=M.xml(s);
    assert(xml.includes("<fifths>"+fifths+"</fifths>"));
    assert.equal((xml.match(/<tie type="stop"/g)||[]).length,(xml.match(/<tie type="start"/g)||[]).length);
    for(let p=21;p<=108;p++){
      const k=M.spell(p,fifths);
      assert.equal((k.octave+1)*12+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[k.step]+k.alter,p);
    }
  }
});
test("non-notation text and invalid lyric counts cannot enter the draft",()=>{
  const s=M.arrange(M.demo(),{title:"<x> & study",lyrics:"la-li * 练习"});
  assert(M.xml(s).includes("&lt;x&gt; &amp; study"));
  assert(M.xml(s).includes("<syllabic>begin</syllabic>"));
  assert.equal((M.xml(s).match(/<lyric /g)||[]).length,4);
  assert.throws(()=>M.arrange(M.demo(),{lyrics:"ah ".repeat(17)}));
  assert.throws(()=>M.arrange(M.demo(),{meter:"7/9"}));
  assert.throws(()=>M.arrange(M.demo(),{shift:-99}));
  assert.throws(()=>M.track(new Float32Array(M.rate)));
});
test("an attack held through a bar line is tied, with one syllable and one MIDI attack",()=>{
  const s=M.arrange([{midi:60,start:0,end:2.5,quality:1}],{bpm:120,lyrics:"Ah"});
  const xml=M.xml(s);
  assert.equal(M.measures(s).length,2);
  assert(xml.includes('<tie type="start"/>'));
  assert(xml.includes('<tie type="stop"/>'));
  assert.equal((xml.match(/<lyric /g)||[]).length,1);
  assert.equal(M.midi(s).filter(x=>x===144).length,1);
});
