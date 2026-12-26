/* SOVEREIGN: Fall of Empires — procedural audio (WebAudio, no external assets) */
'use strict';

const AudioSys = {
  ctx:null, master:null, musicGain:null, sfxGain:null,
  musicTimer:null, musicStep:0, musicOn:false,
  muted:false, musicVol:0.5, sfxVol:0.7,
  init(){
    if(this.ctx) return;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted?0:1;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = this.musicVol*0.35;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.sfxVol;
      this.sfxGain.connect(this.master);
    }catch(e){ this.ctx=null; }
  },
  resume(){ if(this.ctx && this.ctx.state==='suspended') this.ctx.resume(); },
  setMuted(m){ this.muted=m; if(this.master) this.master.gain.value = m?0:1; },
  setMusicVol(v){ this.musicVol=v; if(this.musicGain) this.musicGain.gain.value = v*0.35; },
  setSfxVol(v){ this.sfxVol=v; if(this.sfxGain) this.sfxGain.gain.value = v; },
  tone(freq,dur,type,vol,when,slideTo){
    if(!this.ctx) return;
    const t = this.ctx.currentTime + (when||0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type||'sine'; o.frequency.setValueAtTime(freq,t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol||0.2,t+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t+dur+0.05);
  },
  noise(dur,vol,filterFreq,when){
    if(!this.ctx) return;
    const t = this.ctx.currentTime + (when||0);
    const len = Math.floor(this.ctx.sampleRate*dur);
    const buf = this.ctx.createBuffer(1,len,this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
    const src = this.ctx.createBufferSource(); src.buffer=buf;
    const f = this.ctx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filterFreq||800;
    const g = this.ctx.createGain(); g.gain.value=vol||0.2;
    src.connect(f); f.connect(g); g.connect(this.sfxGain); src.start(t);
  },
  /* ---- SFX ---- */
  sfx(name){
    if(!this.ctx || this.muted) return;
    switch(name){
      case 'click': this.tone(600,0.06,'square',0.08); break;
      case 'deploy': this.tone(300,0.12,'triangle',0.18,0,520); this.noise(0.08,0.08,1200); break;
      case 'hit': this.noise(0.06,0.12,900); break;
      case 'swing': this.noise(0.08,0.07,2500); break;
      case 'shoot': this.tone(900,0.08,'square',0.06,0,300); break;
      case 'magic': this.tone(800,0.25,'sine',0.12,0,1400); break;
      case 'horn': this.tone(196,0.5,'sawtooth',0.14); this.tone(294,0.5,'sawtooth',0.1,0.05); break;
      case 'ability': this.tone(440,0.3,'triangle',0.16,0,880); this.tone(660,0.3,'sine',0.1,0.08,1320); break;
      case 'capture': this.tone(523,0.15,'triangle',0.14); this.tone(784,0.25,'triangle',0.14,0.1); break;
      case 'lose_point': this.tone(392,0.15,'triangle',0.12); this.tone(262,0.3,'triangle',0.12,0.1); break;
      case 'death': this.noise(0.15,0.1,500); this.tone(150,0.2,'sine',0.1,0,60); break;
      case 'victory': [523,659,784,1046].forEach((f,i)=>this.tone(f,0.4,'triangle',0.14,i*0.12)); break;
      case 'defeat': [392,330,262,196].forEach((f,i)=>this.tone(f,0.5,'triangle',0.12,i*0.15)); break;
      case 'error': this.tone(180,0.15,'square',0.1); break;
      case 'coin': this.tone(1200,0.08,'sine',0.1); this.tone(1600,0.12,'sine',0.1,0.05); break;
      case 'explosion': this.noise(0.5,0.3,400); this.tone(80,0.5,'sine',0.25,0,30); break;
      case 'freeze': this.tone(1400,0.3,'sine',0.1,0,400); this.noise(0.2,0.08,4000); break;
      case 'heal': this.tone(600,0.2,'sine',0.1,0,900); break;
    }
  },
  /* ---- Music: dark ambient loop (minor drone + slow arpeggio) ---- */
  startMusic(mode){
    if(!this.ctx) return;
    this.stopMusic();
    this.musicOn=true;
    const roots = {menu:[110,130.8,98,146.8], battle:[98,110,87.3,130.8], victory:[130.8,164.8,196,261.6]};
    const seq = roots[mode]||roots.menu;
    let step=0;
    const tick=()=>{
      if(!this.musicOn) return;
      const root = seq[Math.floor(step/16)%seq.length];
      // drone
      if(step%16===0){
        this.toneM(root,2.4,'sine',0.16);
        this.toneM(root*1.5,2.4,'sine',0.07);
      }
      // sparse arpeggio
      const arp=[0,3,7,12,7,3,10,7];
      if(step%2===0){
        const n = arp[(step/2)%arp.length];
        const f = root*2*Math.pow(2,n/12);
        this.toneM(f,0.7,'triangle',0.05);
      }
      // war drum in battle
      if(mode==='battle' && step%8===0){ this.toneM(root/2,0.4,'sine',0.22); }
      step++;
      this.musicTimer=setTimeout(tick, mode==='battle'?280:380);
    };
    tick();
  },
  toneM(freq,dur,type,vol){
    if(!this.ctx) return;
    const t=this.ctx.currentTime;
    const o=this.ctx.createOscillator(), g=this.ctx.createGain();
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.05);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    o.connect(g); g.connect(this.musicGain); o.start(t); o.stop(t+dur+0.05);
  },
  stopMusic(){ this.musicOn=false; if(this.musicTimer){clearTimeout(this.musicTimer); this.musicTimer=null;} },
};
