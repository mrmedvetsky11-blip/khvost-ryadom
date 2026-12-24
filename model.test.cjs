const test=require('node:test');
const assert=require('node:assert/strict');
const w=require('./model.js');
const now=1800000000000;
const [park,river]=w.paths;
const sample=overrides=>w.compare({...w.seed(now),...overrides},now);
test('Связные пути с общими концами и измеримой длиной',()=>{
  assert.deepEqual(park.points[0],river.points[0]);
  assert.deepEqual(park.points.at(-1),river.points.at(-1));
  assert.deepEqual(w.paths.map(r=>Math.round(r.length)),[1683,1743]);
  w.paths.forEach(r=>r.points.slice(1).forEach((p,i)=>assert.ok(w.distance(p,r.points[i])>0)));
});
test('Учитывается весь отрезок и включается граница 50 м',()=>{
  const r={points:[[10,50],[210,50]]};
  assert.ok(w.near(r,[110,75]));
  assert.ok(!w.near(r,[110,75.01]));
  assert.ok(w.near(r,[235,50]));
  assert.ok(!w.near(r,[236,50]));
});
test('Обе цели при одинаковом наборе отметок',()=>{
  assert.equal(sample().visible.length,7);
  assert.deepEqual(sample().counts,[4,2]);
  assert.equal(sample().selected,0);
  assert.equal(sample({goal:'avoid'}).selected,1);
  assert.equal(sample({goal:'avoid',selected:0}).selected,0);
});
test('Размер, время, равный счёт и пустой результат',()=>{
  assert.deepEqual(sample({size:'s'}).counts,[1,1]);
  assert.equal(sample({size:'s'}).best,null);
  assert.deepEqual(sample({size:'l',minutes:15}).counts,[0,0]);
  assert.equal(sample({size:'l',minutes:15}).visible.length,0);
  assert.deepEqual(sample({minutes:180}).counts,[5,4]);
});
test('Начало и конец считаются у обоих путей, лужайка ни у одного',()=>{
  const marks=[0,8,9].map(i=>({size:'s',time:now,point:w.places[i].slice(1)}));
  assert.deepEqual(sample({marks}).counts,[2,2]);
});
test('Два наблюдения в одной точке остаются разными',()=>{
  const m={size:'l',time:now,point:w.places[1].slice(1)};
  assert.deepEqual(sample({marks:[m,{...m}]}).counts,[2,0]);
});
test('Будущее и просроченные данные исключены, точная граница включена',()=>{
  const marks=[now+1,now-3600000,now-3600001].map(time=>({size:'s',time,point:[204,562]}));
  assert.equal(sample({marks}).visible.length,1);
  assert.equal(sample({marks}).visible[0].time,now-3600000);
  assert.equal(w.compare(w.seed(now),now+4*3600000).visible.length,0);
});
test('Разбор сохранённого состояния и повреждённые данные',()=>{
  assert.equal(w.valid(JSON.parse(JSON.stringify(w.seed(now)))),true);
  for(const bad of [null,{},[],{...w.seed(now),goal:'none'},{...w.seed(now),marks:[{size:'bad'}]},
    {...w.seed(now),marks:[{...w.seed(now).marks[0],point:[NaN,1]}]}])assert.ok(!w.valid(bad));
});
function pick(place,patch={}) {
  const state={...w.seed(now),goal:'avoid',...patch};
  const target=state.marks.find(m=>w.distance(m.point,w.places[place].slice(1))===0);
  return w.compare({...state,targetId:target.id},now);
}
test('Спуск важнее счёта, обход через парк короче',()=>{
  const result=pick(7);
  assert.deepEqual(result.counts,[4,2]);
  assert.deepEqual(result.hits,[false,true]);
  assert.equal(result.best,0);
  assert.equal(result.selected,0);
  assert.deepEqual(w.paths.map(r=>Math.round(w.distanceToPath(r,result.target.point))),[420,3]);
  assert.equal(Math.round(park.length-river.length),-60);
});
test('Фонтан, более длинный обход и независимый ручной выбор',()=>{
  const result=pick(2,{selected:0});
  assert.deepEqual(result.hits,[true,false]);
  assert.deepEqual(w.paths.map(r=>Math.round(w.distanceToPath(r,result.target.point))),[3,634]);
  assert.equal(result.best,1);
  assert.equal(result.selected,0);
  assert.equal(Math.round(river.length-park.length),60);
});
test('У моста или площади нет обхода, на лужайке оба пути в стороне',()=>{
  for(const i of [0,8,9]) {
    const marks=w.seed(now).marks;
    if(i!==9)marks.push({id:10,size:'l',own:true,time:now,point:w.places[i].slice(1)});
    const result=pick(i,{marks:[...marks].reverse()});
    assert.deepEqual(result.hits,[i!==9,i!==9]);
    assert.deepEqual(result.counts,i===9?[4,2]:[5,3]);
    assert.equal(result.best,null);
    assert.equal(result.selected,null);
    assert.equal(pick(i,{marks:[...marks].reverse(),selected:1}).selected,1);
  }
});
test('Отсев по времени, размеру и удаление не подменяют запись другой в той же точке',()=>{
  const state={...w.seed(now),goal:'avoid',minutes:15,selected:0};
  const old=state.marks[1];
  state.targetId=old.id;
  state.marks.unshift({...old,id:99,time:now});
  const reason=(patch={})=>{
    const result=w.compare({...state,...patch},now);
    assert.equal(result.target,null);
    assert.equal(result.selected,0);
    return result.lost;
  };
  assert.equal(reason(),'period');
  assert.equal(reason({minutes:60,size:'l'}),'size');
  assert.equal(reason({marks:state.marks.filter(m=>m!==old)}),'removed');
  assert.equal(reason({goal:'meet'}),null);
  assert.equal(w.compare(state,now+4*3600000).lost,'expired');
  assert.equal(w.compare({...state,minutes:60},now).target,old);
});
test('Переход со старого хранилища, восстановление и проверка идентификаторов',()=>{
  const s=w.seed(now);
  delete s.targetId;
  s.marks.forEach(m=>delete m.id);
  const migrated=w.upgrade(s);
  assert.ok(w.valid(migrated));
  const saved={...migrated,goal:'avoid',targetId:migrated.marks[1].id};
  assert.ok(w.valid(saved));
  assert.deepEqual(w.compare(w.upgrade(JSON.parse(JSON.stringify(saved))),now).hits,[true,false]);
  assert.ok(!w.valid({...saved,targetId:99}));
  assert.ok(!w.valid({...saved,goal:'meet'}));
  assert.ok(!w.valid({...saved,marks:[...saved.marks,saved.marks[0]]}));
});
