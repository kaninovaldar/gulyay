const editor = document.querySelector('#editor')
const identity = () => state.profile || {name:'Алдар',bio:'Люблю активный отдых в Москве',color:0}
const palette = ['Лайм','Голубой','Персиковый','Сиреневый']
const portrait = color => `<span aria-hidden="true" class="portrait tone${color}"><i></i></span>`
let profileTab = 0

function profileView(){
 const user=identity()
 const groups=[state.saved,state.collections,state.visited]
 const labels=['Сохранено','Коллекции','Посетил']
 const counters=labels.map((label,i)=>`<button aria-pressed="${profileTab===i}" onclick="selectShelf(${i})"><strong>${groups[i].length}</strong>${label}</button>`).join('')
 const selected=groups[profileTab]
 const titles=['Сохранённые места','Мои коллекции','Посещённые места']
 const hints=['Здесь будут места, которые тебе понравились.','Собери свою первую подборку мест.','Здесь появится история твоих прогулок.']
 let content=''
 if(profileTab===1){
  content=collectionForm()+state.collections.map((c,k)=>`<button class="album" onclick="openCollection(${k})"><span aria-hidden="true">${c.ids.length?photo(places[c.ids[0]]):'♡'}</span><b>${esc(c.title)}</b><small>${c.ids.length}</small> →</button>`).join('')
 }else if(selected.length){
  content=grid(selected.slice().reverse().map(i=>places[i]))
 }
 if(!selected.length)content+='<div class="blank"><p>'+hints[profileTab]+'</p>'+(profileTab===1?'':btn('Выбрать место','go(0)',true))+'</div>'
 return `<section class="person"><div class="cover">${portrait(user.color)}<button onclick="editProfile()">Изменить</button></div>
 <div class="bio"><h1>${esc(user.name)}</h1><p>${esc(user.bio)}</p></div>
 <div class="counters">${counters}</div></section>
 <div class="shelf">${agenda()}<h2>${titles[profileTab]}</h2>${content}</div>
 <small class="local">Профиль и отметки хранятся в этом браузере</small>`
}
function selectShelf(index){
 profileTab=index
 render()
 $('.counters [aria-pressed=true]').focus({preventScroll:true})
}
function openCollection(index){
 page=3;collection=index;mapMode=false;render();pageScroller().scrollTo(0,0)
}
function collectionForm(){
 return '<form class="newAlbum" onsubmit="createCollection(event)"><input aria-label="Название коллекции" required  maxlength="35" placeholder="Название коллекции" name="titleText"><button class="on">Создать</button></form>'
}
function editProfile(){
 const user=identity()
 editor.innerHTML=`<form><h2>Мой профиль</h2>
 <fieldset><legend>Цвет аватара</legend>${palette.map((v,i)=>`<label><input type="radio" name="color" value="${i}" aria-label="${v}" ${user.color===i?'checked':''}>${portrait(i)}</label>`).join('')}</fieldset>
 <label>Имя<input required name="display" maxlength="32" autocomplete="nickname" value="${esc(user.name)}"></label>
 <label>О себе<textarea rows="3" maxlength="120" name="bio">${esc(user.bio)}</textarea></label>
 <div class="row"><button type="button" onclick="editor.close()">Отмена</button><button class="on">Сохранить</button></div></form>`
 editor.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const f=e.target.elements
  if(!validLabel(f.display))return
  state.profile={name:f.display.value.trim(),bio:f.bio.value.trim(),color:Number(f.color.value)}
  save();editor.close();render();$('.cover button').focus({preventScroll:true})
 }
 editor.showModal()
}
