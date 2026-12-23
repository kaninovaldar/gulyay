const planner=document.querySelector('#planner')
let returnView=null
const moscowNow=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T')
const tripTime=value=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value+':00+03:00'))
function planButton(i){
 return '<button class="primary" data-trip="'+i+'" onclick="plan('+i+')">'+(state.trips[i]?'Выезд · '+tripTime(state.trips[i]):'Запланировать')+'</button>'
}
function plan(i){
 const p=places[i],old=state.trips[i]
 planner.innerHTML=`<form><h2>${p.name}</h2><p>${p.address} · ${p.hours}</p>
 <label>Дата и время выезда по Москве<input name="departure" type="datetime-local" max="9999-12-31T23:59" required min="${moscowNow()}" value="${old||''}"></label>
 <small>План сохранится в профиле на этом устройстве. Проверьте время в пути и часы работы перед выездом.</small>
 <div class="row"><button type="button" onclick="planner.close()">Отмена</button><button class="on">Сохранить</button></div>
 ${old?'<button class="remove" type="button">Убрать из планов</button>':''}</form>`
 const form=planner.querySelector('form')
 function update(value){
  if(value)state.trips[i]=value
  else delete state.trips[i]
  save();planner.close()
  document.querySelectorAll('[data-trip="'+i+'"]').forEach(el=>el.outerHTML=planButton(i))
  if(!dialog.open&&page===4)render()
  if(dialog.open)$('#slide'+i+' [data-trip]').focus({preventScroll:true})
 }
 form.onsubmit=e=>{
  e.preventDefault()
  const input=form.elements.departure
  input.min=moscowNow()
  if(input.reportValidity())update(input.value)
 }
 if(old)form.querySelector('.remove').onclick=()=>update('')
 planner.showModal()
}
function agenda(){
 const ids=Object.keys(state.trips).filter(id=>places[id]).sort((a,b)=>state.trips[a].localeCompare(state.trips[b]))
 if(!ids.length)return '<h2>Планы</h2><p>Самое время придумать, куда сходить!</p>'+btn('Выбрать место','go(1)',true)
 return '<section class="agenda"><h2>Планы</h2>'+ids.map(id=>{
 const p=places[id]
 return `<div class="itinerary"><button onclick="items=[places[${id}]];openFeed(${id})">${photo(p)}<span><b>${p.name}</b><small>${state.trips[id]<moscowNow()?'Прошедший выезд':'Выезд'} · ${tripTime(state.trips[id])} мск</small></span></button><button aria-label="Изменить план · ${p.name}" onclick="plan(${id})">•••</button></div>`
 }).join('')+'</section>'
}
function locate(i){
 if(page!==2){
  const filters=Array.from(main.querySelectorAll('#query,select')).map(el=>[el.id,el.value])
  returnView={page,filters,mode,collection,mapMode,y:pageScroller().scrollTop}
 }
 dialog.close()
 page=2;focusPlace=i;mapMode=false;render();pageScroller().scrollTo(0,0)
}
function backToList(){
 const prev=returnView
 if(!prev){go(0);return}
 page=prev.page;mode=prev.mode;collection=prev.collection;mapMode=prev.mapMode
 focusPlace=null;returnView=null;render()
 if(page===1){
  for(const [key,value] of prev.filters)$('#'+key).value=value
  search()
 }
 pageScroller().scrollTo(0,prev.y)
 document.querySelector('[data-place="'+originId+'"]')?.focus({preventScroll:true})
}
function mapPanel(p){
 return `<section class="pinPanel"><button onclick="openFeed(${p.i})">${photo(p)}<span><b>${p.name}</b><small>${p.address} · м. ${p.metro}</small></span></button><div class="row"><a class="on" target="_blank" rel="noopener" href="${route(p)}">Маршрут ↗</a>${planButton(p.i)}</div></section>`
}
