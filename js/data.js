/* SOVEREIGN: Fall of Empires — game data: factions, units, commanders, maps, campaign */
'use strict';

const FACTIONS = {
  imperial: {
    id:'imperial', name:'Imperial Legion', motto:'“Order is the shield of the realm.”',
    color:'#c9a227', color2:'#3a5a8c', accent:'#f0d060',
    desc:'The disciplined military empire. Organized formations, reliable infantry and unmatched defensive strength. The Legion advances like a wall and breaks like a hammer.',
    philosophy:'Controlled advancement and defensive dominance. Rewards patience, formation discipline and holding ground.',
    strengths:['Shieldwall formations','Reliable infantry','Strong coordination'],
    weaknesses:['Slow to reposition','Vulnerable to flanking'],
    units:['legionary','shieldbearer','archer','cavalry','ballista','praetorian'],
    commanders:['valerius','cassia'],
  },
  wildborn: {
    id:'wildborn', name:'Wildborn Clans', motto:'“The forest provides. The forest takes.”',
    color:'#7fb069', color2:'#8a6d1a', accent:'#b5d99c',
    desc:'A fierce confederation of tribes bound by blood and the old wilds. High mobility, savage aggression and a talent for ambush and disruption.',
    philosophy:'Pressure, mobility and opportunistic attacks. Overwhelm one lane, then vanish to strike another.',
    strengths:['High mobility','Flanking & ambush','Fast reinforcements'],
    weaknesses:['Fragile in prolonged fights','Poor siege'],
    units:['raider','brute','slinger','wolfrider','shaman','warlordguard'],
    commanders:['karg','sylva'],
  },
  frost: {
    id:'frost', name:'Frost Covenant', motto:'“All things yield to winter.”',
    color:'#6ea8d8', color2:'#e8f2fb', accent:'#bfe3ff',
    desc:'An ancient civilization of cold magic and battlefield control. The Covenant slows, chills and strangles enemy advances until they break.',
    philosophy:'Control the battlefield and punish mistakes. Zone enemies, slow their push and let magic do the killing.',
    strengths:['Slowing & disruption','Area control','Magical support'],
    weaknesses:['Weak to sudden rush','Low raw damage'],
    units:['warden','frostguard','hexbow','froststeed','golem','archon'],
    commanders:['isolde','fenwick'],
  },
  ashen: {
    id:'ashen', name:'Ashen Dynasty', motto:'“From ash, empires rise.”',
    color:'#c0392b', color2:'#2b2b2b', accent:'#e07a5f',
    desc:'An empire forged in fire and conquest. Heavy units, devastating siege and powerful structures grind down even the strongest fortifications.',
    philosophy:'Establish pressure and break fortified positions. Slow, but unstoppable once the war engines roll.',
    strengths:['Heavy units','Siege power','Durable structures'],
    weaknesses:['Slow advance','Costly units'],
    units:['conscript','immortal','crossbow','cataphract','trebuchet','emperorsblade'],
    commanders:['drakkar','veska'],
  },
  veiled: {
    id:'veiled', name:'Veiled Court', motto:'“Every smile hides a knife.”',
    color:'#9b6dd8', color2:'#2dd4bf', accent:'#d6c2ff',
    desc:'A secretive court of spies, duelists and assassins. The Court manipulates, feints and repositions — then counterattacks when the enemy overcommits.',
    philosophy:'Manipulation, patience and calculated aggression. Bait the enemy, punish the mistake.',
    strengths:['Deception & stealth','Counterattacks','Repositioning'],
    weaknesses:['Low numbers','Fragile frontline'],
    units:['agent','duelist','shadowbow','phantomrider','artificer','assassin'],
    commanders:['noctis','lyra'],
  },
};

/* Unit stats: hp, dmg, range (px), speed (px/s), atkRate (attacks/s), cost, cd (deploy cooldown s), size */
const UNITS = {
  /* Imperial */
  legionary:{id:'legionary',faction:'imperial',name:'Legionary',icon:'🛡',role:'Infantry',cost:40,hp:120,dmg:10,range:26,speed:52,atkRate:1.0,cd:4,size:14,desc:'Disciplined line infantry. Steady, reliable, unbreakable in formation.'},
  shieldbearer:{id:'shieldbearer',faction:'imperial',name:'Shieldbearer',icon:'🏰',role:'Defensive',cost:55,hp:210,dmg:8,range:24,speed:38,atkRate:0.8,cd:6,size:16,desc:'Tower-shield infantry. Anchors a lane and refuses to yield ground.'},
  archer:{id:'archer',faction:'imperial',name:'Imperial Archer',icon:'🏹',role:'Ranged',cost:50,hp:70,dmg:12,range:150,speed:48,atkRate:0.7,cd:5,size:12,desc:'Volley archers. Punishes enemies at range; fragile up close.'},
  cavalry:{id:'cavalry',faction:'imperial',name:'Legion Cavalry',icon:'🐎',role:'Cavalry',cost:80,hp:130,dmg:18,range:30,speed:105,atkRate:0.9,cd:8,size:15,desc:'Shock cavalry. Fast flanking charges with heavy impact.'},
  ballista:{id:'ballista',faction:'imperial',name:'Ballista',icon:'🎯',role:'Siege',cost:110,hp:90,dmg:34,range:220,speed:26,atkRate:0.4,cd:12,size:18,desc:'Long-range siege engine. Devastating against structures and heavy units.'},
  praetorian:{id:'praetorian',faction:'imperial',name:'Praetorian',icon:'⚔',role:'Elite',cost:130,hp:200,dmg:22,range:28,speed:58,atkRate:1.1,cd:14,size:15,desc:'Elite guard infantry. The finest soldiers of the Empire.'},
  /* Wildborn */
  raider:{id:'raider',faction:'wildborn',name:'Raider',icon:'🪓',role:'Infantry',cost:35,hp:95,dmg:12,range:26,speed:72,atkRate:1.1,cd:3,size:13,desc:'Fast tribal raider. Hits hard and hits early.'},
  brute:{id:'brute',faction:'wildborn',name:'Brute',icon:'🦍',role:'Heavy',cost:70,hp:230,dmg:20,range:28,speed:42,atkRate:0.7,cd:7,size:18,desc:'A wall of muscle. Slow, but almost impossible to move.'},
  slinger:{id:'slinger',faction:'wildborn',name:'Slinger',icon:'🪨',role:'Ranged',cost:45,hp:65,dmg:11,range:160,speed:60,atkRate:0.9,cd:4,size:12,desc:'Stone slingers. Quick, cheap harassment at range.'},
  wolfrider:{id:'wolfrider',faction:'wildborn',name:'Wolf Rider',icon:'🐺',role:'Cavalry',cost:75,hp:120,dmg:16,range:30,speed:120,atkRate:1.0,cd:7,size:15,desc:'Mounted wolf cavalry. The fastest flankers in the war.'},
  shaman:{id:'shaman',faction:'wildborn',name:'Shaman',icon:'🔮',role:'Support',cost:85,hp:80,dmg:14,range:140,speed:50,atkRate:0.6,cd:9,size:13,desc:'Spirit caller. Heals nearby allies and curses enemies.'},
  warlordguard:{id:'warlordguard',faction:'wildborn',name:'Warlord’s Guard',icon:'🔥',role:'Elite',cost:125,hp:190,dmg:24,range:28,speed:66,atkRate:1.0,cd:13,size:15,desc:'The Warlord’s chosen champions. Fearless and furious.'},
  /* Frost */
  warden:{id:'warden',faction:'frost',name:'Warden',icon:'❄',role:'Infantry',cost:45,hp:130,dmg:10,range:26,speed:48,atkRate:1.0,cd:4,size:14,desc:'Cold-warded infantry. Chills enemies it strikes.'},
  frostguard:{id:'frostguard',faction:'frost',name:'Frostguard',icon:'🧊',role:'Defensive',cost:60,hp:220,dmg:9,range:24,speed:36,atkRate:0.8,cd:6,size:16,desc:'Frozen bulwark. Slows attackers and holds the line.'},
  hexbow:{id:'hexbow',faction:'frost',name:'Hexbow',icon:'✨',role:'Ranged',cost:55,hp:70,dmg:13,range:155,speed:46,atkRate:0.7,cd:5,size:12,desc:'Hexed arrows that slow and weaken their targets.'},
  froststeed:{id:'froststeed',faction:'frost',name:'Froststeed',icon:'🦌',role:'Cavalry',cost:80,hp:135,dmg:16,range:30,speed:100,atkRate:0.9,cd:8,size:15,desc:'Ice-mounted cavalry. Leaves a chilling trail.'},
  golem:{id:'golem',faction:'frost',name:'Glacier Golem',icon:'🗿',role:'Siege',cost:120,hp:320,dmg:30,range:34,speed:24,atkRate:0.5,cd:13,size:22,desc:'A walking glacier. Slow, immense, and nearly unkillable.'},
  archon:{id:'archon',faction:'frost',name:'Archon',icon:'👑',role:'Elite',cost:135,hp:180,dmg:20,range:60,speed:55,atkRate:1.0,cd:14,size:15,desc:'Ancient mage-knight. Freezes whole formations.'},
  /* Ashen */
  conscript:{id:'conscript',faction:'ashen',name:'Conscript',icon:'⚔',role:'Infantry',cost:30,hp:100,dmg:9,range:26,speed:50,atkRate:1.0,cd:3,size:13,desc:'Cheap massed infantry. Strength in numbers.'},
  immortal:{id:'immortal',faction:'ashen',name:'Immortal',icon:'🛡',role:'Heavy',cost:75,hp:240,dmg:16,range:28,speed:40,atkRate:0.8,cd:7,size:17,desc:'Armored heavy infantry. The Dynasty’s anvil.'},
  crossbow:{id:'crossbow',faction:'ashen',name:'Crossbowman',icon:'🏹',role:'Ranged',cost:55,hp:75,dmg:18,range:165,speed:44,atkRate:0.6,cd:5,size:12,desc:'Heavy crossbows. Slow shots, brutal damage.'},
  cataphract:{id:'cataphract',faction:'ashen',name:'Cataphract',icon:'🐴',role:'Cavalry',cost:95,hp:170,dmg:22,range:30,speed:92,atkRate:0.8,cd:9,size:16,desc:'Armored heavy cavalry. A rolling fortress.'},
  trebuchet:{id:'trebuchet',faction:'ashen',name:'Trebuchet',icon:'💥',role:'Siege',cost:130,hp:110,dmg:55,range:240,speed:20,atkRate:0.3,cd:14,size:20,desc:'The Dynasty’s answer to walls. Massive structure damage.'},
  emperorsblade:{id:'emperorsblade',faction:'ashen',name:'Emperor’s Blade',icon:'🗡',role:'Elite',cost:140,hp:210,dmg:28,range:28,speed:56,atkRate:1.1,cd:15,size:15,desc:'Elite blades of the Emperor. Executioners of armies.'},
  /* Veiled */
  agent:{id:'agent',faction:'veiled',name:'Agent',icon:'🎭',role:'Infantry',cost:40,hp:100,dmg:13,range:26,speed:64,atkRate:1.1,cd:4,size:13,desc:'Court agent. Quick, evasive, dangerous.'},
  duelist:{id:'duelist',faction:'veiled',name:'Duelist',icon:'🤺',role:'Heavy',cost:65,hp:160,dmg:20,range:28,speed:58,atkRate:1.2,cd:6,size:14,desc:'Master of the blade. Punishes overconfident enemies.'},
  shadowbow:{id:'shadowbow',faction:'veiled',name:'Shadowbow',icon:'🌑',role:'Ranged',cost:55,hp:70,dmg:15,range:170,speed:52,atkRate:0.8,cd:5,size:12,desc:'Silent archers. Strikes from the dark.'},
  phantomrider:{id:'phantomrider',faction:'veiled',name:'Phantom Rider',icon:'👻',role:'Cavalry',cost:85,hp:125,dmg:18,range:30,speed:115,atkRate:1.0,cd:8,size:15,desc:'Appears where least expected. Devastating flanks.'},
  artificer:{id:'artificer',faction:'veiled',name:'Artificer',icon:'⚙',role:'Support',cost:90,hp:85,dmg:16,range:150,speed:48,atkRate:0.7,cd:9,size:13,desc:'Court engineer. Buffs allies, disables enemies.'},
  assassin:{id:'assassin',faction:'veiled',name:'Master Assassin',icon:'🗡',role:'Elite',cost:135,hp:150,dmg:34,range:28,speed:78,atkRate:1.3,cd:14,size:14,desc:'The Court’s final argument. Kills commanders and elites.'},
};

const COMMANDERS = {
  valerius:{id:'valerius',faction:'imperial',name:'General Valerius',title:'The Iron Wall',icon:'🛡',
    desc:'A master of defensive doctrine. His legions do not retreat — they endure, then advance.',
    abilities:[
      {id:'shieldwall',name:'Shieldwall',icon:'🧱',cd:30,desc:'Allies gain +40% armor for 8s.',type:'buff',target:'allies',dur:8,armor:0.4},
      {id:'rally',name:'Rally the Line',icon:'📯',cd:35,desc:'Heal allies 25% and restore morale.',type:'heal',target:'allies',amount:0.25,morale:20},
    ]},
  cassia:{id:'cassia',faction:'imperial',name:'Strategos Cassia',title:'The Hammer',icon:'⚔',
    desc:'An offensive genius who coordinates devastating combined-arms pushes.',
    abilities:[
      {id:'charge',name:'Coordinated Charge',icon:'🐎',cd:30,desc:'Allies gain +35% speed and +25% damage for 7s.',type:'buff',target:'allies',dur:7,speed:0.35,dmg:0.25},
      {id:'volley',name:'Massed Volley',icon:'🏹',cd:28,desc:'Ranged allies deal double damage for 6s.',type:'buff',target:'ranged',dur:6,dmg:1.0},
    ]},
  karg:{id:'karg',faction:'wildborn',name:'Warlord Karg',title:'The Unbroken',icon:'🪓',
    desc:'A berserker chieftain who believes the best defense is a faster attack.',
    abilities:[
      {id:'bloodfrenzy',name:'Blood Frenzy',icon:'🔥',cd:28,desc:'Allies +40% attack speed for 8s.',type:'buff',target:'allies',dur:8,atkRate:0.4},
      {id:'warhowl',name:'War Howl',icon:'🐺',cd:32,desc:'Morale surge: allies +30% damage, enemies -15 morale.',type:'morale',target:'allies',dmg:0.3,enemyMorale:-15},
    ]},
  sylva:{id:'sylva',faction:'wildborn',name:'Huntress Sylva',title:'The Silent Step',icon:'🌲',
    desc:'A scout-queen who strikes from the treeline and vanishes before the counterblow.',
    abilities:[
      {id:'ambush',name:'Ambush',icon:'🌫',cd:30,desc:'Allies gain +50% speed and evasion for 6s.',type:'buff',target:'allies',dur:6,speed:0.5,evade:0.4},
      {id:'reinforce',name:'Call the Wilds',icon:'🐾',cd:40,desc:'Instantly deploy a free Raider and Wolf Rider.',type:'reinforce',units:['raider','wolfrider']},
    ]},
  isolde:{id:'isolde',faction:'frost',name:'High Matriarch Isolde',title:'Voice of Winter',icon:'❄',
    desc:'An ancient mage who turns the battlefield into a frozen tomb.',
    abilities:[
      {id:'frostnova',name:'Frost Nova',icon:'🧊',cd:32,desc:'Freeze enemies in place for 3s and slow them.',type:'freeze',target:'enemies',dur:3},
      {id:'glacialward',name:'Glacial Ward',icon:'🛡',cd:35,desc:'Allies gain a frost shield absorbing 40% damage for 10s.',type:'buff',target:'allies',dur:10,armor:0.4},
    ]},
  fenwick:{id:'fenwick',faction:'frost',name:'Archon Fenwick',title:'The Patient Blade',icon:'✨',
    desc:'A duelist-mage who punishes every enemy mistake with surgical precision.',
    abilities:[
      {id:'deepchill',name:'Deep Chill',icon:'🌨',cd:28,desc:'Enemies slowed 60% for 8s.',type:'slow',target:'enemies',dur:8,slow:0.6},
      {id:'shatter',name:'Shatter',icon:'💎',cd:36,desc:'Deal heavy damage to slowed enemies.',type:'shatter',target:'enemies',amount:60},
    ]},
  drakkar:{id:'drakkar',faction:'ashen',name:'Emperor Drakkar',title:'The Ashen Throne',icon:'👑',
    desc:'The conqueror-emperor. His war engines do not negotiate.',
    abilities:[
      {id:'siegebarrage',name:'Siege Barrage',icon:'☄',cd:38,desc:'Devastating barrage: heavy damage to all enemies.',type:'damage',target:'enemies',amount:70},
      {id:'ironwill',name:'Iron Will',icon:'🔨',cd:30,desc:'Allies +30% armor and +20% damage for 8s.',type:'buff',target:'allies',dur:8,armor:0.3,dmg:0.2},
    ]},
  veska:{id:'veska',faction:'ashen',name:'General Veska',title:'The Breaker',icon:'💥',
    desc:'A siege specialist who has never failed to take a fortress.',
    abilities:[
      {id:'ram',name:'Ram the Gates',icon:'🚪',cd:30,desc:'Siege units deal triple damage for 10s.',type:'buff',target:'siege',dur:10,dmg:2.0},
      {id:'demolition',name:'Demolition',icon:'🧨',cd:34,desc:'Destroy enemy structures’ armor and deal 80 damage to the enemy citadel.',type:'siege',target:'enemies',amount:80},
    ]},
  noctis:{id:'noctis',faction:'veiled',name:'The Noctis',title:'Whisper of the Court',icon:'🎭',
    desc:'A spymaster who wins battles before they begin.',
    abilities:[
      {id:'feint',name:'Feint',icon:'🌀',cd:28,desc:'Teleport allies forward and grant evasion.',type:'teleport',target:'allies',dist:220,evade:0.5,dur:5},
      {id:'misdirect',name:'Misdirection',icon:'🪞',cd:32,desc:'Enemies lose 20 morale and are stunned 2s.',type:'stun',target:'enemies',dur:2,morale:-20},
    ]},
  lyra:{id:'lyra',faction:'veiled',name:'Duchess Lyra',title:'The Counterstroke',icon:'🗡',
    desc:'A duelist who turns every enemy advance into a trap.',
    abilities:[
      {id:'riposte',name:'Riposte Stance',icon:'🤺',cd:30,desc:'Allies reflect 50% damage and +30% damage for 8s.',type:'buff',target:'allies',dur:8,dmg:0.3,reflect:0.5},
      {id:'assassinate',name:'Assassinate',icon:'🎯',cd:36,desc:'Strike the strongest enemy unit for 120 damage.',type:'assassinate',target:'enemies',amount:120},
    ]},
};

const DIFFICULTIES = {
  recruit:{id:'recruit',name:'Recruit',icon:'🌱',desc:'Predictable and gentle. Learns basic deployment. For new commanders.',
    think:2.2,goldBonus:0.85,aggression:0.3,abilityUse:0.2,errorRate:0.45,deployDelay:3.0},
  soldier:{id:'soldier',name:'Soldier',icon:'⚔',desc:'Balanced armies, responds to obvious threats. A fair fight.',
    think:1.5,goldBonus:1.0,aggression:0.5,abilityUse:0.45,errorRate:0.25,deployDelay:1.8},
  veteran:{id:'veteran',name:'Veteran',icon:'🛡',desc:'Reads lane pressure, reinforces threatened positions, uses counter-units.',
    think:1.0,goldBonus:1.08,aggression:0.65,abilityUse:0.65,errorRate:0.12,deployDelay:1.0},
  commander:{id:'commander',name:'Commander',icon:'♟',desc:'Coordinated strategies, efficient resources, exploits your weaknesses.',
    think:0.7,goldBonus:1.15,aggression:0.8,abilityUse:0.85,errorRate:0.05,deployDelay:0.6},
  warlord:{id:'warlord',name:'Warlord',icon:'👑',desc:'Advanced tactical reasoning. Multi-lane pressure, adapts to your habits.',
    think:0.45,goldBonus:1.22,aggression:0.95,abilityUse:1.0,errorRate:0.0,deployDelay:0.3},
};

const PERSONALITIES = {
  conqueror:{id:'conqueror',name:'Aggressive Conqueror',icon:'🔥',desc:'Masses forces and pushes relentlessly. Weak to counterattacks.',
    laneBias:[1.4,1.4,1.4],aggression:1.4,defense:0.7,saveForElite:0.5,flank:0.6},
  fortress:{id:'fortress',name:'Defensive Fortress Keeper',icon:'🏰',desc:'Holds ground, builds defense, punishes overextension.',
    laneBias:[1,1,1],aggression:0.5,defense:1.6,saveForElite:0.8,flank:0.4},
  counter:{id:'counter',name:'Strategic Counterattacker',icon:'↩',desc:'Lets you overcommit, then strikes the weakened lane.',
    laneBias:[1,1,1],aggression:0.7,defense:1.1,saveForElite:0.7,flank:1.0},
  siege:{id:'siege',name:'Siege Specialist',icon:'💥',desc:'Prioritizes siege units and structure damage above all.',
    laneBias:[1.2,1.2,1.2],aggression:0.9,defense:0.8,saveForElite:0.9,flank:0.5,siegeBias:2.2},
  resource:{id:'resource',name:'Resource Controller',icon:'💰',desc:'Prioritizes capture points and income over early aggression.',
    laneBias:[1.1,1.3,1.1],aggression:0.6,defense:1.0,saveForElite:1.3,flank:0.8,pointBias:1.8},
  flanking:{id:'flanking',name:'Flanking Commander',icon:'🌪',desc:'Cavalry-heavy, constantly switching lanes to create chaos.',
    laneBias:[1.5,0.7,1.5],aggression:1.0,defense:0.7,saveForElite:0.6,flank:1.8,cavBias:1.8},
  balanced:{id:'balanced',name:'Balanced General',icon:'⚖',desc:'No weakness, no specialty. A true test of command.',
    laneBias:[1,1,1],aggression:1.0,defense:1.0,saveForElite:1.0,flank:1.0},
};

const MAPS = {
  plains:{id:'plains',name:'The Imperial Plains',icon:'🌾',lanes:3,points:3,
    sky:['#2a3550','#12151d'],ground:'#3d4a2f',ground2:'#2f3a24',accent:'#c9a227',
    weather:'none',terrain:'open',terrainDesc:'Open ground. No terrain effects.',
    desc:'Rolling plains where the Legion first raised its banners. Balanced lanes, open flanks.'},
  frozen:{id:'frozen',name:'Frozen Citadel',icon:'❄',lanes:3,points:3,
    sky:['#3a5a7a','#0e1622'],ground:'#8fa8bf',ground2:'#6e8aa8',accent:'#bfe3ff',
    weather:'snow',terrain:'frost',terrainDesc:'Icy ground slows all units by 15%.',
    desc:'A citadel locked in eternal winter. The Covenant’s power is strongest here.'},
  ashen:{id:'ashen',name:'Ashen Wasteland',icon:'🌋',lanes:3,points:4,
    sky:['#4a2a2a','#140c0c'],ground:'#4a3a30',ground2:'#332820',accent:'#e07a5f',
    weather:'ash',terrain:'ash',terrainDesc:'Volcanic ash: units take 2 damage/s in the open.',
    desc:'A scorched wasteland of cinder and bone. Only the Dynasty calls it home.'},
  forest:{id:'forest',name:'Wildborn Forest',icon:'🌲',lanes:4,points:3,
    sky:['#1e3a2a','#0c140e'],ground:'#2f4a2f',ground2:'#243a24',accent:'#7fb069',
    weather:'leaves',terrain:'forest',terrainDesc:'Dense forest: cavalry slowed 25%, infantry hidden (+evasion).',
    desc:'Ancient trees that swallow armies whole. The Wildborn hunt here.'},
  kingdom:{id:'kingdom',name:'Forgotten Kingdom',icon:'🏚',lanes:3,points:3,
    sky:['#3a3550','#12101c'],ground:'#4a4a3a',ground2:'#38382c',accent:'#9b6dd8',
    weather:'fog',terrain:'ruins',terrainDesc:'Ruins: units near capture points gain +15% defense.',
    desc:'Ruins of the old order. The Veiled Court moves unseen among them.'},
  fortress:{id:'fortress',name:'Ancient Fortress',icon:'🏰',lanes:2,points:2,
    sky:['#3a3a4a','#101014'],ground:'#4a4a52',ground2:'#38383f',accent:'#c9a227',
    weather:'none',terrain:'fort',terrainDesc:'Fortified ground: defenders near their base gain +20% armor.',
    desc:'A fortress that has never fallen. Two brutal lanes, no mercy.'},
  frontier:{id:'frontier',name:'The Broken Frontier',icon:'⚡',lanes:4,points:4,
    sky:['#4a3a2a','#14100c'],ground:'#5a4a3a',ground2:'#453828',accent:'#f0d060',
    weather:'rain',terrain:'mud',terrainDesc:'Mud and rain: all units 10% slower, ranged units -10% damage.',
    desc:'The shattered borderlands where all five empires collide.'},
};

const CAMPAIGN = [
  {id:'m1',num:1,name:'The Broken Oath',icon:'📜',map:'plains',enemyFaction:'imperial',enemyCommander:'valerius',difficulty:'recruit',personality:'balanced',
   objective:'destroy',objectiveText:'Destroy the Imperial citadel.',
   briefing:'The old Emperor is dead and the legions have sworn themselves to the usurper. General Valerius holds the plains with iron discipline. Break his line, take his citadel, and prove the old order is truly dead.',
   reward:'The plains are yours. The legions scatter.'},
  {id:'m2',num:2,name:'Ashes of the Old Order',icon:'🔥',map:'ashen',enemyFaction:'ashen',enemyCommander:'drakkar',difficulty:'soldier',personality:'conqueror',
   objective:'destroy',objectiveText:'Destroy the Ashen citadel.',
   briefing:'Emperor Drakkar marches to claim the continent in fire. His war engines have already burned three cities. Meet him in the wasteland and turn his own ash against him.',
   reward:'The Dynasty’s advance is broken. The continent holds its breath.'},
  {id:'m3',num:3,name:'The Frozen Throne',icon:'❄',map:'frozen',enemyFaction:'frost',enemyCommander:'isolde',difficulty:'soldier',personality:'fortress',
   objective:'points',objectiveText:'Control 2 of 3 capture points at the end.',
   briefing:'High Matriarch Isolde has sealed the citadel in eternal winter. Her Covenant does not conquer — it endures. Starve her of ground: hold the capture points and let her magic wither.',
   reward:'The ice cracks. Winter’s grip loosens.'},
  {id:'m4',num:4,name:'The Treeline Ambush',icon:'🌲',map:'forest',enemyFaction:'wildborn',enemyCommander:'karg',difficulty:'veteran',personality:'flanking',
   objective:'destroy',objectiveText:'Destroy the Wildborn citadel.',
   briefing:'Warlord Karg has united the clans and now raids deep into your lands. His wolf riders strike from the treeline and vanish. Hold your ground, break his charge, and burn his war camp.',
   reward:'The clans scatter to their forests. The raids end.'},
  {id:'m5',num:5,name:'The Veiled Gambit',icon:'🎭',map:'kingdom',enemyFaction:'veiled',enemyCommander:'noctis',difficulty:'veteran',personality:'counter',
   objective:'destroy',objectiveText:'Destroy the Veiled citadel.',
   briefing:'The Noctis has infiltrated your court, your army, your very plans. Every move you make, he has already countered. Strike the ruins where his agents nest — before he strikes you.',
   reward:'The Court’s web burns. Their secrets spill into the light.'},
  {id:'m6',num:6,name:'The Fortress That Never Fell',icon:'🏰',map:'fortress',enemyFaction:'ashen',enemyCommander:'veska',difficulty:'commander',personality:'siege',
   objective:'siege',objectiveText:'Destroy the fortress citadel (siege).',
   briefing:'General Veska holds the Ancient Fortress with the finest siege corps in the world. She has never failed to take a fortress — but she has never defended one against you. Break her walls.',
   reward:'The fortress falls. Its walls become your walls.'},
  {id:'m7',num:7,name:'The Broken Frontier',icon:'⚡',map:'frontier',enemyFaction:'frost',enemyCommander:'fenwick',difficulty:'commander',personality:'resource',
   objective:'points',objectiveText:'Control 3 of 4 capture points at the end.',
   briefing:'Archon Fenwick has seized the frontier’s crossroads and strangles all trade. The continent starves while he hoards its heartland. Take the crossroads back — every one of them.',
   reward:'The frontier is yours. The continent breathes again.'},
  {id:'m8',num:8,name:'Fall of the Crowns',icon:'👑',map:'frontier',enemyFaction:'veiled',enemyCommander:'lyra',difficulty:'warlord',personality:'balanced',
   objective:'destroy',objectiveText:'Destroy the final citadel. End the war.',
   briefing:'Duchess Lyra — the last crown of the old order — has gathered every surviving army for one final battle on the Broken Frontier. Win, and the continent is yours. Lose, and the empires rise again. There is no tomorrow. There is only this battle.',
   reward:'The crowns have fallen. The continent is yours. SOVEREIGN.'},
];

const CHALLENGES = [
  {id:'c1',name:'The Last Stand',icon:'🛡',map:'fortress',enemyFaction:'ashen',enemyCommander:'drakkar',difficulty:'veteran',personality:'conqueror',
   objective:'survive',objectiveText:'Survive 5 minutes. Your citadel must stand.',
   desc:'Defend the fortress against endless Ashen waves. Survive 5:00.',timeLimit:300},
  {id:'c2',name:'The Frozen Tide',icon:'❄',map:'frozen',enemyFaction:'frost',enemyCommander:'isolde',difficulty:'commander',personality:'fortress',
   objective:'points',objectiveText:'Hold 2 of 3 points against the Covenant.',
   desc:'Hold the Frozen Citadel against Isolde’s endless winter.'},
  {id:'c3',name:'The Wolf Hunt',icon:'🐺',map:'forest',enemyFaction:'wildborn',enemyCommander:'sylva',difficulty:'commander',personality:'flanking',
   objective:'destroy',objectiveText:'Destroy the Wildborn citadel before 6:00.',
   desc:'A speedrun: destroy Sylva’s citadel in under 6 minutes.'},
  {id:'c4',name:'The Final Gambit',icon:'👑',map:'frontier',enemyFaction:'veiled',enemyCommander:'lyra',difficulty:'warlord',personality:'counter',
   objective:'destroy',objectiveText:'Destroy the citadel. No second chances.',
   desc:'The hardest battle in the war. Lyra, at full Warlord strength.'},
];

const ACHIEVEMENTS = [
  {id:'first_blood',name:'First Blood',icon:'🩸',desc:'Win your first battle.'},
  {id:'conqueror',name:'Conqueror',icon:'👑',desc:'Win 10 battles.'},
  {id:'undefeated',name:'Undefeated',icon:'🛡',desc:'Win 5 battles in a row.'},
  {id:'campaign_done',name:'Sovereign',icon:'♛',desc:'Complete the campaign.'},
  {id:'siege_master',name:'Siege Master',icon:'💥',desc:'Win a siege battle.'},
  {id:'survivor',name:'Survivor',icon:'🔥',desc:'Survive 3 minutes in Survival.'},
  {id:'flawless',name:'Flawless',icon:'✨',desc:'Win without losing your citadel’s first 50% HP.'},
  {id:'tournament_champ',name:'Tournament Champion',icon:'🏆',desc:'Win a tournament.'},
];

const STANCES = {
  advance:{id:'advance',name:'Advance',icon:'⚔',desc:'Units press forward (+15% speed, +10% damage).'},
  hold:{id:'hold',name:'Hold',icon:'🛡',desc:'Units hold ground. Balanced.'},
  defend:{id:'defend',name:'Defend',icon:'🏰',desc:'+25% armor in your own half.'},
  retreat:{id:'retreat',name:'Retreat',icon:'↩',desc:'Units fall back and heal (+2 HP/s).'},
};
const FORMATIONS = {
  line:{id:'line',name:'Line',icon:'≡',desc:'Balanced formation.'},
  wedge:{id:'wedge',name:'Wedge',icon:'▲',desc:'+20% speed, -10% armor.'},
  shieldwall:{id:'shieldwall',name:'Shieldwall',icon:'▣',desc:'+20% armor, -15% speed.'},
};

function getFactionUnits(factionId){ return FACTIONS[factionId].units.map(id=>UNITS[id]); }
function getCommander(id){ return COMMANDERS[id]; }
function getFaction(id){ return FACTIONS[id]; }
function getMap(id){ return MAPS[id]; }
