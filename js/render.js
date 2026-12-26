/* SOVEREIGN: Fall of Empires — canvas renderer: layered battlefield, units, effects */
'use strict';

const Renderer = {
  canvas:null, ctx:null, dpr:1, scale:1, ox:0, oy:0, W:1600, H:800,
  scenery:{}, weatherParts:[], lastTs:0,

  init(canvas){
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', ()=>this.resize());
  },
  resize(){
    if(!this.canvas) return;
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio||1);
    this.canvas.width = Math.max(1, Math.floor(r.width*this.dpr));
    this.canvas.height = Math.max(1, Math.floor(r.height*this.dpr));
    this.scale = Math.min(r.width/1600, r.height/800);
    this.ox = (r.width - 1600*this.scale)/2;
    this.oy = (r.height - 800*this.scale)/2;
  },
  toWorld(clientX, clientY){
    const r = this.canvas.getBoundingClientRect();
    return { x:(clientX-r.left-this.ox)/this.scale, y:(clientY-r.top-this.oy)/this.scale };
  },
  seedRand(mapId){
    let h = 2166136261;
    for(const c of mapId){ h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return ()=>{ h = Math.imul(h ^ (h>>>15), 2246822519); h ^= h>>>13; return ((h>>>0)%10000)/10000; };
  },
  getScenery(map){
    if(this.scenery[map.id]) return this.scenery[map.id];
    const rnd = this.seedRand(map.id);
    const mountains=[], props=[];
    let x=-40;
    while(x<1660){ const w=160+rnd()*220, h=60+rnd()*110; mountains.push({x,w,h}); x+=w*0.55+rnd()*40; }
    for(let i=0;i<70;i++){
      props.push({x:rnd()*1600, y:40+rnd()*720, s:0.6+rnd()*0.9, kind:Math.floor(rnd()*4), lane:Math.floor(rnd()*map.lanes)});
    }
    const s = {mountains, props};
    this.scenery[map.id]=s;
    return s;
  },
  initWeather(kind){
    this.weatherParts=[];
    const n = kind==='none'?0:90;
    for(let i=0;i<n;i++) this.weatherParts.push({x:Math.random()*1600,y:Math.random()*800,s:0.5+Math.random(),p:Math.random()*6.28});
  },

  draw(battle){
    const ctx = this.ctx;
    if(!ctx || !battle) return;
    const now = performance.now()/1000;
    const dt = Math.min(0.05, this.lastTs? now-this.lastTs : 0.016);
    this.lastTs = now;
    const map = battle.map;
    if(this._weatherKind!==map.weather){ this._weatherKind=map.weather; this.initWeather(map.weather); }
    // letterbox bg
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0,0,this.canvas.width/this.dpr,this.canvas.height/this.dpr);
    ctx.translate(this.ox,this.oy); ctx.scale(this.scale,this.scale);
    this.drawSky(ctx,map,now);
    this.drawMountains(ctx,map,now);
    this.drawGround(ctx,battle,map);
    this.drawProps(ctx,map,battle,now);
    this.drawDeployZones(ctx,battle);
    this.drawPoints(ctx,battle,now);
    this.drawBases(ctx,battle,now);
    this.drawStructures(ctx,battle,now);
    // units sorted by y for slight depth
    const units=[...battle.units].sort((a,b)=>a.y-b.y);
    for(const u of units) this.drawUnit(ctx,battle,u,now);
    this.drawProjectiles(ctx,battle);
    this.drawParticles(ctx,battle);
    this.drawWeather(ctx,map,now,dt);
    this.drawFloaters(ctx,battle);
    // vignette
    const g=ctx.createRadialGradient(800,400,480,800,400,980);
    g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,0.35)');
    ctx.fillStyle=g; ctx.fillRect(0,0,1600,800);
    ctx.setTransform(1,0,0,1,0,0);
  },

  drawSky(ctx,map,now){
    const g=ctx.createLinearGradient(0,0,0,800);
    g.addColorStop(0,map.sky[0]); g.addColorStop(1,map.sky[1]);
    ctx.fillStyle=g; ctx.fillRect(0,0,1600,800);
    // pale moon / distant glow
    const mg=ctx.createRadialGradient(800,120,10,800,120,340);
    mg.addColorStop(0,'rgba(255,244,200,0.20)'); mg.addColorStop(1,'rgba(255,244,200,0)');
    ctx.fillStyle=mg; ctx.fillRect(0,0,1600,500);
    ctx.fillStyle='rgba(240,238,210,0.8)';
    ctx.beginPath(); ctx.arc(800,105,26,0,6.29); ctx.fill();
    ctx.fillStyle=map.sky[0];
    ctx.beginPath(); ctx.arc(812,98,22,0,6.29); ctx.fill();
  },
  drawMountains(ctx,map,now){
    const sc=this.getScenery(map);
    ctx.fillStyle='rgba(10,12,20,0.55)';
    ctx.beginPath(); ctx.moveTo(-20,300);
    for(const m of sc.mountains){
      ctx.lineTo(m.x+m.w/2, 300-m.h);
      ctx.lineTo(m.x+m.w, 300);
    }
    ctx.lineTo(1620,300); ctx.closePath(); ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.10)';
    for(const m of sc.mountains){
      ctx.beginPath();
      ctx.moveTo(m.x+m.w/2-14,300-m.h+18); ctx.lineTo(m.x+m.w/2,300-m.h); ctx.lineTo(m.x+m.w/2+14,300-m.h+18);
      ctx.closePath(); ctx.fill();
    }
  },
  drawGround(ctx,battle,map){
    ctx.fillStyle=map.ground; ctx.fillRect(-40,300,1680,500);
    ctx.fillStyle=map.ground2;
    // subtle horizontal striping
    for(let y=310;y<800;y+=46) ctx.fillRect(-40,y,1680,3);
    // lane paths
    for(const lane of battle.lanes){
      const y=lane.y;
      ctx.fillStyle='rgba(0,0,0,0.22)';
      ctx.beginPath();
      if(ctx.roundRect) ctx.roundRect(10,y-34,1580,68,30); else ctx.rect(10,y-34,1580,68);
      ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,0.06)'; ctx.lineWidth=2; ctx.setLineDash([14,18]);
      ctx.beginPath(); ctx.moveTo(20,y); ctx.lineTo(1580,y); ctx.stroke();
      ctx.setLineDash([]);
    }
    // terrain tint wash
    const tints={frost:'rgba(180,220,255,0.10)',ash:'rgba(224,110,60,0.08)',forest:'rgba(60,140,70,0.10)',mud:'rgba(90,70,40,0.16)',ruins:'rgba(155,109,216,0.06)',fort:'rgba(200,200,210,0.05)'};
    if(tints[map.terrain]){ ctx.fillStyle=tints[map.terrain]; ctx.fillRect(-40,300,1680,500); }
  },
  drawProps(ctx,map,battle,now){
    const sc=this.getScenery(map);
    for(const p of sc.props){
      // keep props off the immediate lane centres a little
      ctx.save(); ctx.translate(p.x,p.y); ctx.scale(p.s,p.s);
      const dark='rgba(8,10,14,0.5)';
      if(map.id==='forest' || (map.terrain==='forest'&&p.kind===0)){
        ctx.strokeStyle=dark; ctx.lineWidth=5;
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-26); ctx.stroke();
        ctx.fillStyle='rgba(20,50,30,0.85)';
        ctx.beginPath(); ctx.arc(0,-34,17,0,6.29); ctx.arc(-11,-24,12,0,6.29); ctx.arc(11,-24,12,0,6.29); ctx.fill();
      } else if(map.terrain==='ruins'&&p.kind===1){
        ctx.fillStyle='rgba(120,115,110,0.6)';
        ctx.fillRect(-4,-34,8,34); ctx.fillRect(-9,-40,18,8);
      } else if(p.kind===2){
        ctx.fillStyle='rgba(90,85,80,0.55)';
        ctx.beginPath(); ctx.ellipse(0,0,12,6,0,0,6.29); ctx.fill();
      } else if(p.kind===3 && map.terrain==='ash'){
        ctx.fillStyle='rgba(255,140,60,'+(0.5+0.3*Math.sin(now*6+p.x))+')';
        ctx.beginPath(); ctx.arc(0,-4,4,0,6.29); ctx.fill();
      }
      ctx.restore();
    }
  },
  drawDeployZones(ctx,battle){
    const pf=getFaction(battle.sides.player.factionId), ef=getFaction(battle.sides.enemy.factionId);
    ctx.fillStyle=pf.color+'14'; ctx.fillRect(0,300,270,500);
    ctx.fillStyle=ef.color+'14'; ctx.fillRect(1330,300,270,500);
    ctx.strokeStyle=pf.color+'55'; ctx.lineWidth=2; ctx.setLineDash([8,8]);
    ctx.beginPath(); ctx.moveTo(270,300); ctx.lineTo(270,800); ctx.stroke();
    ctx.strokeStyle=ef.color+'55';
    ctx.beginPath(); ctx.moveTo(1330,300); ctx.lineTo(1330,800); ctx.stroke();
    ctx.setLineDash([]);
  },
  drawFlag(ctx,x,y,color,t,scale=1){
    ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
    ctx.strokeStyle='#2a2a30'; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-46); ctx.stroke();
    const wave=Math.sin(t*5)*3;
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.moveTo(0,-46);
    ctx.quadraticCurveTo(14,-44+wave,27,-40+wave*1.4);
    ctx.quadraticCurveTo(14,-36+wave,0,-33);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  drawPoints(ctx,battle,t){
    for(const p of battle.points){
      const pf=getFaction(battle.sides.player.factionId), ef=getFaction(battle.sides.enemy.factionId);
      const col = p.owner===1?pf.color : p.owner===2?ef.color : '#8b93a7';
      // stone circle
      ctx.strokeStyle='rgba(230,220,190,0.5)'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.ellipse(p.x,p.y+16,64,20,0,0,6.29); ctx.stroke();
      ctx.fillStyle='rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(p.x,p.y+16,64,20,0,0,6.29); ctx.fill();
      // capture progress ring
      if(p.prog>0.01 && p.prog<0.999){
        ctx.strokeStyle=col; ctx.lineWidth=4;
        ctx.beginPath(); ctx.arc(p.x,p.y-14,20,-Math.PI/2,-Math.PI/2+p.prog*6.283); ctx.stroke();
      }
      // pulsing beacon when owned
      if(p.owner!==0){
        ctx.fillStyle=col+'33';
        ctx.beginPath(); ctx.arc(p.x,p.y-14,26+Math.sin(t*3+p.id)*3,0,6.29); ctx.fill();
      }
      ctx.fillStyle=col;
      ctx.beginPath(); ctx.arc(p.x,p.y+8,7,0,6.29); ctx.fill();
      this.drawFlag(ctx,p.x,p.y+10,col,t,1);
      ctx.font='13px serif'; ctx.textAlign='center';
      ctx.fillStyle='rgba(255,255,255,0.75)';
      ctx.fillText('⚑',p.x,p.y-34);
    }
  },
  drawBases(ctx,battle,t){
    this.drawCitadel(ctx, battle, 'player', t);
    this.drawCitadel(ctx, battle, 'enemy', t);
  },
  drawCitadel(ctx,battle,side,t){
    const s=battle.sides[side];
    const fac=getFaction(s.factionId);
    const isP = side==='player';
    const x = isP? 18 : 1600-150;
    const baseY = 800;
    const dmg = 1 - s.baseHp/s.baseMax;
    ctx.save(); ctx.translate(x,0);
    ctx.fillStyle='rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(66,742,80,22,0,0,6.29); ctx.fill();
    // keep (main tower) + walls
    ctx.fillStyle='#3d4356';
    ctx.fillRect(38,470,56,272);            // keep
    ctx.fillRect(isP?88:0,560,44,182);      // side tower
    ctx.fillRect(isP?0:88,620,44,122);
    ctx.fillStyle='#2c3140';
    for(let i=0;i<4;i++) ctx.fillRect(38+i*14,458,8,14); // crenellations
    // roof accents in faction color
    ctx.fillStyle=fac.color;
    ctx.fillRect(38,470,56,6);
    // gate
    ctx.fillStyle='#14161d';
    ctx.beginPath();
    if(ctx.roundRect){ ctx.roundRect(54,676,24,66,10); } else ctx.rect(54,676,24,66);
    ctx.fill();
    // windows
    ctx.fillStyle='rgba(240,208,96,'+(0.75+0.25*Math.sin(t*2+x))+')';
    ctx.fillRect(56,520,6,10); ctx.fillRect(70,520,6,10); ctx.fillRect(62,580,6,10);
    // damage cracks + smoke
    if(dmg>0.25){
      ctx.strokeStyle='rgba(0,0,0,0.7)'; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(60,600); ctx.lineTo(70,640); ctx.lineTo(58,680); ctx.stroke();
    }
    if(dmg>0.5){
      for(let i=0;i<3;i++){
        const ph=((t*0.3+i*0.37)%1);
        ctx.fillStyle='rgba(60,60,66,'+(0.4*(1-ph))+')';
        ctx.beginPath(); ctx.arc(60+Math.sin(t+i*2)*8, 460-ph*130, 10+ph*26,0,6.29); ctx.fill();
      }
    }
    // banner
    this.drawFlag(ctx,66,470,fac.color,t,1.5);
    ctx.restore();
    // hp bar above keep
    const pct=Math.max(0,s.baseHp/s.baseMax);
    ctx.fillStyle='rgba(0,0,0,0.55)'; ctx.fillRect(x+24,404,84,10);
    ctx.fillStyle= pct>0.5?'#7fb069':pct>0.25?'#f0d060':'#c0392b';
    ctx.fillRect(x+24,404,84*pct,10);
    ctx.strokeStyle='rgba(255,255,255,0.35)'; ctx.lineWidth=1; ctx.strokeRect(x+24,404,84,10);
  },
  drawStructures(ctx,battle,t){
    for(const st of battle.structures){
      if(st.hp<=0) continue;
      const fac=getFaction(battle.sides[st.side].factionId);
      ctx.save(); ctx.translate(st.x,st.y);
      ctx.fillStyle='rgba(0,0,0,0.35)';
      ctx.beginPath(); ctx.ellipse(0,26,34,10,0,0,6.29); ctx.fill();
      ctx.fillStyle='#454b5e'; ctx.fillRect(-16,-44,32,70);
      ctx.fillStyle='#31364a'; ctx.fillRect(-21,-54,42,12);
      ctx.fillStyle=fac.color; ctx.fillRect(-16,-44,32,4);
      ctx.fillStyle='rgba(240,208,96,0.9)'; ctx.fillRect(-3,-30,6,10);
      ctx.restore();
      this.drawFlag(ctx,st.x-14,st.y-44,fac.color,t+st.x*0.01,0.8);
      const pct=st.hp/st.max;
      ctx.fillStyle='rgba(0,0,0,0.55)'; ctx.fillRect(st.x-20,st.y-78,40,6);
      ctx.fillStyle='#c0392b'; ctx.fillRect(st.x-20,st.y-78,40*pct,6);
    }
  },
  drawUnit(ctx,battle,u,t){
    const fac=getFaction(u.def.faction);
    const isP=u.side==='player';
    const dir=isP?1:-1;
    const stunned=u.stun>0;
    const moving=!stunned && u.state!=='hold';
    const bob = stunned?0:Math.abs(Math.sin(u.walkPhase))*2.2;
    const x=u.x, y=u.y;
    ctx.save(); ctx.translate(x,y);
    // shadow
    ctx.fillStyle='rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0,14,u.def.size*1.05, u.def.size*0.42,0,0,6.29); ctx.fill();
    // side ring
    ctx.strokeStyle=isP?'rgba(240,208,96,0.85)':'rgba(231,76,60,0.85)';
    ctx.lineWidth=2;
    ctx.beginPath(); ctx.ellipse(0,14,u.def.size*1.05,u.def.size*0.42,0,0,6.29); ctx.stroke();
    ctx.scale(dir<0?-1:1,1);
    const s=u.def.size;
    const flash=u.flash>0;
    const bodyCol=flash?'#ffffff':fac.color;
    const legSwing=stunned?0:Math.sin(u.walkPhase)*s*0.34;
    const role=u.def.role;
    if(role==='Cavalry'){
      // horse
      ctx.strokeStyle='#4a3520'; ctx.lineWidth=3.4; ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(-s*0.5,4); ctx.lineTo(-s*0.7+legSwing,14);
      ctx.moveTo(s*0.5,4); ctx.lineTo(s*0.7-legSwing,14);
      ctx.stroke();
      ctx.fillStyle=flash?'#fff':'#6b4a2b';
      ctx.beginPath(); ctx.ellipse(0,-1,s*0.95,s*0.52,0,0,6.29); ctx.fill();
      ctx.beginPath(); ctx.ellipse(s*0.85,-s*0.55,s*0.34,s*0.3,-0.5,0,6.29); ctx.fill(); // head
      // tail
      ctx.strokeStyle='#3a2812'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.moveTo(-s*0.9,-2); ctx.quadraticCurveTo(-s*1.3,2+Math.sin(t*7+u.uid)*3,-s*1.2,12); ctx.stroke();
      // rider
      ctx.fillStyle=bodyCol;
      ctx.beginPath(); ctx.ellipse(-s*0.05,-s*0.95,s*0.42,s*0.55,0,0,6.29); ctx.fill();
      ctx.fillStyle='#e8c39a';
      ctx.beginPath(); ctx.arc(s*0.12,-s*1.62,s*0.34,0,6.29); ctx.fill();
      ctx.fillStyle=fac.accent;
      ctx.beginPath(); ctx.moveTo(s*0.12,-s*1.9); ctx.lineTo(s*0.55,-s*1.55); ctx.lineTo(s*0.12,-s*1.35); ctx.closePath(); ctx.fill(); // plume
      // lance
      ctx.strokeStyle='#cfd6e4'; ctx.lineWidth=2.6;
      ctx.beginPath(); ctx.moveTo(s*0.2,-s*1.1); ctx.lineTo(s*1.5,-s*1.5); ctx.stroke();
    } else if(role==='Siege'){
      // war machine frame
      ctx.fillStyle=flash?'#fff':'#5a4630';
      ctx.fillRect(-s,-s*0.7,s*2,s*1.1);
      ctx.fillStyle=bodyCol; ctx.fillRect(-s,-s*0.7,s*2,s*0.3);
      // arm
      const ang=-0.7+Math.sin(u.walkPhase*0.5)*0.15+(u.atkCd>0.75?-0.5:0);
      ctx.save(); ctx.translate(s*0.5,-s*0.5); ctx.rotate(ang);
      ctx.strokeStyle='#3d2c19'; ctx.lineWidth=4;
      ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(s*1.3,0); ctx.stroke();
      ctx.fillStyle='#222'; ctx.beginPath(); ctx.arc(s*1.35,0,5,0,6.29); ctx.fill();
      ctx.restore();
      // wheels
      ctx.fillStyle='#2e2113';
      for(const wx of [-s*0.6,s*0.6]){
        ctx.beginPath(); ctx.arc(wx,s*0.55,s*0.4,0,6.29); ctx.fill();
        ctx.strokeStyle='#8a6d1a'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.arc(wx,s*0.55,s*0.4,0,6.29); ctx.stroke();
      }
    } else {
      // legs
      ctx.strokeStyle='#2c2418'; ctx.lineWidth=3.4; ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(0,2); ctx.lineTo(legSwing*0.5-bob*0.2,14);
      ctx.moveTo(0,2); ctx.lineTo(-legSwing*0.5-bob*0.2,14);
      ctx.stroke();
      // torso (cloak/body in faction color)
      ctx.fillStyle=bodyCol;
      ctx.beginPath(); ctx.ellipse(0,-s*0.55-bob*0.4,s*0.62,s*0.78,0,0,6.29); ctx.fill();
      // belt/armor band
      ctx.fillStyle='rgba(0,0,0,0.30)';
      ctx.fillRect(-s*0.55,-s*0.35-bob*0.4,s*1.1,s*0.22);
      // head
      ctx.fillStyle=flash?'#fff':'#e8c39a';
      ctx.beginPath(); ctx.arc(s*0.14,-s*1.32-bob*0.4,s*0.42,0,6.29); ctx.fill();
      // helmet / hood crest in faction accent
      ctx.fillStyle=fac.accent;
      ctx.beginPath(); ctx.arc(s*0.14,-s*1.42-bob*0.4,s*0.42,Math.PI,0); ctx.fill();
      // weapons by role
      ctx.strokeStyle='#dfe6f2'; ctx.lineWidth=2.6; ctx.lineCap='round';
      const swing = u.atkCd>0.6? -0.9 : 0.25; // raised right after attacking
      if(role==='Ranged'||role==='Support'){
        // bow / staff
        ctx.strokeStyle=role==='Support'?'#8a6d1a':'#7a5a34'; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(s*0.75,-s*0.8-bob*0.4,s*0.55,-1.1,1.1); ctx.stroke();
        if(role==='Support'){
          ctx.fillStyle=fac.accent;
          ctx.beginPath(); ctx.arc(s*0.95,-s*1.35-bob*0.4,4.5,0,6.29); ctx.fill();
        }
      } else {
        // sword
        ctx.save(); ctx.translate(s*0.5,-s*0.85-bob*0.4); ctx.rotate(swing+Math.sin(u.walkPhase)*0.12);
        ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(s*1.15,-2); ctx.stroke();
        ctx.restore();
      }
      if(role==='Defensive'||role==='Heavy'||role==='Elite'){
        // shield front
        ctx.fillStyle=flash?'#fff':fac.color2==='#2dd4bf'?'#3a3f52':'#4a5164';
        ctx.beginPath();
        if(ctx.roundRect){ ctx.roundRect(s*0.35,-s*1.35-bob*0.4,s*0.62,s*1.5,6); } else ctx.rect(s*0.35,-s*1.35-bob*0.4,s*0.62,s*1.5);
        ctx.fill();
        ctx.fillStyle=fac.accent; ctx.fillRect(s*0.52,-s*0.9-bob*0.4,s*0.3,s*0.28);
      }
      if(role==='Elite'){
        ctx.fillStyle='#f0d060';
        const ex=s*0.14, ey=-s*1.78-bob*0.4;
        ctx.beginPath();
        ctx.moveTo(ex-7,ey+4); ctx.lineTo(ex-7,ey-4); ctx.lineTo(ex-3,ey); ctx.lineTo(ex,ey-6); ctx.lineTo(ex+3,ey); ctx.lineTo(ex+7,ey-4); ctx.lineTo(ex+7,ey+4);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    // buff ring
    if(u.buffs && u.buffs.length){
      ctx.strokeStyle='rgba(240,208,96,'+(0.55+0.3*Math.sin(t*6+u.uid))+')';
      ctx.lineWidth=2;
      ctx.beginPath(); ctx.arc(x,y-s*0.7,s*1.35,0,6.29); ctx.stroke();
    }
    // slow tint
    if(u.slow>0){
      ctx.fillStyle='rgba(140,200,255,0.20)';
      ctx.beginPath(); ctx.arc(x,y-s*0.7,s*1.1,0,6.29); ctx.fill();
    }
    // stun stars
    if(stunned){
      ctx.font='11px serif'; ctx.textAlign='center'; ctx.fillStyle='#ffe27a';
      for(let i=0;i<3;i++){
        const a=t*4+i*2.09;
        ctx.fillText('✦', x+Math.cos(a)*12, y-s*1.9+Math.sin(a)*4);
      }
    }
    // hp bar
    if(u.hp<u.maxHp){
      const w=Math.max(26,u.def.size*2), pct=Math.max(0,u.hp/u.maxHp);
      const by=y-u.def.size*2.25;
      ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(x-w/2,by,w,5);
      ctx.fillStyle=isP?'#7fb069':'#e05545';
      ctx.fillRect(x-w/2,by,w*pct,5);
    }
  },
  drawProjectiles(ctx,battle){
    for(const p of battle.projectiles){
      ctx.strokeStyle=p.color; ctx.lineWidth=2.4; ctx.globalAlpha=0.85;
      ctx.beginPath(); ctx.moveTo(p.x-(p.tx-p.x)*0.03,p.y-(p.ty-p.y)*0.03); ctx.lineTo(p.x,p.y); ctx.stroke();
      ctx.globalAlpha=1;
      ctx.fillStyle='#fff';
      ctx.beginPath(); ctx.arc(p.x,p.y,2.6,0,6.29); ctx.fill();
    }
  },
  drawParticles(ctx,battle){
    for(const p of battle.particles){
      if(p.text){
        ctx.globalAlpha=Math.max(0,p.life/p.max);
        ctx.font='bold 13px serif'; ctx.textAlign='center';
        ctx.fillStyle=p.color;
        ctx.strokeStyle='rgba(0,0,0,0.6)'; ctx.lineWidth=3;
        ctx.strokeText(p.text,p.x,p.y); ctx.fillText(p.text,p.x,p.y);
        ctx.globalAlpha=1;
      } else {
        ctx.globalAlpha=Math.max(0,p.life/p.max)*0.8;
        ctx.fillStyle=p.color;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.size*0.4,0,6.29); ctx.fill();
        ctx.globalAlpha=1;
      }
    }
  },
  drawFloaters(ctx,battle){
    ctx.font='bold 12px sans-serif'; ctx.textAlign='center';
    for(const f of battle.floaters){
      ctx.globalAlpha=Math.max(0,Math.min(1,f.life*2));
      ctx.strokeStyle='rgba(0,0,0,0.7)'; ctx.lineWidth=3;
      ctx.strokeText(f.text,f.x,f.y);
      ctx.fillStyle=f.color; ctx.fillText(f.text,f.x,f.y);
      ctx.globalAlpha=1;
    }
  },
  drawWeather(ctx,map,t,dt){
    const kind=map.weather;
    if(kind==='none') return;
    for(const p of this.weatherParts){
      if(kind==='snow'){
        p.y+=dt*38*p.s; p.x+=Math.sin(t+p.p)*dt*22;
        if(p.y>800){p.y=-5;p.x=Math.random()*1600;}
        ctx.fillStyle='rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(p.x,p.y,p.s*1.8,0,6.29); ctx.fill();
      } else if(kind==='rain'){
        p.y+=dt*620*p.s; p.x-=dt*90;
        if(p.y>800){p.y=-10;p.x=Math.random()*1700;}
        ctx.strokeStyle='rgba(180,210,255,0.4)'; ctx.lineWidth=1.4;
        ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x-4,p.y+16*p.s); ctx.stroke();
      } else if(kind==='ash'){
        p.y+=dt*30*p.s; p.x+=Math.sin(t*2+p.p)*dt*30;
        if(p.y>800){p.y=-5;p.x=Math.random()*1600;}
        ctx.fillStyle='rgba(230,150,90,0.7)';
        ctx.beginPath(); ctx.arc(p.x,p.y,p.s*1.6,0,6.29); ctx.fill();
      } else if(kind==='leaves'){
        p.y+=dt*26*p.s; p.x+=Math.sin(t*3+p.p)*dt*36;
        if(p.y>800){p.y=-5;p.x=Math.random()*1600;}
        ctx.fillStyle='rgba(120,190,100,0.6)';
        ctx.beginPath(); ctx.ellipse(p.x,p.y,4*p.s,2*p.s,t*2+p.p,0,6.29); ctx.fill();
      } else if(kind==='fog'){
        p.x+=dt*8*p.s;
        if(p.x>1650)p.x=-50;
        ctx.fillStyle='rgba(210,215,230,0.05)';
        ctx.beginPath(); ctx.ellipse(p.x,p.y,140*p.s,22*p.s,0,0,6.29); ctx.fill();
      }
    }
  },
};
