const $=s=>document.querySelector(s), main=$('main'), dialog=$('dialog')
const pageScroller=()=>matchMedia('(max-width:1049px)').matches?main:document.scrollingElement
const tabs=['Главная','Поиск','Карта','Избранное','Профиль']
const icons=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22','M2 5L9 2 15 5 22 2V19L15 22 9 19 2 22ZM9 2V19M15 5V22','M5 3H19V22L12 17 5 22Z','M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M3 21Q4 14 12 14T21 21']
const groups=['Сейчас в тренде','Для свиданий','На выходных','Где поесть']
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let state={trips:{},saved:[],visited:[],collections:[],notes:{}}
try{Object.assign(state,restore(localStorage.walkMoscow||'{}'))}catch{}
function save(){try{localStorage.walkMoscow=JSON.stringify(state)}catch{alert('Сохранение недоступно. Данные останутся до закрытия страницы.')}}
let page=0,group=0,items=[],collection=-1,mapMode=false,map,focusPlace,mode=0
const author=p=>['Выходной в городе','Москва пешком',p.name][p.i%3]
const toggle=(list,i)=>list.includes(i)?list.splice(list.indexOf(i),1):list.push(i)
const btn=(label,action,on=false)=>`<button onclick="${action}" class="${on?'on':''}">${esc(label)}</button>`
const strip=(labels,active,action)=>'<div class="tabs">'+labels.map((v,i)=>btn(v,action(i),active===i).replace('<button ',active>=0?'<button aria-pressed="'+(active===i)+'" ':'<button ')).join('')+'</div>'
const photo=p=>`<img width="720" height="960" loading="${p.i<4?'eager':'lazy'}" src="${p.photo}" alt="" onerror="this.replaceWith('Фото недоступно')">`
const heart = '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21"><path d="M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12Z" stroke="currentColor" stroke-width="1.8"/></svg>'
function grid(list){
 items=list
 return '<div class="grid">'+list.map(p=>`<article class="tile">
 <button class="card" data-place="${p.i}" onclick="openFeed(${p.i})">
 <span class="pic">${photo(p)}<span>${page===0&&nowOnly?(p.hours==='Круглосуточно'?'24 часа':'До 24:00'):p.type}</span></span>
 <strong>${p.name}</strong><small><span class="metroIcon" aria-hidden="true">М</span><span class="sr">Метро </span>${p.metro}</small>${p.paid&&page===1&&$('#cost')?.value==='Платно'?'<small>По билету · '+p.paid+'</small>':''}</button>
 <button class="heart" aria-label="В избранное · ${p.name}" aria-pressed="${state.saved.includes(p.i)}" onclick="quickSave(this,${p.i})">${heart}</button></article>`).join('')+'</div>'
}
let noticeTimer
function quickSave(el,i){
 favorite(i)
 const added=state.saved.includes(i)
 el.setAttribute('aria-pressed',added)
 $('#status').textContent=added?'Добавлено в избранное':'Удалено из избранного'
 clearTimeout(noticeTimer)
 noticeTimer=setTimeout(()=>$('#status').textContent='',1800)
 if(page===3 || (page===4 && profileTab===0)){
  const next=el.parentElement.nextElementSibling||el.parentElement.previousElementSibling
  const id=next?.querySelector('.card').dataset.place
  render()
  ;(document.querySelector('[data-place="'+id+'"]')||main).focus({preventScroll:true})
 }
}
function go(n){returnView=null;page=n;mapMode=false;collection=-1;focusPlace=null;mode=0;render();pageScroller().scrollTo(0,0);main.focus({preventScroll:true})}
function pickGroup(i){
 group=i;render();$('.tabs .on').focus({preventScroll:true})
}
function render(){
 map?.remove();map=null
 main.dataset.page=page
 $('nav').innerHTML=tabs.map((v,i)=>`<button ${page===i?'aria-current="page"':''} onclick="go(${i})"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${icons[i]}"/></svg>${v}</button>`).join('')
 main.innerHTML=`<header><button class="brand" translate="no" onclick="go(0)">гуляй<span>!</span></button><button class="location" onclick="go(2)"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10"/><circle cx="12" cy="10" r="3"/></svg>Москва</button><button class="user" aria-label="Мой профиль" onclick="go(4)">${portrait(identity().color)}</button></header>`+(page&&page!==4?'<h1>'+tabs[page]+'</h1>':'')
 if(page===0){

  main.innerHTML+=`<section class="hero"><h1>Москва <br>ждёт!</h1><p>Новые места, яркие впечатления и планы на выходные.</p><button onclick="go(1);$('#query').focus()">Хочу гулять <span aria-hidden="true">↗</span></button><img src="orbit.svg" width="220" height="205" alt="" fetchpriority="high"></section>
  <section id="discover">${discovery()}</section>`
 }
 if(page===1){
 const filter=(key,label)=>'<select aria-label="'+label+'" id="'+key+'"><option value="">'+label+'</option>'+[...new Set(places.map(p=>p[key]))].sort().map(v=>'<option>'+v+'</option>').join('')+'</select>'
 main.innerHTML+='<input type="search" id="query" aria-label="Поиск" placeholder="Место, профиль или тег…"><div id="modes"></div><div class="row">'+filter('type','Категория')+filter('district','Район')+filter('metro','Метро')+'<select aria-label="Цена" id="cost"><option value="">Цена</option><option>Бесплатно</option><option>По меню</option><option value="Платно">По билету</option></select></div><div id="results"></div>'
 main.oninput=search;search()
 }else main.oninput=null
 if(page===2)cityMap()
 if(page===3){
 main.innerHTML+=strip(['Все',...state.collections.map(c=>c.title)],collection+1,i=>'collection='+(i-1)+';render()')+collectionForm()+strip(['Сетка','Карта'],+mapMode,i=>'mapMode='+i+';render()')
 const list=places.filter(p=>(state.collections[collection]?.ids||state.saved).includes(p.i))
 if(!list.length)main.innerHTML+='<p>'+(collection<0?'Здесь будут места, которые тебе понравились.':'Добавь место в подборку через «Подробнее».')+'</p>'+btn('Найти интересные места','go(1)',true)
 else if(mapMode)showMap(list)
 else main.innerHTML+=grid(list)
 }
 if(page===4)main.innerHTML+=profileView()
}
function createCollection(e){
 e.preventDefault();const title=e.target.elements.titleText.value.trim()
 if(!validLabel(e.target.elements.titleText))return
 const existing=state.collections.findIndex(c=>c.title.toLowerCase()===title.toLowerCase())
 if(existing>=0){fieldError(e.target.elements.titleText,'Такая коллекция уже есть. Выберите другое название.');return}
 collection=state.collections.push({title,ids:[]})-1;save();openCollection(collection)
}
function search(){
 $('#modes').innerHTML=strip(['Все','Места','Профили','Теги'],mode,i=>'mode='+i+';search()')
 const q=$('#query').value.toLowerCase().trim().replace(/^[@#](?=.)/,'')
 const list=places.filter(p=>['type','metro','district'].every(k=>!$('#'+k).value||$('#'+k).value===p[k])&&({'':true,'Платно':p.paid,'Бесплатно':!p.food,'По меню':p.food}[$('#cost').value])&&[[p.name,p.type,p.tags,p.paid,author(p),p.metro,p.district].join(' '),p.name+' '+p.type,author(p),p.tags][mode].toLowerCase().includes(q))
 const labels=mode===2?[...new Set(list.map(author))]:mode===3?[...new Set(list.flatMap(p=>p.tags.split(' ')))]:[]
 $('#results').setAttribute('aria-label','Результаты поиска')
 $('#results').innerHTML=(list.length?'<h2 role="status">Места · '+list.length+'</h2>'+strip(labels,-1,i=>"$('#query').value=this.textContent;search()")+grid(list):'<h2 role="status">Ничего не нашли. Попробуй изменить запрос.</h2>'+btn('Сбросить фильтры','go(1)',true)+'<h2>Популярные места</h2>'+grid(places.filter(p=>p.groups.includes(0))))
}
function showMap(list){
 items=list
 main.innerHTML+=(focusPlace!=null?btn('← Вернуться','backToList()'):'')+'<div id="map"></div>'+ (focusPlace!=null?mapPanel(places[focusPlace]):'')+'<div id="error" role="status"></div><details open><summary>Места на карте · '+list.length+'</summary>'+list.map(p=>btn(p.name+' · '+p.metro,'openFeed('+p.i+')')).join('')+'</details>'
 loadMap()
}
function loadMap(){
 if(page===2){startCityMap();return}
 if(!$('#map')||map)return
 const fail=()=>{if($('#error'))$('#error').innerHTML='Карта недоступна. Выберите место из списка. '+btn('Повторить','retryMap(this)')}
 if(!window.L){fail();return}
 $('#error').textContent=''
 map=L.map('map').fitBounds(items.map(p=>p.point),{padding:[35,35],maxZoom:14})
 addBaseMap(map,fail)
 items.forEach(p=>L.marker(p.point,{title:p.name,icon:L.divIcon({className:'marker',html:photo(p),iconSize:[40,45]})}).addTo(map).on('click',()=>openFeed(p.i)))
 if(focusPlace!=null)map.setView(places[focusPlace].point,15)
}
let originId
function openFeed(i){
 originId=i
 dialog.innerHTML='<div class="steps"><button aria-label="Предыдущее место" onclick="stepFeed(-1)">↑</button><button aria-label="Следующее место" onclick="stepFeed(1)">↓</button></div><button class="close" aria-label="Закрыть" onclick="dialog.close()">×</button><div class="feed">'+items.map(p=>`<article id="slide${p.i}" class="slide"><div class="scene" style="--art:url(&quot;${p.photo}&quot;)">${photo(p)}</div><div class="overlay"><span class="kind">${p.type} · ${p.district}</span><h2>${p.name}</h2><p>${p.text}</p><p>м. ${p.metro} · ${p.food?"Цены по меню":"Вход свободный"}${p.paid?' · Есть билеты':''}</p><div class="row">${planButton(p.i)}${btn('На карте','locate('+p.i+')')}</div><div class="row tools"><button id="save${p.i}" onclick="favorite(${p.i})">${saveLabel(p.i)}</button>${btn('Поделиться','sharePlace('+p.i+')')}<button aria-expanded="false" onclick="expand(this,${p.i})">Подробнее</button></div><div hidden class="extra" id="extra${p.i}"></div></div></article>`).join('')+'</div>'
 dialog.showModal();$('.feed').scrollTop=$('#slide'+i).offsetTop
}
const saveLabel=i=>state.saved.includes(i)?'♥ Сохранено':'♡ Сохранить'
function favorite(i){
 toggle(state.saved,i);if(!state.saved.includes(i))state.collections.forEach(c=>c.ids=c.ids.filter(id=>id!==i))
 save()
 const control=$('#save'+i)
 if(control)control.textContent=saveLabel(i)
 const panel=$('#extra'+i)
 if(panel&&!panel.hidden)detailsFor(i)
}
function expand(el,i){
 const box=$('#extra'+i);box.hidden=!box.hidden;el.setAttribute('aria-expanded',!box.hidden);el.textContent=box.hidden?'Подробнее':'Свернуть';if(!box.hidden){
  detailsFor(i)
  box.querySelector('p').scrollIntoView({block:'nearest'})
 }else $('.feed').scrollTop=$('#slide'+i).offsetTop
}
const route=p=>'https://yandex.ru/maps/?rtext=~'+p.point.join(',')+'&rtt=mt'
async function sharePlace(i){
 const p=places[i]
 try{if(navigator.share)await navigator.share({title:p.name,url:route(p)});else prompt('Скопируйте ссылку',route(p))}catch{}
}
function detailsFor(i){
 const draft=$('#extra'+i+' input')?.value||''
 const p=places[i]
 const link=(url,title)=>'<a target="_blank" rel="noopener" href="'+url+'">'+title+' ↗</a>'
 $('#extra'+i).innerHTML=`<p>${p.address} · ${p.hours}</p><p>#${p.tags.replaceAll(" "," #")}</p><div class="row">${link(route(p),'Маршрут')}${i===0?link('https://voshodrest.ru/','Бронь · ресторан «Восход»'):''}${p.tickets?link(p.tickets,p.paid+' · билеты'):''}${schedules[i]?link(schedules[i],'Режим работы'):''}${link(p.source,p.food?'Сайт заведения':'О месте')}${p.food?'':link(p.credit,'Автор фото и лицензия')}${btn(state.visited.includes(i)?'✓ Был здесь':'Отметить посещение','toggle(state.visited,'+i+');save();detailsFor('+i+')')}</div><h3>Коллекции</h3>${state.collections.map((c,k)=>btn((c.ids.includes(i)?'✓ ':'')+c.title,'addTo('+i+','+k+')')).join('')||'Создайте коллекцию в избранном.'}<h3>Комментарии на устройстве</h3>${(state.notes[i]||[]).map(t=>'<p>'+esc(t)+'</p>').join('')}<form onsubmit="comment(event,${i})"><input name="note" autocomplete="off" value="${esc(draft)}" aria-label="Комментарий" placeholder="Ваш комментарий" maxlength="400" style="color:black" required><button>Добавить</button></form>`
}
function comment(e,i){
 e.preventDefault()
 const input=e.target.elements.note
 const note=input.value.trim()
 if(!note){fieldError(input,'Введите комментарий.');return}
 const notes=state.notes[i]??=[]
 if(notes.at(-1)===note){fieldError(input,'Этот комментарий уже добавлен.');return}
 input.value='';notes.push(note);save();detailsFor(i);$('#extra'+i+' input').scrollIntoView({block:'nearest'})
}
function addTo(i,k){toggle(state.collections[k].ids,i);if(!state.saved.includes(i))state.saved.push(i);save();$('#save'+i).textContent=saveLabel(i);detailsFor(i)}
function stepFeed(direction){
 const feed=$('.feed')
 const slides=Array.from(feed.children)
 const middle=feed.scrollTop+feed.clientHeight/2
 const index=slides.findIndex(slide=>slide.offsetTop+slide.offsetHeight>middle)
 feed.scrollTop=slides[(index+direction+slides.length)%slides.length].offsetTop
}
dialog.onkeydown=e=>{
 if(!['ArrowDown','ArrowUp'].includes(e.key)||e.target.closest('.extra'))return
 e.preventDefault()
 stepFeed(e.key==='ArrowDown'?1:-1)
}
dialog.onclose=()=>{
 dialog.replaceChildren()
 if(page===2&&focusPlace!=null)drawSheet()
 if(page===1)search()
 else if(page!==2 && !(page===3 && mapMode))render()
 document.querySelector('[data-place="'+originId+'"]')?.focus({preventScroll:true})
}
render()
