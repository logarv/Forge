/* FORGE — local-first personal discipline system. No ad/XP/coin/money-loss systems. */
(() => {
  'use strict';
  const APP_KEY = 'kai_ignis_state_v3';
  const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const DAY_LETTERS = ['S','M','T','W','T','F','S'];
  const CATEGORY = {
    morning:{label:'Morning',icon:'☀️',pose:'wake'}, prayer:{label:'Prayer',icon:'🕊️',pose:'wake'},
    fitness:{label:'Fitness',icon:'🏃',pose:'action'}, study:{label:'Study',icon:'📖',pose:'study'},
    work:{label:'Work',icon:'🧭',pose:'action'}, food:{label:'Meal',icon:'🍲',pose:'wake'},
    health:{label:'Health',icon:'🌿',pose:'action'}, custom:{label:'Custom',icon:'✦',pose:'action'}
  };
  const MASCOT = {
    wake:{file:'launcher-wake.png',title:'A fresh start',color:'gold',lines:['Ready when you are. Start with the next goal.','A new day. Keep the promise you made.','Let’s protect today’s streaks.']},
    action:{file:'launcher-action.png',title:'Move with purpose',color:'teal',lines:['You started. Stay with this block until it’s done.','One block. Full attention. No shortcuts.','Keep the goal in front of you. Finish this block.']},
    study:{file:'launcher-study.png',title:'Deep-focus mode',color:'blue',lines:['Phone down. One task. Give it your full focus.','Stay here. Finish this study block.','Focus now. Progress follows.']},
    urgent:{file:'launcher-urgent.png',title:'Time is narrowing',color:'red',lines:['Ten minutes left. Finish what you started.','The window is closing. Take the next action now.','No panic. Just finish the next step.']},
    celebrate:{file:'launcher-celebrate.png',title:'Promise kept',color:'green',lines:['Goal complete. Your streak is safe for today.','You showed up. That counts. Keep going.','Another streak day secured.']},
    recover:{file:'launcher-recover.png',title:'Reset. Do not disappear.',color:'gold',lines:['You missed a window. Don’t let it take the rest of the day.','Reset the plan. The next goal is still yours.','One streak reset. The next goal is still in reach.']}
  };
  const LANDMARK_STAGES = [
    {name:'First Home',short:'Home',icon:'🏡',desc:'Your first safe place takes shape from daily promises.'},
    {name:'The Hamlet',short:'Hamlet',icon:'🏘️',desc:'A path connects your first homes. Your world has neighbours now.'},
    {name:'The Village',short:'Village',icon:'🌳',desc:'A square, gardens and shared paths appear around the village.'},
    {name:'The Town',short:'Town',icon:'🏫',desc:'A library, workshop and market give the settlement a heartbeat.'},
    {name:'The City',short:'City',icon:'🌆',desc:'Districts, bridges and a skyline emerge from consistent work.'},
    {name:'The Country',short:'Country',icon:'🗺️',desc:'The map expands into regions, coasts, forests and roads.'},
    {name:'The Continent',short:'Continent',icon:'🌍',desc:'Separate regions connect into one living continent.'},
    {name:'The Great Atlas',short:'Atlas',icon:'✨',desc:'New islands and landmarks extend your personal atlas.'}
  ];
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const safe = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const id = () => (window.crypto?.randomUUID ? window.crypto.randomUUID() : `k${Date.now().toString(36)}${Math.random().toString(36).slice(2,8)}`);
  const localDate = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const dateObj = iso => {const [y,m,d]=String(iso||localDate()).split('-').map(Number);return new Date(y,m-1,d,12,0,0,0)};
  const addDays = (iso,n) => {const d=dateObj(iso);d.setDate(d.getDate()+n);return localDate(d)};
  const daysBetween = (a,b) => Math.round((dateObj(b)-dateObj(a))/86400000);
  const timeMinutes = t => {const [h,m]=String(t||'00:00').split(':').map(Number);return h*60+m};
  const formatTime = t => {const [h,m]=String(t||'00:00').split(':').map(Number);const d=new Date();d.setHours(h,m,0,0);return d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})};
  const minutesNow = (d=new Date()) => d.getHours()*60+d.getMinutes();
  const dateLabel = d => d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
  const shortDate = iso => dateObj(iso).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
  const fmtCountdown = ms => {if(ms<=0)return '00:00';const total=Math.floor(ms/1000),h=Math.floor(total/3600),m=Math.floor((total%3600)/60),s=total%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`};
  const startOfDay = iso => dateObj(iso).getTime();
  function defaultState(){return {version:3,createdAt:new Date().toISOString(),settings:{theme:'dark',notifications:true,sound:true,vibration:true,dynamicIcon:true,webAlerts:false},sessions:[],history:{},sessionHistory:{},world:{pieces:[],landmarks:[]},activePage:'today'};}
  function parseState(raw){try{const s=typeof raw==='string'?JSON.parse(raw):raw;if(!s||typeof s!=='object')return null;return {...defaultState(),...s,settings:{...defaultState().settings,...(s.settings||{})},world:{pieces:[],landmarks:[],...(s.world||{})},history:s.history||{},sessionHistory:s.sessionHistory||{},sessions:Array.isArray(s.sessions)?s.sessions:[]};}catch{return null;}}
  const Native = window.ForgeNative || null;
  let state = null;
  let now = new Date();
  let activePage = 'today';
  let calMonth = new Date(now.getFullYear(),now.getMonth(),1);
  let selectedCalendarSession = 'all';
  let modalState = null;
  let zoom = 1;
  let lastPwaAlertMinute = '';
  let lastReconcileMinute = '';
  let tickTimer = null;

  function loadState(){
    let local = null; try{local=parseState(localStorage.getItem(APP_KEY));}catch{}
    let native = null;
    if(Native && typeof Native.getSnapshot==='function') {try{native=parseState(Native.getSnapshot());}catch{}}
    // Native preferences are authoritative on Android because the widget and alarms read the same snapshot.
    state = native && native.version===3 ? native : (local || defaultState());
    if(!state.world)state.world={pieces:[],landmarks:[]};
    reconcileMissedDays();
    persist(true);
    activePage = ['today','sessions','world','calendar','settings'].includes(state.activePage)?state.activePage:'today';
  }
  function persist(syncNative=true){
    const json=JSON.stringify(state);
    try{localStorage.setItem(APP_KEY,json);}catch(e){toast('Browser storage is full. Export a backup before continuing.',true);}
    if(syncNative && Native && typeof Native.syncState==='function'){
      try{Native.syncState(json);}catch(e){console.warn('Native sync failed',e);}
    }
  }
  function allGoals(){return state.sessions.flatMap(s=>(s.goals||[]).filter(g=>g.active!==false).map(g=>({...g,sessionId:s.id,sessionName:s.name,session:s})));}
  function sessionById(sid){return state.sessions.find(s=>s.id===sid);}
  function goalById(gid){for(const s of state.sessions){const g=(s.goals||[]).find(x=>x.id===gid);if(g)return {goal:g,session:s};}return null;}
  function isScheduled(goal,iso,session=null){const d=dateObj(iso);const dow=d.getDay();const days=Array.isArray(goal.days)&&goal.days.length?goal.days:[0,1,2,3,4,5,6];const owner=session||goal.session||null;const firstAllowed=[owner?.startDate||goal.startDate||'0000-00-00',goal.createdDate||'0000-00-00'].sort().at(-1);return days.includes(dow)&&iso>=firstAllowed;}
  function getEntry(iso,gid){return state.history?.[iso]?.[gid]||null;}
  function setEntry(iso,gid,value){if(!state.history[iso])state.history[iso]={};state.history[iso][gid]=value;}
  function getSessionEntry(iso,sid){return state.sessionHistory?.[iso]?.[sid]||null;}
  function setSessionEntry(iso,sid,status,at=new Date().toISOString()){if(!state.sessionHistory[iso])state.sessionHistory[iso]={};const existing=state.sessionHistory[iso][sid];if(existing?.status==='done'||existing?.status==='missed')return;state.sessionHistory[iso][sid]={status,at};}
  function getGoalStatus(goal,iso=localDate(),current=now){const entry=getEntry(iso,goal.id);if(entry?.status==='done')return 'done';if(entry?.status==='missed')return 'missed';if(!isScheduled(goal,iso))return 'off';if(iso<localDate(current))return 'missed';if(iso>localDate(current))return 'upcoming';const minute=minutesNow(current);if(minute>=timeMinutes(goal.endTime))return 'missed';if(minute>=timeMinutes(goal.startTime))return 'active';return 'upcoming';}
  function reconcileMissedDays(){
    let changed=false;
    const today=localDate();
    for(const session of state.sessions.filter(s=>s.active!==false)){
      for(const goal of (session.goals||[]).filter(g=>g.active!==false)){
        const from=goal.createdDate||session.startDate||today;
        const span=Math.max(0,Math.min(3650,daysBetween(from,today)));
        for(let i=0;i<=span;i++){
          const day=addDays(from,i);if(!isScheduled(goal,day,session)||getEntry(day,goal.id))continue;
          const [h,m]=goal.endTime.split(':').map(Number);
          const end=dateObj(day);end.setHours(h,m,0,0);
          if(end.getTime()<Date.now()){setEntry(day,goal.id,{status:'missed',at:end.toISOString(),reason:'time-window-ended'});setSessionEntry(day,session.id,'missed',end.toISOString());if(day===today&&Date.now()-end.getTime()<15*60*1000)state.lastMissedAt=new Date().toISOString();changed=true;}
        }
      }
    }
    return changed;
  }
  function scheduledGoals(session,iso){if(session.archivedAt&&iso>session.archivedAt)return [];if(session.completedAt&&iso>session.completedAt)return [];return (session.goals||[]).filter(g=>g.active!==false&&isScheduled(g,iso,session));}
  function sessionDayStatus(session,iso){
    const stored=getSessionEntry(iso,session.id)?.status;if(stored==='done'||stored==='missed'||stored==='off')return stored;
    const gs=scheduledGoals(session,iso);if(!gs.length)return 'off';
    const statuses=gs.map(g=>getEntry(iso,g.id)?.status||((iso<localDate())?'missed':'pending'));
    if(statuses.includes('missed'))return 'missed';
    if(statuses.every(x=>x==='done'))return 'done';
    if(iso<localDate())return 'missed';
    if(iso===localDate()&&gs.some(g=>timeMinutes(g.endTime)<=minutesNow()))return 'missed';
    return 'pending';
  }
  function goalStreak(goal){
    const firstAllowed=[goal.session?.startDate||goal.startDate||'0000-00-00',goal.createdDate||'0000-00-00'].sort().at(-1);
    let streak=0, day=localDate();
    // A pending current day does not prematurely break the previous run; completing it adds today.
    if(isScheduled(goal,day)){
      const status=getEntry(day,goal.id)?.status;
      if(status==='done'){streak++;day=addDays(day,-1);}
      else if(status==='missed')return 0;
      else day=addDays(day,-1);
    }
    for(let i=0;i<3650&&day>=firstAllowed;i++,day=addDays(day,-1)){
      if(!isScheduled(goal,day))continue;
      const status=getEntry(day,goal.id)?.status;
      if(status==='done')streak++;
      else break;
    }
    return streak;
  }
  function bestGoalStreak(goal){
    let best=0,run=0,from=[goal.session?.startDate||goal.startDate||'0000-00-00',goal.createdDate||'0000-00-00'].sort().at(-1),span=Math.min(3650,Math.max(0,daysBetween(from,localDate())));
    for(let i=0;i<=span;i++){const d=addDays(from,i);if(!isScheduled(goal,d))continue;if(getEntry(d,goal.id)?.status==='done'){run++;best=Math.max(best,run);}else run=0;}return best;
  }
  function sessionStreak(session){
    let streak=0,day=localDate();
    const todayStatus=sessionDayStatus(session,day);
    if(todayStatus==='done'){streak++;day=addDays(day,-1);}else if(todayStatus==='missed')return 0;else day=addDays(day,-1);
    const from=session.startDate||day;
    for(let i=0;i<3650&&day>=from;i++,day=addDays(day,-1)){
      const status=sessionDayStatus(session,day);if(status==='off')continue;if(status==='done')streak++;else break;
    }
    return streak;
  }
  function bestSessionStreak(session){let best=0,run=0,from=session.startDate||localDate(),span=Math.min(3650,Math.max(0,daysBetween(from,localDate())));for(let i=0;i<=span;i++){const status=sessionDayStatus(session,addDays(from,i));if(status==='off')continue;if(status==='done'){run++;best=Math.max(best,run);}else run=0;}return best;}
  function getTodayGoals(){return allGoals().filter(g=>(g.session.active!==false||g.session.completedAt===localDate())&&isScheduled(g,localDate()));}
  function getTodaySummary(){const gs=getTodayGoals();let done=0,missed=0,active=0,upcoming=0;for(const g of gs){const s=getGoalStatus(g);if(s==='done')done++;else if(s==='missed')missed++;else if(s==='active')active++;else upcoming++;}return {total:gs.length,done,missed,active,upcoming,pending:Math.max(0,gs.length-done-missed)};}
  function getTimelineBlocks(){
    const items=getTodayGoals().map(g=>({...g,start:timeMinutes(g.startTime),end:timeMinutes(g.endTime)})).sort((a,b)=>a.start-b.start||a.end-b.end);
    const blocks=[];
    for(const g of items){let b=blocks[blocks.length-1];if(!b||g.start>=b.end){blocks.push({start:g.start,end:g.end,goals:[g]});}else{b.end=Math.max(b.end,g.end);b.goals.push(g);}}
    return blocks;
  }
  function stageForCount(count){return LANDMARK_STAGES[Math.min(Math.max(0,count),LANDMARK_STAGES.length-1)];}
  function worldStage(){const count=state.world.landmarks.length;return count===0?{name:'First build site',short:'Build site',icon:'🏗️',desc:'Your first home is waiting for the first pieces you earn.'}:stageForCount(count-1);}
  function themeApply(){document.documentElement.classList.toggle('light-theme',state.settings.theme==='light');document.querySelector('meta[name="theme-color"]')?.setAttribute('content',state.settings.theme==='light'?'#edf3f3':'#0c1420');}
  function toast(message,error=false){const zone=$('.toast-zone')||createToastZone();const el=document.createElement('div');el.className='toast'+(error?' error':'');el.textContent=message;zone.append(el);setTimeout(()=>el.remove(),3300);}
  function createToastZone(){const z=document.createElement('div');z.className='toast-zone';document.body.append(z);return z;}
  function categoryFor(g){return CATEGORY[g.category]||CATEGORY.custom;}
  function currentFocus(){
    const gs=getTodayGoals();const minute=minutesNow();
    const active=gs.filter(g=>minute>=timeMinutes(g.startTime)&&minute<timeMinutes(g.endTime)&&getEntry(localDate(),g.id)?.status!=='done'&&getEntry(localDate(),g.id)?.status!=='missed');
    if(active.length){const urgent=active.some(g=>(timeMinutes(g.endTime)-minute)<=10);return {kind:urgent?'urgent':'active',goals:active,deadline:Math.min(...active.map(g=>timeMinutes(g.endTime)))};}
    const next=gs.filter(g=>timeMinutes(g.startTime)>minute&&getEntry(localDate(),g.id)?.status!=='done'&&getEntry(localDate(),g.id)?.status!=='missed').sort((a,b)=>timeMinutes(a.startTime)-timeMinutes(b.startTime));
    if(next.length)return {kind:'next',goals:next.filter(g=>timeMinutes(g.startTime)===timeMinutes(next[0].startTime)),deadline:timeMinutes(next[0].startTime)};
    const summary=getTodaySummary();
    if(summary.total&&summary.done===summary.total)return {kind:'celebrate',goals:[],deadline:null};
    return {kind:'rest',goals:[],deadline:null};
  }
  function mascotMood(focus){
    if(state.lastMissedAt){const missedAt=Date.parse(state.lastMissedAt);if(Number.isFinite(missedAt)&&Date.now()-missedAt>=0&&Date.now()-missedAt<15*60*1000)return 'recover';}
    if(focus.kind==='urgent')return 'urgent';
    if(focus.kind==='celebrate')return 'celebrate';
    if(focus.kind==='recover')return 'recover';
    if(focus.kind==='active')return categoryFor(focus.goals[0]).pose;
    if(focus.kind==='next')return categoryFor(focus.goals[0]).pose==='study'?'study':'wake';
    return 'wake';
  }
  function mascotComment(mood,focus){
    const lines=MASCOT[mood]?.lines||MASCOT.wake.lines;
    if(focus.kind==='urgent')return `${focus.goals.length>1?`${focus.goals.length} tasks are sharing this time block.`:''} ${lines[Math.floor((now.getMinutes()/10)%lines.length)]}`.trim();
    if(focus.kind==='active')return `${focus.goals.length>1?'One shared time block. Every task still keeps its own streak.':focus.goals[0].sessionName+' · '+focus.goals[0].title}. ${lines[Math.floor((now.getMinutes()/10)%lines.length)]}`;
    if(focus.kind==='next')return `Next up: ${focus.goals.map(g=>g.title).join(' + ')}. ${lines[Math.floor((now.getMinutes()/10)%lines.length)]}`;
    if(focus.kind==='recover')return lines[0];
    return lines[Math.floor((now.getMinutes()/10)%lines.length)];
  }
  function nativeStatus(){if(!Native)return {native:false,notifications:false,exactAlarms:false};try{return JSON.parse(Native.permissionsStatus());}catch{return {native:true,notifications:false,exactAlarms:false};}}
  function syncNative(){persist(true);updatePwaIcon();}
  function updatePwaIcon(){const focus=currentFocus();const mood=mascotMood(focus);if(Native&&state.settings.dynamicIcon!==false){try{Native.setIconState(mood);}catch{}}}
  function getCalendarMonthLabel(d){return d.toLocaleDateString(undefined,{month:'long',year:'numeric'});}
  function calendarStatus(session,iso){if(session==='all'){const active=state.sessions;if(!active.length)return 'none';const statuses=active.map(s=>sessionDayStatus(s,iso)).filter(x=>x!=='off');if(!statuses.length)return 'none';if(statuses.every(x=>x==='done'))return 'done';if(statuses.includes('missed'))return 'missed';return 'pending';}const s=sessionById(session);return s?sessionDayStatus(s,iso):'none';}
  function makeWorldSvg(){
    const count=state.world.landmarks.length,pieces=state.world.pieces.length,stage=worldStage(),hour=now.getHours();
    const night=hour<5||hour>=20,evening=hour>=17&&hour<20||hour>=5&&hour<7;
    const sky=night?['#101d3b','#243c57']:evening?['#e28e65','#f5c28b']:['#75c2d1','#c9e7d4'];
    const house=(x,y,s=1,body='#e9c99a',roof='#ad6654',delay=0)=>`<g transform="translate(${x} ${y}) scale(${s})" class="building-pop" style="animation-delay:${delay}s"><ellipse cx="0" cy="5" rx="45" ry="13" fill="#102b2b" opacity=".22"/><polygon points="-34,-34 0,-52 35,-34 0,-16" fill="#f5dfb7"/><polygon points="-34,-34 0,-16 0,33 -34,14" fill="${body}"/><polygon points="0,-16 35,-34 35,13 0,33" fill="#c99b72"/><polygon points="-40,-34 0,-64 40,-34 0,-13" fill="${roof}"/><polygon points="0,-13 40,-34 40,-23 0,-2" fill="#814c48"/><polygon points="-40,-34 0,-64 0,-53 -40,-23" fill="#d08a6b"/><rect x="-23" y="-6" width="10" height="15" rx="1" fill="#6c96a0"/><rect x="13" y="-4" width="10" height="15" rx="1" fill="#6c96a0"/><rect x="-4" y="8" width="10" height="25" rx="2" fill="#7d5745"/><path d="M-4 8 L2 4 L6 8" fill="#d9af82"/></g>`;
    const tree=(x,y,s=1,shade='#4f9b70')=>`<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="9" rx="17" ry="6" fill="#193c35" opacity=".2"/><path d="M-3 7 L-2 -22 L4 -22 L5 7" fill="#805b3f"/><circle cx="0" cy="-30" r="20" fill="${shade}"/><circle cx="-11" cy="-24" r="11" fill="#84c58b"/><circle cx="11" cy="-25" r="12" fill="#347f63"/><circle cx="0" cy="-39" r="11" fill="#9ad29b"/></g>`;
    const tower=(x,y,s=1,color='#7193b1')=>`<g transform="translate(${x} ${y}) scale(${s})" class="building-pop"><ellipse cx="0" cy="4" rx="31" ry="9" fill="#102b2b" opacity=".2"/><polygon points="-22,-100 0,-113 23,-100 0,-88" fill="#d8e4e5"/><polygon points="-22,-100 0,-88 0,0 -22,-12" fill="${color}"/><polygon points="0,-88 23,-100 23,-12 0,0" fill="#496b85"/><polygon points="-22,-100 0,-114 23,-100 0,-87" fill="#a9c5cf"/>${Array.from({length:5},(_,i)=>`<rect x="-17" y="${-83+i*15}" width="7" height="8" fill="#e8c985"/><rect x="5" y="${-78+i*15}" width="8" height="8" fill="#e8c985"/>`).join('')}</g>`;
    const landmarks=state.world.landmarks;
    const houses=count===0?Math.min(2,Math.floor(pieces/10)):Math.min(5,Math.max(1,landmarks.length+Math.floor(pieces/10)));
    const housePositions=[[260,360],[390,305],[490,365],[610,315],[700,365]];
    const homes=housePositions.slice(0,houses).map((p,i)=>house(p[0],p[1],.86+(i%2)*.1,['#edc99e','#e6d4a5','#dbc0a0','#e8c59a'][i%4],['#b76554','#687e70','#b77753'][i%3],i*.06)).join('');
    const trees=Array.from({length:Math.min(22,5+pieces)},(_,i)=>{const ps=[[205,345],[220,280],[320,270],[430,240],[535,275],[645,260],[745,330],[155,380],[555,395],[760,285],[350,390],[475,300],[690,405],[260,410],[590,230],[820,360],[390,210],[700,220],[190,315],[500,420],[820,300],[300,220]];const p=ps[i];return tree(p[0],p[1],.64+(i%3)*.12,['#4c9d76','#70b87c','#39896e'][i%3]);}).join('');
    const roads=`<path d="M80 425 C185 390 220 430 310 396 S450 355 535 390 S700 425 875 355" fill="none" stroke="#d6c49b" stroke-width="19" stroke-linecap="round" opacity=".95"/><path d="M80 425 C185 390 220 430 310 396 S450 355 535 390 S700 425 875 355" fill="none" stroke="#f6e5bc" stroke-width="3" stroke-dasharray="10 15" opacity=".8"/><path d="M395 315 C420 270 470 260 535 260" fill="none" stroke="#d6c49b" stroke-width="12" stroke-linecap="round"/>`;
    const skyline=count>=4?`${tower(690,288,.9,'#7795a9')}${tower(755,300,.7,'#8fa7bb')}${tower(630,330,.68,'#658ba0')}`:'';
    const river=count>=5?`<path d="M40 255 C160 220 180 280 300 252 S440 210 555 247 S720 245 910 180" stroke="#64bfd0" stroke-width="25" fill="none" opacity=".8"/><path d="M40 255 C160 220 180 280 300 252 S440 210 555 247 S720 245 910 180" stroke="#c4eef0" stroke-width="3" fill="none" stroke-dasharray="12 18" opacity=".65"/>` :'';
    const bridge=count>=5?`<g><path d="M430 230 Q500 175 570 235" stroke="#9c6b4e" stroke-width="12" fill="none"/><path d="M430 230 Q500 175 570 235" stroke="#eac79b" stroke-width="4" fill="none"/></g>`:'';
    const farIslands=count>=6?`<g opacity=".95"><path d="M80 150 L180 105 L300 142 L245 195 L128 200Z" fill="#5ca58a"/><path d="M690 150 L790 112 L905 145 L864 202 L730 192Z" fill="#639f80"/><path d="M80 150 L180 105 L300 142 L245 195 L128 200Z" stroke="#a3d4ad" stroke-width="3" fill="none"/></g>`:'';
    const tinyBuildings=count>=2?`${house(175,360,.55,'#e8d3a6','#8d7b62')}${house(805,340,.58,'#e6c89e','#8d685b')}`:'';
    const sun=night?`<circle cx="790" cy="88" r="34" fill="#f7edc6" opacity=".95"/><circle cx="802" cy="77" r="34" fill="${sky[0]}"/>`:`<circle cx="790" cy="88" r="34" fill="#ffe5a0"/><circle cx="790" cy="88" r="50" fill="#ffe5a0" opacity=".13"/>`;
    const cloud=`<g class="drift" fill="#fff" opacity=".65"><ellipse cx="180" cy="95" rx="38" ry="12"/><circle cx="162" cy="88" r="15"/><circle cx="185" cy="80" r="21"/><ellipse cx="500" cy="125" rx="34" ry="10"/><circle cx="486" cy="118" r="14"/><circle cx="505" cy="110" r="17"/></g>`;
    const buildSite=count===0?`<g><ellipse cx="475" cy="363" rx="62" ry="18" fill="#244e47"/><polygon points="425,350 475,325 525,350 475,375" fill="#bcae8d"/><path d="M445 348 L475 332 L505 348" stroke="#986d51" stroke-width="7" fill="none"/><text x="475" y="405" text-anchor="middle" font-size="13" fill="#fff" opacity=".8">Your first build site</text></g>`:'';
    const firstHome=count>0?house(470,350,1.14,'#e5c89d','#aa5e4d'):'';
    const avatar = `<g transform="translate(850 410)"><circle r="34" fill="#08121d" opacity=".78" stroke="#ffbd61" stroke-width="2"/><path d="M-24 12 L-8 -12 L2 1 L14 -20 L27 12Z" fill="#9aa8b3" stroke="#e8c58b" stroke-width="2"/><path d="M-11 5 L2 -9 L14 5 L2 1Z" fill="#ffb548"/><path d="M-19 17 H20" stroke="#ffcf7d" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="-26" r="3" fill="#fff0b4"/></g>`;
    return `<svg class="world-scene" id="worldSvg" viewBox="0 0 960 540" role="img" aria-label="Your growing isometric world map" style="transform:scale(${zoom});transform-origin:center center"><defs><linearGradient id="skyGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient><linearGradient id="waterGrad" x1="0" x2=".8" y1="0" y2="1"><stop offset="0" stop-color="#4a9dad"/><stop offset="1" stop-color="#153c58"/></linearGradient><linearGradient id="landGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8aca91"/><stop offset="1" stop-color="#38795f"/></linearGradient><filter id="softShadow"><feGaussianBlur stdDeviation="14"/></filter></defs><rect width="960" height="540" fill="url(#skyGrad)"/>${sun}${cloud}<ellipse cx="485" cy="560" rx="520" ry="235" fill="#0a2336" opacity=".38"/><rect y="270" width="960" height="270" fill="url(#waterGrad)"/><g class="water-shimmer" stroke="#9bd9dc" fill="none" stroke-width="2" opacity=".35"><path d="M10 335 Q110 320 210 335 T410 335 T610 335 T810 335 T1010 335"/><path d="M-30 470 Q80 452 190 470 T410 470 T630 470 T850 470"/><path d="M30 510 Q110 500 190 510 T350 510 T520 510 T690 510"/></g>${farIslands}<path d="M83 330 L285 214 L584 200 L879 336 L660 494 L328 488Z" fill="#1a4a42" opacity=".45" filter="url(#softShadow)"/><path d="M70 325 L280 195 L590 185 L900 330 L675 495 L310 490Z" fill="url(#landGrad)" stroke="#b1d59b" stroke-width="5"/><path d="M70 325 L280 195 L590 185 L900 330 L675 495 L310 490Z" fill="none" stroke="#e2e7b6" stroke-width="2" opacity=".3"/>${river}${roads}${bridge}${trees}${homes}${tinyBuildings}${skyline}${firstHome}${buildSite}<g opacity=".85"><path d="M325 250 l-10 -20 l10 -20 l10 20Z" fill="#e5d8aa"/><circle cx="325" cy="211" r="5" fill="#fff4bf"/><path d="M745 230 l-10 -20 l10 -20 l10 20Z" fill="#e5d8aa"/><circle cx="745" cy="191" r="5" fill="#fff4bf"/></g>${avatar}<g font-family="system-ui" font-weight="800" font-size="12" fill="#fff" opacity=".88"><text x="480" y="35" text-anchor="middle">${safe(stage.name.toUpperCase())}</text><text x="480" y="53" text-anchor="middle" font-size="9" opacity=".7">YOUR PROGRESS, MADE VISIBLE</text></g></svg>`;
  }
  function renderPage(){themeApply();const app=$('#app');const page=activePage;app.innerHTML=`<div class="app-shell"><header class="topbar"><div class="brand"><div class="brand-mark"><img src="./assets/icons/launcher-wake.png" alt=""></div><div>FORGE<small>KEEP YOUR WORD. KEEP YOUR STREAK.</small></div></div><div class="topbar-right"><span class="time-pill"><i class="live-dot"></i><span id="topClock">${now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</span></span><span class="status-pill">${Native?'ANDROID APP':'WEB APP'}</span></div></header><aside class="sidebar"><div><div class="nav-group-title">YOUR ROUTINE</div><div class="nav-list">${navButton('today','◷','Today')}${navButton('sessions','▤','Sessions')}${navButton('world','⌑','My World')}${navButton('calendar','▦','Calendar')}${navButton('settings','⚙','Settings')}</div></div><div class="sidebar-bottom"><div class="forge-status-card"><div class="mini-row"><img class="mini-mascot" src="./assets/icons/${MASCOT[mascotMood(currentFocus())].file}" alt="FORGE guide"><div><div class="mini-caption">YOUR DAILY GUIDE</div><div class="tiny muted">Your daily streak companion</div></div></div><div class="mini-copy">Your guide responds to your day with clear gestures: ready, focused, urgent, celebrating, or helping you reset.</div></div><div class="sidebar-note">LOCAL-FIRST · NO XP · NO COINS · NO MONEY PENALTIES</div></div></aside><main class="main" id="mainContent">${page==='today'?renderToday():page==='sessions'?renderSessions():page==='world'?renderWorld():page==='calendar'?renderCalendar():renderSettings()}</main><nav class="mobile-nav">${navButton('today','◷','Today')}${navButton('sessions','▤','Sessions')}${navButton('world','⌑','World')}${navButton('calendar','▦','Dates')}${navButton('settings','⚙','Settings')}</nav></div><div class="toast-zone" aria-live="polite"></div>`;
    $$('.nav-item,.mobile-nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
    attachHandlers();
  }
  function navButton(page,icon,label){return `<button class="nav-item ${activePage===page?'active':''}" data-action="navigate" data-page="${page}"><span class="nav-icon">${icon}</span><span>${label}</span></button>`;}
  function renderToday(){
    const focus=currentFocus(),mood=mascotMood(focus),mascot=MASCOT[mood],summary=getTodaySummary(),next=focus.goals[0]||null;
    const heroTitle=focus.kind==='urgent'?'Your time window is closing':focus.kind==='active'?'This is your moment':focus.kind==='next'?'Your next goal is waiting':focus.kind==='celebrate'?'Today’s streaks secured':'Keep your streaks moving';
    const target=focus.deadline!==null?new Date(now.getFullYear(),now.getMonth(),now.getDate(),Math.floor(focus.deadline/60),focus.deadline%60,0,0).getTime():null;
    const countdown=target?fmtCountdown(target-now.getTime()):'—';
    const focusLabel=focus.goals.length?focus.goals.map(g=>g.title).join(' + '):focus.kind==='celebrate'?'All scheduled goals completed':focus.kind==='recover'?'One or more time windows were missed':'No active time block';
    const timeline=getTimelineBlocks();
    return `<div class="page-head"><div><div class="eyebrow">${dateLabel(now)}</div><h1 class="page-title">Keep today on track.</h1><p class="page-subtitle">Every goal has its own streak. Your timeline keeps the next commitment clear, even when sessions overlap.</p></div><button class="btn btn-primary" data-action="open-session">＋ New session</button></div>
      <section class="hero-card"><div class="hero-copy"><span class="tag ${focus.kind==='urgent'?'tag-urgent':focus.kind==='active'?'tag-active':focus.kind==='celebrate'?'tag-done':'tag-warn'}">${focus.kind==='urgent'?'RED ALERT':focus.kind==='active'?'ACTIVE TIME BLOCK':focus.kind==='next'?'UP NEXT':focus.kind==='celebrate'?'DAY COMPLETE':'SYSTEM READY'}</span><h2 class="hero-title">${heroTitle}</h2><div class="hero-message" id="heroMessage">${safe(mascotComment(mood,focus))}</div><div class="hero-meta"><span class="tag">${focus.goals.length?`${focus.goals.length} task${focus.goals.length===1?'':'s'} in focus`:'Your next move is yours to make'}</span>${focus.kind==='urgent'?'<span class="tag tag-urgent">Final 10 minutes</span>':''}</div><div class="hero-actions">${focus.kind==='active'||focus.kind==='urgent'?`<button class="btn btn-primary" data-action="jump-to-active">View active block ↗</button>`:focus.kind==='next'?`<button class="btn btn-primary" data-action="jump-to-active">Prepare next task ↗</button>`:`<button class="btn btn-primary" data-action="open-session">＋ Create a session</button>`}<button class="btn btn-soft" data-action="navigate" data-page="world">View My World ↗</button></div></div><div class="hero-art"><div class="hero-orbit"></div><i class="hero-star star-a"></i><i class="hero-star star-b"></i><i class="hero-star star-c"></i><img class="hero-mascot" src="./assets/icons/${mascot.file}" alt="FORGE guide — ${mascot.title}"></div></section>
      <section class="widget-preview"><div class="widget-preview-icon">▣</div><div class="widget-preview-copy"><span class="widget-platform">${Native?'ANDROID HOME-SCREEN WIDGET CONNECTED':'ANDROID HOME-SCREEN WIDGET'}</span><div class="widget-preview-title">${safe(focusLabel)}</div><div class="widget-preview-detail">${focus.kind==='active'||focus.kind==='urgent'?'FORGE · Current time block':focus.kind==='next'?'FORGE · Next scheduled block':'FORGE · Daily discipline'}</div></div><div class="widget-preview-time" id="heroCountdown">${countdown}</div>${Native?'<button class="btn btn-sm" data-action="widget-help">Widget setup</button>':'<span class="tag">Available in Android app</span>'}</section>
      <section class="grid grid-4" style="margin-bottom:20px"><div class="stat-card"><div class="stat-label">TODAY'S GOALS</div><div class="stat-value">${summary.done}<span class="muted" style="font-size:14px"> / ${summary.total}</span></div><div class="stat-meta">${summary.pending} pending · ${summary.missed} missed</div><div class="progress-track" style="margin-top:10px"><div class="progress-fill" style="width:${summary.total?summary.done/summary.total*100:0}%"></div></div></div><div class="stat-card"><div class="stat-label">ACTIVE SESSIONS</div><div class="stat-value">${state.sessions.filter(s=>s.active!==false).length}</div><div class="stat-meta">Each session has its own streak</div></div><div class="stat-card"><div class="stat-label">BEST GOAL STREAK</div><div class="stat-value">${Math.max(0,...allGoals().map(g=>bestGoalStreak(g)))}</div><div class="stat-meta">Longest record · days</div></div><div class="stat-card"><div class="stat-label">ACTIVE STREAKS</div><div class="stat-value">${allGoals().filter(g=>goalStreak(g)>0).length}</div><div class="stat-meta">Goals with a current run</div></div></section>
      <div class="panel panel-pad"><div class="panel-head"><div><h3 class="panel-title">Today's timeline</h3><div class="panel-kicker">One merged block for overlapping goals · individual task timers and streaks</div></div><span class="tag">${timeline.length} time block${timeline.length===1?'':'s'}</span></div>${timeline.length?`<div class="timeline">${timeline.map((b,i)=>renderTimeBlock(b,i)).join('')}</div>`:state.sessions.some(s=>s.active!==false)?`<div class="empty-state"><div class="empty-illustration">🌙</div><div class="empty-title">No goals are scheduled for today</div><div class="empty-text">Your sessions are still here. Your next scheduled window will appear automatically on the timeline and Android widget.</div><button class="btn btn-primary" data-action="navigate" data-page="sessions">Review your sessions</button></div>`:`<div class="empty-state"><div class="empty-illustration">🧭</div><div class="empty-title">Your journey starts with a session</div><div class="empty-text">Create a session, add goals, give every goal a start and end time, then choose how many consecutive days you want to complete.</div><button class="btn btn-primary" data-action="open-session">Create your first session</button><button class="btn btn-sm" style="margin-left:6px" data-action="sample-session">Load a sample morning routine</button></div>`}</div>`;
  }
  function renderTimeBlock(block,index){
    const start=Math.min(...block.goals.map(g=>g.start)),end=Math.max(...block.goals.map(g=>g.end));
    const minute=minutesNow(),active=minute>=start&&minute<end;
    const statuses=block.goals.map(g=>getGoalStatus(g));const hasUrgent=block.goals.some(g=>getGoalStatus(g)==='active'&&(timeMinutes(g.endTime)-minute)<=10);
    const done=block.goals.every(g=>getEntry(localDate(),g.id)?.status==='done');
    const blockClass=hasUrgent?'is-urgent':done?'is-done':active?'is-current':'';
    const title=block.goals.length>1?`${block.goals.length} tasks · shared time block`:block.goals[0].sessionName;
    return `<article class="time-block" id="time-block-${index}"><div class="time-axis"><div class="time-range">${clockFromMin(start)}<br><span class="muted">to</span> ${clockFromMin(end)}</div><div class="time-duration">${end-start} min window</div></div><div class="block-card ${blockClass}"><div class="block-head"><div><div class="block-label">${safe(title)}</div><div class="block-sub">${active?(hasUrgent?'Urgency active · deadline approaching':'Active now') : done?'All tasks in this block completed':`${block.goals.map(g=>g.sessionName).filter((x,i,a)=>a.indexOf(x)===i).map(safe).join(' · ')}`}</div></div><span class="tag ${hasUrgent?'tag-urgent':done?'tag-done':active?'tag-active':''}">${hasUrgent?'URGENT':done?'DONE':active?'NOW':'SCHEDULED'}</span></div><div class="goal-stack">${block.goals.map(g=>renderGoalRow(g)).join('')}</div></div></article>`;
  }
  function clockFromMin(m){const d=new Date();d.setHours(Math.floor(m/60),m%60,0,0);return d.toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});}
  function renderGoalRow(g){
    const status=getGoalStatus(g),cat=categoryFor(g),streak=goalStreak(g),time=`${formatTime(g.startTime)}–${formatTime(g.endTime)}`;
    const action=status==='active'?`<button class="btn btn-sm btn-primary goal-action" data-action="complete-goal" data-goal="${g.id}">Done ✓</button>`:status==='done'?`<button class="btn btn-sm goal-action done" disabled>Completed</button>`:status==='missed'?`<button class="btn btn-sm goal-action locked" disabled>Missed · 0</button>`:`<button class="btn btn-sm goal-action locked" disabled>Starts ${formatTime(g.startTime)}</button>`;
    const statusText=status==='active'?'In its time window':status==='done'?'Completed on time':status==='missed'?'Time window ended':'Waiting for its time';
    return `<div class="goal-row"><div class="goal-mark">${cat.icon}</div><div class="goal-info"><div class="goal-name">${safe(g.title)}</div><div class="goal-meta">${safe(g.sessionName)} · ${time} · ${statusText}</div></div><div class="goal-streak">${streak} day${streak===1?'':'s'} 🔥</div>${action}</div>`;
  }
  function renderSessions(){
    const sessions=state.sessions.filter(s=>s.active!==false);
    const completed=state.sessions.filter(s=>s.completedAt);
    const archived=state.sessions.filter(s=>s.archivedAt&&!s.completedAt);
    return `<div class="page-head"><div><div class="eyebrow">ROUTINE ARCHITECTURE</div><h1 class="page-title">Your sessions.</h1><p class="page-subtitle">Create independent routines. Add or change goals without erasing existing goal history. A session streak advances only when every scheduled goal in that session is completed on time.</p></div><button class="btn btn-primary" data-action="open-session">＋ New session</button></div>${sessions.length?`<div class="session-list">${sessions.map(renderSessionCard).join('')}</div>`:`<div class="empty-state"><div class="empty-illustration">🧱</div><div class="empty-title">No active sessions</div><div class="empty-text">Start with one small routine. You can run several sessions at the same time; they will share one time-first timeline.</div><button class="btn btn-primary" data-action="open-session">Create a session</button><button class="btn btn-sm" style="margin-left:6px" data-action="sample-session">Try a sample routine</button></div>`}${completed.length?`<div style="margin-top:24px"><div class="eyebrow">COMPLETED CHAPTERS</div><div class="session-list">${completed.map(s=>`<article class="session-card"><div class="session-top"><div><div class="session-name">${safe(s.name)} · completed</div><div class="session-desc">${s.targetDays} consecutive days · permanent world landmark unlocked ${shortDate(s.completedAt)}</div></div><span class="tag tag-done">🏁 Complete</span></div><div class="session-actions"><button class="btn btn-sm" data-action="new-chapter" data-session="${s.id}">＋ Start a new chapter</button><button class="btn btn-sm" data-action="navigate" data-page="world">View world reward</button></div></article>`).join('')}</div></div>`:''}${archived.length?`<div style="margin-top:24px"><div class="eyebrow">ARCHIVED SESSIONS · HISTORY KEPT</div><div class="session-list">${archived.map(s=>`<article class="session-card"><div class="session-top"><div><div class="session-name">${safe(s.name)}</div><div class="session-desc">Archived ${shortDate(s.archivedAt)} · previous goal and session records remain saved</div></div><span class="tag">Archived</span></div><div class="session-goals">${(s.goals||[]).map(g=>`<span class="session-goal-chip">${safe(g.title)} · best ${bestGoalStreak({...g,session:s})}d</span>`).join('')}</div></article>`).join('')}</div></div>`:''}`;
  }
  function renderSessionCard(s){
    const streak=sessionStreak(s),target=s.targetDays||30,done=Math.min(streak,target),pct=Math.min(100,done/target*100),gs=(s.goals||[]).filter(g=>g.active!==false),stage=stageForCount(state.world.landmarks.length);
    const landmark=state.world.landmarks.find(l=>l.sessionId===s.id);
    return `<article class="session-card"><div class="session-top"><div><div class="session-name">${safe(s.name)}</div><div class="session-desc">Started ${shortDate(s.startDate)} · target finish ${shortDate(s.targetDate||addDays(s.startDate,target-1))} · ${target} consecutive successful days</div></div><div style="text-align:right"><div class="stat-value" style="font-size:23px;margin:0">${streak}<span class="muted" style="font-size:12px">/${target}</span></div><div class="tiny muted">SESSION STREAK</div></div></div><div class="session-progress-row"><span>${streak>=target?'Target reached':`${target-streak} successful days to go`}</span><strong>${Math.round(pct)}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="session-goals">${gs.map(g=>`<span class="session-goal-chip">${categoryFor(g).icon} ${safe(g.title)} · ${goalStreak({...g,session:s})}d</span>`).join('')}${(s.goals||[]).filter(g=>g.active===false).map(g=>`<span class="session-goal-chip" style="opacity:.55">Archived: ${safe(g.title)} · best ${bestGoalStreak({...g,session:s})}d</span>`).join('')}</div><div class="session-stat">${gs.length} active goal${gs.length===1?'':'s'} · best session run ${bestSessionStreak(s)} days · ${landmark?`Permanent reward: ${safe(landmark.name)}`:'Landmark unlocks when this session reaches its target'}</div><div class="session-actions"><button class="btn btn-sm" data-action="edit-session" data-session="${s.id}">Edit session / goals</button><button class="btn btn-sm" data-action="navigate" data-page="calendar" data-session="${s.id}">View calendar</button><button class="btn btn-sm btn-danger" data-action="archive-session" data-session="${s.id}">Archive</button></div></article>`;
  }
  function renderWorld(){
    const count=state.world.landmarks.length,stage=worldStage(),pieces=state.world.pieces.length,next=LANDMARK_STAGES[Math.min(count,LANDMARK_STAGES.length-1)],progress=Math.min(100,(count%1)*100);
    const landmarks=state.world.landmarks;
    return `<div class="page-head"><div><div class="eyebrow">SAFAR · YOUR WORLD</div><h1 class="page-title">A world built by you.</h1><p class="page-subtitle">This is not a points screen. Every on-time goal places a real visual piece; every completed session becomes a permanent landmark on your journey map.</p></div><span class="tag tag-active">${pieces} pieces placed</span></div><section class="world-hero"><div class="world-progress-head"><div><div class="world-level">CURRENT ERA · ${safe(stage.name.toUpperCase())}</div><div class="world-count"><span>${count}</span> session${count===1?'':'s'} completed</div><div class="world-caption">${safe(stage.desc)}</div></div><div style="text-align:right"><div style="font-size:32px">${stage.icon}</div><div class="tiny muted">NEXT: ${safe(next.name)}</div></div></div><div class="world-bar"><span style="width:${Math.min(100,count/LANDMARK_STAGES.length*100)}%"></span></div></section>
    <div class="world-scene-wrap"><div class="world-overlay"><span class="world-pill">✦ ISOMETRIC JOURNEY MAP</span><span class="world-pill">${pieces} daily pieces</span></div><div class="world-zoom"><button data-action="zoom-out">−</button><button data-action="zoom-in">＋</button><button data-action="zoom-reset">↺</button></div>${makeWorldSvg()}<img class="world-character" src="./assets/icons/${MASCOT[mascotMood(currentFocus())].file}" alt="FORGE guide overlooking your world"></div>
    <div class="landmark-grid">${LANDMARK_STAGES.map((st,i)=>{const unlocked=i<count;const item=landmarks[i];return `<article class="landmark-card" style="opacity:${unlocked?1:.62}"><div class="landmark-icon">${unlocked?st.icon:'🔒'}</div><div class="landmark-name">${safe(st.name)}</div><div class="landmark-meta">${unlocked?`Unlocked ${shortDate(item.completedAt)} · ${safe(item.sessionName)}`:i===count?'Next permanent reward':'Waiting for an earlier landmark'}</div></article>`;}).join('')}</div>
    <div class="world-ledger"><section class="panel panel-pad"><div class="panel-head"><div><h3 class="panel-title">Your building ledger</h3><div class="panel-kicker">Rewards stay in your world even if a streak later resets.</div></div><span class="tag tag-done">Permanent</span></div><div class="ledger-row"><span>Bricks, trees and road pieces earned</span><strong>${pieces}</strong></div><div class="ledger-row"><span>Permanent session landmarks</span><strong>${count}</strong></div><div class="ledger-row"><span>Active sessions under construction</span><strong>${state.sessions.filter(s=>s.active!==false&&!landmarks.some(l=>l.sessionId===s.id)).length}</strong></div></section><section class="panel panel-pad"><div class="panel-head"><div><h3 class="panel-title">Latest discoveries</h3><div class="panel-kicker">Completed sessions become part of your map.</div></div></div>${landmarks.length?landmarks.slice(-5).reverse().map(l=>`<div class="ledger-row"><span>${safe(l.stageName)} · ${safe(l.sessionName)}</span><strong>${shortDate(l.completedAt)}</strong></div>`).join(''):'<div class="empty-text" style="margin:0">Your first landmark will appear here after a session reaches its target.</div>'}</section></div>`;
  }
  function renderCalendar(){
    const sessions=state.sessions;const selected=selectedCalendarSession==='all'?'all':(sessionById(selectedCalendarSession)?selectedCalendarSession:'all');
    const first=new Date(calMonth.getFullYear(),calMonth.getMonth(),1),start=new Date(first);start.setDate(1-first.getDay());
    const cells=Array.from({length:42},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);const iso=localDate(d),status=calendarStatus(selected,iso);return `<div class="calendar-day ${d.getMonth()!==calMonth.getMonth()?'other':''} ${iso===localDate()?'today':''} ${status==='done'?'done':status==='missed'?'missed':''}">${d.getDate()}${status==='done'||status==='missed'?'<i class="calendar-dot"></i>':''}</div>`;}).join('');
    const details=selected==='all'?sessions:sessions.filter(s=>s.id===selected);
    return `<div class="page-head"><div><div class="eyebrow">YOUR RECORD · CALENDAR</div><h1 class="page-title">Your consistency record.</h1><p class="page-subtitle">Green means the scheduled goals were completed. Red means a time window was missed. Goal and session history remains visible.</p></div><select class="btn" id="calendarSessionSelect" style="max-width:230px"><option value="all" ${selected==='all'?'selected':''}>All sessions</option>${sessions.map(s=>`<option value="${s.id}" ${selected===s.id?'selected':''}>${safe(s.name)}</option>`).join('')}</select></div><div class="panel calendar-card"><div class="calendar-head"><button class="btn btn-sm" data-action="cal-prev">←</button><div class="calendar-month">${getCalendarMonthLabel(calMonth)}</div><button class="btn btn-sm" data-action="cal-next">→</button></div><div class="calendar-grid">${DAY_LETTERS.map((d,i)=>`<div class="calendar-weekday">${['SUN','MON','TUE','WED','THU','FRI','SAT'][i]}</div>`).join('')}${cells}</div><div class="divider"></div><div class="small muted">Selected view: ${selected==='all'?'all active sessions':safe(sessionById(selected)?.name||'session')} · current date ${shortDate(localDate())}</div></div><div class="grid grid-3" style="margin-top:15px">${details.map(s=>`<div class="stat-card"><div class="stat-label">${safe(s.name.toUpperCase())}</div><div class="stat-value">${sessionStreak(s)}<span class="muted" style="font-size:13px">/${s.targetDays}</span></div><div class="stat-meta">Current streak · best ${bestSessionStreak(s)} days</div></div>`).join('')}</div>`;
  }
  function renderSettings(){
    const p=nativeStatus();
    return `<div class="page-head"><div><div class="eyebrow">APP PREFERENCES</div><h1 class="page-title">Settings & reliability.</h1><p class="page-subtitle">Configure FORGE reminders, protect your records, and manage its Android features. Browser reminders work while the web app is open; Android adds native background alarms, a launcher widget and changing launcher icons.</p></div><span class="tag ${Native?'tag-active':'tag-warn'}">${Native?'NATIVE ANDROID':'WEB / PWA'}</span></div><div class="settings-grid">
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Time-block alerts</div><div class="setting-description">For every goal: start alert, halfway check-in, and urgent reminder 10 minutes before the end. Overlapping goals share one grouped alert where their alert times match.</div></div>${toggle('notifications',state.settings.notifications)}</div><div class="permission-line"><i class="permission-dot ${p.notifications?'ok':''}"></i>Notifications permission: ${Native?(p.notifications?'Allowed':'Not granted'):(('Notification' in window)?Notification.permission:'Not available in this browser')}</div></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Sound notifications</div><div class="setting-description">Start, check-in and urgency alerts use separate original tones. On Android, the system notification channel controls sound and vibration.</div></div>${toggle('sound',state.settings.sound)}</div><div class="setting-row" style="margin-top:14px"><div><div class="setting-name">Vibration</div><div class="setting-description">Use a short haptic pattern. On supported mobile browsers, vibration works while the web app is active; Android uses native notification vibration.</div></div>${toggle('vibration',state.settings.vibration)}</div><button class="btn btn-sm" style="margin-top:12px" data-action="test-sound">▶ Test sound</button></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Precise Android reminders</div><div class="setting-description">Android may require the separate “Alarms & reminders” access before exact-time alarms can be scheduled. Without it, the app falls back to inexact reminders.</div></div><span class="tag ${p.exactAlarms?'tag-done':'tag-warn'}">${Native?(p.exactAlarms?'Allowed':'Needs access'):'Android only'}</span></div><div class="permission-line"><i class="permission-dot ${p.exactAlarms?'ok':''}"></i>${Native?(p.exactAlarms?'Precise alarm access is enabled': 'Enable access for the closest possible timing'):'A browser/PWA cannot provide the native Android alarm manager'}</div><button class="btn btn-sm btn-primary" style="margin-top:12px" data-action="enable-alerts">${Native?(p.notifications&&p.exactAlarms?'Refresh Android reminders':'Enable Android reminders'):'Request browser notification'}</button></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Dynamic launcher icon</div><div class="setting-description">On Android, the FORGE guide changes its accent state with your routine: ready, action, focus, urgency, achievement and recovery. The browser/PWA icon cannot switch reliably in the background.</div></div>${toggle('dynamicIcon',state.settings.dynamicIcon)}</div><div class="permission-line"><i class="permission-dot ${Native?'ok':''}"></i>${Native?'Android launcher icon switching is connected':'Native Android app required'}</div></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Background reliability</div><div class="setting-description">Some Android phone makers restrict background apps. For the most dependable reminders, allow FORGE to run without battery optimisation if your phone offers that setting.</div></div><span class="tag ${Native&&p.batteryOptimized?'tag-warn':'tag-active'}">${Native?(p.batteryOptimized?'Optimised':'Unrestricted'):'Android only'}</span></div><div class="permission-line"><i class="permission-dot ${Native&&!p.batteryOptimized?'ok':''}"></i>${Native?(p.batteryOptimized?'Battery optimisation may delay alerts':'Battery optimisation is not restricting the app'):'Native Android required'}</div><button class="btn btn-sm" style="margin-top:12px" data-action="battery-settings">Open battery settings</button></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Appearance</div><div class="setting-description">Switch between the dark journey theme and a soft daylight theme.</div></div><button class="btn btn-sm" data-action="theme-toggle">${state.settings.theme==='dark'?'☀ Light mode':'☾ Dark mode'}</button></div></section>
    <section class="setting-card"><div class="setting-row"><div><div class="setting-name">Real Android home-screen widget</div><div class="setting-description">Add the FORGE widget from your Android launcher’s Widgets panel. It shows the active/next task, the current visual state, and a native countdown that continues updating while the home screen is visible.</div></div><span class="tag ${Native?'tag-active':'tag-warn'}">${Native?'Included':'Android app required'}</span></div><div class="permission-line">${Native?'1. Long-press an empty area on your home screen. 2. Open Widgets. 3. Find FORGE. 4. Drag the wide or compact widget onto the screen.':'The Vercel website alone cannot create a real Android widget. Install the native Android APK for this feature.'}</div></section>
    <section class="setting-card"><div class="setting-name">Backup & restore</div><div class="setting-description">Your routines and progress are stored locally. Export a JSON backup before changing phones or clearing browser data.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:13px"><button class="btn btn-sm btn-primary" data-action="export">↧ Export backup</button><button class="btn btn-sm" data-action="import">↥ Import backup</button><input id="importFile" class="sr-only" type="file" accept="application/json,.json"></div></section>
    <section class="setting-card"><div class="setting-name">Discipline rules</div><div class="setting-description">No streak freeze. No coins, XP, ads, money penalties or real-world financial deductions. The visual state changes with your routine; a missed window never removes earned progress or world rewards. A missed window resets the affected goal streak and its session streak, but does not destroy earned world pieces or completed landmarks.</div></section>
    <section class="setting-card"><div class="setting-name">Danger zone</div><div class="setting-description">This erases this device’s routines, history and world. Export your backup first.</div><button class="btn btn-sm btn-danger" style="margin-top:12px" data-action="reset-data">Clear all app data</button></section></div>`;
  }
  function toggle(key,value){return `<button class="switch ${value?'on':''}" role="switch" aria-checked="${value}" data-action="toggle-setting" data-key="${key}" aria-label="Toggle ${key}"></button>`;}
  function attachHandlers(){
    const root=$('#app');
    root.onclick=handleClick;
    root.onchange=handleChange;
    root.onsubmit=handleSubmit;
  }
  function handleClick(event){
    const b=event.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
    if(action==='navigate'){if(b.dataset.session){selectedCalendarSession=b.dataset.session;}if(b.dataset.page){activePage=b.dataset.page;state.activePage=activePage;persist(false);renderPage();}return;}
    if(action==='open-session'){openSessionModal();return;}
    if(action==='edit-session'){openSessionModal(b.dataset.session);return;}
    if(action==='close-modal'){closeModal();return;}
    if(action==='add-goal-row'){addGoalEditorRow();return;}
    if(action==='remove-goal-row'){b.closest('.goal-editor')?.remove();return;}
    if(action==='toggle-day'){b.classList.toggle('selected');return;}
    if(action==='complete-goal'){completeGoal(b.dataset.goal);return;}
    if(action==='jump-to-active'){const el=$('.time-block .block-card.is-current, .time-block .block-card.is-urgent');el?.scrollIntoView({behavior:'smooth',block:'center'});return;}
    if(action==='sample-session'){seedSample();return;}
    if(action==='archive-session'){archiveSession(b.dataset.session);return;}
    if(action==='new-chapter'){newChapter(b.dataset.session);return;}
    if(action==='zoom-in'){zoom=Math.min(1.25,zoom+.08);updateWorldZoom();return;}
    if(action==='zoom-out'){zoom=Math.max(.82,zoom-.08);updateWorldZoom();return;}
    if(action==='zoom-reset'){zoom=1;updateWorldZoom();return;}
    if(action==='cal-prev'){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()-1,1);renderPage();return;}
    if(action==='cal-next'){calMonth=new Date(calMonth.getFullYear(),calMonth.getMonth()+1,1);renderPage();return;}
    if(action==='toggle-setting'){const key=b.dataset.key;state.settings[key]=!state.settings[key];syncNative();renderPage();return;}
    if(action==='theme-toggle'){state.settings.theme=state.settings.theme==='dark'?'light':'dark';syncNative();renderPage();return;}
    if(action==='enable-alerts'){enableAlerts();return;}
    if(action==='battery-settings'){if(Native&&Native.openBatterySettings)Native.openBatterySettings();else toast('Battery settings are available in the Android app.');return;}
    if(action==='test-sound'){testSound();return;}
    if(action==='widget-help'){toast(Native?'Long-press your Android home screen → Widgets → FORGE.':'Install the native Android build to add the real widget.');return;}
    if(action==='export'){exportBackup();return;}
    if(action==='import'){$('#importFile')?.click();return;}
    if(action==='reset-data'){if(confirm('Delete all FORGE data on this device? This cannot be undone.')){state=defaultState();activePage='today';syncNative();renderPage();toast('Local journey cleared.');}return;}
  }
  function handleChange(event){
    if(event.target.id==='calendarSessionSelect'){selectedCalendarSession=event.target.value;renderPage();return;}
    if(event.target.id==='importFile'&&event.target.files?.[0])importBackup(event.target.files[0]);
    if(event.target.dataset.role==='target-days'){const form=event.target.closest('form');if(form){const start=form.elements.startDate.value||localDate();const end=addDays(start,Math.max(1,Number(event.target.value)||1)-1);form.elements.targetDate.value=end;}}
    if(event.target.dataset.role==='target-date'){const form=event.target.closest('form');if(form){const start=form.elements.startDate.value||localDate();const days=Math.max(1,daysBetween(start,event.target.value)+1);form.elements.targetDays.value=days;}}
    if(event.target.dataset.role==='start-date'){const form=event.target.closest('form');if(form){const days=Math.max(1,Number(form.elements.targetDays.value)||30);form.elements.targetDate.value=addDays(event.target.value,days-1);}}
  }
  function handleSubmit(event){
    if(event.target?.id!=='sessionForm')return;
    event.preventDefault();
    const form=event.target;
    const submit=form.querySelector('[type="submit"]');
    if(submit?.disabled)return;
    if(submit)submit.disabled=true;
    try{saveSession(form);}
    catch(error){console.error('FORGE could not save this session:',error);toast('The session could not be saved. Your entries are still here; please try again.',true);}
    finally{if(submit&&form.isConnected)submit.disabled=false;}
  }
  function openSessionModal(sessionId=null){
    const editing=sessionId?sessionById(sessionId):null;
    const start=editing?.startDate||localDate();const target=editing?.targetDays||30;const finish=editing?.targetDate||addDays(start,target-1);
    modalState={sessionId:sessionId||null};
    const activeGoals=(editing?.goals||[]).filter(g=>g.active!==false);
    showModal(`<div class="modal-head"><div><div class="eyebrow">${editing?'EDIT YOUR ROUTINE':'BUILD A ROUTINE'}</div><div class="modal-title">${editing?'Session settings':'Create a new session'}</div></div><button class="btn btn-icon" data-action="close-modal">×</button></div><form id="sessionForm"><div class="modal-body"><div class="form-grid"><div class="field full"><label>Session name</label><input name="name" required maxlength="48" placeholder="e.g. Morning Routine" value="${safe(editing?.name||'')}"/></div><div class="field"><label>Start date</label><input type="date" name="startDate" data-role="start-date" value="${start}" required/></div><div class="field"><label>Target length (days)</label><input type="number" name="targetDays" data-role="target-days" min="1" max="3650" value="${target}" required/><div class="form-help">Choose 15, 30, 90, 365 or a custom target up to 10 years.</div></div><div class="field"><label>Target finish date</label><input type="date" name="targetDate" data-role="target-date" value="${finish}" required/></div><div class="field"><label>Routine type</label><select name="routineType"><option value="daily">Daily routine</option><option value="focus">Focus / study</option><option value="fitness">Fitness</option><option value="personal">Personal growth</option></select></div></div><div class="divider"></div><div class="panel-head"><div><h3 class="panel-title">Goals in this session</h3><div class="panel-kicker">Each goal has its own time window, days and separate streak.</div></div><button type="button" class="btn btn-sm" data-action="add-goal-row">＋ Add goal</button></div><div id="goalEditors">${activeGoals.length?activeGoals.map(g=>goalEditor(g)).join(''):goalEditor()}</div><div class="form-help" style="margin-top:12px">You can run more than one session at once. Overlapping goal windows are merged into one timeline block, but each goal remains separate in the record. Adding a goal starts its own streak from its creation date; older goal records are kept.</div></div><div class="modal-foot"><button type="button" class="btn" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${editing?'Save changes':'Create session'}</button></div></form>`);
  }
  function goalEditor(g={}){
    const selected=Array.isArray(g.days)&&g.days.length?g.days:[0,1,2,3,4,5,6];
    return `<div class="goal-editor" data-goal-id="${g.id||''}"><div class="field"><label>Goal name</label><input class="goal-title-input" maxlength="50" placeholder="e.g. Exercise" value="${safe(g.title||'')}" required/></div><div class="field"><label>Type</label><select class="goal-category">${Object.entries(CATEGORY).map(([k,v])=>`<option value="${k}" ${g.category===k?'selected':''}>${v.icon} ${v.label}</option>`).join('')}</select></div><div class="field"><label>Start</label><input class="goal-start" type="time" value="${g.startTime||'06:00'}" required/></div><div class="field"><label>End</label><input class="goal-end" type="time" value="${g.endTime||'06:30'}" required/></div><button type="button" class="btn btn-icon btn-danger" data-action="remove-goal-row" title="Remove goal">×</button><div class="field full"><label>Scheduled days</label><div class="day-picks">${DAY_LETTERS.map((d,i)=>`<button type="button" class="day-pick ${selected.includes(i)?'selected':''}" data-action="toggle-day" data-day="${i}" aria-pressed="${selected.includes(i)}">${d}</button>`).join('')}</div></div></div>`;
  }
  function addGoalEditorRow(){const host=$('#goalEditors');if(host)host.insertAdjacentHTML('beforeend',goalEditor());}
  function showModal(html){let el=$('.modal-backdrop');if(el)el.remove();el=document.createElement('div');el.className='modal-backdrop';el.innerHTML=`<div class="modal" role="dialog" aria-modal="true">${html}</div>`;el.addEventListener('click',handleClick);el.addEventListener('change',handleChange);el.addEventListener('submit',handleSubmit);el.addEventListener('click',e=>{if(e.target===el)closeModal();});document.body.append(el);el.querySelector('input')?.focus();}
  function closeModal(){$('.modal-backdrop')?.remove();modalState=null;}
  function saveSession(form){
    const name=form.elements.name.value.trim();if(!name){toast('Give this session a name.',true);return;}
    const startDate=form.elements.startDate.value,targetDays=Math.max(1,Math.min(3650,Number(form.elements.targetDays.value)||30)),targetDate=form.elements.targetDate.value;
    if(!startDate||!targetDate||daysBetween(startDate,targetDate)<0){toast('The target finish date must be on or after the start date.',true);return;}
    const goalHost=form.querySelector('#goalEditors');
    if(!goalHost){toast('The goal editor could not be found. Close this form and open it again.',true);return;}
    const rows=$$('.goal-editor',goalHost);const valid=[];
    for(const row of rows){const title=$('.goal-title-input',row)?.value.trim();if(!title)continue;const start=$('.goal-start',row).value,end=$('.goal-end',row).value;if(!start||!end||timeMinutes(end)<=timeMinutes(start)){toast(`Check the time window for “${title}”. End must be later than start on the same day.`,true);return;}const days=$$('.day-pick.selected',row).map(b=>Number(b.dataset.day));if(!days.length){toast(`Choose at least one scheduled day for “${title}”.`,true);return;}valid.push({id:row.dataset.goalId||id(),title,category:$('.goal-category',row).value,startTime:start,endTime:end,days,createdDate:row.dataset.goalId?(goalById(row.dataset.goalId)?.goal.createdDate||localDate()):((modalState?.sessionId&&sessionById(modalState.sessionId)&&sessionDayStatus(sessionById(modalState.sessionId),localDate())==='done')?addDays(localDate(),1):((timeMinutes(end)<=minutesNow()&&startDate<=localDate())?addDays(localDate(),1):(startDate>localDate()?startDate:localDate()))),active:true});}
    if(!valid.length){toast('Add at least one goal to this session.',true);return;}
    let session=modalState?.sessionId?sessionById(modalState.sessionId):null;
    const isEditing=!!session;
    if(session){
      const old=session.goals||[];const byId=new Map(valid.map(g=>[g.id,g]));
      session.goals=old.map(g=>byId.has(g.id)?{...g,...byId.get(g.id)}:{...g,active:false,archivedAt:g.active===false?g.archivedAt:localDate()});
      for(const g of valid)if(!old.some(x=>x.id===g.id))session.goals.push(g);
      session.name=name;session.targetDays=targetDays;session.startDate=startDate;session.targetDate=targetDate;
    }else{
      session={id:id(),name,startDate,targetDays,targetDate,active:true,createdAt:new Date().toISOString(),goals:valid};state.sessions.push(session);
    }
    closeModal();reconcileMissedDays();syncNative();activePage='sessions';renderPage();toast(isEditing?'Session saved. Existing goal history was kept.':'New session created. Your journey begins today.');
  }
  function finalizeSessionDay(session,iso){const existing=getSessionEntry(iso,session.id)?.status;if(existing==='done'||existing==='missed')return;const gs=scheduledGoals(session,iso);if(!gs.length)return;const statuses=gs.map(g=>getEntry(iso,g.id)?.status||'pending');if(statuses.includes('missed'))setSessionEntry(iso,session.id,'missed');else if(statuses.every(x=>x==='done'))setSessionEntry(iso,session.id,'done');}
  function completeGoal(goalId){
    const found=goalById(goalId);if(!found)return;const {goal,session}=found;const status=getGoalStatus(goal);
    if(status==='done'){toast('This goal is already complete today.');return;}
    if(status!=='active'){toast(status==='missed'?'This time window has ended. Its streak has reset.':'This goal can only be completed inside its scheduled time window.',true);return;}
    const iso=localDate();setEntry(iso,goal.id,{status:'done',at:new Date().toISOString()});finalizeSessionDay(session,iso);
    if(!state.world.pieces.some(p=>p.goalId===goal.id&&p.date===iso))state.world.pieces.push({id:id(),date:iso,goalId:goal.id,sessionId:session.id,type:pieceType(goal.category)});
    maybeUnlockLandmark(session);
    syncNative();renderPage();
    const next=getTimelineBlocks().flatMap(b=>b.goals).filter(g=>getGoalStatus(g)==='active').sort((a,b)=>timeMinutes(a.startTime)-timeMinutes(b.startTime))[0];
    toast(next?`Promise kept. Next: ${next.title}. A new piece was added to your world.`:'Promise kept. A building piece was added to your world.');
    playWebChime('success');
  }
  function pieceType(category){return ({fitness:'tree',study:'lamp',work:'road',prayer:'garden',morning:'brick',food:'garden',health:'tree',custom:'brick'})[category]||'brick';}
  function maybeUnlockLandmark(session){
    const streak=sessionStreak(session);if(streak<(session.targetDays||30))return;
    if(state.world.landmarks.some(l=>l.sessionId===session.id))return;
    const index=state.world.landmarks.length,stage=stageForCount(index);
    state.world.landmarks.push({id:id(),sessionId:session.id,sessionName:session.name,completedAt:localDate(),stageName:stage.name,stageIndex:index,targetDays:session.targetDays||30});
    session.completedAt=localDate();session.active=false;
  }
  function archiveSession(sessionId){const s=sessionById(sessionId);if(!s)return;if(!confirm(`Archive “${s.name}”? Its streak history and world rewards will stay saved.`))return;reconcileMissedDays();if(!getSessionEntry(localDate(),s.id))setSessionEntry(localDate(),s.id,'off');s.active=false;s.archivedAt=localDate();syncNative();renderPage();toast('Session archived. Its history remains safe.');}
  function newChapter(sessionId){const old=sessionById(sessionId);if(!old)return;const chapter={id:id(),name:old.name+' · Chapter '+(state.sessions.filter(s=>s.name.startsWith(old.name)).length+1),startDate:localDate(),targetDays:old.targetDays,targetDate:addDays(localDate(),old.targetDays-1),active:true,createdAt:new Date().toISOString(),goals:(old.goals||[]).filter(g=>g.active!==false).map(g=>({...g,id:id(),createdDate:localDate(),active:true}))};state.sessions.push(chapter);syncNative();activePage='sessions';renderPage();toast('New chapter created. Previous history and landmark remain permanent.');}
  function seedSample(){
    if(state.sessions.some(s=>s.active!==false)){if(!confirm('Add a sample routine alongside your existing sessions?'))return;}
    const sampleStart=addDays(localDate(),1);
    const session={id:id(),name:'Morning Launch',startDate:sampleStart,targetDays:15,targetDate:addDays(sampleStart,14),active:true,createdAt:new Date().toISOString(),goals:[
      {id:id(),title:'Brush & get ready',category:'morning',startTime:'06:00',endTime:'06:15',days:[0,1,2,3,4,5,6],createdDate:sampleStart,active:true},
      {id:id(),title:'Prayer & reflection',category:'prayer',startTime:'06:15',endTime:'06:40',days:[0,1,2,3,4,5,6],createdDate:sampleStart,active:true},
      {id:id(),title:'Exercise',category:'fitness',startTime:'06:40',endTime:'07:20',days:[0,1,2,3,4,5,6],createdDate:sampleStart,active:true},
      {id:id(),title:'Breakfast',category:'food',startTime:'07:20',endTime:'07:50',days:[0,1,2,3,4,5,6],createdDate:sampleStart,active:true}
    ]};state.sessions.push(session);syncNative();activePage='today';state.activePage='today';renderPage();toast('Sample created. Change the times and goals to match your own day.');
  }
  function renderClock(){
    now=new Date();const top=$('#topClock');if(top)top.textContent=now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
    const focus=currentFocus(),target=focus.deadline===null?null:new Date(now.getFullYear(),now.getMonth(),now.getDate(),Math.floor(focus.deadline/60),focus.deadline%60).getTime();
    const cd=$('#heroCountdown');if(cd)cd.textContent=target?fmtCountdown(target-now.getTime()):'—';
    const msg=$('#heroMessage');if(msg){const mood=mascotMood(focus);msg.textContent=mascotComment(mood,focus);}
    $$('.time-block').forEach((el,i)=>{const blocks=getTimelineBlocks();const b=blocks[i];if(!b)return;const card=$('.block-card',el);const minute=minutesNow();const active=minute>=b.start&&minute<b.end;const urgent=b.goals.some(g=>getGoalStatus(g)==='active'&&timeMinutes(g.endTime)-minute<=10);const done=b.goals.every(g=>getEntry(localDate(),g.id)?.status==='done');card.classList.toggle('is-current',active&&!urgent&&!done);card.classList.toggle('is-urgent',urgent);card.classList.toggle('is-done',done);});
    if(activePage==='today'&&$('.timeline')){$$('.goal-row').forEach(row=>{const btn=$('[data-action="complete-goal"]',row);if(!btn)return;const found=goalById(btn.dataset.goal);if(!found)return;const s=getGoalStatus(found.goal);btn.disabled=s!=='active';btn.textContent=s==='active'?'Done ✓':s==='done'?'Completed':s==='missed'?'Missed · 0':`Starts ${formatTime(found.goal.startTime)}`;});}
    const reconcileKey=localDate()+'-'+now.getHours()+':'+now.getMinutes();
    if(reconcileKey!==lastReconcileMinute){lastReconcileMinute=reconcileKey;if(reconcileMissedDays()){syncNative();const y=window.scrollY;renderPage();window.scrollTo(0,y);return;}}
    runPwaAlerts();
  }
  function runPwaAlerts(){
    if(Native||!state.settings.webAlerts||!state.settings.notifications)return;
    const current=new Date();const minuteKey=`${localDate()}-${current.getHours()}:${current.getMinutes()}`;if(lastPwaAlertMinute===minuteKey)return;lastPwaAlertMinute=minuteKey;
    const gs=getTodayGoals(),m=current.getHours()*60+current.getMinutes();
    const events=[];
    for(const g of gs){if(getEntry(localDate(),g.id)?.status==='done')continue;const st=timeMinutes(g.startTime),en=timeMinutes(g.endTime),mid=Math.floor((st+en)/2);if(m===st)events.push({stage:'start',g});else if(m===mid)events.push({stage:'mid',g});else if(m===en-10)events.push({stage:'urgent',g});}
    for(const stage of ['start','mid','urgent']){
      const names=events.filter(e=>e.stage===stage).map(e=>e.g.title);
      if(names.length){
        const title=stage==='start'?'Time to begin':stage==='mid'?'Halfway check-in':'Final 10 minutes';
        sendWebNotification(title,names.join(' · '));
        if(state.settings.sound)playWebChime(stage);
        if(state.settings.vibration&&'vibrate'in navigator)navigator.vibrate(stage==='urgent'?[0,160,80,160,80,200]:[0,90,60,90]);
      }
    }
  }
  function sendWebNotification(title,body){if(!('Notification'in window)||Notification.permission!=='granted')return;try{new Notification(title,{body,icon:'./assets/icons/launcher-wake.png',tag:`forge-${title}-${localDate()}`});}catch{}}
  function playWebChime(kind){if(Native)return;try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const map={start:[660,880],mid:[520,690],urgent:[440,392,440],success:[660,784,988]};const tones=map[kind]||map.start;let t=ctx.currentTime;tones.forEach((freq,i)=>{const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.16,t+.02);gain.gain.exponentialRampToValueAtTime(.0001,t+.19);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.2);t+=.22;});setTimeout(()=>ctx.close(),1200);}catch{}}
  function enableAlerts(){
    if(Native){
      try{
        const p=nativeStatus();
        if(!p.notifications){Native.requestNotifications();toast('Allow notifications in the Android prompt, then tap this button again.');return;}
        if(!p.exactAlarms){Native.requestExactAlarms();toast('Allow Alarms & reminders in Android Settings, return here, then tap again.');return;}
        Native.syncState(JSON.stringify(state));renderPage();toast('Android reminders are enabled.');
      }catch(e){toast('Could not open Android reminder settings.',true);}
      return;
    }
    if('Notification'in window){Notification.requestPermission().then(p=>{state.settings.webAlerts=p==='granted';state.settings.notifications=p==='granted';syncNative();renderPage();toast(p==='granted'?'Browser notifications allowed while this page is active.':'Notification permission was not granted.');});}else toast('This browser does not support notifications.',true);
  }
  function testSound(){if(Native){try{Native.testNotification(state.settings.sound,state.settings.vibration);toast('Android test notification sent.');}catch{toast('Test notification failed.',true);}}else{playWebChime('urgent');toast('Web preview tone played. Android notification tones require the native app.');}}
  function updateWorldZoom(){const svg=$('#worldSvg');if(svg)svg.style.transform=`scale(${zoom})`;}
  function exportBackup(){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`forge-backup-${localDate()}.json`;a.click();URL.revokeObjectURL(a.href);toast('Backup downloaded. Keep it somewhere safe.');}
  async function importBackup(file){try{const text=await file.text();const incoming=parseState(text);if(!incoming||incoming.version!==3)throw new Error('This backup is not a compatible FORGE v3 file.');if(!confirm('Replace this device’s current routines and progress with the selected backup?'))return;state=incoming;reconcileMissedDays();syncNative();renderPage();toast('Backup restored.');}catch(e){toast(e.message||'Could not read the backup.',true);}finally{$('#importFile').value='';}}
  function renderOnLoad(){loadState();themeApply();renderPage();if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});}
  window.addEventListener('nativeResume',()=>{if(Native){try{state=parseState(Native.getSnapshot())||state;reconcileMissedDays();renderPage();}catch{}}});
  window.addEventListener('focus',()=>{if(Native){try{state=parseState(Native.getSnapshot())||state;reconcileMissedDays();renderPage();}catch{}}});
  renderOnLoad();tickTimer=setInterval(renderClock,1000);
})();
