const moods=[
 ['Любое настроение',[]],
 ['Романтика',[1,3,4,6,7,12,15,17,18]],
 ['Приключения',[0,4,7,8,10,14]],
 ['Расслабление',[3,5,6,7,9,10,14]],
 ['Активный отдых',[2,4,5,8,9,11]],
 ['Новые впечатления',[0,1,6,11,12,13,16,15]]
]
const schedules={
 0:'https://www.ticketland.ru/journal/articles/reviews/park-zaryade-v-moskve-kak-dobratsya-i-chem-zanyatsya-na-territorii/',
 1:'https://tsaritsyno-museum.ru/fakty/f-a-q/',
 2:'https://parkgorkogo.ru/contacts/',
 6:'https://www.mosgorsad.ru/contacts/',
 8:'https://www.izmailovsky-park.ru/chavo',
 9:'https://park-kuzminki.ru/faq/'
}
const clockMSK=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/Moscow'})
let mood=0,nowOnly=false
function isOpen(p,time,day=new Date(moscowNow().slice(0,10)+'T12:00Z').getUTCDay()){
 if(p.i===16)return (time>='10:00'&&([5,6].includes(day)||time<'23:00'))||([6,0].includes(day)&&time<'02:00')
 if(p.i===17)return [5,6,0].includes(day)||time>='09:00'
 if(p.i===18)return true
 if(!schedules[p.i])return false
 if(p.hours==='Круглосуточно')return true
 const [start,end]=p.hours.split('–')
 return !!end&&start<=time&&time<end
}
function discovery(){
 const time=clockMSK.format(new Date())
 const list=places.filter(p=>(group===-1||p.groups.includes(group))&&(!mood||moods[mood][1].includes(p.i))&&(!nowOnly||isOpen(p,time)))
 const filters=`<div class="discovery">
 <select aria-label="Под настроение" onchange="mood=+this.value;group=-1;refreshDiscovery('select')">${moods.map(([label],i)=>'<option value="'+i+'" '+(mood===i?'selected':'')+'>'+label+'</option>').join('')}</select>
 <button aria-pressed="${nowOnly}" onclick="nowOnly=!nowOnly;group=-1;refreshDiscovery('button')">Открыто сейчас</button></div>
 ${nowOnly?'<small class="timing">Москва, <time>'+time+'</time> · По расписанию мест. Временные закрытия и часы павильонов не учитываются.</small>':''}`
 return '<h2 class="city">Подборки <span role="status">'+list.length+' из '+places.length+'</span></h2>'+filters+
 strip(['Все',...groups],group+1,i=>'pickGroup('+(i-1)+')')+grid(list)+
 (list.length?'':'<div class="blank"><p>По этим условиям мест нет.</p>'+btn('Сбросить фильтры','nowOnly=false;mood=0;group=-1;refreshDiscovery(\'select\')',true)+'</div>')
}
function refreshDiscovery(key){
 $('#discover').innerHTML=discovery()
 $('.discovery '+key)?.focus({preventScroll:true})
}
function tickDiscovery(){
 if(!nowOnly||!$('#discover')||document.querySelector('dialog[open]'))return
 const t=$('.timing time'),now=clockMSK.format(new Date())
 if(!t||t.textContent===now)return
 if(now==='00:00'||places.some(p=>isOpen(p,t.textContent)!==isOpen(p,now)))$('#discover').innerHTML=discovery()
 else t.textContent=now
}
setInterval(tickDiscovery,15000)
document.addEventListener('visibilitychange',tickDiscovery)
