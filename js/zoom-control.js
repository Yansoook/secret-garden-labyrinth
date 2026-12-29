export function zoomPresentation(zoomed,t){return{icon:`assets/zoom-${zoomed?'out':'in'}.svg`,action:t(zoomed?'zoomOut':'zoomIn'),status:t(zoomed?'zoomed':'wholeMap'),pressed:String(zoomed)};}
export function isZoomShortcut(event){return event.code==='KeyE'&&!event.repeat&&!event.ctrlKey&&!event.altKey&&!event.metaKey&&!['INPUT','TEXTAREA','SELECT'].includes(event.target?.tagName)&&!event.target?.isContentEditable;}
export function paintZoomButton(button,zoomed,t){
 const view=zoomPresentation(zoomed,t);button.replaceChildren();
 const icon=document.createElement('img');icon.src=view.icon;icon.alt='';icon.width=32;icon.height=32;icon.setAttribute('aria-hidden','true');
 const key=document.createElement('kbd');key.textContent='E';key.setAttribute('aria-hidden','true');
 button.append(icon,key);button.setAttribute('aria-label',`${view.action} (E)`);button.setAttribute('aria-keyshortcuts','E');button.setAttribute('aria-pressed',view.pressed);button.title=`${view.status} · ${view.action} (E)`;
}
