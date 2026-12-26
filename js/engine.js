/* SOVEREIGN: Fall of Empires — battle engine (simulation, AI, abilities) */
'use strict';

const WORLD_W = 1600;
const BASE_X = {player:90, enemy:1510};
const BASE_HP = 1200;
const GOLD_START = 120, GOLD_CAP = 400, GOLD_INCOME = 8; // per second
const POINT_INCOME = 5, POINT_MORALE = 0.6; // per second while held
const MATCH_TIME = 360; // 6 minutes default

let _uid = 1;

class Battle {
  constructor(cfg, onEvent){
    this.cfg = cfg;
    this.onEvent = onEvent || (()=>{});
    this.map = getMap(cfg.map || 'plains');
    this.time = 0;
    this.over = false;
    this.result = null;
    this.speed = 1;
    this.paused = false;
    this.units = [];
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.structures = [];
    // lanes
    this.lanes = [];
    const n = this.map.lanes;
    for(let i=0;i<n;i++) this.lanes.push({y: 200 + (i*(600/(n-1||1))) , idx:i});
    // capture points: one per lane at mid, plus extras on some maps
    this.points = [];
    this.lanes.forEach((l,i)=>{
      this.points.push({id:i, lane:i, x:800, y:l.y, owner:0, prog:0, radius:90});
    });
    if(this.map.points > n){
      for(let i=n;i<this.map.points;i++){
        const lane = i % n;
        const off = (i%2===0)? -1:1;
        this.points.push({id:i, lane, x:800+off*260, y:this.lanes[lane].y+off*40, owner:0, prog:0, radius:90});
      }
    }
    // sides
    this.sides = {
      player:{key:'player', factionId:cfg.playerFaction, commanderId:cfg.playerCommander,
        gold:GOLD_START, morale:50, baseHp:BASE_HP, baseMax:BASE_HP,
        stance:'advance', formation:'line', focus:'all',
        abilityCds:{}, kills:0, losses:0, deployed:0, isAI:false},
      enemy:{key:'enemy', factionId:cfg.enemyFaction, commanderId:cfg.enemyCommander,
        gold:GOLD_START, morale:50, baseHp:BASE_HP, baseMax:BASE_HP,
        stance:'hold', formation:'line', focus:'all',
        abilityCds:{}, kills:0, losses:0, deployed:0, isAI:true},
    };
    this.diff = DIFFICULTIES[cfg.difficulty||'soldier'];
    this.pers = PERSONALITIES[cfg.personality||'balanced'];
    this.aiTimer = 0;
    this.aiState = {lanePressure:[0,0,0,0], playerHabit:null, lastDeploy:0};
    this.objective = cfg.objective || 'destroy';
    this.timeLimit = cfg.timeLimit || MATCH_TIME;
    this.survival = cfg.mode==='survival';
    this.wave = 0; this.waveTimer = 0; this.score = 0;
    this.sandbox = cfg.mode==='sandbox';
    if(this.sandbox){ this.sides.player.gold=9999; this.sides.enemy.gold=9999; }
    if(cfg.mode==='siege' || this.objective==='siege'){
      // fortified side gets towers (enemy by default; player when defending)
      const fortSide = cfg.defendFortress ? 'player' : 'enemy';
      const tx = fortSide==='enemy' ? 1250 : 350;
      this.lanes.forEach((l,i)=>{
        if(i%2===0 || this.lanes.length<=2)
          this.structures.push({id:'t'+i, side:fortSide, x:tx, y:l.y, hp:250, max:250, type:'tower', atkCd:0});
      });
      this.sides[fortSide].baseMax = 1400; this.sides[fortSide].baseHp = 1400;
    }
    if(this.survival){
      this.timeLimit = 99999;
      this.sides.enemy.gold = 0;
    }
    // starting units: each side begins with one basic infantry from its faction
    const startLane = Math.min(1, this.lanes.length-1);
    this.deploy('player', getFactionUnits(this.sides.player.factionId)[0].id, startLane, true);
    this.deploy('enemy', getFactionUnits(this.sides.enemy.factionId)[0].id, startLane, true);
    this.aiQueue = []; // pending AI deployments (difficulty deploy-delay)
    this.emit('message', this.objectiveText());
  }

  emit(type, data){ this.onEvent(type, data); }
  objectiveText(){
    const o = this.objective;
    if(o==='destroy') return 'Destroy the enemy citadel';
    if(o==='points') return 'Control the most capture points';
    if(o==='survive') return 'Survive until the timer ends';
    if(o==='siege') return 'Break the fortress citadel';
    if(this.survival) return 'Survive the waves';
    return 'Destroy the enemy citadel';
  }
  sideOf(key){ return this.sides[key]; }
  other(key){ return key==='player'?'enemy':'player'; }
  commanderOf(sideKey){ return getCommander(this.sides[sideKey].commanderId); }
  factionOf(sideKey){ return getFaction(this.sides[sideKey].factionId); }

  /* ---------- Deployment ---------- */
  canDeploy(sideKey, unitId){
    const s = this.sides[sideKey];
    const u = UNITS[unitId];
    if(!u) return false;
    if(s.gold < u.cost) return false;
    const cd = s.abilityCds['deploy_'+unitId]||0;
    if(cd>0) return false;
    return true;
  }
  deploy(sideKey, unitId, laneIdx, free){
    const s = this.sides[sideKey];
    const u = UNITS[unitId];
    if(!u) return false;
    if(!free){
      if(!this.canDeploy(sideKey, unitId)) return false;
      s.gold -= u.cost;
      s.abilityCds['deploy_'+unitId] = u.cd;
    }
    const lane = this.lanes[laneIdx % this.lanes.length];
    const dir = sideKey==='player'?1:-1;
    const x = sideKey==='player'? BASE_X.player+40 : BASE_X.enemy-40;
    const y = lane.y + (Math.random()*36-18);
    const unit = {
      uid:_uid++, side:sideKey, def:u, unitId, lane:laneIdx % this.lanes.length,
      x, y, hp:u.hp, maxHp:u.hp, atkCd:Math.random()*0.4,
      buffs:[], slow:0, slowAmt:0, stun:0, evade:0.35, evadeT:2.5, reflect:0,
      walkPhase:Math.random()*6, state:'move', target:null,
      spawnT:0, dead:false, ranged:u.range>60, siege:u.role==='Siege',
      healTick:0,
    };
    this.units.push(unit);
    s.deployed++;
    if(!free) this.emit('sfx','deploy');
    return true;
  }

  /* ---------- Abilities ---------- */
  abilityReady(sideKey, abId){
    return (this.sides[sideKey].abilityCds['ab_'+abId]||0)<=0;
  }
  useAbility(sideKey, abId){
    const s = this.sides[sideKey];
    const cmd = this.commanderOf(sideKey);
    const ab = cmd.abilities.find(a=>a.id===abId);
    if(!ab) return false;
    if(!this.abilityReady(sideKey, abId)) return false;
    s.abilityCds['ab_'+abId] = ab.cd;
    const foe = this.other(sideKey);
    const allies = this.units.filter(u=>u.side===sideKey && !u.dead);
    const enemies = this.units.filter(u=>u.side===foe && !u.dead);
    const fx = (x,y,color,text)=>this.particles.push({x,y,vx:0,vy:-30,life:1,max:1,color,size:8,text});
    switch(ab.type){
      case 'buff':{
        const pool = ab.target==='ranged'? allies.filter(u=>u.ranged) : ab.target==='siege'? allies.filter(u=>u.siege) : allies;
        pool.forEach(u=>u.buffs.push({dur:ab.dur, armor:ab.armor||0, dmg:ab.dmg||0, speed:ab.speed||0, atkRate:ab.atkRate||0, reflect:ab.reflect||0}));
        if(ab.evade) pool.forEach(u=>{u.evade=Math.max(u.evade,ab.evade); u.evadeT=ab.dur;});
        fx(sideKey==='player'?400:1200, this.lanes[1].y, this.factionOf(sideKey).color, ab.name);
        break;}
      case 'heal':{
        allies.forEach(u=>{u.hp=Math.min(u.maxHp,u.hp+u.maxHp*ab.amount);});
        s.morale=Math.min(100,s.morale+ab.morale);
        fx(sideKey==='player'?400:1200, this.lanes[1].y, '#7fb069', ab.name);
        break;}
      case 'freeze':{
        enemies.forEach(u=>{u.stun=Math.max(u.stun,ab.dur); u.slow=ab.dur; u.slowAmt=0.7;});
        this.particles.push({x:800,y:this.lanes[1].y,vx:0,vy:0,life:1,max:1,color:'#bfe3ff',size:60,text:ab.name});
        break;}
      case 'slow':{
        enemies.forEach(u=>{u.slow=ab.dur; u.slowAmt=ab.slow;});
        fx(800,this.lanes[1].y,'#bfe3ff',ab.name);
        break;}
      case 'shatter':{
        enemies.forEach(u=>{ if(u.slow>0){ this.damageUnit(u, ab.amount, sideKey); }});
        this.particles.push({x:800,y:this.lanes[1].y,vx:0,vy:0,life:0.8,max:0.8,color:'#bfe3ff',size:50,text:ab.name});
        break;}
      case 'damage':{
        enemies.forEach(u=>this.damageUnit(u, ab.amount, sideKey));
        this.particles.push({x:800,y:this.lanes[1].y,vx:0,vy:0,life:0.8,max:0.8,color:'#e07a5f',size:60,text:ab.name});
        this.emit('sfx','explosion');
        break;}
      case 'siege':{
        this.sides[foe].baseHp -= ab.amount;
        this.structures.filter(t=>t.side===foe).forEach(t=>t.hp-=ab.amount);
        this.particles.push({x:foe==='enemy'?BASE_X.enemy:BASE_X.player,y:this.lanes[1].y,vx:0,vy:0,life:0.8,max:0.8,color:'#e07a5f',size:50,text:ab.name});
        break;}
      case 'reinforce':{
        ab.units.forEach((uid,i)=>this.deploy(sideKey, uid, i%this.lanes.length, true));
        fx(sideKey==='player'?400:1200, this.lanes[1].y, '#7fb069', ab.name);
        break;}
      case 'teleport':{
        const dir = sideKey==='player'?1:-1;
        allies.forEach(u=>{u.x=Math.min(WORLD_W-60,Math.max(60,u.x+dir*ab.dist)); u.evade=Math.max(u.evade,ab.evade); u.evadeT=ab.dur;});
        fx(sideKey==='player'?600:1000, this.lanes[1].y, '#d6c2ff', ab.name);
        break;}
      case 'stun':{
        enemies.forEach(u=>{u.stun=Math.max(u.stun,ab.dur);});
        s.morale=Math.min(100,s.morale+10);
        this.sides[foe].morale=Math.max(0,this.sides[foe].morale+ab.morale);
        fx(800,this.lanes[1].y,'#d6c2ff',ab.name);
        break;}
      case 'morale':{
        allies.forEach(u=>u.buffs.push({dur:8,dmg:ab.dmg}));
        s.morale=Math.min(100,s.morale+20);
        this.sides[foe].morale=Math.max(0,this.sides[foe].morale+ab.enemyMorale);
        fx(sideKey==='player'?400:1200, this.lanes[1].y, '#f0d060', ab.name);
        break;}
      case 'assassinate':{
        const sorted=[...enemies].sort((a,b)=>b.maxHp-a.maxHp);
        if(sorted[0]){ this.damageUnit(sorted[0], ab.amount, sideKey); fx(sorted[0].x,sorted[0].y,'#d6c2ff',ab.name); }
        break;}
    }
    this.emit('sfx','ability');
    this.emit('message', (sideKey==='player'?'You used ':'Enemy used ')+ab.name);
    return true;
  }

  /* ---------- Combat ---------- */
  unitBuffs(u){
    let armor=0,dmg=0,speed=0,atkRate=0,reflect=0;
    u.buffs.forEach(b=>{armor+=b.armor||0;dmg+=b.dmg||0;speed+=b.speed||0;atkRate+=b.atkRate||0;reflect+=b.reflect||0;});
    return {armor,dmg,speed,atkRate,reflect};
  }
  damageUnit(u, amount, attackerSide){
    if(u.dead) return;
    const b = this.unitBuffs(u);
    let armor = b.armor;
    // stance / formation / terrain defensive modifiers (match UI descriptions)
    const side = this.sides[u.side];
    if(side){
      if(side.stance==='defend' && ((u.side==='player'&&u.x<800)||(u.side==='enemy'&&u.x>800))) armor+=0.25;
      if(side.formation==='shieldwall') armor+=0.2;
      if(side.formation==='wedge') armor-=0.1;
    }
    if(this.map.terrain==='forest' && u.def.role!=='Cavalry') armor+=0.15;
    if(this.map.terrain==='ruins'){
      const want = u.side==='player'?1:2;
      if(this.points.some(p=>p.owner===want && Math.abs(p.x-u.x)<p.radius && Math.abs(p.y-u.y)<70)) armor+=0.15;
    }
    if(this.map.terrain==='fort'){
      if((u.side==='player'&&u.x<450)||(u.side==='enemy'&&u.x>1150)) armor+=0.2;
    }
    // home ground: defenders near their own citadel are harder to dislodge
    if((u.side==='player'&&u.x<410)||(u.side==='enemy'&&u.x>1190)) armor+=0.15;
    let dmg = amount * (1 - Math.max(-0.2, Math.min(0.75, armor)));
    // evasion
    if(u.evade>0 && Math.random()<u.evade){ this.floaters.push({x:u.x,y:u.y-24,text:'Evade',color:'#d6c2ff',life:0.8}); return; }
    u.hp -= dmg;
    u.flash = 0.15;
    // reflect
    if(b.reflect>0 && attackerSide){
      const atk = this.units.find(x=>x.side===attackerSide && !x.dead && Math.abs(x.x-u.x)<80);
      if(atk) this.damageUnit(atk, dmg*b.reflect, u.side);
    }
    // morale hit on death handled in update
    if(u.hp<=0 && !u.dead){
      u.dead=true;
      this.sides[attackerSide].kills++;
      this.sides[u.side].losses++;
      this.sides[u.side].morale=Math.max(0,this.sides[u.side].morale-1.5);
      this.sides[attackerSide].morale=Math.min(100,this.sides[attackerSide].morale+1);
      this.emit('sfx','death');
      this.particles.push({x:u.x,y:u.y,vx:0,vy:-20,life:0.6,max:0.6,color:'#c0392b',size:10,text:'✝'});
    }
  }
  findTarget(u){
    const foe = this.other(u.side);
    const dir = u.side==='player'?1:-1;
    let best=null, bestD=1e9;
    // units
    for(const e of this.units){
      if(e.dead||e.side!==foe) continue;
      const d = Math.abs(e.x-u.x) + Math.abs(e.y-u.y)*0.5;
      // prefer targets ahead, but always engage enemies that are close (no blind spots)
      const ahead = (e.x-u.x)*dir > -20;
      if(!ahead && d>=95) continue;
      if(d<bestD){bestD=d;best=e;}
    }
    // structures
    for(const t of this.structures){
      if(t.side!==foe||t.hp<=0) continue;
      const d=Math.abs(t.x-u.x);
      if(d<bestD){bestD=d;best=t;}
    }
    // base: besiege the citadel only when no defending unit is near the attacker
    const baseX = foe==='enemy'?BASE_X.enemy:BASE_X.player;
    const bd = Math.abs(baseX-u.x);
    if(!best || (bd<bestD && bestD>170)){bestD=bd;best={isBase:true,side:foe,x:baseX,y:this.lanes[u.lane].y};}
    return best;
  }
  attack(u, target){
    const b = this.unitBuffs(u);
    let dmg = u.def.dmg * (1+b.dmg);
    // stance / formation / morale modifiers
    const s = this.sides[u.side];
    if(s.stance==='advance') dmg*=1.1;
    if(s.formation==='wedge') dmg*=1.05;
    const moraleMult = 0.92 + (s.morale/100)*0.16;
    dmg*=moraleMult;
    if((u.side==='player'&&u.x<410)||(u.side==='enemy'&&u.x>1190)) dmg*=1.1; // home ground bonus
    // terrain
    if(this.map.terrain==='mud' && u.ranged) dmg*=0.9;
    if(this.map.terrain==='ruins'){
      // near own point bonus handled via armor below
    }
    const rate = u.def.atkRate*(1+b.atkRate);
    u.atkCd = 1/rate;
    if(target.isBase){
      this.sides[target.side].baseHp -= dmg * (u.siege?2.2:0.65);
      this.sides[target.side].morale=Math.max(0,this.sides[target.side].morale-0.5);
      this.emit('sfx','hit');
      this.floaters.push({x:target.x,y:target.y-40,text:'-'+Math.round(dmg),color:'#f0d060',life:0.7});
    } else if(target.type==='tower'){
      target.hp -= dmg*(u.siege?2:1);
      this.emit('sfx','hit');
    } else {
      // faction specials
      const fid = u.def.faction;
      if(fid==='frost' && Math.random()<0.3){ target.slow=Math.max(target.slow,2); target.slowAmt=0.3; }
      if(fid==='veiled' && Math.random()<0.15){ dmg*=1.5; }
      if(fid==='wildborn' && u.def.role==='Cavalry'){ dmg*=1.15; }
      if(u.ranged){
        this.projectiles.push({x:u.x,y:u.y-10,tx:target.x,ty:target.y-10,side:u.side,dmg,target,siege:!!u.siege,speed:420,color:this.factionOf(u.side).accent});
        this.emit('sfx','shoot');
      } else {
        this.damageUnit(target, dmg, u.side);
        this.emit('sfx', Math.random()<0.5?'swing':'hit');
        target.flash=0.15;
      }
      // shaman heal
      if(u.unitId==='shaman'){
        const allies=this.units.filter(a=>a.side===u.side&&!a.dead&&Math.abs(a.x-u.x)<120);
        allies.forEach(a=>{a.hp=Math.min(a.maxHp,a.hp+4);});
      }
    }
  }

  /* ---------- Update ---------- */
  update(dt){
    if(this.over||this.paused) return;
    dt *= this.speed;
    this.time += dt;
    // gold
    for(const key of ['player','enemy']){
      const s=this.sides[key];
      let inc = GOLD_INCOME;
      // points income
      const pts = this.points.filter(p=>p.owner===(key==='player'?1:2)).length;
      inc += pts*POINT_INCOME;
      if(this.sandbox) inc = 60;
      s.gold = Math.min(this.sandbox?99999:GOLD_CAP, s.gold + inc*dt);
      s.morale = Math.min(100, Math.max(0, s.morale + (pts*POINT_MORALE - 0.15)*dt));
      // cooldowns
      for(const k in s.abilityCds) if(s.abilityCds[k]>0) s.abilityCds[k]-=dt;
    }
    // capture points
    for(const p of this.points){
      let pCount=0,eCount=0;
      for(const u of this.units){
        if(u.dead) continue;
        if(Math.abs(u.x-p.x)<p.radius && Math.abs(u.y-p.y)<70){
          if(u.side==='player') pCount++; else eCount++;
        }
      }
      const prev = p.owner;
      if(pCount>0 && eCount===0){ p.prog+=dt*0.5; if(p.prog>=1){p.owner=1;p.prog=1;} }
      else if(eCount>0 && pCount===0){ p.prog+=dt*0.5; if(p.prog>=1){p.owner=2;p.prog=1;} }
      else if(pCount===0&&eCount===0){ p.prog=Math.max(0,p.prog-dt*0.2); if(p.prog<=0) p.owner=0; }
      if(prev!==p.owner && p.owner!==0){
        this.emit('sfx', p.owner===1?'capture':'lose_point');
        this.emit('message', p.owner===1?'Capture point secured!':'Capture point lost!');
        this.sides[p.owner===1?'player':'enemy'].morale=Math.min(100,this.sides[p.owner===1?'player':'enemy'].morale+5);
      }
    }
    // survival waves
    if(this.survival){
      this.waveTimer-=dt;
      if(this.waveTimer<=0){
        this.wave++;
        const budget = 80 + this.wave*40;
        const pool = getFactionUnits(this.cfg.enemyFaction);
        let spent=0, guard=0;
        while(spent<budget && guard++<20){
          const u = pool[Math.floor(Math.random()*pool.length)];
          if(spent+u.cost>budget+40) break;
          const lane = Math.floor(Math.random()*this.lanes.length);
          if(this.deploy('enemy', u.id, lane, true)) spent+=u.cost;
        }
        this.sides.enemy.gold = Math.min(GOLD_CAP, this.sides.enemy.gold+budget);
        this.waveTimer = Math.max(18, 40-this.wave*1.5);
        this.emit('message', 'Wave '+this.wave+' incoming!');
        this.emit('sfx','horn');
      }
      this.score = this.sides.player.kills;
    }
    // AI deployment queue (difficulty-based deploy delay: better decisions, not stat cheating)
    if(this.aiQueue && this.aiQueue.length){
      for(const q of this.aiQueue){
        q.t-=dt;
        if(q.t<=0 && !q.done){ q.done=true; this.deploy('enemy', q.unitId, q.lane, q.free||this.sandbox); }
      }
      this.aiQueue = this.aiQueue.filter(q=>!q.done);
    }
    // AI
    if(this.sides.enemy.isAI && !this.survival && (!this.sandbox || this.cfg.sandboxAI)){
      this.aiTimer-=dt;
      if(this.aiTimer<=0){
        this.aiThink();
        this.aiTimer = this.diff.think;
      }
    }
    // units
    for(const u of this.units){
      if(u.dead) continue;
      u.spawnT+=dt;
      u.walkPhase+=dt*8;
      if(u.flash>0) u.flash-=dt;
      if(u.stun>0) u.stun-=dt;
      if(u.slow>0) u.slow-=dt;
      if(u.evadeT>0){u.evadeT-=dt; if(u.evadeT<=0) u.evade=0;}
      // buffs
      u.buffs = u.buffs.filter(b=>{b.dur-=dt; return b.dur>0;});
      // retreat heal
      const s=this.sides[u.side];
      if(s.stance==='retreat' && u.x < (u.side==='player'?600:1000)){
        u.hp=Math.min(u.maxHp,u.hp+3*dt);
      }
      if(u.stun>0) continue;
      // terrain
      let speedMult=1.25;
      if(u.slow>0) speedMult*= (1-u.slowAmt);
      const b=this.unitBuffs(u);
      speedMult*= (1+b.speed);
      if(s.stance==='advance') speedMult*=1.15;
      if(s.formation==='wedge') speedMult*=1.2;
      if(s.formation==='shieldwall') speedMult*=0.85;
      if(this.map.terrain==='frost') speedMult*=0.85;
      if(this.map.terrain==='mud') speedMult*=0.9;
      if(this.map.terrain==='forest' && u.def.role==='Cavalry') speedMult*=0.75;
      // ash damage
      if(this.map.terrain==='ash'){ u.hp-=2*dt; if(u.hp<=0){this.damageUnit(u,1,this.other(u.side));} }
      // target
      const target=this.findTarget(u);
      u.target=target;
      const dir = u.side==='player'?1:-1;
      let moveX=0;
      if(target){
        const dist = Math.abs(target.x-u.x);
        const range = u.def.range + (target.isBase?30:0) + (target.type==='tower'?20:0);
        if(dist>range){
          moveX = dir * u.def.speed * speedMult;
          // lane focus: drift toward focus lane
          if(s.focus!=='all'){
            const fl=this.lanes[parseInt(s.focus)];
            if(fl) u.y += (fl.y-u.y)*0.02;
          }
        } else {
          // in range: attack
          u.atkCd-=dt;
          if(u.atkCd<=0) this.attack(u,target);
        }
      } else {
        moveX = dir * u.def.speed * speedMult;
      }
      // hold stance: advance to the midfield line, then hold unless an enemy is close ahead
      if(s.stance==='hold'){
        const pastLine = u.side==='player' ? (u.x>880) : (u.x<720);
        if(pastLine){
          const foeNear = this.units.some(o=>!o.dead && o.side!==u.side && (o.x-u.x)*dir > -10 && Math.abs(o.x-u.x) < u.def.range+130);
          moveX = foeNear ? dir*u.def.speed*speedMult : 0;
        }
      }
      // retreat stance: fall back toward own citadel and recover there
      if(s.stance==='retreat'){
        const safeX = u.side==='player' ? 420 : WORLD_W-420;
        const beyond = u.side==='player' ? (u.x>safeX) : (u.x<safeX);
        if(beyond){ moveX = -dir * u.def.speed * speedMult * 0.9; }
        else moveX = 0;
      }
      u.x += moveX*dt;
      // keep in lane band
      const laneY=this.lanes[u.lane].y;
      u.y += (laneY-u.y)*0.05;
      u.y = Math.max(60, Math.min(740, u.y));
      u.x = Math.max(30, Math.min(WORLD_W-30, u.x));
      // separation
      for(const o of this.units){
        if(o===u||o.dead) continue;
        const dx=u.x-o.x, dy=u.y-o.y;
        const d=Math.hypot(dx,dy);
        if(d>0.1 && d<26){ u.x+=dx/d*8*dt; u.y+=dy/d*8*dt; }
      }
    }
    // towers
    for(const t of this.structures){
      if(t.hp<=0) continue;
      t.atkCd-=dt;
      if(t.atkCd<=0){
        const foes=this.units.filter(u=>u.side!==t.side&&!u.dead&&Math.abs(u.x-t.x)<200);
        if(foes.length){
          foes.sort((a,b)=>Math.abs(a.x-t.x)-Math.abs(b.x-t.x));
          this.damageUnit(foes[0], 16, t.side);
          t.atkCd=1.0;
          this.emit('sfx','shoot');
        } else t.atkCd=0.2;
      }
    }
    // projectiles
    for(const p of this.projectiles){
      const dx=p.tx-p.x, dy=p.ty-p.y, d=Math.hypot(dx,dy);
      if(d<14){
        if(p.target && p.target.type==='tower'){ if(p.target.hp>0) p.target.hp -= p.dmg*(p.siege?2:1); }
        else if(p.target && !p.target.dead && !p.target.isBase) this.damageUnit(p.target, p.dmg, p.side);
        else if(p.target && p.target.isBase) this.sides[p.target.side].baseHp-=p.dmg*0.65;
        p.done=true;
      } else { p.x+=dx/d*p.speed*dt; p.y+=dy/d*p.speed*dt; }
    }
    this.projectiles=this.projectiles.filter(p=>!p.done);
    // particles & floaters
    for(const p of this.particles){ p.life-=dt; p.y+=p.vy*dt; }
    this.particles=this.particles.filter(p=>p.life>0);
    for(const f of this.floaters){ f.life-=dt; f.y-=30*dt; }
    this.floaters=this.floaters.filter(f=>f.life>0);
    // cleanup dead
    this.units=this.units.filter(u=>!u.dead);
    // win check
    this.checkEnd();
  }

  checkEnd(){
    if(this.over) return;
    const p=this.sides.player, e=this.sides.enemy;
    if(this.survival){
      if(p.baseHp<=0){ this.end(false,'Overrun \u2014 you fell on wave '+Math.max(1,this.wave)+'.'); return; }
      return; // survival ends only when the citadel falls
    }
    if(e.baseHp<=0){ this.end(true,'Enemy citadel destroyed!'); return; }
    if(p.baseHp<=0){ this.end(false,'Your citadel has fallen.'); return; }
    if(this.objective==='points' && this.time>=this.timeLimit){
      const pp=this.points.filter(x=>x.owner===1).length;
      const ep=this.points.filter(x=>x.owner===2).length;
      this.end(pp>ep, pp>ep?'You control the battlefield.':'The enemy controls the battlefield.');
      return;
    }
    if(this.objective==='survive' && this.time>=this.timeLimit){
      this.end(true,'You survived the siege!');
      return;
    }
    if((this.objective==='destroy'||this.objective==='siege') && this.time>=this.timeLimit){
      // sudden death: most base damage wins
      const pd = 1 - p.baseHp/p.baseMax, ed = 1 - e.baseHp/e.baseMax;
      this.end(ed>pd, ed>pd?'Victory by attrition.':'Defeat by attrition.');
      return;
    }
  }
  end(won, reason){
    if(this.over) return;
    this.over=true; this.result={won,reason};
    this.emit('end', this.result);
    this.emit('sfx', won?'victory':'defeat');
  }

  /* ---------- AI ---------- */
  aiThink(){
    const s=this.sides.enemy;
    const pers=this.pers, diff=this.diff;
    // error rate: sometimes do nothing
    if(Math.random()<diff.errorRate) return;
    // lane pressure: count player units per lane
    const pressure=[0,0,0,0];
    for(const u of this.units){
      if(u.side==='player'&&!u.dead) pressure[u.lane]+=u.maxHp;
    }
    this.aiState.lanePressure=pressure;
    // choose lane: weighted by pressure, personality, focus
    let laneScores=[];
    for(let i=0;i<this.lanes.length;i++){
      let score = pressure[i]*0.01 + (pers.laneBias[i]||1);
      // defend threatened lane
      if(pressure[i]>300) score+=pers.defense*1.5;
      // resource controller: prefer point lanes
      if(pers.pointBias){
        const pts=this.points.filter(p=>p.lane===i&&p.owner!==2).length;
        score+=pts*pers.pointBias;
      }
      laneScores.push(score);
    }
    // pick best lane (with some randomness)
    let bestLane=0,bestScore=-1;
    laneScores.forEach((sc,i)=>{ if(sc>bestScore){bestScore=sc;bestLane=i;} });
    if(Math.random()<0.25) bestLane=Math.floor(Math.random()*this.lanes.length);
    // deploy logic
    const pool=getFactionUnits(s.factionId);
    // counter logic: if player has many ranged, deploy cavalry; if many cavalry, deploy heavy
    const playerUnits=this.units.filter(u=>u.side==='player'&&!u.dead);
    const rangedCount=playerUnits.filter(u=>u.ranged).length;
    const cavCount=playerUnits.filter(u=>u.def.role==='Cavalry').length;
    let candidates=[...pool];
    // personality biases
    if(pers.siegeBias){
      candidates.sort((a,b)=>((b.role==='Siege'?pers.siegeBias:1)*b.cost)-((a.role==='Siege'?pers.siegeBias:1)*a.cost));
    } else if(pers.cavBias){
      candidates.sort((a,b)=>((b.role==='Cavalry'?pers.cavBias:1)*b.cost)-((a.role==='Cavalry'?pers.cavBias:1)*a.cost));
    } else {
      // counter: prefer counter units
      candidates.sort((a,b)=>{
        let sa=a.cost, sb=b.cost;
        if(rangedCount>cavCount && a.role==='Cavalry') sa*=1.5;
        if(cavCount>rangedCount && (a.role==='Heavy'||a.role==='Defensive')) sa*=1.5;
        if(rangedCount>cavCount && b.role==='Cavalry') sb*=1.5;
        if(cavCount>rangedCount && (b.role==='Heavy'||b.role==='Defensive')) sb*=1.5;
        return sb-sa;
      });
    }
    // save for elite?
    const elite=pool.filter(u=>u.role==='Elite')[0];
    if(pers.saveForElite>1 && s.gold>elite.cost*0.8 && Math.random()<0.5){
      if(this.canDeploy('enemy',elite.id)){
        s.gold-=elite.cost; s.abilityCds['deploy_'+elite.id]=elite.cd;
        this.aiQueue.push({unitId:elite.id, lane:bestLane, t:diff.deployDelay, free:true});
      }
      return;
    }
    // deploy affordable candidate
    let deployed=false;
    for(const u of candidates){
      if(this.canDeploy('enemy',u.id)){
        // aggression: sometimes hold gold
        if(Math.random()>diff.aggression && s.gold>150) continue;
        s.gold-=u.cost; s.abilityCds['deploy_'+u.id]=u.cd;
        this.aiQueue.push({unitId:u.id, lane:bestLane, t:diff.deployDelay, free:true});
        deployed=true;
        break;
      }
    }
    // stance decisions
    const totalPressure=pressure.reduce((a,b)=>a+b,0);
    if(totalPressure>600) s.stance='defend';
    else if(pers.aggression>1.2) s.stance='advance';
    else if(Math.random()<0.3) s.stance='hold';
    // focus lane
    s.focus=String(bestLane);
    // abilities
    const cmd=this.commanderOf('enemy');
    for(const ab of cmd.abilities){
      if(this.abilityReady('enemy',ab.id) && Math.random()<diff.abilityUse){
        // smart triggers
        if(ab.type==='freeze' && enemiesNear(this, 'player', 800, 300)>3) this.useAbility('enemy',ab.id);
        else if(ab.type==='heal' && s.morale<40) this.useAbility('enemy',ab.id);
        else if(ab.type==='buff' && this.units.filter(u=>u.side==='enemy').length>4) this.useAbility('enemy',ab.id);
        else if(ab.type==='damage' && this.units.filter(u=>u.side==='player').length>5) this.useAbility('enemy',ab.id);
        else if(Math.random()<0.3) this.useAbility('enemy',ab.id);
      }
    }
  }

  /* ---------- Stats ---------- */
  stats(){
    const p=this.sides.player, e=this.sides.enemy;
    return {
      time:this.time, playerKills:p.kills, enemyKills:e.kills,
      playerLosses:p.losses, enemyLosses:e.losses,
      playerDeployed:p.deployed, enemyDeployed:e.deployed,
      playerBase:Math.max(0,Math.round(p.baseHp/p.baseMax*100)),
      enemyBase:Math.max(0,Math.round(e.baseHp/e.baseMax*100)),
      playerPoints:this.points.filter(x=>x.owner===1).length,
      enemyPoints:this.points.filter(x=>x.owner===2).length,
      wave:this.wave, score:this.score,
    };
  }
}

function enemiesNear(battle, side, x, r){
  return battle.units.filter(u=>u.side===side&&!u.dead&&Math.abs(u.x-x)<r).length;
}
