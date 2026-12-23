function restore(raw){
 const data=JSON.parse(raw)||{}
 const text=x=>typeof x==='string'&&x.trim().length>0
 const ids=x=>Array.isArray(x)?[...new Set(x.filter(i=>Number.isInteger(i)&&places[i]))]:[]
 const saved=ids(data.saved)
 const result={saved,visited:ids(data.visited),notes:{},trips:{},collections:[]}
 if(Array.isArray(data.collections))for(const c of data.collections){
  if(text(c?.title))result.collections.push({title:c.title,ids:ids(c.ids).filter(i=>saved.includes(i))})
 }
 for(const {i} of places){
  const value=data.trips?.[i]
  if(typeof value==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value)&&Number.isFinite(Date.parse(value+'Z'))&&new Date(value+'Z').toISOString().slice(0,16)===value)result.trips[i]=value
  if(Array.isArray(data.notes?.[i]))result.notes[i]=data.notes[i].filter(text)
 }
 const u=data.profile
 if(text(u?.name))result.profile={name:u.name,bio:typeof u.bio==='string'?u.bio:'',color:[0,1,2,3].includes(u.color)?u.color:0}
 return result
}
function fieldError(input,message){
 const host=input.closest('label')||input
 let hint=document.getElementById('issue-'+input.name)
 if(!hint){
  hint=document.createElement('small')
  hint.className='fieldError'
  hint.setAttribute('role','alert')
  hint.id='issue-'+input.name
  host.insertAdjacentElement('afterend',hint)
  input.setAttribute('aria-describedby',hint.id)
 }
 hint.textContent=message
 input.setAttribute('aria-invalid','true')
 input.oninput=()=>{hint.remove();input.removeAttribute('aria-describedby');input.removeAttribute('aria-invalid')}
 input.focus()
}
function validLabel(input){
 if(!/[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(input.value)){
  fieldError(input,'Добавьте букву, цифру или эмодзи.')
  return false
 }
 return true
}
