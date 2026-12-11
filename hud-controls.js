// Presentation preference is kept separate from the player's journey save.
export function mountHUD(game){
 const key='flanders-legends-hud',button=game.querySelector('#hud-toggle'),optional=[...game.querySelectorAll('[data-hud-optional]')];
 let minimal=false;try{minimal=localStorage.getItem(key)==='map';}catch{}
 function render(){
  game.classList.toggle('hud-minimal',minimal);button.setAttribute('aria-pressed',String(minimal));
  const label=minimal?'Показать интерфейс · H':'Оставить только карту · H';button.setAttribute('aria-label',label);button.title=label;
  button.querySelector('use').setAttribute('href',minimal?'#ui-eye':'#ui-eye-off');
  button.querySelector('.hud-toggle-label').innerHTML=(minimal?'Вернуть интерфейс':'Только карта')+' <kbd>H</kbd>';
  for(const el of optional){el.inert=minimal;if(minimal)el.setAttribute('aria-hidden','true');else el.removeAttribute('aria-hidden');}
 }
 function toggle(){minimal=!minimal;render();try{localStorage.setItem(key,minimal?'map':'full');}catch{}return minimal;}
 button.addEventListener('click',e=>{toggle();if(e.detail>0)button.blur();});render();
 // Only pointer activity over a control moves its specular highlight. No animation loop.
 let lit=null;game.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const el=e.target.closest('.glass');if(lit&&lit!==el){lit.style.removeProperty('--glass-x');lit.style.removeProperty('--glass-y');}lit=el;if(!el)return;const r=el.getBoundingClientRect();el.style.setProperty('--glass-x',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');el.style.setProperty('--glass-y',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');});
 game.addEventListener('pointerleave',()=>{if(lit){lit.style.removeProperty('--glass-x');lit.style.removeProperty('--glass-y');lit=null;}});
 return {toggle};
}
