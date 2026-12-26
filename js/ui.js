/* SOVEREIGN: Fall of Empires — UI screens, battle HUD, persistence, progression */
'use strict';

const $ = id => document.getElementById(id);
const $$ = (sel, root) => Array.from((root||document).querySelectorAll(sel));
const SAVE_KEY = 'sovereign_save_v1';

function defaultSave(){
  return {
    v:1,
    settings:{music:50, sfx:70, muted:false, speed:1},
    stats:{battles:0, wins:0, losses:0, kills:0, deaths:0, streak:0, bestStreak:0, playTime:0},
    factions:{imperial:{battles:0,wins:0}, wildborn:{battles:0,wins:0}, frost:{battles:0,wins:0}, ashen:{battles:0,wins:0}, veiled:{battles:0,wins:0}},
    campaign:{unlocked:1, completed:{}, faction:'imperial', commander:'valerius'},
    tournament:{round:0, champion:false},
    challenges:{},
    achievements:[],
    history:[],
  };
}
function loadSave(){
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return defaultSave();
    const s = JSON.parse(raw);
    const d = defaultSave();
    // shallow-merge with defaults so older saves never break the game
    const merged = Object.assign(d, s);
    merged.settings = Object.assign(defaultSave().settings, s.settings||{});
    merged.stats = Object.assign(defaultSave().stats, s.stats||{});
    merged.campaign = Object.assign(defaultSave().campaign, s.campaign||{});
    merged.tournament = Object.assign(defaultSave().tournament, s.tournament||{});
    merged.factions = Object.assign(defaultSave().factions, s.factions||{});
    merged.challenges = s.challenges||{};
    merged.achievements = Array.isArray(s.achievements)?s.achievements:[];
    merged.history = Array.isArray(s.history)?s.history:[];
    return merged;
  }catch(e){ return defaultSave(); }
}
let Save = loadSave();
function persistSave(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(Save)); }catch(e){} }

const SO = {
  mode:'quick',
  playerFaction:'imperial', playerCommander:'valerius',
  enemyFaction:'ashen', enemyCommander:'drakkar',
  difficulty:'soldier', personality:'balanced', map:'plains',
  objective:'destroy', timeLimit:360,
  mission:null, challenge:null,
  battle:null, lastCfg:null, finalized:false, pendingUnit:null,
  speedIdx:0, hudEls:{}, deployCards:{}, abilityBtns:{},
  codexTab:'factions', _msgTimer:null, _endTimer:null,
};
const SPEEDS = [1,2,3];

function showScreen(name){
  $$('.screen').forEach(s=>s.classList.remove('active'));
  const el = $('screen-'+name);
  if(el) el.classList.add('active');
  if(name==='battle'){ requestAnimationFrame(()=>Renderer.resize()); }
  if(name==='menu'){ updateMenuSaveLine(); }
  if(name==='campaign'){ buildCampaign(); }
  if(name==='codex'){ buildCodex(); }
  if(name==='stats'){ buildStats(); }
  if(name==='settings'){ buildSettings(); }
}
function updateMenuSaveLine(){
  const el = $('menu-save-line'); if(!el) return;
  const st = Save.stats;
  const campDone = Object.keys(Save.campaign.completed||{}).length;
  el.textContent = st.battles===0
    ? 'No battles fought yet. Your legend awaits.'
    : `${st.wins} victories · ${st.battles} battles · Campaign ${campDone}/8${Save.tournament.champion?' · 🏆 Tournament Champion':''}`;
}
function fmtTime(sec){
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec/60), s = sec%60;
  return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
}

/* ---------------- Select helpers ---------------- */
function optionsHTML(items, current, labelFn){
  return items.map(it=>{
    const v = typeof it==='string'? it : it.id;
    const lab = labelFn? labelFn(it) : v;
    return `<option value="${v}" ${v===current?'selected':''}>${lab}</option>`;
  }).join('');
}
function commanderOptions(factionId, current){
  return FACTIONS[factionId].commanders.map(cid=>{
    const c = COMMANDERS[cid];
    return `<option value="${cid}" ${cid===current?'selected':''}>${c.icon} ${c.name} — ${c.title}</option>`;
  }).join('');
}
function bindFactionPair(prefix, getFac, getCmd, setFac, setCmd){
  const fEl = $(prefix+'-faction'), cEl = $(prefix+'-commander');
  if(!fEl || !cEl) return;
  fEl.innerHTML = optionsHTML(Object.values(FACTIONS), getFac(), f=>f.icon+' '+f.name);
  cEl.innerHTML = commanderOptions(getFac(), getCmd());
  fEl.addEventListener('change', ()=>{
    setFac(fEl.value);
    const first = FACTIONS[fEl.value].commanders[0];
    setCmd(first);
    cEl.innerHTML = commanderOptions(fEl.value, first);
    AudioSys.sfx('click');
  });
  cEl.addEventListener('change', ()=>{ setCmd(cEl.value); AudioSys.sfx('click'); });
}
function playerSelectorsHTML(prefix){
  return `
    <div class="cfg-row"><label>Faction</label><div class="cfg-value"><select id="${prefix}-faction"></select></div></div>
    <div class="cfg-row"><label>Commander</label><div class="cfg-value"><select id="${prefix}-commander"></select></div></div>`;
}

/* ---------------- Quick battle flow ---------------- */
function enterQuick(){
  SO.mode='quick';
  $('faction-title').textContent='Choose Your Faction';
  $('faction-hint').textContent='Select the empire you will command.';
  buildFactionGrid();
  showScreen('faction');
}
function buildFactionGrid(){
  const grid = $('faction-grid');
  grid.innerHTML = Object.values(FACTIONS).map(f=>`
    <button class="faction-card" data-faction="${f.id}" style="--fc:${f.color}">
      <h3>${f.name}</h3>
      <div class="faction-motto">${f.motto}</div>
      <p>${f.desc}</p>
      <div class="faction-meta">
        ${f.strengths.map(s=>`<span class="tag">✦ ${s}</span>`).join('')}
        ${f.weaknesses.map(s=>`<span class="tag">✗ ${s}</span>`).join('')}
      </div>
      <div class="faction-units">${f.units.map(uid=>{const u=UNITS[uid];return `${u.icon} ${u.name} (${u.role})`;}).join(' · ')}</div>
    </button>`).join('');
  $$('.faction-card', grid).forEach(card=>{
    card.addEventListener('click', ()=>{
      SO.playerFaction = card.dataset.faction;
      if(!FACTIONS[SO.playerFaction].commanders.includes(SO.playerCommander))
        SO.playerCommander = FACTIONS[SO.playerFaction].commanders[0];
      AudioSys.sfx('click');
      buildCommanderGrid();
      showScreen('commander');
    });
  });
}
function buildCommanderGrid(){
  const f = FACTIONS[SO.playerFaction];
  $('commander-hint').textContent = `Commander of the ${f.name}`;
  const grid = $('commander-grid');
  grid.innerHTML = f.commanders.map(cid=>{
    const c = COMMANDERS[cid];
    return `
    <button class="commander-card" data-commander="${cid}">
      <h3>${c.icon} ${c.name}</h3>
      <div class="cmd-title">“${c.title}”</div>
      <p>${c.desc}</p>
      <div class="ability-line">
        ${c.abilities.map(a=>`<span class="ability-chip">${a.icon} <b>${a.name}</b> — ${a.desc} <i>(${a.cd}s)</i></span>`).join('')}
      </div>
    </button>`;
  }).join('');
  $$('.commander-card', grid).forEach(card=>{
    card.addEventListener('click', ()=>{
      SO.playerCommander = card.dataset.commander;
      AudioSys.sfx('click');
      buildConfig();
      showScreen('config');
    });
  });
}
function buildConfig(){
  const pf = FACTIONS[SO.playerFaction], pc = COMMANDERS[SO.playerCommander];
  $('config-title').textContent = 'Quick Battle — Configuration';
  $('config-hint').textContent = 'Customise your opponent and the battlefield rules.';
  $('cfg-player-faction').innerHTML = `<b>${pf.name}</b>`;
  $('cfg-player-commander').innerHTML = `<b>${pc.icon} ${pc.name}</b>`;
  $('cfg-map').innerHTML = `<select id="cfg-map-sel">${optionsHTML(Object.values(MAPS), SO.map, m=>m.icon+' '+m.name+' — '+m.terrainDesc)}</select>`;
  $('cfg-enemy-faction').innerHTML = `<select id="cfg-ef-sel">${optionsHTML(Object.values(FACTIONS), SO.enemyFaction, f=>f.name)}</select>`;
  $('cfg-enemy-commander').innerHTML = `<select id="cfg-ec-sel">${commanderOptions(SO.enemyFaction, SO.enemyCommander)}</select>`;
  $('cfg-difficulty').innerHTML = `<select id="cfg-diff-sel">${optionsHTML(Object.values(DIFFICULTIES), SO.difficulty, d=>d.icon+' '+d.name+' — '+d.desc)}</select>`;
  $('cfg-personality').innerHTML = `<select id="cfg-pers-sel">${optionsHTML(Object.values(PERSONALITIES), SO.personality, p=>p.icon+' '+p.name+' — '+p.desc)}</select>`;
  $('cfg-rules').innerHTML = `<select id="cfg-rules-sel">
      <option value="destroy|360" ${SO.objective==='destroy'?'selected':''}>🏰 Destroy the enemy citadel (6:00)</option>
      <option value="points|240" ${SO.objective==='points'?'selected':''}>⚑ Capture points — most at time wins (4:00)</option>
      <option value="survive|240" ${SO.objective==='survive'?'selected':''}>🛡 Survive the assault (4:00)</option>
    </select>`;
  $('cfg-ef-sel').addEventListener('change', e=>{
    SO.enemyFaction = e.target.value;
    SO.enemyCommander = FACTIONS[SO.enemyFaction].commanders[0];
    $('cfg-ec-sel').innerHTML = commanderOptions(SO.enemyFaction, SO.enemyCommander);
  });
  $('btn-start-battle').onclick = ()=>{
    const [obj,tim] = $('cfg-rules-sel').value.split('|');
    startBattle({
      mode:'quick',
      playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
      enemyFaction:$('cfg-ef-sel').value, enemyCommander:$('cfg-ec-sel').value,
      difficulty:$('cfg-diff-sel').value, personality:$('cfg-pers-sel').value,
      map:$('cfg-map-sel').value, objective:obj, timeLimit:parseInt(tim,10),
    });
  };
}

/* ---------------- Campaign ---------------- */
const CAMPAIGN_POS = [[7,74],[20,44],[34,70],[48,36],[62,64],[75,32],[87,56],[94,24]];
function enterCampaign(){
  SO.mode='campaign';
  showScreen('campaign'); // triggers buildCampaign
}
function buildCampaign(){
  const done = Save.campaign.completed||{};
  const story = $('campaign-story');
  const pf = FACTIONS[Save.campaign.faction], pc = COMMANDERS[Save.campaign.commander];
  $('campaign-hint').textContent = `Progress: ${Object.keys(done).length} / 8 missions complete`;
  story.innerHTML = `
    <h3>📜 The Fall of the Crowns</h3>
    <p>The old Emperor is dead. His five great rivals — Legion, Clans, Covenant, Dynasty and Court — have shattered the peace and march for the throne. You are the last sovereign who still believes the continent can be one realm.</p>
    <p>Win each mission to unlock the next. The enemy grows stronger — and so must you.</p>
    <h3>Your Army</h3>
    ${playerSelectorsHTML('camp')}
    <p style="font-size:.82rem;color:var(--parchment-dim)">Currently commanding: <b style="color:var(--gold-hi)">${pf.name}</b> under ${pc.name}</p>
    <h3>How to Command</h3>
    <p style="font-size:.85rem">🖱 Click a unit card, then click a lane on the battlefield to deploy there.<br>
    ⌨ Keys <b>1–6</b> select units · <b>Q / W</b> commander abilities · <b>Esc</b> pause · <b>M</b> mute.<br>
    ⚔ Stances, formations and lane focus reshape how your army fights. Capture points earn gold & morale. Destroy the enemy citadel to win.</p>
    ${Object.keys(done).length===8?'<p style="color:var(--gold-hi)"><b>♛ CAMPAIGN COMPLETE — the continent is yours, Sovereign.</b></p>':''}`;
  bindFactionPair('camp',
    ()=>Save.campaign.faction, ()=>Save.campaign.commander,
    v=>{Save.campaign.faction=v;}, v=>{Save.campaign.commander=v; persistSave();});
  const mapEl = $('campaign-map');
  let html='';
  for(let i=0;i<CAMPAIGN.length-1;i++){
    const [x1,y1]=CAMPAIGN_POS[i], [x2,y2]=CAMPAIGN_POS[i+1];
    const dx=(x2-x1)/100*mapEl.clientWidth||100, dy=(y2-y1)/100*300||60;
    const len=Math.hypot(dx,dy), ang=Math.atan2(dy,dx)*180/Math.PI;
    html+=`<div class="campaign-link" style="left:${x1}%;top:${y1}%;width:${len}px;transform:rotate(${ang}deg)"></div>`;
  }
  CAMPAIGN.forEach((m,i)=>{
    const [x,y]=CAMPAIGN_POS[i];
    const unlocked = m.num<=Save.campaign.unlocked;
    const isDone = !!done[m.id];
    const isCurrent = m.num===Save.campaign.unlocked && !isDone;
    html+=`<button class="campaign-node ${isDone?'done':''} ${isCurrent?'current':''}" data-mission="${m.id}" style="left:${x}%;top:${y}%" ${unlocked?'':'disabled'} title="${m.name} — ${m.objectiveText}">
      <span>${m.icon}</span><small>${isDone?'✓':m.num}</small></button>`;
  });
  mapEl.innerHTML = html;
  $$('.campaign-node', mapEl).forEach(n=>{
    n.addEventListener('click', ()=>{
      const m = CAMPAIGN.find(x=>x.id===n.dataset.mission);
      SO.mission = m;
      AudioSys.sfx('click');
      showBriefing(m);
    });
  });
}
function showBriefing(mission){
  SO.mode='campaign';
  const ef = FACTIONS[mission.enemyFaction], ec = COMMANDERS[mission.enemyCommander];
  const map = MAPS[mission.map], diff = DIFFICULTIES[mission.difficulty], pers = PERSONALITIES[mission.personality];
  const pf = FACTIONS[Save.campaign.faction], pc = COMMANDERS[Save.campaign.commander];
  $('briefing-title').textContent = `Mission ${mission.num} — ${mission.name}`;
  $('briefing-body').innerHTML = `
    <h3>${mission.icon} ${mission.name}</h3>
    <p>${mission.briefing}</p>
    <h3>Objective</h3>
    <ul class="obj-list"><li><b>${mission.objectiveText}</b></li></ul>
    <h3>Enemy Forces</h3>
    <p>${ef.name} · ${ec.icon} ${ec.name}, “${ec.title}” (${pers.icon} ${pers.name})<br>
    Difficulty: ${diff.icon} <b>${diff.name}</b> — ${diff.desc}</p>
    <h3>Battlefield</h3>
    <p>${map.icon} <b>${map.name}</b> — ${map.desc}<br><i>Terrain: ${map.terrainDesc}</i></p>
    <h3>Your Army</h3>
    <p>${pf.name} under ${pc.icon} ${pc.name}</p>
    <p style="color:var(--gold-hi)">🏆 Reward: ${mission.reward}</p>`;
  $('btn-briefing-start').onclick = ()=>{
    startBattle({
      mode:'campaign', missionId:mission.id,
      playerFaction:Save.campaign.faction, playerCommander:Save.campaign.commander,
      enemyFaction:mission.enemyFaction, enemyCommander:mission.enemyCommander,
      difficulty:mission.difficulty, personality:mission.personality,
      map:mission.map, objective:mission.objective,
      timeLimit: mission.objective==='points'?300:360,
    });
  };
  showScreen('briefing');
}

/* ---------------- Modes (tournament / survival / siege / challenge / sandbox) ---------------- */
const TOURNAMENT_DIFFS = ['recruit','soldier','veteran','commander','warlord'];
function tournamentRoundCfg(roundIdx, playerFaction){
  const others = Object.keys(FACTIONS).filter(f=>f!==playerFaction);
  const facId = others[roundIdx % others.length];
  const persIds = Object.keys(PERSONALITIES);
  const mapIds = ['plains','frozen','forest','ashen','frontier'];
  return {
    enemyFaction:facId,
    enemyCommander:FACTIONS[facId].commanders[roundIdx % 2],
    difficulty:TOURNAMENT_DIFFS[Math.min(4,roundIdx)],
    personality:persIds[roundIdx % persIds.length],
    map:mapIds[roundIdx % mapIds.length],
  };
}
function enterMode(mode){
  SO.mode = mode;
  buildModeScreen();
  showScreen('mode');
}
function buildModeScreen(){
  const mode = SO.mode;
  const titles = {
    tournament:['🏆 Tournament','Five rounds. Rising difficulty. One champion.'],
    survival:['🛡 Survival','Hold your citadel against endless escalating waves.'],
    siege:['🏰 Siege Mode','Attack or defend a fortified fortress.'],
    challenge:['✦ Challenge Mode','Special scenarios with unusual objectives.'],
    sandbox:['🧪 Sandbox','Experiment freely — unlimited gold, your rules.'],
  };
  $('mode-title').textContent = (titles[mode]||['Mode',''])[0];
  $('mode-hint').textContent = (titles[mode]||['',''])[1];
  const body = $('mode-body');
  const enemySel = (prefix)=>`
    <div class="cfg-row"><label>Enemy faction</label><div class="cfg-value"><select id="${prefix}-faction"></select></div></div>
    <div class="cfg-row"><label>Enemy commander</label><div class="cfg-value"><select id="${prefix}-commander"></select></div></div>`;
  const diffSel = (id,cur)=>`<div class="cfg-row"><label>Difficulty</label><div class="cfg-value"><select id="${id}">${optionsHTML(Object.values(DIFFICULTIES), cur, d=>d.icon+' '+d.name)}</select></div></div>`;
  const mapSel = (id,cur)=>`<div class="cfg-row"><label>Battlefield</label><div class="cfg-value"><select id="${id}">${optionsHTML(Object.values(MAPS), cur, m=>m.icon+' '+m.name)}</select></div></div>`;

  if(mode==='tournament'){
    const round = Save.tournament.round;
    const champ = Save.tournament.champion;
    let rows='';
    for(let i=0;i<5;i++){
      const rc = tournamentRoundCfg(i, SO.playerFaction);
      const done = i<round, cur = i===round && round<5;
      rows += `<div class="codex-entry" style="${cur?'border-color:var(--gold-hi)':''}">
        <h4>Round ${i+1} — ${done?'✅':cur?'⚔':i===round&&champ?'🏆':'🔒'} ${rc.enemyFaction?FACTIONS[rc.enemyFaction].name:''} · ${DIFFICULTIES[rc.difficulty].name} · ${MAPS[rc.map].icon} ${MAPS[rc.map].name}</h4>
        <p>${COMMANDERS[rc.enemyCommander].name} (${PERSONALITIES[rc.personality].name}) commands the enemy. ${DIFFICULTIES[rc.difficulty].desc}</p></div>`;
    }
    body.innerHTML = `
      <div class="mode-card"><h3>Your Army</h3>${playerSelectorsHTML('mode')}</div>
      <div class="mode-card"><h3>Tournament Bracket</h3>
        ${champ && round>=5?'<p style="color:var(--gold-hi)"><b>🏆 You are the Tournament Champion!</b> Start a new tournament below.</p>':''}
        ${rows}
        <button class="menu-btn primary big" id="mode-start">${round>=5?'🏆 New Tournament — Round 1':'⚔ '+(round===0?'Begin Tournament':'Continue — Round '+(round+1))}</button>
      </div>`;
    bindFactionPair('mode', ()=>SO.playerFaction, ()=>SO.playerCommander,
      v=>{SO.playerFaction=v;}, v=>{SO.playerCommander=v;});
    // re-render bracket faction names after player faction change
    $('mode-faction').addEventListener('change', ()=>setTimeout(buildModeScreen,0));
    $('mode-start').addEventListener('click', ()=>{
      if(Save.tournament.round>=5){ Save.tournament.round=0; Save.tournament.champion=false; }
      const idx = Save.tournament.round;
      const rc = tournamentRoundCfg(idx, SO.playerFaction);
      persistSave();
      startBattle(Object.assign({
        mode:'tournament', tournamentRound:idx,
        playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
        objective:'destroy', timeLimit:360,
      }, rc));
    });
    return;
  }

  if(mode==='survival'){
    body.innerHTML = `
      <div class="mode-card"><h3>Last Stand</h3>
      <p>Endless waves of enemy units attack your citadel. There is no victory — only how long you can hold. Score is measured in kills and waves survived. Your citadel has reinforced walls.</p>
      ${playerSelectorsHTML('mode')}${diffSel('mode-diff', SO.difficulty)}${mapSel('mode-map', SO.map)}
      <button class="menu-btn primary big" id="mode-start">🛡 Begin Survival</button></div>`;
    bindFactionPair('mode', ()=>SO.playerFaction, ()=>SO.playerCommander,
      v=>{SO.playerFaction=v;}, v=>{SO.playerCommander=v;});
    $('mode-start').addEventListener('click', ()=>{
      startBattle({
        mode:'survival',
        playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
        enemyFaction:'ashen', enemyCommander:'drakkar',
        difficulty:$('mode-diff').value, personality:'conqueror',
        map:$('mode-map').value, objective:'survive', timeLimit:99999,
      });
    });
    return;
  }

  if(mode==='siege'){
    body.innerHTML = `
      <div class="mode-card"><h3>Fortress Siege</h3>
      <p><b>Attack:</b> besiege a tower-guarded fortress — destroy its towers, then its citadel. <b>Defend:</b> hold your own fortress for 5 minutes against the besiegers.</p>
      ${playerSelectorsHTML('mode')}
      <div class="cfg-row"><label>Your role</label><div class="cfg-value"><select id="mode-side">
        <option value="attack">⚔ Attack the fortress</option><option value="defend">🛡 Defend the fortress</option></select></div></div>
      ${enemySel('mode-e')}${diffSel('mode-diff', SO.difficulty)}${mapSel('mode-map','fortress')}
      <button class="menu-btn primary big" id="mode-start">🏰 Begin Siege</button></div>`;
    bindFactionPair('mode', ()=>SO.playerFaction, ()=>SO.playerCommander,
      v=>{SO.playerFaction=v;}, v=>{SO.playerCommander=v;});
    bindFactionPair('mode-e', ()=>SO.enemyFaction, ()=>SO.enemyCommander,
      v=>{SO.enemyFaction=v;}, v=>{SO.enemyCommander=v;});
    $('mode-start').addEventListener('click', ()=>{
      const defend = $('mode-side').value==='defend';
      startBattle({
        mode:'siege', defendFortress:defend,
        playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
        enemyFaction:$('mode-e').value||SO.enemyFaction, enemyCommander:COMMANDERS[$('mode-e-commander').value]?$('mode-e-commander').value:SO.enemyCommander,
        difficulty:$('mode-diff').value, personality:'siege',
        map:$('mode-map').value, objective:defend?'survive':'siege', timeLimit:defend?300:480,
      });
    });
    return;
  }

  if(mode==='challenge'){
    const cards = CHALLENGES.map(c=>{
      const done = !!Save.challenges[c.id];
      return `<div class="mode-card"><h3>${c.icon} ${c.name} ${done?'<span style="color:var(--good)">✓ Completed</span>':''}</h3>
        <p>${c.desc}</p>
        <p>⚑ ${c.objectiveText}<br>Enemy: ${FACTIONS[c.enemyFaction].name} · ${COMMANDERS[c.enemyCommander].name}<br>
        Battlefield: ${MAPS[c.map].icon} ${MAPS[c.map].name} · Difficulty: ${DIFFICULTIES[c.difficulty].icon} ${DIFFICULTIES[c.difficulty].name} (${PERSONALITIES[c.personality].name})</p>
        <button class="menu-btn primary" data-challenge="${c.id}">⚔ Play Challenge</button></div>`;
    }).join('');
    body.innerHTML = `
      <div class="mode-card"><h3>Your Army</h3>${playerSelectorsHTML('mode')}</div>
      <div class="mode-grid">${cards}</div>`;
    bindFactionPair('mode', ()=>SO.playerFaction, ()=>SO.playerCommander,
      v=>{SO.playerFaction=v;}, v=>{SO.playerCommander=v;});
    $$('[data-challenge]', body).forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const c = CHALLENGES.find(x=>x.id===btn.dataset.challenge);
        SO.challenge = c;
        startBattle({
          mode:'challenge', challengeId:c.id,
          playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
          enemyFaction:c.enemyFaction, enemyCommander:c.enemyCommander,
          difficulty:c.difficulty, personality:c.personality,
          map:c.map, objective:c.objective, timeLimit:c.timeLimit||(c.objective==='points'?300:360),
        });
      });
    });
    return;
  }

  if(mode==='sandbox'){
    body.innerHTML = `
      <div class="mode-card"><h3 style="color:var(--gold-hi)">Workshop Rules</h3>
      <p>Unlimited gold for both sides. No timer pressure. Test compositions, abilities and terrain. Optionally let the AI fight back.</p>
      <h3>Your Army</h3>${playerSelectorsHTML('mode')}
      <h3>Enemy Army</h3>${enemySel('mode-e')}
      ${diffSel('mode-diff', SO.difficulty)}
      <div class="cfg-row"><label>AI personality</label><div class="cfg-value"><select id="mode-pers">${optionsHTML(Object.values(PERSONALITIES), SO.personality, p=>p.icon+' '+p.name)}</select></div></div>
      ${mapSel('mode-map', SO.map)}
      <div class="cfg-row"><label>Enemy AI active</label><div class="cfg-value"><input type="checkbox" id="mode-ai" checked style="width:auto"> The enemy general fights back</div></div>
      <button class="menu-btn primary big" id="mode-start">🧪 Enter Sandbox</button></div>`;
    bindFactionPair('mode', ()=>SO.playerFaction, ()=>SO.playerCommander,
      v=>{SO.playerFaction=v;}, v=>{SO.playerCommander=v;});
    bindFactionPair('mode-e', ()=>SO.enemyFaction, ()=>SO.enemyCommander,
      v=>{SO.enemyFaction=v;}, v=>{SO.enemyCommander=v;});
    $('mode-start').addEventListener('click', ()=>{
      startBattle({
        mode:'sandbox', sandboxAI:$('mode-ai').checked,
        playerFaction:SO.playerFaction, playerCommander:SO.playerCommander,
        enemyFaction:$('mode-e-commander')?$('mode-e-faction').value:SO.enemyFaction,
        enemyCommander:$('mode-e-commander').value,
        difficulty:$('mode-diff').value, personality:$('mode-pers').value,
        map:$('mode-map').value, objective:'destroy', timeLimit:999999,
      });
    });
    return;
  }
}

/* ---------------- Codex ---------------- */
function buildCodex(){
  const tabs = [
    ['factions','🏛 Factions'], ['units','⚔ Units'], ['commanders','♛ Commanders'],
    ['maps','🗺 Battlefields'], ['tactics','📜 Tactics'],
  ];
  $('codex-tabs').innerHTML = tabs.map(([id,label])=>
    `<button class="codex-tab ${SO.codexTab===id?'active':''}" data-tab="${id}">${label}</button>`).join('');
  $$('#codex-tabs .codex-tab').forEach(b=>b.addEventListener('click', ()=>{
    SO.codexTab=b.dataset.tab; AudioSys.sfx('click'); buildCodex();
  }));
  const body = $('codex-body');
  if(SO.codexTab==='factions'){
    body.innerHTML = Object.values(FACTIONS).map(f=>`
      <div class="codex-entry"><h4>${f.name}</h4><p><i>${f.motto}</i></p><p>${f.desc}</p>
      <p><b>Philosophy:</b> ${f.philosophy}</p>
      <p><b>Strengths:</b> ${f.strengths.join(' · ')} &nbsp; <b>Weaknesses:</b> ${f.weaknesses.join(' · ')}</p></div>`).join('');
  } else if(SO.codexTab==='units'){
    body.innerHTML = Object.values(FACTIONS).map(f=>`
      <h3 style="font-family:var(--font-display);color:var(--gold-hi);margin:.8rem 0 .4rem">${f.name}</h3>
      ${f.units.map(uid=>{const u=UNITS[uid];return `<div class="codex-entry"><h4>${u.icon} ${u.name} <span style="color:var(--parchment-dim);font-size:.75rem">${u.role} · ${u.cost}g</span></h4>
        <p>${u.desc}</p><p>❤ ${u.hp} HP · ⚔ ${u.dmg} dmg · 🏃 ${u.speed} spd · 🎯 range ${u.range} · ⏱ ${u.cd}s cooldown</p></div>`;}).join('')}`).join('');
  } else if(SO.codexTab==='commanders'){
    body.innerHTML = Object.values(COMMANDERS).map(c=>`
      <div class="codex-entry"><h4>${c.icon} ${c.name} <span style="color:var(--gold);font-size:.8rem">“${c.title}” — ${FACTIONS[c.faction].name}</span></h4>
      <p>${c.desc}</p>
      ${c.abilities.map(a=>`<p>${a.icon} <b>${a.name}</b> (${a.cd}s): ${a.desc}</p>`).join('')}</div>`).join('');
  } else if(SO.codexTab==='maps'){
    body.innerHTML = Object.values(MAPS).map(m=>`
      <div class="codex-entry"><h4>${m.icon} ${m.name}</h4><p>${m.desc}</p>
      <p>🏰 ${m.lanes} lanes · ⚑ ${m.points} capture points · <b>Terrain:</b> ${m.terrainDesc} · Weather: ${m.weather}</p></div>`).join('');
  } else {
    body.innerHTML = `
      <div class="codex-entry"><h4>Core Principles</h4>
      <p><b>1. Gold is tempo.</b> Capture points raise income (+4g/s each) and morale. A point held is worth more than a unit traded evenly.</p>
      <p><b>2. Counter the composition.</b> Ranged units melt slow forces from afar — answer with cavalry. Cavalry charges are stopped by heavy & defensive infantry. Siege engines break towers and citadels but die easily to anything fast.</p>
      <p><b>3. Stances matter.</b> Advance presses with speed and damage; Hold keeps your line; Defend grants +25% armor in your half; Retreat pulls units back to heal. Shieldwall trades speed for armor; Wedge trades armor for speed.</p>
      <p><b>4. Morale is a weapon.</b> Kills, captures and commander abilities raise morale, which boosts damage. Rout-prevention: retreat a beaten lane, rally, then counterattack.</p>
      <p><b>5. Abilities are turning points.</b> Save the freeze for a stacked push, the rally for a breaking line, the damage ability for a crowded lane. Wasting them on cooldown is wasting the battle.</p>
      <p><b>6. Read the terrain.</b> Frost slows everyone; ash burns the careless; forests blunt cavalry; ruins reward point-holders; mud weakens bows; fortresses reward defenders near their walls.</p>
      <p><b>7. Lane focus wins wars.</b> Over-committing to one lane strips another. Use Focus to drift reinforcements toward the decisive front — and watch the other lanes.</p></div>`;
  }
}

/* ---------------- Stats ---------------- */
function buildStats(){
  const st = Save.stats;
  const wr = st.battles? Math.round(st.wins/st.battles*100):0;
  const campDone = Object.keys(Save.campaign.completed||{}).length;
  const achHtml = ACHIEVEMENTS.map(a=>{
    const has = Save.achievements.includes(a.id);
    return `<div class="stat-card" style="opacity:${has?1:0.45}"><div class="stat-num">${a.icon}</div>
      <div class="stat-label"><b>${a.name}</b><br>${a.desc}<br>${has?'<span style="color:var(--good)">Unlocked</span>':'<span>Locked</span>'}</div></div>`;
  }).join('');
  const facRows = Object.values(FACTIONS).map(f=>{
    const r = Save.factions[f.id]||{battles:0,wins:0};
    return `<div class="codex-entry"><h4>${f.name}</h4><p>⚔ ${r.battles} battles · 🏆 ${r.wins} wins${r.battles?` · ${Math.round(r.wins/r.battles*100)}% win rate`:''}</p></div>`;
  }).join('');
  const hist = Save.history.length? Save.history.map(h=>{
    const d = new Date(h.when);
    return `<div class="codex-entry"><h4>${h.res==='Victory'?'🏆':'💀'} ${h.res} — ${h.mode}</h4>
      <p>${FACTIONS[h.faction]?.name||h.faction} vs ${FACTIONS[h.enemy]?.name||h.enemy} · ${d.toLocaleString()}</p></div>`;
  }).join('') : '<p>No battles recorded yet.</p>';
  $('stats-body').innerHTML = `
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-num">${st.battles}</div><div class="stat-label">Battles Fought</div></div>
      <div class="stat-card"><div class="stat-num">${st.wins}</div><div class="stat-label">Victories</div></div>
      <div class="stat-card"><div class="stat-num">${wr}%</div><div class="stat-label">Win Rate</div></div>
      <div class="stat-card"><div class="stat-num">${st.kills}</div><div class="stat-label">Enemies Slain</div></div>
      <div class="stat-card"><div class="stat-num">${st.bestStreak}</div><div class="stat-label">Best Win Streak</div></div>
      <div class="stat-card"><div class="stat-num">${campDone}/8</div><div class="stat-label">Campaign Missions</div></div>
      <div class="stat-card"><div class="stat-num">${Object.keys(Save.challenges||{}).length}/${CHALLENGES.length}</div><div class="stat-label">Challenges</div></div>
      <div class="stat-card"><div class="stat-num">${Save.achievements.length}/${ACHIEVEMENTS.length}</div><div class="stat-label">Achievements</div></div>
    </div>
    <h3 style="font-family:var(--font-display);color:var(--gold-hi);margin:1.2rem 0 .5rem">Faction Records</h3>${facRows}
    <h3 style="font-family:var(--font-display);color:var(--gold-hi);margin:1.2rem 0 .5rem">Achievements</h3>
    <div class="stat-grid">${achHtml}</div>
    <h3 style="font-family:var(--font-display);color:var(--gold-hi);margin:1.2rem 0 .5rem">Recent Battles</h3>${hist}
    <div style="margin-top:1rem"><button class="danger-btn" id="stats-reset">🗑 Reset All Progress</button></div>`;
  $('stats-reset').addEventListener('click', resetSavePrompt);
}
function resetSavePrompt(){
  if(confirm('Erase all Sovereign progress, achievements and statistics? This cannot be undone.')){
    try{ localStorage.removeItem(SAVE_KEY); }catch(e){}
    Save = defaultSave(); persistSave();
    SO.playerFaction='imperial'; SO.playerCommander='valerius';
    showScreen('menu');
  }
}

/* ---------------- Settings ---------------- */
function applySettings(){
  const s = Save.settings;
  AudioSys.setMuted(!!s.muted);
  AudioSys.setMusicVol((s.music||0)/100);
  AudioSys.setSfxVol((s.sfx||0)/100);
  $('btn-mute').textContent = s.muted? '🔇':'🔊';
}
function buildSettings(){
  const s = Save.settings;
  $('settings-body').innerHTML = `
    <div class="set-row"><h3>🔊 Audio</h3>
      <label>Music volume <input type="range" id="set-music" min="0" max="100" value="${s.music}"> <span id="set-music-v">${s.music}</span></label>
      <label>Sound effects <input type="range" id="set-sfx" min="0" max="100" value="${s.sfx}"> <span id="set-sfx-v">${s.sfx}</span></label>
      <label><input type="checkbox" id="set-mute" ${s.muted?'checked':''} style="width:auto"> Mute all audio</label>
    </div>
    <div class="set-row"><h3>⚔ Gameplay</h3>
      <label>Default battle speed
        <select id="set-speed">
          ${SPEEDS.map(v=>`<option value="${v}" ${s.speed===v?'selected':''}>${v}× ${v===1?'(standard)':v===2?'(fast)':'(blitz)'}</option>`).join('')}
        </select></label>
      <p style="font-size:.85rem;color:var(--parchment-dim)">Progress (campaign, achievements, statistics) saves automatically in this browser. The game works fully offline after first load.</p>
    </div>
    <div class="set-row"><h3>💾 Data</h3>
      <button class="danger-btn" id="set-reset">🗑 Reset All Progress</button>
    </div>`;
  $('set-music').addEventListener('input', e=>{ Save.settings.music=+e.target.value; $('set-music-v').textContent=e.target.value; applySettings(); persistSave(); });
  $('set-sfx').addEventListener('input', e=>{ Save.settings.sfx=+e.target.value; $('set-sfx-v').textContent=e.target.value; applySettings(); persistSave(); });
  $('set-mute').addEventListener('change', e=>{ Save.settings.muted=e.target.checked; applySettings(); persistSave(); });
  $('set-speed').addEventListener('change', e=>{
    Save.settings.speed=+e.target.value; persistSave();
    if(SO.battle) SO.battle.speed = SO.speedForLabel();
  });
  $('set-reset').addEventListener('click', resetSavePrompt);
}
SO.speedForLabel = function(){ return Save.settings.speed||1; };

/* ---------------- Battle ---------------- */
function startBattle(cfg){
  AudioSys.init(); AudioSys.resume();
  SO.lastCfg = cfg;
  SO.finalized = false;
  SO.pendingUnit = null;
  if(SO._endTimer){ clearTimeout(SO._endTimer); SO._endTimer=null; }
  $('pause-overlay').classList.add('hidden');
  $('results-overlay').classList.add('hidden');
  const battle = new Battle(cfg, onBattleEvent);
  battle.speed = Save.settings.speed||1;
  SO.battle = battle;
  SO.speedIdx = SPEEDS.indexOf(battle.speed);
  if(SO.speedIdx<0) SO.speedIdx=0;
  showScreen('battle');
  // HUD names / objective
  const pf=FACTIONS[cfg.playerFaction], pc=COMMANDERS[cfg.playerCommander];
  const ef=FACTIONS[cfg.enemyFaction], ec=COMMANDERS[cfg.enemyCommander];
  $('hud-player-name').textContent = `${pc.icon} ${pc.name}`;
  $('hud-enemy-name').textContent = `${ec.icon} ${ec.name}`;
  $('hud-objective').textContent = battle.objectiveText() + ` · vs ${ef.name}`;
  $('btn-speed').textContent = battle.speed+'×';
  buildDeployCards(battle);
  buildAbilityBar(battle);
  buildFocusButtons(battle.lanes.length);
  resetCommandActives();
  applySettings();
  AudioSys.startMusic('battle');
  showHudMessage(battle.objectiveText());
}
function onBattleEvent(type,data){
  if(type==='sfx') AudioSys.sfx(data);
  else if(type==='message') showHudMessage(data);
  else if(type==='end') onBattleEnd(data);
}
function showHudMessage(text){
  const el = $('hud-message'); if(!el) return;
  el.textContent = text;
  el.classList.add('show');
  if(SO._msgTimer) clearTimeout(SO._msgTimer);
  SO._msgTimer = setTimeout(()=>el.classList.remove('show'), 2100);
}
function buildDeployCards(battle){
  const wrap = $('deploy-cards');
  const units = getFactionUnits(battle.sides.player.factionId);
  SO.deployCards = {};
  wrap.innerHTML = units.map(u=>`
    <button class="deploy-card" data-unit="${u.id}">
      <span class="dc-icon">${u.icon}</span>
      <span class="dc-name">${u.name}</span>
      <span class="dc-cost">${u.cost}g</span>
      <span class="dc-cd hidden"></span>
    </button>`).join('');
  $$('.deploy-card', wrap).forEach(btn=>{
    const id = btn.dataset.unit;
    SO.deployCards[id] = {btn, cdEl:btn.querySelector('.dc-cd')};
    btn.addEventListener('click', ()=>selectDeploy(id));
  });
}
function buildAbilityBar(battle){
  const wrap = $('ability-bar');
  const cmd = COMMANDERS[battle.sides.player.commanderId];
  SO.abilityBtns = {};
  wrap.innerHTML = cmd.abilities.map(a=>`
    <button class="ability-btn" data-ability="${a.id}" title="${a.name} — ${a.desc}">
      <span class="ab-icon">${a.icon}</span>
      <span class="ab-name">${a.name}</span>
      <span class="ab-cd hidden"></span>
    </button>`).join('');
  $$('.ability-btn', wrap).forEach(btn=>{
    const id = btn.dataset.ability;
    SO.abilityBtns[id] = {btn, cdEl:btn.querySelector('.ab-cd')};
    btn.addEventListener('click', ()=>{
      const b = SO.battle; if(!b) return;
      if(b.useAbility('player', id)) showHudMessage(COMMANDERS[b.sides.player.commanderId].abilities.find(x=>x.id===id).name+'!');
      else { AudioSys.sfx('error'); }
    });
  });
}
function buildFocusButtons(laneCount){
  const group = document.querySelector('[data-focus]')?.parentElement;
  if(!group) return;
  const labels = laneCount===2? ['Top','Bot'] : laneCount===4? ['Top','Upper','Lower','Bot'] : ['Top','Mid','Bot'];
  group.innerHTML = `<span class="cmd-label">Focus</span>
    <button class="cmd-btn active" data-focus="all" title="Balanced across lanes">All</button>` +
    labels.map((lab,i)=>`<button class="cmd-btn" data-focus="${i}" title="Focus ${lab.toLowerCase()} lane">${lab}</button>`).join('');
}
function resetCommandActives(){
  const set = (attr,val)=>{
    $$(`[data-${attr}]`).forEach(b=>b.classList.toggle('active', b.dataset[attr]===val));
  };
  set('stance','advance'); set('formation','line'); set('focus','all');
}
function defaultDeployLane(battle){
  const f = battle.sides.player.focus;
  if(f!=='all'){ const n=parseInt(f,10); if(n>=0 && n<battle.lanes.length) return n; }
  return Math.floor(battle.lanes.length/2);
}
function selectDeploy(unitId){
  const b = SO.battle; if(!b || b.paused || b.over) return;
  AudioSys.init(); AudioSys.resume();
  if(SO.pendingUnit===unitId){
    // second click: deploy straight to the focused lane
    if(tryDeployAtLane(defaultDeployLane(b), unitId)) return;
    return;
  }
  if(b.canDeploy('player', unitId)){
    SO.pendingUnit = unitId;
    refreshDeploySelection();
    AudioSys.sfx('click');
    const u = UNITS[unitId];
    showHudMessage(`${u.icon} ${u.name} — click a lane to deploy`);
  } else {
    AudioSys.sfx('error');
    const u = UNITS[unitId];
    const cd = b.sides.player.abilityCds['deploy_'+unitId]||0;
    showHudMessage(cd>0? `${u.name} recharging (${Math.ceil(cd)}s)` : `Not enough gold for ${u.name} (${u.cost}g)`);
  }
}
function selectDeployByIndex(i){
  const units = getFactionUnits(SO.battle.sides.player.factionId);
  if(units[i]) selectDeploy(units[i].id);
}
function refreshDeploySelection(){
  Object.entries(SO.deployCards).forEach(([id,c])=>{
    c.btn.style.borderColor = (SO.pendingUnit===id)? '#f0d060':'';
    c.btn.style.boxShadow = (SO.pendingUnit===id)? '0 0 10px rgba(240,208,96,.6)':'';
  });
}
function tryDeployAtLane(lane, unitId){
  const b = SO.battle; if(!b) return false;
  unitId = unitId||SO.pendingUnit;
  if(!unitId) return false;
  if(b.deploy('player', unitId, lane, false)){
    SO.pendingUnit = null;
    refreshDeploySelection();
    showHudMessage(UNITS[unitId].name+' deployed!');
    return true;
  }
  AudioSys.sfx('error');
  showHudMessage('Cannot deploy — not enough gold or still recharging');
  return false;
}
function handleCanvasDeploy(world){
  const b = SO.battle;
  if(!b || b.paused || b.over || !SO.pendingUnit) return false;
  let best=0, bd=1e9;
  b.lanes.forEach((l,i)=>{ const d=Math.abs(l.y-world.y); if(d<bd){bd=d;best=i;} });
  return tryDeployAtLane(best);
}
function updateHUD(){
  const b = SO.battle; if(!b) return;
  const p=b.sides.player, e=b.sides.enemy;
  $('hud-player-gold').textContent = Math.floor(p.gold);
  $('hud-enemy-gold').textContent = Math.floor(e.gold);
  $('hud-player-morale').textContent = Math.round(p.morale);
  $('hud-enemy-morale').textContent = Math.round(e.morale);
  $('hud-player-morale-fill').style.width = p.morale+'%';
  $('hud-enemy-morale-fill').style.width = e.morale+'%';
  $('hud-player-base-fill').style.width = Math.max(0,p.baseHp/p.baseMax*100)+'%';
  $('hud-enemy-base-fill').style.width = Math.max(0,e.baseHp/e.baseMax*100)+'%';
  $('hud-timer').textContent = fmtTime(b.time);
  const pp=b.points.filter(x=>x.owner===1).length, ep=b.points.filter(x=>x.owner===2).length;
  $('hud-points').innerHTML = `⚑ You <b>${pp}</b> — <b>${ep}</b> Enemy` + (b.survival? ` · 🌊 Wave ${b.wave}`:'');
  // deploy cards
  for(const [id,c] of Object.entries(SO.deployCards)){
    const cd = p.abilityCds['deploy_'+id]||0;
    c.btn.disabled = !b.canDeploy('player', id) && SO.pendingUnit!==id;
    if(cd>0){ c.cdEl.textContent=Math.ceil(cd); c.cdEl.classList.remove('hidden'); }
    else c.cdEl.classList.add('hidden');
  }
  const cmd = COMMANDERS[p.commanderId];
  for(const ab of cmd.abilities){
    const c = SO.abilityBtns[ab.id]; if(!c) continue;
    const cd = p.abilityCds['ab_'+ab.id]||0;
    c.btn.disabled = cd>0;
    if(cd>0){ c.cdEl.textContent=Math.ceil(cd); c.cdEl.classList.remove('hidden'); }
    else c.cdEl.classList.add('hidden');
  }
}
function setPaused(v){
  const b = SO.battle; if(!b) return;
  b.paused = v;
  $('pause-overlay').classList.toggle('hidden', !v);
  if(!v){ $('pause-music-vol').value = Save.settings.music; $('pause-sfx-vol').value = Save.settings.sfx; }
}

/* ---------------- Battle end / progression ---------------- */
function toastAchievement(ach){
  const div = document.createElement('div');
  div.className='achievement-toast';
  div.textContent = `${ach.icon} Achievement unlocked: ${ach.name}`;
  document.body.appendChild(div);
  setTimeout(()=>div.remove(), 4000);
}
function unlock(id, newly){
  if(Save.achievements.includes(id)) return;
  Save.achievements.push(id);
  const a = ACHIEVEMENTS.find(x=>x.id===id);
  if(a){ newly.push(a); toastAchievement(a); }
}
function finalizeBattle(battle, won){
  if(SO.finalized) return [];
  SO.finalized = true;
  const cfg = SO.lastCfg||{};
  const st = battle.stats();
  const S = Save.stats;
  S.battles++; S.playTime += Math.floor(battle.time);
  S.kills += st.playerKills; S.deaths += st.playerLosses;
  if(won){ S.wins++; S.streak++; S.bestStreak=Math.max(S.bestStreak,S.streak); }
  else { S.losses++; S.streak=0; }
  const pf = cfg.playerFaction;
  if(Save.factions[pf]){ Save.factions[pf].battles++; if(won) Save.factions[pf].wins++; }
  Save.history.unshift({ when:Date.now(), mode:cfg.mode||'quick', faction:pf, enemy:cfg.enemyFaction, res:won?'Victory':'Defeat' });
  Save.history = Save.history.slice(0,25);
  // campaign progression
  if(cfg.mode==='campaign' && cfg.missionId && won){
    Save.campaign.completed[cfg.missionId]=true;
    const m = CAMPAIGN.find(x=>x.id===cfg.missionId);
    if(m) Save.campaign.unlocked = Math.min(8, Math.max(Save.campaign.unlocked, m.num+1));
  }
  // tournament progression
  if(cfg.mode==='tournament'){
    if(won){
      const next = (cfg.tournamentRound||0)+1;
      Save.tournament.round = next;
      if(next>=5) Save.tournament.champion = true;
    }
  }
  if(cfg.mode==='challenge' && cfg.challengeId && won) Save.challenges[cfg.challengeId]=true;
  // achievements
  const newly=[];
  if(won) unlock('first_blood', newly);
  if(S.wins>=10) unlock('conqueror', newly);
  if(S.streak>=5) unlock('undefeated', newly);
  if(Object.keys(Save.campaign.completed).length>=8) unlock('campaign_done', newly);
  if(won && (cfg.mode==='siege' || cfg.objective==='siege')) unlock('siege_master', newly);
  if(cfg.mode==='survival' && battle.time>=180) unlock('survivor', newly);
  if(won && st.playerBase>=50) unlock('flawless', newly);
  if(cfg.mode==='tournament' && won && (cfg.tournamentRound||0)>=4) unlock('tournament_champ', newly);
  persistSave();
  updateMenuSaveLine();
  return newly;
}
function onBattleEnd(result){
  const battle = SO.battle; if(!battle) return;
  const won = !!result.won;
  const newly = finalizeBattle(battle, won);
  const st = battle.stats();
  const elapsed = fmtTime(battle.time);
  const mm = Math.floor(battle.time/60), ss = Math.floor(battle.time%60);
  SO._endTimer = setTimeout(()=>{
    if(SO.battle!==battle) return;
    const title = $('results-title');
    title.textContent = won? 'VICTORY':'DEFEAT';
    title.className = won? 'victory':'defeat';
    $('results-sub').textContent = result.reason + ` (${elapsed})`;
    $('results-stats').innerHTML = `
      <div>⚔ Kills</div><div>${st.playerKills} — ${st.enemyKills}</div>
      <div>💀 Losses</div><div>${st.playerLosses} — ${st.enemyLosses}</div>
      <div>🏃 Deployed</div><div>${st.playerDeployed} — ${st.enemyDeployed}</div>
      <div>🏰 Citadel</div><div>${st.playerBase}% — ${st.enemyBase}%</div>
      <div>⚑ Points</div><div>${st.playerPoints} — ${st.enemyPoints}</div>
      ${SO.lastCfg && SO.lastCfg.mode==='survival'?`<div>🌊 Waves survived</div><div>${st.wave} (${st.score} kills)</div>`:''}
      <div>⏱ Battle time</div><div>${mm}:${String(ss).padStart(2,'0')}</div>`;
    $('results-achievements').innerHTML = newly.length
      ? newly.map(a=>`${a.icon} <b>${a.name}</b> — ${a.desc}`).join('<br>')
      : '';
    $('results-overlay').classList.remove('hidden');
    $('pause-overlay').classList.add('hidden');
    if(won) AudioSys.startMusic('victory'); else AudioSys.stopMusic();
  }, 1300);
}
function continueAfterBattle(){
  $('results-overlay').classList.add('hidden');
  const cfg = SO.lastCfg||{};
  SO.battle = null;
  if(cfg.mode==='campaign'){ showScreen('campaign'); AudioSys.startMusic('menu'); return; }
  if(cfg.mode==='tournament'){ enterMode('tournament'); return; }
  if(cfg.mode==='challenge'){ enterMode('challenge'); return; }
  showScreen('menu');
  AudioSys.startMusic('menu');
}
function abandonBattle(){
  const b = SO.battle;
  if(b && !b.over) finalizeBattle(b, false);
  if(SO._endTimer){ clearTimeout(SO._endTimer); SO._endTimer=null; }
  $('pause-overlay').classList.add('hidden');
  $('results-overlay').classList.add('hidden');
  SO.battle = null;
  showScreen('menu');
  AudioSys.startMusic('menu');
}

/* ---------------- HUD control bindings (delegated, bound once) ---------------- */
function initBattleControls(){
  const hud = $('battle-hud');
  hud.addEventListener('click', e=>{
    const stanceBtn = e.target.closest('[data-stance]');
    const formBtn = e.target.closest('[data-formation]');
    const focusBtn = e.target.closest('[data-focus]');
    const b = SO.battle; if(!b) return;
    if(stanceBtn){
      b.sides.player.stance = stanceBtn.dataset.stance;
      stanceBtn.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('active', x===stanceBtn));
      AudioSys.sfx('click');
      showHudMessage('Stance: '+stanceBtn.textContent.trim());
    } else if(formBtn){
      b.sides.player.formation = formBtn.dataset.formation;
      formBtn.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('active', x===formBtn));
      AudioSys.sfx('click');
      showHudMessage('Formation: '+formBtn.textContent.trim());
    } else if(focusBtn){
      b.sides.player.focus = focusBtn.dataset.focus;
      focusBtn.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('active', x===focusBtn));
      AudioSys.sfx('click');
      showHudMessage(focusBtn.dataset.focus==='all'? 'Focus: all lanes' : 'Focus: '+focusBtn.textContent.trim()+' lane');
    }
  });
  // tooltips for deploy cards & abilities
  hud.addEventListener('mouseover', e=>{
    const card = e.target.closest('.deploy-card');
    const ab = e.target.closest('.ability-btn');
    const tip = $('hud-tooltip');
    const show = (html, el)=>{
      const u = UNITS[el.dataset.unit];
      const r = el.getBoundingClientRect();
      tip.innerHTML = html;
      tip.classList.remove('hidden');
      const x = Math.min(window.innerWidth-270, Math.max(8, r.left + r.width/2 - 90));
      tip.style.left = x+'px';
      tip.style.bottom = (window.innerHeight - r.top + 8)+'px';
      tip.style.top = 'auto';
    };
    if(card){
      const u = UNITS[card.dataset.unit];
      show(`<b>${u.icon} ${u.name}</b> — ${u.role}<br>${u.desc}<br>❤ ${u.hp} · ⚔ ${u.dmg} · 🏃 ${u.speed}<br>🎯 Range ${u.range} · ⏱ ${u.cd}s · 💰 ${u.cost}g<br><i>Click card, then click a lane to deploy.</i>`, card);
    } else if(ab){
      show(`<b>${ab.dataset.ability}</b><br><i>${ab.title}</i>`, ab);
    }
  });
  hud.addEventListener('mouseout', e=>{
    if(e.target.closest && (e.target.closest('.deploy-card')||e.target.closest('.ability-btn')))
      $('hud-tooltip').classList.add('hidden');
  });
}
