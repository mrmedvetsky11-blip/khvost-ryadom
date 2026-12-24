// Coordinates are in diagram units. One unit represents two demo metres.
const Walk = (() => {
  const start = [204, 562], finish = [794, 235];
  const paths = [
    {name: 'Через парк', points: [start,[175,476],[306,412],[363,288],[460,238],[538,286],[643,235],finish]},
    {name: 'Вдоль реки', points: [start,[254,651],[415,605],[525,610],[646,550],[733,447],[755,325],finish]}
  ];
  const sizes = {s:'Маленькая', m:'Средняя', l:'Большая'};
  const places = [
    ['Площадь', ...start], ['Западная аллея', 264,441], ['Фонтан', 362,287],
    ['Северная аллея', 484,254], ['Кафе «Лист»', 650,232],
    ['Южная аллея', 359,621], ['Набережная', 607,570],
    ['Спуск к реке', 735,445], ['Липовый мост', ...finish], ['Лужайка', 468,449]
  ];
  const radius = 50;
  const metresPerUnit=2;
  const distance = (a,b) => metresPerUnit * Math.hypot(a[0]-b[0], a[1]-b[1]);
  function segments(route,fn) {
    return route.points.slice(1).map((b,i)=>fn(route.points[i],b));
  }
  function distanceToPath(route,p) {
    return Math.min(...segments(route, ([x,y],[u,v])=>{
      const dx=u-x, dy=v-y;
      const t=Math.max(0, Math.min(1, ((p[0]-x)*dx+(p[1]-y)*dy)/(dx*dx+dy*dy)));
      return distance(p,[x+t*dx,y+t*dy]);
    }));
  }
  const near=(route,p)=>distanceToPath(route,p)<=radius;
  paths.forEach(r=>r.length=segments(r,distance).reduce((a,b)=>a+b,0));
  const seed = now => ({
    goal:'meet', size:'all', minutes:60, selected:null, targetId:null,
    marks:[
      [1,'s',8],[2,'m',19],[3,'l',37],[4,'m',5],
      [5,'l',24],[7,'s',12],[9,'m',46],[6,'m',91],[8,'l',135]
    ].map(([i,size,min],id)=>({id,point:places[i].slice(1),size,time:now-min*60000,own:false}))
  });
  // The original v1 format had no IDs. Identical observations must remain distinct.
  function upgrade(s) {
    if(s && !Object.hasOwn(s,'targetId') && Array.isArray(s.marks)
      && s.marks.every(m=>m && !Object.hasOwn(m,'id'))){
      return {...s,targetId:null,marks:s.marks.map((m,id)=>({...m,id}))};
    }
    return s;
  }
  function exclusion(m,state,now) {
    if(!m)return 'removed';
    if(m.time>now)return 'future';
    if(now-m.time>180*60000)return 'expired';
    if(now-m.time>state.minutes*60000)return 'period';
    if(state.size!=='all'&&m.size!==state.size)return 'size';
    return null;
  }
  function compare(state,now) {
    const visible=state.marks.filter(m=>!exclusion(m,state,now)).sort((a,b)=>b.time-a.time);
    const counts=paths.map(r=>visible.filter(m=>near(r,m.point)).length);
    const requested=state.goal==='avoid' && state.targetId!=null;
    const mark=requested && state.marks.find(m=>m.id===state.targetId);
    const lost=requested ? exclusion(mark,state,now) : null;
    const target=mark && !lost ? mark : null;
    const hits=target && paths.map(r=>near(r,target.point));
    // With a priority, equal outcomes do not imply a recommendation.
    let best=null;
    if(hits) {
      if(hits[0]!==hits[1])best=hits[0]?1:0;
    } else if(counts[0]!==counts[1]) {
      best=Number(state.goal==='meet' ? counts[1]>counts[0] : counts[1]<counts[0]);
    }
    const selected=state.selected ?? best ?? (target?null:0);
    return {visible,counts,best,selected,target,hits,lost};
  }
  function valid(s) {
    return !!s && ['meet','avoid'].includes(s.goal) && ['all','s','m','l'].includes(s.size)
      && [15,30,60,180].includes(s.minutes) && [null,0,1].includes(s.selected)
      && Array.isArray(s.marks) && s.marks.every(m=>m && typeof m.own==='boolean'
        && Number.isSafeInteger(m.id) && m.id>=0
        && Number.isSafeInteger(m.time) && m.time>0 && m.time<8640000000000000
        && Object.hasOwn(sizes,m.size) && typeof m.size==='string' && Array.isArray(m.point)
        && m.point.length===2 && places.some(([,x,y])=>x===m.point[0]&&y===m.point[1]))
      && new Set(s.marks.map(m=>m.id)).size===s.marks.length
      && (s.targetId===null || (s.goal==='avoid' && s.marks.some(m=>m.id===s.targetId)));
  }
  return {paths,sizes,places,radius,metresPerUnit,near,seed,compare,valid,upgrade,distance,distanceToPath};
})();
if(typeof module!=='undefined') module.exports=Walk;


