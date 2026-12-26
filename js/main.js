/* SOVEREIGN: Fall of Empires — bootstrap, navigation, main loop, input */
'use strict';

function ensureAudio(){
  AudioSys.init();
  AudioSys.resume();
  if(!AudioSys.musicOn && !SO.battle) AudioSys.startMusic('menu');
}
document.addEventListener('pointerdown', ensureAudio);
document.addEventListener('keydown', ensureAudio);

function toggleMute(){
  Save.settings.muted = !Save.settings.muted;
  applySettings();
  persistSave();
}

/* ---------- Loading sequence ---------- */
function runLoading(){
  const lines = ['Raising the banners…','Sharpening swords…','Consulting the war council…','The empires march…'];
  let pct = 0, li = 0;
  const fill = $('loading-fill'), txt = $('loading-text');
  const iv = setInterval(()=>{
    pct += 7 + Math.random()*11;
    if(pct>=100){
      pct = 100;
      clearInterval(iv);
      setTimeout(()=>showScreen('menu'), 180);
    }
    fill.style.width = pct+'%';
    const idx = Math.min(lines.length-1, Math.floor(pct/28));
    if(idx!==li){ li=idx; txt.textContent = lines[li]; }
  }, 90);
}

/* ---------- Navigation ---------- */
document.addEventListener('click', e=>{
  const go = e.target.closest('[data-go]');
  if(go){
    const dest = go.dataset.go;
    AudioSys.sfx('click');
    if(dest==='quick') enterQuick();
    else if(dest==='campaign') enterCampaign();
    else if(['tournament','survival','siege','challenge','sandbox'].includes(dest)) enterMode(dest);
    else showScreen(dest); // codex / stats / settings
    return;
  }
  const back = e.target.closest('[data-back]');
  if(back){
    AudioSys.sfx('click');
    showScreen(back.dataset.back);
  }
});

/* ---------- Battle control buttons ---------- */
$('btn-pause').addEventListener('click', ()=>{
  const b = SO.battle; if(!b) return;
  setPaused(!b.paused);
});
$('btn-resume').addEventListener('click', ()=>{ setPaused(false); AudioSys.sfx('click'); });
$('btn-restart').addEventListener('click', ()=>{
  AudioSys.sfx('click');
  if(SO.lastCfg) startBattle(SO.lastCfg);
});
$('btn-quit').addEventListener('click', ()=>{ AudioSys.sfx('click'); abandonBattle(); });
$('btn-speed').addEventListener('click', ()=>{
  const b = SO.battle; if(!b) return;
  SO.speedIdx = (SO.speedIdx+1)%SPEEDS.length;
  b.speed = SPEEDS[SO.speedIdx];
  Save.settings.speed = b.speed;
  persistSave();
  $('btn-speed').textContent = b.speed+'×';
  AudioSys.sfx('click');
});
$('btn-mute').addEventListener('click', ()=>{ ensureAudio(); toggleMute(); });
$('pause-music-vol').addEventListener('input', e=>{
  Save.settings.music = +e.target.value; applySettings(); persistSave();
});
$('pause-sfx-vol').addEventListener('input', e=>{
  Save.settings.sfx = +e.target.value; applySettings(); persistSave();
});
$('btn-results-continue').addEventListener('click', ()=>{ AudioSys.sfx('click'); continueAfterBattle(); });
$('btn-results-rematch').addEventListener('click', ()=>{
  AudioSys.sfx('click');
  $('results-overlay').classList.add('hidden');
  if(SO.lastCfg) startBattle(SO.lastCfg);
});
$('btn-results-menu').addEventListener('click', ()=>{
  AudioSys.sfx('click');
  $('results-overlay').classList.add('hidden');
  SO.battle = null;
  showScreen('menu');
  AudioSys.startMusic('menu');
});
$('btn-config-back').addEventListener('click', ()=>{ AudioSys.sfx('click'); enterQuick(); });

/* ---------- Canvas deployment clicks ---------- */
$('battle-canvas').addEventListener('pointerdown', e=>{
  const w = Renderer.toWorld(e.clientX, e.clientY);
  handleCanvasDeploy(w);
});

/* ---------- Keyboard ---------- */
document.addEventListener('keydown', e=>{
  const tag = (e.target && e.target.tagName)||'';
  const typing = tag==='INPUT'||tag==='SELECT'||tag==='TEXTAREA';
  const b = SO.battle;
  if(e.key==='Escape'){
    if(b && !b.over && $('screen-battle').classList.contains('active') && $('results-overlay').classList.contains('hidden'))
      setPaused(!b.paused);
    return;
  }
  if(typing) return;
  if(e.key==='m'||e.key==='M'){ toggleMute(); return; }
  if(!b || b.paused || b.over) return;
  if(e.key>='1' && e.key<='6'){ selectDeployByIndex(parseInt(e.key,10)-1); }
  else if(e.key==='q'||e.key==='Q'||e.key==='w'||e.key==='W'){
    const idx = (e.key==='q'||e.key==='Q')?0:1;
    const cmd = COMMANDERS[b.sides.player.commanderId];
    const ab = cmd.abilities[idx];
    if(ab){
      if(b.useAbility('player', ab.id)) showHudMessage(ab.icon+' '+ab.name+'!');
      else AudioSys.sfx('error');
    }
  }
});

/* ---------- Auto-pause when tab hidden ---------- */
document.addEventListener('visibilitychange', ()=>{
  if(document.hidden && SO.battle && !SO.battle.over) setPaused(true);
});

/* ---------- Main loop ---------- */
let _lastTs = performance.now();
function frame(ts){
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (ts-_lastTs)/1000);
  _lastTs = ts;
  const b = SO.battle;
  if(b){
    if(!b.paused) b.update(dt);
    updateHUD();
    if($('screen-battle').classList.contains('active')) Renderer.draw(b);
  }
}

/* ---------- Boot ---------- */
Renderer.init($('battle-canvas'));
initBattleControls();
applySettings();
updateMenuSaveLine();
persistSave();
runLoading();
requestAnimationFrame(frame);
