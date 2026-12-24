'use strict';
const $=selector=>document.querySelector(selector);
const icons={
  pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
  reset:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',minus:'<path d="M4 12h16"/>',
  x:'<path d="m5 5 14 14M5 19 19 5"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.4"/>',
  arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  check:'<path stroke-width="2.7" d="m5 12 5 5 9-10"/>',
  layers:'<path d="m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  fit:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
  bypass:'<circle cx="5" cy="18" r="2.5"/><path d="M7.5 18H17a3 3 0 1 0 0-6H8a3 3 0 1 1 0-6h12m-3-3 3 3-3 3"/>',
  device:'<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>'
};
function icon(name) {
  return `<i aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></i>`;
}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const key='khvost-ryadom.demo.v1';
const {paths,sizes,places,compare}=Walk;
let state,warning='',timeout;
function save() {
  try {
    localStorage.setItem(key,JSON.stringify(state));
    if(warning==='memory')warning='';
  } catch {warning='memory'}
  const messages={
    memory:'Не удалось сохранить. Изменения доступны только до перезагрузки страницы.',
    corrupt:'Данные повреждены. Загружен новый локальный пример.',
    '':'Только в этом браузере. Обмена данными нет.'
  };
  $('#local').classList.toggle('error',!!warning);
  $('#local').innerHTML=icon(warning?'info':'device')+messages[warning];
}
function read() {
  try {
    const raw=localStorage.getItem(key);
    if(raw!==null){
      state=Walk.upgrade(JSON.parse(raw));
      if(!Walk.valid(state)) throw Error('format');
      save();return;
    }
  } catch (e) {warning=e.name==='SecurityError'?'memory':'corrupt'}
  state=Walk.seed(Date.now());
  save();
}
function say(msg){
  clearTimeout(timeout);
  $('#toast').textContent=msg;
  timeout=setTimeout(()=>$('#toast').textContent='',4200);
}
function count(n){
  const mod=n%10;
  return n+' '+(n%100>=11&&n%100<=14?'отметок':mod===1?'отметка':mod>1&&mod<5?'отметки':'отметок');
}
function age(mark,now) {
  const mins=Math.floor((now-mark.time)/60000);
  return mins<1?'<1':String(mins);
}
const dateFormat=new Intl.DateTimeFormat('ru-RU',{dateStyle:'short',timeStyle:'short'});
function seen(m,now){
  const mins=age(m,now);
  return dateFormat.format(m.time)+' · '+(mins==='<1'?'меньше минуты':mins+' мин')+' назад';
}
const loc=m=>places.findIndex(p=>p[1]===m.point[0]&&p[2]===m.point[1]);
const titleOf=m=>places[loc(m)][0];
const metres=r=>Math.round(r.length).toString().replace(/(\d)(\d{3})$/,'$1 $2')+' м';
$('#routes').innerHTML=paths.map((r,i)=>`
  <label class="card"><input type="radio" name="route" value="${i}"><span class="sample"></span>
    <strong>${r.name}</strong><span class="length">${metres(r)}</span>
    <span class="count">${icon('layers')}<span></span></span><span class="chosen">${icon('check')}Выбран</span>
    <span class="relation"></span></label>`).join('');
const scene=$('#scene'), atlas=$('#atlas'), pins=$('#pins');
const district=Art.base();
atlas.innerHTML=district+'<g id="zone" pointer-events="none"></g><g id="lines"></g>';
let current, groups, frame, zoom=1, dx=0, dy=0;
function lines(active,mini=false){
  const order=active===0?[1,0]:[0,1];
  return order.map(i=>{
    const d='M'+paths[i].points.join(' L');
    const w=mini?7:active===null?5:active===i?7:4;
    const stroke=i?'#ae401c':'#5143d6';
    const line=(color,width,extra='')=>`<path d="${d}" stroke="${color}" stroke-width="${width}" ${extra} ${mini?'':'vector-effect="non-scaling-stroke"'}/>`;
    return `<g fill="none" stroke-linejoin="round" stroke-linecap="round" data-route="${i}" style="cursor:pointer">
      ${line('#fff8e9',w+5)}${line(stroke,w,i?'stroke-dasharray="10 9"':'')}${line('transparent',18)}</g>`;
  }).join('');
}
function position(p) {
  return `left:${p[0]*frame.scale+frame.x}px;top:${p[1]*frame.scale+frame.y}px`;
}
function layout(){
  const w=scene.clientWidth,h=scene.clientHeight;
  const pad=w<550?45:74;
  const unit=Math.min((w-pad*2)/625,(h-(w<550?160:213))/490);
  const scale=unit*zoom;
  const bound=(offset,span,size)=>Math.max(-Math.max(0,(span-size)/2),Math.min(Math.max(0,(span-size)/2),offset));
  dx=bound(dx,scale*950,w);
  dy=bound(dy,scale*800,h);
  const x=w/2-485*scale+dx,y=h/2-433*scale+dy+(w<550?10:6);
  scene.classList.toggle("compact",scale<.75);frame={x,y,scale};
  atlas.setAttribute('viewBox',[-x/scale,-y/scale,w/scale,h/scale].join(' '));
  for(const el of pins.children)el.style.cssText=position(el.xy);
  $('#minus').disabled=zoom===1;
  $('#plus').disabled=zoom>=3;
  scene.classList.toggle('zoom',zoom>1);
  $('#scale').style.width=(scale<.8?100:50)*scale+'px';
  $('#scale').textContent=scale<.8?'200 м':'100 м';
}
function fit(){zoom=1;dx=dy=0;layout()}
$('#fit').onclick=fit;
$('#minus').onclick=()=>{zoom=Math.max(1,zoom-.5);if(zoom===1)fit();else layout()};
$('#plus').onclick=()=>{zoom=Math.min(3,zoom+.5);layout()};
new ResizeObserver(layout).observe(scene);
let drag,dragged=false;
scene.onpointerdown=e=>{
  dragged=false;
  if(zoom>1&&!e.target.closest('button'))drag=[e.clientX,e.clientY,dx,dy];
};
scene.onpointermove=e=>{
  if(!drag)return;
  const x=e.clientX-drag[0],y=e.clientY-drag[1];
  if(Math.hypot(x,y)<5&&!dragged)return;
  dragged=true;
  scene.setPointerCapture(e.pointerId);
  dx=drag[2]+x;dy=drag[3]+y;layout();
};
scene.onpointerup=scene.onpointercancel=()=>drag=null;
atlas.onclick=e=>{
  if(dragged)return;
  const line=e.target.closest('[data-route]');
  if(line)change({selected:Number(line.dataset.route)});
};
function renderPins(now){
  const focus=document.activeElement?.dataset.group;
  pins.replaceChildren();
  groups=new Map();
  for(const m of current.visible) {
    const id=m.point.join(',');
    if(!groups.has(id)) groups.set(id,[]);
    groups.get(id).push(m);
  }
  function insert(el,xy){el.xy=xy;pins.append(el)}
  for(const [id,list] of groups) {
    const chosen=list.includes(current.target);
    const m=chosen?current.target:list[0],btn=document.createElement('button');
    btn.className=[0,8].includes(loc(m))?'pin at-end':'pin';
    btn.dataset.group=id;
    btn.dataset.place=loc(m);
    btn.onfocus=()=>{
      if(zoom>1 && btn.matches(':focus-visible')){
        const a=btn.getBoundingClientRect(), b=scene.getBoundingClientRect();
        if(a.top<b.top+80 || a.bottom>b.bottom-110 || a.left<b.left+25 || a.right>b.right-25)fit();
      }
    };
    btn.classList.toggle('priority-pin',chosen);
    const info=`${titleOf(m)}, ${count(list.length)}. ${sizes[m.size]} собака, видели ${seen(m,now)}${chosen?'. Выбрана зона обхода':''}`;
    btn.setAttribute('aria-label',info);
    btn.title=info;
    const value=document.createElement('span');
    value.textContent=age(m,now);
    btn.append(value);
    if(list.length>1)btn.insertAdjacentHTML('beforeend','<sup>'+list.length+'</sup>');
    btn.onclick=()=>showMarks(list,titleOf(m));
    insert(btn,m.point);
    if(id===focus)btn.focus({preventScroll:true});
  }
  for(const i of [0,1]){
    const el=document.createElement('div'),point=paths[0].points.at(i?-1:0);
    el.className='terminal';
    el.classList.toggle('in-zone',current.target?.point.join(',')===point.join(','));
    el.innerHTML=i?'<b>Б</b><small>Липовый мост</small>':'<b>А</b><small>Площадь</small>';
    insert(el,point);
  }
  layout();
}
let lostChoice=null;
function renderPriority(now,previousMinutes) {
  const {target,lost}=current;
  if(lost) {
    lostChoice={id:state.targetId,lost,previousMinutes};
    state.targetId=null;
    save();
  }
  $('#priority').hidden=state.goal!=='avoid';
  $('#target').hidden=!target;
  $('#pick').hidden=!!target;
  $('#loss').hidden=!lostChoice;
  if(lostChoice) {
    const {id,lost}=lostChoice;
    const m=state.marks.find(mark=>mark.id===id);
    const messages={
      removed:'Выбранная отметка удалена.',
      future:'Время отметки позже времени устройства.',
      expired:'Отметке больше трёх часов.',
      period:'Отметка вне выбранного периода.',
      size:'Размер собаки не подходит под фильтр.'
    };
    $('#loss span').textContent=messages[lost]+' Приоритет снят.'+(state.selected!=null?' Ручной выбор сохранён.':'');
    const minimum=lost==='period'?Math.max(state.minutes,lostChoice.previousMinutes):state.minutes;
    const period=m && [15,30,60,180].find(n=>n>=minimum && now-m.time<=n*60000);
    const restore=$('#restore');
    restore.hidden=!period || m.time>now;
    if(!restore.hidden) {
      const size=state.size===m.size?state.size:'all';
      const duration={15:'15 минут',30:'30 минут',60:'час',180:'3 часа'}[period];
      restore.textContent='Вернуть отметку · '+(size==='all'?'все размеры, ':'')+'за '+duration;
      restore.onclick=()=>change({targetId:id,minutes:period,size});
    }
  }
  $('#zone').replaceChildren();
  if(target){
    $('#target strong').textContent='Обойти · '+titleOf(target);
    $('#target small').textContent=sizes[target.size]+' · '+seen(target,now);
    const [x,y]=target.point;
    $('#zone').innerHTML=`<circle cx="${x}" cy="${y}" r="${Walk.radius/Walk.metresPerUnit}" fill="#ffbf3f" fill-opacity=".78" stroke="#191d38" stroke-width="2" vector-effect="non-scaling-stroke"/>`;
  }
}
function explain() {
  const {selected,counts,visible,best,hits}=current;
  const diff=Math.abs(counts[1]-counts[0]);
  const delta=Math.round(Math.abs(paths[0].length-paths[1].length));
  const shorter=`«Через парк» короче на ${delta} м.`;
  let reason;
  if(best===null){
    if(hits)reason=hits[0]?'Оба пути проходят рядом. Среди этих вариантов обхода нет.':'Оба пути в стороне от отметки.';
    else reason=visible.length?'У путей поровну отметок.':'По этим фильтрам отметок нет.';
    reason+=' '+shorter;
    if(hits && diff)reason+=` У парка на ${count(diff).replace(/отметка$/,'отметку')} ${counts[0]>counts[1]?'больше':'меньше'}.`;
  } else {
    const other=1-best;
    const farther=paths[best].length>paths[other].length;
    const length=`на ${delta} м ${farther?'длиннее':'короче'}`;
    const difference=diff?`на ${count(diff).replace(/отметка$/,'отметку')} ${counts[best]>counts[other]?'больше':'меньше'}`:'столько же отметок';
    reason=hits ? `«${paths[best].name}» проходит в стороне и ${length}. Рядом ${difference}.`
      : `«${paths[best].name}» — ${difference} в пределах ${Walk.radius} м. Путь ${length}.`;
  }
  if(state.selected!==null)reason+=` Вы выбрали «${paths[selected].name}» вручную.`;
  return reason;
}
function render(previousMinutes=state.minutes){
  const now=Date.now();
  current=compare(state,now);
  const {selected,counts,visible,hits,target}=current;
  for (const name of ['goal','size']) $(`input[name=${name}][value="${state[name]}"]`).checked=true;
  $('#fresh').value=state.minutes;
  renderPriority(now,previousMinutes);
  document.querySelectorAll('.card').forEach((el,i)=>{
    el.querySelector('input').checked=i===selected;
    el.querySelector('.count span').textContent=count(counts[i]);
    el.querySelector('.relation').textContent=hits?(hits[i]?'Проходит рядом':'В стороне от отметки'):'';
  });
  const reason=explain();
  if($('#reason').textContent!==reason)$('#reason').textContent=reason;
  $('#auto').hidden=state.selected===null;
  $('#consent').hidden=state.goal!=='meet';
  $('#list span').textContent=count(visible.length);
  $('#key').innerHTML=visible.length?
    `<span><img src="assets/icon-age.svg" alt="">Минут с момента наблюдения</span>${target?'<span class="zone-key">Зона 50 м</span>':''}`:
    '<span>Нет отметок по фильтрам</span>';
  $('#lines').innerHTML=lines(selected);
  renderPins(now);
}
function change(patch){
  const previousMinutes=state.minutes;
  if('targetId' in patch || 'marks' in patch || 'minutes' in patch || 'size' in patch)lostChoice=null;
  Object.assign(state,patch);
  render(previousMinutes);save();
}
$('#auto').onclick=()=>change({selected:null});
$('#clear').onclick=()=>{change({targetId:null});$('#pick').focus()};
document.querySelector('.planner').onchange=e=>{
  const el=e.target;
  if(el.name==='route')change({selected:Number(el.value)});
  else if(el.id==='fresh')change({minutes:Number(el.value)});
  else if(el.name==='size')change({size:el.value});
  else if(el.name==='goal'){
    if(state.targetId!=null)say('Цель изменилась. Выбор места снят.');
    change({goal:el.value,selected:null,targetId:null});
  }
};
const modal=$('dialog');
function openBox(title,html){
  $('#title').textContent=title;
  $('#content').innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  $('#close').focus({preventScroll:true});
}
$('#close').onclick=()=>modal.close();
const cancel='<button type="button" class="secondary" id="cancel">Отмена</button>';
$('#how').onclick=()=>openBox('Как сравниваем маршруты',`
  <p>Считаем отметки выбранного размера и давности в пределах 50 м от ближайшего отрезка пути, включая концы. У площади и моста запись попадает в оба счётчика. 50 м — условный радиус на схеме, а не совет о дистанции между собаками.</p>
  <p><strong>Найти компанию</strong> выделяет путь с большим числом отметок, <strong>Обойти зоны</strong> — с меньшим. При равенстве показываем более короткий. Меньший счёт не гарантирует обход всех мест.</p>
  <p><strong>Обойти это место.</strong> В режиме обхода откройте отметку на карте или в списке. Жёлтый круг покажет зону именно этой записи. Если один путь проходит в стороне, выделим его независимо от счёта. Если оба рядом или оба в стороне, выбор за вами.</p>
  <p>Длина — сумма отрезков, округлённая до метра. Толстая линия и галочка показывают выбранный путь. Нажмите на карточку или линию для ручного выбора.</p>
  <p>Число на метке — сколько минут назад видели собаку. «&lt;1» — меньше минуты. В группе показана давность выбранной записи, а без выбора — последней. В маленьком кружке указано число записей. Одну собаку могли отметить несколько раз.</p>
  <p>Наблюдение не означает согласия на встречу. Размер не говорит об опасности. Пустая карта не подтверждает отсутствие собак или безопасность.</p>
  <p class="hint">Район и исходные данные вымышлены. Ваши отметки не видны другим людям.</p>`);
$('#reset').onclick=()=>{
  openBox('Сбросить демо?',`<p>Ваши отметки в этом браузере будут удалены. Вернутся исходные фильтры, масштаб и девять вымышленных наблюдений с обновлённым временем.</p>
    <div class="dialog-actions">${cancel}<button class="danger" id="confirm">Сбросить демо</button></div>`);
  $('#cancel').onclick=()=>modal.close();
  $('#confirm').onclick=()=>{
    lostChoice=null;state=Walk.seed(Date.now());warning='';save();modal.close();fit();render();
    say(warning?'Сброс только до перезагрузки. Не удалось сохранить.':'Демо сброшено');
  };
};
function showMarks(list,title){
  const now=Date.now(), avoid=state.goal==='avoid';
  const hint=!list.length?'Совпадений нет. Попробуйте другой размер или более длительный период.':
    avoid?'Выберите наблюдение для сравнения путей.'+(state.selected!==null?' Новый приоритет включит автоматический выбор пути.':''):
    'Наблюдение не означает согласия на встречу. Для обхода места выберите цель «Обойти зоны».';
  openBox(title,`<p class="hint">${hint}</p>`+
    list.map((m,i)=>{
      const near=paths.filter(r=>Walk.near(r,m.point)).map(r=>r.name).join(' и ')||'В стороне от обоих путей';
      return `<article class="item"><strong>${titleOf(m)}</strong> · ${sizes[m.size]} собака
        <small>Видели ${seen(m,now)} · ${m.own?'Ваша отметка':'Демо'}</small>
        <small>${near}</small>
        <div class="item-actions">${avoid?`<button class="secondary" data-avoid="${i}">${icon('bypass')}${state.targetId===m.id?'Снять выбор':'Обойти это место'}</button>`:''}
        ${m.own?`<button class="link" data-remove="${i}">Удалить</button>`:''}</div></article>`;
    }).join('')+'<p class="hint">Данные вымышлены. Даже свежая отметка описывает прошлое. Собака могла уйти.</p>');
  document.querySelectorAll('[data-avoid]').forEach(btn=>btn.onclick=()=>{
    const m=list[btn.dataset.avoid];
    modal.close();
    fit();
    change(state.targetId===m.id?{targetId:null}:{targetId:m.id,selected:null});
    $('.comparison').focus({preventScroll:true});
    if(matchMedia('(max-width:850px)').matches) {
      const map=$('.drawing').getBoundingClientRect();
      window.scrollBy(0,Math.max(map.top,map.bottom-window.innerHeight*0.48));
    } else $('.comparison').scrollIntoView({block:'nearest'});
  });
  document.querySelectorAll('[data-remove]').forEach(btn=>btn.onclick=()=>{
    const target=list[btn.dataset.remove];
    openBox('Удалить отметку?',`<p>${titleOf(target)} · ${sizes[target.size]} собака</p><div class="dialog-actions">${cancel}<button id="confirm" class="danger">Удалить</button></div>`);
    $('#cancel').onclick=()=>showMarks(list,title);
    $('#confirm').onclick=()=>{
      modal.close();change({marks:state.marks.filter(m=>m!==target)});
      say(warning==='memory'?'Не удалось сохранить удаление после перезагрузки.':'Отметка удалена');
    };
  });
}
$('#list').onclick=()=>showMarks(current.visible,'Отметки на карте');
$('#pick').onclick=()=>$('#list').click();
$('#add').onclick=()=>{
  const choices=places.map(([name],i)=>`<option value="${i}">${i+1}. ${name}</option>`).join('');
  openBox('Добавить отметку',`
    <form>
    <div id="inset">
      <svg viewBox="90 156 780 568" preserveAspectRatio="none" aria-hidden="true">${district}${lines(current.selected,true)}</svg>
      ${places.map(([name,x,y],i)=>`<button class="place" type="button" title="${name}" aria-label="${i+1}. ${name}" style="left:${(x-90)/7.8}%;top:${(y-156)/5.68}%">${i+1}</button>`).join('')}
    </div>
    <label for="where" class="field">Где видели собаку?</label>
    <div class="select"><select required id="where"><option value="">Место на схеме или в списке</option>${choices}</select></div>
    <fieldset><legend class="field">Примерный размер</legend>
      <div class="choices">${Object.entries(sizes).map(([k,v])=>`<label><input type="radio" name="dog" value="${k}" required>${v}</label>`).join('')}</div>
    </fieldset>
    <label for="when" class="field">Когда видели?</label>
    <div class="select"><select id="when">
      <option value="0">Только что</option><option value="5">5 минут назад</option><option value="15">15 минут назад</option>
      <option value="30">30 минут назад</option><option value="60">Час назад</option><option value="120">2 часа назад</option>
    </select></div>
    <p class="hint" id="note" role="status"></p>
    <div class="dialog-actions">${cancel}<button type="submit" class="primary">Добавить</button></div>
    </form>`);
  $('#cancel').onclick=()=>modal.close();
  const form=$('#content form'),where=$('#where'),when=$('#when');
  const buttons=Array.from(document.querySelectorAll('.place'));
  function update(){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(where.value===String(i))));
    const size=form.elements.dog.value;
    const hidden=(size&&state.size!=='all'&&size!==state.size)||Number(when.value)>=state.minutes;
    const time=Date.now()-Number(when.value)*60000;
    $('#note').textContent='Видели '+seen({time},Date.now())+'. '+(hidden?'Фильтры могут скрыть эту отметку. После добавления покажем все размеры за 3 часа.':
      warning==='memory'?'Хранилище недоступно. Только до перезагрузки.':'Отметку увидите только вы в этом браузере.');
  }
  form.onchange=update;
  buttons.forEach((btn,i)=>btn.onclick=()=>{where.value=i;update()});
  update();
  form.onsubmit=e=>{
    e.preventDefault();
    const size=form.elements.dog.value;
    if(!where.value||!size)return;
    const id=state.marks.reduce((max,m)=>Math.max(max,m.id),-1)+1;
    const mark={id,size,own:true,time:Date.now()-Number(when.value)*60000,point:places[Number(where.value)].slice(1)};
    const expand=(state.size!=='all'&&size!==state.size)||Number(when.value)>=state.minutes;
    modal.close();fit();
    change({marks:[mark,...state.marks],...(expand?{size:'all',minutes:180}:{})});
    say(warning==='memory'?'Добавлено только до перезагрузки. Сохранение недоступно.':
      expand?'Отметка добавлена. Показаны все размеры за 3 часа.':'Отметка добавлена в этом браузере');
  };
};
modal.addEventListener('close',()=>render());
read();
render();
setInterval(()=>{if(!modal.open&&!document.hidden)render()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!modal.open)render()});



