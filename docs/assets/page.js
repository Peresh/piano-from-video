/* Sheet from Video Starter. No storage, fetch, cookies, analytics or audio uploads. */
(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const zh=document.documentElement.lang.startsWith('zh');
  const t=(en,cn)=>zh?cn:en;
  const M=window.Melody;
  const edited=['title','part','bpm','meter','clef','fifths','shift','lyrics'];
  const exports=['xml','midi','print'];
  let raw=[],current=null,history=[],fileAudio=null,origin=null,busy=false,printing=false;
  let ctx=null,player=null,marker=0,epoch=0,playing=0;
  const demoTitle=t('Vocal warm-up','发声练习');
  const demoText=t('Do re mi fa sol sol la ti do ti la sol fa mi re do','哆 来 咪 发 嗦 嗦 拉 西 哆 西 拉 嗦 发 咪 来 哆');
  function say(msg='',error=false){
    el('message').textContent=msg;
    el('message').toggleAttribute('data-alert',error);
  }
  function toggleButtons(){
    exports.concat(['play','original']).forEach(id=>el(id).disabled=busy||!current);
    el('choose').disabled=busy;
    el('make').disabled=busy||!fileAudio;
    el('reset').disabled=busy;
    el('undo').disabled=busy||history.length===0;
    el('down').disabled=el('up').disabled=busy||raw.length===0;
    el('edit').disabled=busy;
  }
  function controls(open){
    el('editor').hidden=!open;
    el('edit').setAttribute('aria-expanded',String(open));
    if(open){
      el('editor').scrollIntoView({block:'nearest'});
      el('title').focus({preventScroll:true});
    }
  }
  function end(){
    playing++;
    if(player){try{player.stop();}catch{}player=null;}
    if(marker) cancelAnimationFrame(marker);
    marker=0;
    el('play').removeAttribute('data-on');
    el('play').querySelector('span').textContent=t('Play score','播放乐谱');
    el('original').textContent=t('Original','原录音');
    el('notation').querySelectorAll('.sounding').forEach(n=>n.classList.remove('sounding'));
  }
  function caption(){
    if(!current)return;
    const n=current.events.length,b=M.measures(current).length;
    el('counts').textContent=t(n+(n===1?' note':' notes')+' · '+b+(b===1?' bar':' bars'),n+' 个音 · '+b+' 小节');
    el('notation').setAttribute('aria-label',current.title+' · '+el('counts').textContent);
  }
  function draw(){
    if(!current)return;
    const target=el('notation');
    const room=printing?775:Math.floor(target.getBoundingClientRect().width);
    const measures=M.measures(current);
    const weight=bar=>bar.reduce((n,e)=>n+Math.max(1,(e.label?.s.length||0)*.48),0);
    const density=Math.max(...measures.map(weight));
    const perBar=density>11?288:density>7?203:126;
    const capacity=Math.max(1,Math.min(4,Math.floor((room-42)/perBar)));
    const rows=Math.ceil(measures.length/capacity);
    const short=measures.length===4 && density<=5 && room>=472;
    const n=short?4:(measures.length===4 && density<=5 && room>=230?2:Math.ceil(measures.length/rows));
    const staffwidth=Math.max(short?548:300,room-12);
    const sheet=window.ABCJS.renderAbc(target,M.abc(current,n),{
      responsive:"resize",staffwidth,add_classes:true,oneSvgPerLine:true,
      paddingleft:3,paddingright:8,paddingtop:8,paddingbottom:8,
      foregroundColor:printing?"#101010":"#132344",selectionColor:"#244cc8",stretchlast:.52,scale:1,
      format:{vocalfont:"Times-Roman 14",staffsep:38}
    });
    if(!sheet?.length || !target.querySelector('svg'))throw new Error(t('Unable to display these notes. Check your settings.','暂时无法显示这份谱，请检查设置。'));
    caption();
  }
  function rebuild(){
    end();
    el('feedback').textContent='';
    try{
      const opt=Object.fromEntries(edited.map(key=>[key,el(key).value]));
      current=M.arrange(raw,opt);
      el('song').textContent=current.title;
      el('partName').textContent=current.part;
      el('metronome').textContent='♩ = '+current.bpm;
      const selected=el('note').value||'0';
      const options=current.events.map((e,i)=>{
        const p=M.spell(e.p,current.fifths);
        return new Option((i+1)+' · '+p.step+(p.alter<0?'♭':p.alter?'♯':'')+p.octave,String(i));
      });
      el('note').replaceChildren(...options);
      if(+selected<raw.length)el('note').value=selected;
      el('note').disabled=false;
      draw();
    }catch(err){
      current=null;
      const explain=zh?chinese(err.message):err.message;
      el('feedback').textContent=explain;
      el('counts').textContent=t('Check edits','请检查修改');
      el('note').disabled=true;
    }
    toggleButtons();
    return !!current;
  }
  function chinese(msg){
    if(/syllab/i.test(msg))return '请核对歌词和音符数量。每个音填一个音节，也可以用 * 跳过。';
    if(/two attacks/i.test(msg))return '有两个起音挤在同一十六分音符内，请提高速度或选更清晰的片段。';
    if(/whole tempo/i.test(msg))return '请输入 40 到 220 之间的整数速度。';
    if(/range/i.test(msg))return '音符超出演示音域，请缩小移调幅度。';
    if(/No clear|no audible|longer/i.test(msg))return '没有找到清晰的旋律。请换一段清唱或单音乐器录音。';
    if(/shorter passage/i.test(msg))return '请选择一段更短的单旋律。';
    if(/one line/i.test(msg))return '请缩短标题、声部名称或个别音节。';
    return msg;
  }
  function resetForm(data,isSample){
    raw=data; history=[];
    const settings={title:isSample?demoTitle:t('Melody study','旋律练习'),part:t('Voice','人声'),bpm:isSample?120:M.tempo(raw),meter:'4/4',clef:'auto',fifths:'',shift:'0',lyrics:isSample?demoText:''};
    for(const key of edited)el(key).value=settings[key];
    el('marker').textContent=isSample?t('Example','示例'):t('Your draft','你的初稿');
    el('original').hidden=isSample;
    el('note').replaceChildren();
    el('notation').scrollTop=0;
    return rebuild();
  }
  function reset(){
    epoch++;end();busy=false;
    fileAudio=null;origin=null;el('file').value='';el('filename').textContent='';
    el('trim').hidden=true;el('reset').hidden=true;say();controls(false);
    resetForm(M.demo(),true);
  }
  function revise(d){
    const index=+el('note').value;
    if(!raw[index]||el('note').disabled)return;
    history.push([index,raw[index].midi]);
    raw[index].midi=Math.max(21,Math.min(108,raw[index].midi+d));rebuild();
  }
  function undo(){
    const action=history.pop();
    if(!action)return;
    raw[action[0]].midi=action[1];rebuild();el('note').value=String(action[0]);
  }
  function save(ext,data,type){
    if(!current)return;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([data],{type}));
    link.download=(current.title.replace(/[^\p{L}\p{N} \-_]/gu,'').trim()||'Melody').slice(0,70)+'.'+ext;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),35000);
  }
  function lock(value){busy=value;el('drop').setAttribute('aria-busy',String(value));toggleButtons();}
  const paint=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));


  async function segment(){
    if(!fileAudio||busy)return;
    end();
    const audio=fileAudio;
    const start=Number(el('startAt').value),seconds=Number(el('duration').value);
    const span=Math.min(audio.duration-start,seconds);
    if(!(start>=0&&span>=.32&&seconds>=1&&seconds<=90)){
      say(t('Check the start time and choose 1 to 90 seconds.','请检查起点与时长，片段长度为 1 到 90 秒。'),true);
      return;
    }
    lock(true);
    say(t('Finding the melody on this device…','正在这台设备上识别旋律…'));
    const id=++epoch;
    try{
      await paint();
      if(id!==epoch)return;
      let best=-1, channel=0;
      for(let c=0;c<audio.numberOfChannels;c++){
        const data=audio.getChannelData(c);let power=0;
        for(let k=Math.round(start*audio.sampleRate);k<(start+span)*audio.sampleRate;k+=27)power+=data[k]*data[k];
        if(power>best){best=power;channel=c;}
      }
      const x=M.sampleClip(audio.getChannelData(channel),audio.sampleRate,start,seconds);
      const detected=M.track(x);
      origin={audio,start,span};
      if(!resetForm(detected,false)){
        controls(true);say(t('Adjust the tempo in Edit to fit the attacks.','请在编辑区调整速度，让各个起音落在合适的位置。'),true);
      }else{
        controls(false);
        const excerpt=start>0 || start+span+1/audio.sampleRate<audio.duration;
        const range=start.toFixed(1)+'–'+(start+span).toFixed(1)+' / '+audio.duration.toFixed(1);
        const prefix=excerpt?t('Excerpt only ('+range+' s). ','仅处理所选片段（'+range+' 秒）。'):t('First pass ready. ','初稿已生成。');
        say(prefix+t('Check the meter, tempo and repeated notes in Edit.','在「编辑」中检查拍号、速度和同音再唱。'));
      }
    }catch(e){
      say((zh?chinese(e.message):e.message)+t(' The previous score is unchanged.',' 原有乐谱未改变。'),true);
    }finally{if(id===epoch)lock(false);}
  }
  async function openFile(file){
    if(!file||busy)return;
    end();
    if(!/\.(wav|aif|aiff|mp3|aac|flac|ogg|m4a|mp4|mov|mkv|m4v|opus|webm)$/i.test(file.name)){
      say(t('Choose a local audio or video file. Try a WAV for widest support.','请选择本地音频或视频，优先使用 WAV。'),true);return;
    }
    if(!file.size || file.size>48*1024*1024){
      say(t('Choose a file up to 48 MB, or use the local Starter below.','请选择不超过 48 MB 的文件，或使用下面的本机基础版。'),true);return;
    }
    lock(true);say(t('Reading the recording locally…','正在本机读取录音…'));
    const id=++epoch;let acceptable=false;
    try{
      const media=new Audio(),uri=URL.createObjectURL(file);
      let duration;
      try{
        duration=await new Promise((resolve,reject)=>{
          const timeout=setTimeout(()=>reject(new Error('metadata')),9000);
          media.onloadedmetadata=()=>{clearTimeout(timeout);resolve(media.duration);};
          media.onerror=()=>{clearTimeout(timeout);reject(new Error('metadata'));};
          media.preload='metadata';media.src=uri;
        });
      }finally{media.removeAttribute('src');media.load();URL.revokeObjectURL(uri);}
      if(!Number.isFinite(duration)||duration>180 ||duration<.32)throw new Error('duration');
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      const audio=await new Offline(1,1,44100).decodeAudioData(await file.arrayBuffer());
      if(audio.duration>180 || audio.duration<.32 || !audio.numberOfChannels)throw new Error('duration');
      if(id!==epoch)return;
      fileAudio=audio;
      el('filename').textContent=file.name+' · '+audio.duration.toFixed(1)+' s';
      el('trim').hidden=false;el('reset').hidden=false;
      el('startAt').value=0;
      el('duration').value=Math.max(1,Math.min(90,Math.ceil(audio.duration*10)/10));
      acceptable=true;
    }catch(e){
      const problem=e.message==='duration'?t('Use a clip between one second and three minutes. For longer files try the local Starter.','请选择 1 秒到 3 分钟的文件。更长的素材请用本机基础版。'):t('This browser could not decode that recording. Try WAV or use the local Starter with FFmpeg.','浏览器无法解码这段录音。请换 WAV，或使用本机基础版和 FFmpeg。');
      say(problem,true);
    }finally{if(id===epoch)lock(false);}
    if(acceptable)await segment();
  }

  async function listen(original){
    const replay=!!player&&player.isOriginal===original;
    end();
    if(replay||!current||busy||(original&&!origin))return;
    const request=playing;
    try {
      const AudioEngine=window.AudioContext||window.webkitAudioContext;
      if(!ctx)ctx=new AudioEngine();
      if(ctx.state==='suspended')await ctx.resume();
      if(request!==playing)return;
      const beat=60/current.bpm/4, total=current.events.at(-1).z*beat;
      let source=ctx.createBufferSource();
      const begin=ctx.currentTime+.05;
      source.isOriginal=original;
      if(original){
        source.buffer=origin.audio;source.connect(ctx.destination);
        source.start(begin,origin.start,origin.span);
        el('original').textContent=t('Stop original','停止原录音');
      }else{
        const sr=24000;
        const buffer=ctx.createBuffer(1,Math.ceil(sr*(total+.08)),sr);
        const samples=buffer.getChannelData(0);
        for(const n of current.events){
          const start=Math.round(sr*n.t*beat),len=Math.round(sr*(n.z-n.t)*beat);
          const w=2*Math.PI*440*2**((n.p-69)/12)/sr;
          for(let i=0;i<len;i++){
            const env=Math.min(i/(sr*.012),1,(len-i)/(sr*.064))*(.75+.25*Math.exp(-i/(sr*.16)));
            samples[start+i]=.24*env*(Math.sin(i*w)+.22*Math.sin(i*w*2)+.08*Math.sin(i*w*3));
          }
        }
        source.buffer=buffer;source.connect(ctx.destination);source.start(begin);
        el('play').setAttribute('data-on','');
        el('play').querySelector('span').textContent=t('Stop','停止');
        const nodes=el('notation').querySelectorAll('g.abcjs-note');
        const hits=M.measures(current).flat().filter(e=>e.p!==null);
        let i=0,last;
        function locate(){
          if(request!==playing)return;
          const tick=(ctx.currentTime-begin)/beat;
          while(i<hits.length&&hits[i].t+hits[i].d<=tick)i++;
          const active=i<hits.length&&hits[i].t<=tick ? nodes[i] : null;
          if(last!==active){
            last?.classList.remove('sounding');active?.classList.add('sounding');last=active;
            if(last){
              const target=el('notation'),r=target.getBoundingClientRect(),y=last.getBoundingClientRect();
              if(y.bottom>r.bottom-5||y.top<r.top+5)target.scrollTop+=y.top-r.top-r.height*.38;
            }
          }
          marker=requestAnimationFrame(locate);
        }
        marker=requestAnimationFrame(locate);
      }
      player=source;source.onended=()=>{if(player===source)end();};
    }catch{end();say(t('Playback is unavailable. Download MIDI or open MusicXML in an editor.','当前无法播放，可下载 MIDI 或用制谱软件打开 MusicXML。'),true);}
  }

  el('choose').onclick=()=>el('file').click();
  el('file').onchange=e=>{const f=e.target.files[0];e.target.value='';openFile(f);};
  el('reset').onclick=reset;
  el('make').onclick=segment;
  el('edit').onclick=()=>controls(el('editor').hidden);
  el('close').onclick=()=>{if(rebuild()){controls(false);el('edit').focus();}};
  el('play').onclick=()=>listen(false);
  el('original').onclick=()=>listen(true);
  el('xml').onclick=()=>current&&save('musicxml',M.xml(current),'application/vnd.recordare.musicxml+xml');
  el('midi').onclick=()=>current&&save('mid',M.midi(current),'audio/midi');
  el('print').onclick=()=>{if(current)window.print();};
  el('down').onclick=()=>revise(-1);
  el('up').onclick=()=>revise(1);
  el('undo').onclick=undo;
  for(const id of edited)el(id).addEventListener('input',rebuild);
  document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();el('workspace').classList.add('drag');}});
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)el('workspace').classList.remove('drag');});
  document.addEventListener('drop',e=>{
    e.preventDefault();el('workspace').classList.remove('drag');
    if(e.dataTransfer.files.length!==1)say(t('Drop one recording at a time.','每次请拖入一个文件。'),true);
    else openFile(e.dataTransfer.files[0]);
  });
  window.addEventListener('beforeprint',()=>{printing=true;end();draw();});
  window.addEventListener('afterprint',()=>{printing=false;draw();});
  let resize;
  window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{if(!printing)draw();},150);});
  window.addEventListener('pagehide',end);
  if(M && window.ABCJS) {reset();if(!current)say(el('feedback').textContent,true);}
  else say(t('The preview did not load. Reload or use the local download.','预览加载失败。请刷新或使用本机基础版。'),true);
})();
