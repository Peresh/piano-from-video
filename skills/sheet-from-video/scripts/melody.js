/* Sheet from Video Starter · One unaccompanied line. All processing is local.
 * This small edition uses Pitchy. See pitch.js for notices and LICENSE for terms.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./pitch.js"));
  else root.Melody = factory(root.PitchDetector);
})(globalThis, function (PitchDetector) {
  "use strict";
  const rate = 12000, hop = 120, ticks = 4;
  const meters = Object.freeze({"2/4":8,"3/4":12,"4/4":16,"6/8":12});
  const lengths = [16,12,8,6,4,3,2,1];
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo,n));
  const median = a => a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
  function check(ok, message) { if (!ok) throw new Error(message); }
  function sampleClip(input, sampleRate, start=0, seconds=90) {
    check(input && input.length && sampleRate >= 6000 && sampleRate <= 384000, "Cannot decode this audio.");
    check(Number.isFinite(start) && start>=0 && seconds>=1 && seconds<=90, "Select a clip of 1 to 90 seconds.");
    const base = Math.round(start * sampleRate);
    const count = Math.floor(Math.min((input.length-base)/sampleRate,seconds)*rate);
    check(count >= rate*.32,"Choose a longer passage with a clear melody.");
    const result = new Float32Array(count);
    // A short box filter before downsampling keeps this preview small.
    const width=Math.max(1,Math.round(sampleRate/rate));
    for(let i=0;i<count;++i) {
      const p=base+Math.floor(i*sampleRate/rate);
      let sum=0;
      for(let j=0;j<width;++j) sum+=input[p+j]||0;
      result[i]=sum/width;
    }
    return result;
  }
  function track(audio) {
    check(audio.length>=.32*rate && audio.length<=rate*90+1, "Choose a short passage with a clear melody.");
    const width=1024, detector=PitchDetector.forFloat32Array(width);
    const src=new Float32Array(audio.length+width);
    src.set(audio,width/2);
    const size=Math.ceil(audio.length/hop);
    const levels=[], pitch=[], conf=[];
    for(let n=0;n<size;n++) {
      const a=n*hop;
      let e=0;
      for(let i=a+width/2-hop;i<a+width/2+hop;i++) e+=src[i]*src[i];
      levels.push(Math.sqrt(e/(hop*2)));
    }
    const typical=levels.slice().sort((a,b)=>a-b)[Math.floor(.92*size)];
    check(typical>0.0001,"No audible melody. Try a stronger signal or a different start time.");
    const gate=Math.max(0.000075,typical*.026);
    for(let n=0;n<size;n++) {
      let p=null, c=0;
      if(levels[n]>gate) {
        const frame=src.subarray(n*hop,n*hop+width);
        const [hz,clarity]=detector.findPitch(frame,rate);
        if(clarity>=.68 && hz>=62 && hz<=1640) {
          p=69+12*Math.log2(hz/440); c=clarity;
        }
      }
      pitch.push(p); conf.push(c);
    }
    const smooth=pitch.map((p,i)=>{
      const window=pitch.slice(Math.max(0,i-2),i+3).filter(x=>x!==null);
      if(p===null && (levels[i]<=gate || window.length<3)) return null;
      return window.length>=2 ? median(window) : p;
    });
    const steps=[];
    let last=null;
    for(let i=0;i<size;i++){
      const f=smooth[i];
      if(f===null) {last=null;steps.push(null);continue;}
      if(last===null || Math.abs(f-last)>.64) last=Math.round(f);
      steps.push(last);
    }
    // A voiced run must survive a brief attack transient. Use an amplitude dip
    // to distinguish two separate strikes of the same pitch.
    const runs=[];
    let begin=0, attacked=false;
    for(let i=1;i<=size;i++) {
      let attack=false;
      if(i<size-4 && i-begin>=9 && steps[i]!==null && steps[i]===steps[i-1]){
        const l=levels[i-1];
        attack=l<levels[i] && l<=levels[i-2] &&
          l<.32*Math.min(Math.max(...levels.slice(Math.max(begin,i-11),i-2)), Math.max(...levels.slice(i+1,i+6)));
      }
      if(i<size && !attack && steps[i]===steps[begin]) continue;
      if(steps[begin]!==null && i-begin>=6) {
        const mp=steps[begin], prev=runs[runs.length-1];
        if(prev && prev.midi===mp && begin-prev.end<=10 && !attacked &&
          !levels.slice(prev.end,begin).some(v=>v<gate)){
          prev.end=i;
        } else runs.push({midi:mp,start:begin,end:i,clear:median(conf.slice(begin,i))});
      }
      begin=i; attacked=attack;
    }
    // Correct a brief octave flip only inside an uninterrupted pitch.
    const kept=[];
    for (const r of runs) {
      const prev=kept.at(-1);
      if(r.end-r.start<8) continue;
      // Recover the start of a connected semitone approach omitted by
      // the short-run filter. Never move back across silence or another note.
      let edge=r.start;
      while(edge>Math.max(0,r.start-7,prev?.end||0) &&
            Math.abs(steps[edge-1]-r.midi)===1 && levels[edge-1]>gate) edge--;
      if(r.start-edge>=2 &&
        levels[r.start-1]>.3*Math.min(levels[edge],levels[r.start+2])) r.start=edge;
      const inside=prev&&r.start>prev.end&&r.start-prev.end<9&&prev.midi===r.midi&&
        steps.slice(prev.end,r.start).every(p=>p!==null && Math.abs(prev.midi-p)===12);
      if(inside)prev.end=r.end;
      else kept.push(r);
    }
    check(kept.length>0,"No clear notes. Use one voice or an instrument without backing.");
    return kept.map(r=>({midi:r.midi,start:r.start/100,end:r.end/100,quality:r.clear}));
  }

  function tempo(notes) {
    if(notes.length<3) return 100;
    const first=notes[0].start;
    let best=100,loss=Infinity;
    const gaps=notes.slice(1).map((n,i)=>n.start-notes[i].start);
    for(let b=50;b<=190;b++) {
      const cost=notes.reduce((s,n)=>{
        const q=(n.start-first)*b/60;
        return s+Math.min(.2,Math.abs(q*2-Math.round(q*2)))*3+
          .12*Math.abs(q-Math.round(q));
      },0)/notes.length;
      const g=median(gaps)*b/60;
      const test=cost+.055*Math.abs(Math.log2(g))+.1*Math.abs(Math.log2(b/106));
      if(test<loss){best=b;loss=test;}
    }
    return best;
  }
  function textField(value,limit){
    const t=String(value||"").trim();
    check(t.length<=limit && !/[\u0000-\u001f\ud800-\udfff\ufffe\uffff]/u.test(t),"Use shorter plain text on one line.");
    return t;
  }
  function words(value, count){
    const lines=String(value||"").trim().replace(/([\p{Script=Han}])/gu," $1 ").split(/\s+/).filter(Boolean);
    const tokens=[];
    for(const line of lines) {
      const split=line.split("-").filter(Boolean);
      check(split.length,"Put hyphens between syllables.");
      split.forEach((x,i)=>{
        const item=textField(x,36);
        if(item==="_" || item==="*") tokens.push(null);
        else tokens.push({s:item,k:split.length===1?"single":i===0?"begin":i===split.length-1?"end":"middle"});
      });
    }
    check(tokens.length<=count,"More syllables than notes. Check the words or clip length.");
    return tokens;
  }
  const signatures=["Db","Ab","Eb","Bb","F","C","G","D","A","E","B"];
  function signs(fifths){
    const map={};
    for(const x of (fifths<0?"BEADG":"FCGDA").slice(0,Math.abs(fifths)))map[x]=fifths<0?-1:1;
    return map;
  }
  function spell(p, fifths){
    const name=(fifths<0?["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"]:notes)[p%12];
    return {step:name[0],alter:name.length===1?0:name[1]==="#"?1:-1,octave:Math.floor(p/12)-1};
  }
  function signature(events, opt){
    if(opt!==undefined && opt!=="" && opt!=="auto"){
      const f=Number(opt);
      check(Number.isInteger(f)&&Math.abs(f)<=5,"Choose a signature with up to five flats or sharps.");
      return f;
    }
    let best=0, loss=Infinity;
    for(let f=-5;f<=5;f++){
      const base=signs(f);
      let cost=Math.abs(f)*.45;
      for(const e of events){
        const {step,alter}=spell(e.p,f);
        if((base[step]||0)!==alter)cost+=1;
      }
      if(cost<loss){loss=cost;best=f;}
    }
    return best;
  }
  function chooseStaff(events) {
    function penalty(low,high){
      return events.reduce((s,e)=>s+Math.pow(Math.max(low-e.p,0,e.p-high),2),0);
    }
    return penalty(41,59)<penalty(62,79)?"bass":"treble";
  }
  function arrange(raw, opt={}) {
    const meter=opt.meter||"4/4";
    check(Object.hasOwn(meters,meter),"Choose 2/4, 3/4, 4/4 or 6/8.");
    const bpm=opt.bpm==null || opt.bpm==="" ? tempo(raw) : Number(opt.bpm);
    check(Number.isInteger(bpm)&&bpm>=40&&bpm<=220,"Use a whole tempo from 40 to 220.");
    const shift=Number(opt.shift||0);
    check(Number.isInteger(shift)&&Math.abs(shift)<=12,"Choose a shift from −12 to 12 semitones.");
    check(raw.length&&raw.length<=1100,"Choose a shorter passage.");
    const clock=x=>Math.max(0,Math.round((x-raw[0].start)*bpm*ticks/60));
    const events=[];
    for(const [id,n] of raw.entries()) {
      const p=n.midi+shift,t=clock(n.start);
      check(Number.isInteger(p)&&p>=21&&p<=108,"This note is outside the preview range.");
      const prev=events.at(-1);
      if(prev) {
        if(t===prev.t) throw new Error("Two attacks share a sixteenth. Try a faster tempo or a cleaner clip.");
        check(t>prev.t,"Check the order of the notes.");
        if(t-prev.z<=1 && n.start-raw[prev.id].end<.34*60/bpm)prev.z=t;
        prev.z=Math.min(prev.z,t);
      }
      events.push({p,t,z:Math.max(t+1,clock(n.end)),id});
    }
    const labels=words(opt.lyrics,events.length);
    events.forEach((e,i)=>e.label=labels[i]||null);
    const clef=opt.clef&&opt.clef!=="auto"?opt.clef:chooseStaff(events);
    check(["treble","bass"].includes(clef),"Select a treble or bass clef.");
    const title=textField(opt.title||"Melody study",80)||"Melody study";
    const part=textField(opt.part||"Melody",40)||"Melody";
    return {title,part,clef,bpm,meter,events,fifths:signature(events,opt.fifths)};
  }

  function measures(score) {
    const width=meters[score.meter], beat=score.meter==="6/8"?6:4;
    const rows=[];
    function add(a,z,e) {
      while(a<z){
        const k=Math.floor(a/width),pos=a%width, room=width-pos;
        let span=Math.min(z-a,room);
        if(pos%beat) span=Math.min(span,beat-pos%beat);
        else if(beat===6 && span>beat && span%beat) span=beat;
        const n=lengths.find(x=>x<=span);
        check(n,"Cannot write this rhythm.");
        if(!rows[k])rows[k]=[];
        rows[k].push({p:e?.p??null,d:n,t:a,id:e?.id??null,stop:!!e&&a>e.t,start:!!e&&a+n<e.z,label:e&&a===e.t?e.label:null});
        a+=n;
      }
    }
    let time=0;
    for(const e of score.events) {
      if(e.t>time)add(time,e.t,null);
      add(e.t,e.z,e);time=e.z;
    }
    add(time,Math.ceil(time/width)*width,null);
    return rows;
  }
  const study=[60,62,64,65,67,67,69,71,72,71,69,67,65,64,62,60].map((midi,i)=>({midi,start:i*.5,end:i*.5+.45,quality:1}));
  function demo(){return study.map(x=>({...x}));}


  const notes=["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
  const kind={16:"whole",12:"half",8:"half",6:"quarter",4:"quarter",3:"eighth",2:"eighth",1:"16th"};
  function escaped(s){return s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");}
  function xml(s) {
    const bars=measures(s);
    const [n,d]=s.meter.split("/");
    const st=s.clef==="bass"?["F",4]:["G",2];
    const l=['<?xml version="1.0" encoding="UTF-8"?>',
      '<score-partwise version="4.0">','<work><work-title>'+escaped(s.title)+'</work-title></work>',
      '<defaults><scaling><millimeters>7</millimeters><tenths>40</tenths></scaling><page-layout><page-height>1697.14</page-height><page-width>1200</page-width><page-margins type="both"><left-margin>80</left-margin><right-margin>80</right-margin><top-margin>90</top-margin><bottom-margin>90</bottom-margin></page-margins></page-layout></defaults>',
      '<part-list><score-part id="P1"><part-name>'+escaped(s.part)+'</part-name></score-part></part-list>','<part id="P1">'];
    bars.forEach((bar,i)=>{
      l.push('<measure number="'+(i+1)+'">');
      if(!i) {
        l.push('<attributes><divisions>4</divisions><key><fifths>'+s.fifths+'</fifths></key><time><beats>'+n+'</beats><beat-type>'+d+'</beat-type></time><clef><sign>'+st[0]+'</sign><line>'+st[1]+'</line></clef></attributes>');
        l.push('<direction placement="above"><direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>'+s.bpm+'</per-minute></metronome></direction-type><sound tempo="'+s.bpm+'"/></direction>');
      }
      for(const e of bar) {
        const pitch=spell(e.p,s.fifths);
        const ties=[...(e.stop?["stop"]:[]),...(e.start?["start"]:[])];
        l.push('<note>',e.p===null?'<rest/>':'<pitch><step>'+pitch.step+'</step>'+(pitch.alter?'<alter>'+pitch.alter+'</alter>':'')+'<octave>'+pitch.octave+'</octave></pitch>');
        l.push('<duration>'+e.d+'</duration>');
        for(const tie of ties)l.push('<tie type="'+tie+'"/>');
        l.push('<type>'+kind[e.d]+'</type>'+([3,6,12].includes(e.d)?'<dot/>':''));
        if(ties.length)l.push('<notations>'+ties.map(k=>'<tied type="'+k+'"/>').join("")+'</notations>');
        if(e.label) l.push('<lyric number="1"><syllabic>'+e.label.k+'</syllabic><text>'+escaped(e.label.s)+'</text></lyric>');
        l.push('</note>');
      }
      if(i===bars.length-1)l.push('<barline location="right"><bar-style>light-heavy</bar-style></barline>');
      l.push('</measure>');
    });
    return l.concat("</part>","</score-partwise>").join("\n")+"\n";
  }

  function midi(s) {
    const usec=Math.round(60000000/s.bpm),[n,d]=s.meter.split("/").map(Number);
    const a=[0,255,81,3,(usec>>16)&255,(usec>>8)&255,usec&255,0,255,88,4,n,Math.log2(d),s.meter==="6/8"?36:24,8,0,192,0];
    function delta(t){
      let number=t*120;const arr=[number&127];
      while(number>>=7)arr.unshift(128|(number&127));
      a.push(...arr);
    }
    let pos=0;
    for(const e of s.events){
      delta(e.t-pos);a.push(144,e.p,78);
      delta(e.z-e.t);a.push(128,e.p,0);
      pos=e.z;
    }
    a.push(0,255,47,0);
    const len=a.length;
    return new Uint8Array([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,(len>>24)&255,(len>>16)&255,(len>>8)&255,len&255,...a]);
  }

  // All ABC directives come from fixed choices. User text is never treated as notation.
  function abc(s,barsPerLine=4) {
    const bars=measures(s);
    const lines=["X:1","M:"+s.meter,"L:1/16","K:"+signatures[5+s.fifths]+" clef="+s.clef];
    const lyrics=s.events.some(e=>e.label);
    for(let i=0;i<bars.length;i+=barsPerLine) {
      let line="",w=[];
      bars.slice(i,i+barsPerLine).forEach((bar,j)=>{
        const accidentals=new Map(),base=signs(s.fifths);
        for(const e of bar) {
          if(e.t%(s.meter==="6/8"?6:4)===0)line+=" ";
          if(e.p===null){line+="z"+e.d;continue;}
          const {step,alter,octave:o}=spell(e.p,s.fifths),key=step+o;
          const previous=accidentals.get(key)??base[step]??0;
          const prefix=previous===alter?"":alter<0?"_":alter>0?"^":"=";
          accidentals.set(key,alter);
          const suffix=o<4?",".repeat(4-o):"'".repeat(o-4);
          line+=prefix+step+suffix+String(e.d)+(e.start?"-":"");
          if(lyrics) {
            const syllable=(e.label?.s||"").replace(/[^\p{L}\p{M}\p{N}’'.,!?，。！？]/gu,"");
            w.push(syllable ? syllable+(["begin","middle"].includes(e.label?.k)?"-":"") : "*");
          }
        }
        line+=i+j===bars.length-1?" |]":" |";
      });
      lines.push(line.trim());if(lyrics)lines.push("w: "+w.join(" "));
    }
    return lines.join("\n");
  }
  return Object.freeze({rate,track,arrange,tempo,demo,measures,xml,midi,abc,sampleClip,meters,spell});
});
