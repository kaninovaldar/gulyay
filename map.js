const mapIcons={
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
 back:'M20 12H4m7-7-7 7 7 7',close:'M6 6l12 12M18 6 6 18',
 fit:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 route:'M4 19V11Q4 7 8 7H20M15 2l5 5-5 5M2 19a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 arrow:'M9 6l6 6-6 6',list:'M4 6h16M4 12h16M4 18h16'
}
const glyph=k=>`<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${mapIcons[k]}"/></svg>`
const mapTypes=['Все','Где поесть','Парки','У воды','Панорамы','Усадьбы','Избранное']
const wideMap=()=>matchMedia('(min-width: 800px)').matches
let tileFailure=false,mapType=0,pins,drawerOpen=false
function cityMap(){
 tileFailure=false;mapType=0
 drawerOpen=wideMap()
 items=places
 main.innerHTML=`<h1 class="sr">Карта Москвы</h1>
 <div id="map" aria-label="Места Москвы"></div>
 <div class="finder">
 <div class="mapSearch">${returnView?'<button aria-label="Вернуться к подборке" onclick="backToList()">'+glyph('back')+'</button>':glyph('search')}
 <input id="findHere" type="search" aria-label="Поиск по карте" placeholder="Место, метро или адрес" autocomplete="off"></div>
 <div class="chips">${mapTypes.map((name,i)=>`<button aria-pressed="${i===0}" onclick="filterMap(${i})">${name}</button>`).join('')}</div>
 </div>
 <div class="mapTools"><button aria-label="Приблизить" onclick="map?.zoomIn()">${glyph('plus')}</button><button aria-label="Отдалить" onclick="map?.zoomOut()">${glyph('minus')}</button><button aria-label="Показать все найденные места" onclick="framePins()">${glyph('fit')}</button></div>
 <section class="sheet" aria-label="Места на карте"></section>`
 $('#findHere').oninput=()=>filterMap(mapType,true)
 $('#findHere').onkeydown=e=>{
  if(e.key==='Enter'&&items.length){e.target.blur();choosePin(items[0].i)}
 }
 drawSheet()
 startCityMap()
}
function startCityMap(){
 if(!$('.sheet')||map)return
 if(!window.L){mapFailure();return}
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const m=map=L.map('map',{zoomSnap:0.25,zoomControl:false,zoomAnimation:!reduce,fadeAnimation:!reduce,markerZoomAnimation:!reduce})
 m.attributionControl.setPrefix(false)
 pins=L.layerGroup().addTo(m)
 drawSheet()
 m.on('zoomend',drawPins)
 if(focusPlace!=null)centerPin(places[focusPlace])
 else framePins()
 addBaseMap(m,()=>{tileFailure=true;mapFailure()})
 m.on('click',()=>{focusPlace=null;drawerOpen=false;drawSheet();drawPins()})
 m.on('resize',()=>{if(map===m&&focusPlace!=null)centerPin(places[focusPlace])})
}
function mapFailure(){
 drawerOpen=true;drawSheet()
}
function filterMap(i,typing=false){
 mapType=i;focusPlace=null
 const query=$('#findHere').value.trim().toLowerCase().replace(/^#(?=.)/,'')
 items=places.filter(p=>(i===0||(i===6?state.saved.includes(p.i):i===1?p.food:p.type===['','','Парк','У воды','Панорама','Усадьба'][i]))&&
 [p.name,p.metro,p.tags,p.address,p.district,p.type].join(' ').toLowerCase().includes(query))
 document.querySelectorAll('.chips button').forEach((el,k)=>el.setAttribute('aria-pressed',k===i))
 drawerOpen=typing&&!!query||wideMap()||!items.length||!map
 drawSheet();drawPins();framePins()
}
function drawPins(){
 if(!map)return
 pins.clearLayers()
 const clusters=[]
 const zoom=map.getZoom()
 if(zoom==null)return
 for(const p of items){
  const at=map.project(p.point,zoom)
  const group=clusters.find(c=>c.at.distanceTo(at)<50)
  if(group)group.members.push(p)
  else clusters.push({at,members:[p]})
 }
 for(const {members} of clusters){
  const p=members.find(x=>x.i===focusPlace)||members[0]
  if(members.length>1){
   const icon=L.divIcon({className:'pinCluster',html:'<span aria-hidden="true">'+members.length+'</span><span class="sr">Приблизить группу из '+members.length+' мест</span>',iconSize:[40,40]})
   L.marker(p.point,{title:'Приблизить · '+members.map(x=>x.name).join(', '),icon})
    .on('click',()=>map.setView(p.point,Math.min(19,zoom+2),{animate:false})).addTo(pins)
   continue
  }
  const active=p.i===focusPlace
  const icon=L.divIcon({className:'placePin'+(active?' selected':''),html:photo(p),iconSize:[40,40],iconAnchor:[20,20]})
  L.marker(p.point,{title:p.name,icon,zIndexOffset:active?5000:0}).on('click',()=>choosePin(p.i)).addTo(pins)
 }
}
function framePins(){
 if(!map)return
 if(!items.length){map.setView([55.75,37.62],11);return}
 const side=wideMap()
 map.fitBounds(items.map(p=>p.point),{paddingTopLeft:[side?414:30,152],paddingBottomRight:[side?85:82,side?100:210],maxZoom:15,animate:false})
}
function centerPin(p){
 if(!map)return
 const z=15
 const shift=wideMap()?[175,-20]:[0,-Math.min(105,innerHeight*.12)]
 map.setView(map.unproject(map.project(p.point,z).subtract(shift),z),z,{animate:false})
}
function choosePin(i){
 focusPlace=i;drawerOpen=false
 drawPins();drawSheet();centerPin(places[i])
}
function showResults(){
 focusPlace=null;drawerOpen=true
 drawSheet();drawPins();framePins()
}
function drawSheet(){
 const panel=$('.sheet')
 const p=places[focusPlace]
 panel.classList.toggle('expanded',drawerOpen&&!p)
 panel.classList.toggle('detail',!!p)
 const fallback=!map||tileFailure?'<div role="status">Карта недоступна. Места есть в списке. <button onclick="retryMap(this)">Повторить</button></div>':''
 if(p){
  panel.innerHTML=`<button class="dismiss" aria-label="Закрыть карточку" onclick="showResults()">${glyph('close')}</button>
  <button class="pinInfo" onclick="openFeed(${p.i})">${photo(p)}<span><small>${p.type} · Подробнее ↗</small><b>${p.name}</b></span></button>
  <p>${p.address} · м. ${p.metro}</p><small>${p.hours} · ${p.food?"Цены по меню":"Вход свободный"}</small>
  <div class="directions"><a href="${route(p)}" target="_blank" rel="noopener">${glyph('route')}Маршрут</a>${planButton(p.i)}<button aria-label="В избранное · ${p.name}" aria-pressed="${state.saved.includes(p.i)}" onclick="favorite(${p.i});drawSheet()">${heart}</button></div>`
  return
 }
 panel.innerHTML=`<button class="handle" aria-expanded="${drawerOpen}" aria-controls="pinList" onclick="drawerOpen=!drawerOpen;drawSheet()">${glyph('list')}<strong>Места на карте</strong><span role="status">${items.length}</span>${glyph('arrow')}</button>
 <div id="pinList" ${drawerOpen?'':'hidden'}>${fallback}${items.map(x=>`<button class="pinRow" onclick="choosePin(${x.i})">${photo(x)}<span><b>${x.name}</b><small>${x.type} · м. ${x.metro}</small></span>${glyph('arrow')}</button>`).join('')||'<p>Подходящих мест нет</p>'+btn('Сбросить фильтры',"document.getElementById('findHere').value='';filterMap(0)",true)}</div>`
 const grip=panel.querySelector('.handle')
 grip.onpointerdown=e=>{
  const y=e.clientY
  grip.setPointerCapture(e.pointerId)
  grip.onpointerup=end=>{
   if(Math.abs(y-end.clientY)>26){
    drawerOpen=y>end.clientY
    grip.onclick=null;drawSheet()
   }
  }
 }
}

function retryMap(button){
 button.disabled=true
 button.textContent='Загрузка…'
 const target=$('#map')
 const restoreMap=()=>{
  if($('#map')!==target)return
  map?.remove()
  map=null
  tileFailure=false
  loadMap()
 }
 if(window.L){restoreMap();return}
 const css=document.querySelector('link[href*="leaflet"]')
 if(css&&!css.sheet)css.replaceWith(css.cloneNode())
 const previous=document.querySelector('script[src*="leaflet"]')
 const script=document.createElement('script')
 script.src=previous.src
 script.onload=restoreMap
 script.onerror=()=>{
  if(button.isConnected){button.disabled=false;button.textContent='Повторить'}
 }
 previous.replaceWith(script)
}

function addBaseMap(target,fail){
 const layer=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{
  maxNativeZoom:17,maxZoom:19,referrerPolicy:'no-referrer',
  attribution:'<a href="https://www.arcgis.com/home/item.html?id=3b93337983e9436f8db950e38a8629af">Esri, HERE, Garmin, USGS, NGA</a>'
 })
 let reported=false
 layer.on('tileerror',event=>{
  event.tile.style.visibility='hidden'
  if(map===target&&!reported){reported=true;fail()}
 })
 layer.addTo(target)
}
