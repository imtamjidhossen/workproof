// Browser-only, read-only accessibility checks. No network, execution or upload.
export const RULES={
  lang:['Page language','Set a valid language on the document, e.g. <html lang="en">.','3.1.1'],
  title:['Document title','Give the page a concise, meaningful title.','2.4.2'],
  main:['Main landmark','Provide one main landmark for the primary content.','1.3.1'],
  image:['Image alternative','Provide meaningful alternative text, or alt="" for a purely decorative image.','1.1.1'],
  name:['Control accessible name','Provide visible associated labels or an appropriate accessible name.','4.1.2'],
  link:['Link accessible name','Provide meaningful link text or another accessible name.','2.4.4'],
  frame:['Frame label','Provide a concise title describing the frame.','4.1.2'],
  id:['Duplicate ID','Give each element a unique ID; repair references.','4.1.1 legacy / reference integrity'],
  heading:['Heading hierarchy','Use descriptive headings and a logical hierarchy. Verify skipped levels manually.','1.3.1'],
  tab:['Positive tab index','Prefer native DOM order and tabindex="0"; manually verify focus order.','2.4.3'],
  hidden:['Focusable hidden content','Remove focusable descendants from aria-hidden content or expose the content.','4.1.2'],
  contrast:['Text contrast','Increase text/background contrast and retest in the rendered interface.','1.4.3'],
  form:['Visible form label','Verify a visible label or equivalent instruction explains the expected input.','3.3.2'],
  target:['Control target size','Check target size or sufficient spacing; exceptions require manual assessment.','2.5.8'],
};
const compact=s=>String(s??'').replace(/\s+/g,' ').trim();
export function parseColor(value){
  const s=String(value??'').trim().toLowerCase();
  if(s==='transparent')return [0,0,0,0];
  const hex=s.match(/^#([0-9a-f]{3,8})$/);
  if(hex){let h=hex[1];if(h.length===3||h.length===4)h=[...h].map(v=>v+v).join('');if(h.length!==6&&h.length!==8)return null;return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16),h.length===8?parseInt(h.slice(6,8),16)/255:1];}
  if(!/^rgba?\(/.test(s))return null;
  const vals=s.slice(s.indexOf('(')+1,-1).trim().split(/[\s,\/]+/).filter(Boolean);
  if(vals.length<3||vals.length>4)return null;
  const result=vals.map((x,i)=>x.endsWith('%')?Number(x.slice(0,-1))*(i===3?.01:2.55):Number(x));
  if(result.some(x=>!Number.isFinite(x)))return null;
  return [ ...result.slice(0,3).map(v=>Math.min(255,Math.max(0,v))),Math.min(1,Math.max(0,result[3]??1))];
}
export function composite(f,b){const a=f[3]+b[3]*(1-f[3]);return a?[0,1,2].map(i=>(f[i]*f[3]+b[i]*b[3]*(1-f[3]))/a).concat(a):[0,0,0,0];}
export function contrastRatio(a,b){const lum=c=>c.slice(0,3).map(v=>{const x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);let l1=lum(a),l2=lum(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);}
export const contrastThreshold=(size,weight)=>size>=24||size>=18.6667&&weight>=700?3:4.5;
export function classifyContrast(fg,bg,size,weight){if(!fg||!bg||bg[3]<.999)return null;const ratio=contrastRatio(composite(fg,bg),bg),threshold=contrastThreshold(size,weight);return {ratio,threshold,status:ratio+1e-8>=threshold?'PASS':'FAIL'};}
function selector(el){if(!el)return 'Document';if(el.id)return el.localName+'#'+el.id.slice(0,90);const path=[];for(let p=el;p&&path.length<4;p=p.parentElement){let i=1;for(let q=p.previousElementSibling;q;q=q.previousElementSibling)if(q.localName===p.localName)i++;path.unshift(p.localName+':nth-of-type('+i+')');}return path.join(' > ')}
function elementText(el){if(!el)return '';let value='';function visit(node,top=false){if(node.nodeType===3){value+=' '+node.textContent;return;}if(node.nodeType!==1)return;if(!top&&node.matches('[aria-hidden=true],[hidden],script,style,template'))return;for(const child of node.childNodes)visit(child);}visit(el,true);return compact(value).slice(0,180)}
function refName(el,lookup){return compact((el.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(x=>elementText(lookup.get(x))).join(' '))}
function name(el,lookup,labels){
  const explicit=refName(el,lookup)||compact(el.getAttribute('aria-label'));if(explicit)return explicit;
  const t=el.localName,type=el.getAttribute('type')||'text';
  if(t==='img')return compact(el.getAttribute('alt'));
  if(t==='input'&&type==='image')return compact(el.getAttribute('alt'));
  if(t==='input'&&['button','submit','reset'].includes(type))return compact(el.getAttribute('value'))||(type==='submit'?'Submit':type==='reset'?'Reset':'');
  if(['input','select','textarea'].includes(t)){
    const label=labels.filter(l=>l.getAttribute('for')===el.id&&el.id||l.contains(el)).map(elementText).join(' ');
    return compact(label)||compact(el.getAttribute('title'));
  }
  return elementText(el)||Array.from(el.querySelectorAll('img[alt]')).map(x=>compact(x.getAttribute('alt'))).join(' ')||compact(el.getAttribute('title'));
}
const INTERACTIVE='button,input:not([type=hidden]),select,textarea,a[href],summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=combobox],[tabindex]';
function isShown(el,rendered){if(el.closest('[hidden],template,script,style,noscript'))return false;if(!rendered)return true;for(let p=el;p;p=p.parentElement){const s=p.ownerDocument.defaultView.getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||s.visibility==='collapse')return false;}return true;}
function background(el){const view=el.ownerDocument.defaultView;let color=[0,0,0,0];for(let p=el;p;p=p.parentElement){const s=view.getComputedStyle(p);if(s.backgroundImage!=='none'||Number(s.opacity)!==1||s.mixBlendMode!=='normal')return null;const c=parseColor(s.backgroundColor);if(!c)return null;color=composite(color,c);if(color[3]>=.999)return color;}return composite(color,[255,255,255,1]);}
export function inspectDocument(root,{rendered=false,language='',title='',source='HTML snapshot',maxElements=5000}={}){
 const elements=[...root.querySelectorAll('*')];if(elements.length>maxElements)throw Error('The audit is limited to '+maxElements+' elements.');
 const lookup=new Map(),duplicates=[],labels=elements.filter(e=>e.localName==='label');
 for(const el of elements){if(el.id){if(lookup.has(el.id))duplicates.push(el);else lookup.set(el.id,el);}}
 const checks=[];const add=(rule,status,el,evidence)=>checks.push({rule,criterion:RULES[rule][2],name:RULES[rule][0],status,element:selector(el),evidence:compact(evidence),repair:RULES[rule][1]});
 if(rendered){language=root.documentElement?.lang||'';title=root.title||'';}
 const langValid=/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/.test(language.trim());add('lang',langValid?'PASS':'FAIL',null,language.trim()?(langValid?'Declared language: ':'Malformed language declaration: ')+language:'Document language is missing.');
 add('title',title.trim()?'PASS':'FAIL',null,title.trim()?'Title: '+title:'Document title is missing.');
 const visible=elements.filter(e=>isShown(e,rendered));
 const mains=visible.filter(e=>e.matches('main,[role=main]'));add('main',mains.length===1?'PASS':'REVIEW',null,mains.length+' main landmarks detected.');
 for(const el of duplicates)add('id','FAIL',el,'Duplicate ID: '+el.id);
 if(!duplicates.length)add('id','PASS',null,'No duplicate IDs found in the inspected tree.');
 let heading=0,headings=0;
 for(const el of visible){
  if(el.matches('h1,h2,h3,h4,h5,h6')){headings++;const n=Number(el.localName.slice(1));add('heading',!elementText(el)||n>heading+1?'REVIEW':'PASS',el,!elementText(el)?'Empty heading.':n>heading+1?'Heading level '+n+' follows '+(heading?'level '+heading:'the document start')+'.':'Heading level '+n+': '+elementText(el));heading=n;}
  if(el.matches('img,input[type=image]')){const has=el.hasAttribute('alt');const alt=el.getAttribute('alt');add('image',has?(alt?'PASS':'REVIEW'):'FAIL',el,has?(alt?'Alternative: '+alt:'Empty alt declared; verify decorative intent.'):'Missing alt attribute.');}
  if(el.matches('iframe'))add('frame',compact(el.getAttribute('title'))?'PASS':'FAIL',el,compact(el.getAttribute('title'))||'Missing frame title.');
  if(el.matches(INTERACTIVE)&&!el.matches('[disabled],[aria-disabled=true]')){
    const n=name(el,lookup,labels);
    if(!el.matches('[tabindex]:not([role]):not(button):not(a):not(input):not(select):not(textarea):not(summary)'))add(el.matches('a[href],[role=link]')?'link':'name',n?'PASS':'FAIL',el,n?'Name candidate: '+n:'No accessible name candidate detected.');
    if(el.matches('input:not([type=button]):not([type=submit]):not([type=reset]):not([type=image]),select,textarea')){const visibleLabel=labels.some(l=>(l.getAttribute('for')===el.id&&el.id||l.contains(el))&&elementText(l));if(!visibleLabel)add('form','REVIEW',el,'No associated label text detected; confirm visible instructions.');}
    const ti=Number(el.getAttribute('tabindex'));if(el.hasAttribute('tabindex')&&ti>0)add('tab','REVIEW',el,'Positive tabindex '+ti+' may change the reading order.');
    if(el.closest('[aria-hidden=true]')&&!el.matches('[tabindex="-1"]'))add('hidden','FAIL',el,'Focusable element inside aria-hidden content.');
    if(rendered&&el.matches('button,a[href],input:not([type=hidden]),select,textarea,[role=button]')){const rect=el.getBoundingClientRect();if(rect.width>0&&rect.height>0&&(rect.width<24||rect.height<24))add('target','REVIEW',el,Math.round(rect.width)+' × '+Math.round(rect.height)+' CSS px; verify spacing and exceptions.');}
  }
  if(rendered&&!el.matches(':disabled,[aria-disabled=true]')&&el.matches('body *')&&!el.matches('svg,svg *,option,script,style')&&[...el.childNodes].some(n=>n.nodeType===3&&compact(n.textContent))){
   const rect=el.getBoundingClientRect();if(rect.width>0&&rect.height>0){const s=el.ownerDocument.defaultView.getComputedStyle(el),bg=background(el),fg=parseColor(s.color),r=classifyContrast(fg,bg,parseFloat(s.fontSize),parseInt(s.fontWeight)||400);if(r)add('contrast',r.status,el,r.ratio.toFixed(2)+':1 measured; threshold '+r.threshold+':1.');else add('contrast','REVIEW',el,'Complex background, transparency or unsupported color; verify manually.');}
  }
 }
 if(!headings)add('heading','REVIEW',null,'No headings detected.');
 if(!rendered)add('contrast','REVIEW',null,'Contrast requires rendered styles. HTML source is parsed without executing scripts or loading CSS.');
 const stats={pass:0,fail:0,review:0};for(const c of checks)stats[c.status.toLowerCase()]++;
 return {source,method:rendered?'Rendered DOM + computed styles':'Inert HTML DOM structure',timestamp:new Date().toISOString(),elements:elements.length,stats,checks,limitations:['Heuristic name checks are not a browser assistive-technology tree.','Keyboard traps, screen reader behavior, dynamic states, meaningful alternatives, spacing exceptions and actual task completion need human testing.','Checks do not certify WCAG conformance.']};
}
export function auditHTML(html){
 if(typeof html!=='string'||!html.trim())throw Error('Paste or upload HTML to audit.');
 if(html.length>200000)throw Error('HTML must be under 200,000 characters.');
 // Template contents stay inert: no script evaluation, navigation, CSS loading or insertion into page.
 const template=document.createElement('template');template.innerHTML=html;
 // HTML document wrappers are ignored in template fragment parsing; inspect their metadata as source text.
 const clean=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,'').replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi,'');const h=clean.match(/<html\b[^>]*>/i)?.[0]||'';
 const lang=h.match(/\blang\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);const language=lang?.[1]??lang?.[2]??lang?.[3]??'';
 const title=clean.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]||'';
 return inspectDocument(template.content,{language,title,source:'Provided HTML (local only)'});
}
export const BROKEN_SAMPLE='<!doctype html>\n<html><head><title>Inventory</title></head><body>\n<main><h1>Stock entry</h1><h3>Quantities</h3>\n<img src="product.png"><label for="sku">SKU</label><input id="sku">\n<input id="quantity" placeholder="Quantity"><button></button>\n<a href="#save"></a><button tabindex="4">Save</button>\n<div id="sku"></div></main></body></html>';
export const FIXED_SAMPLE='<!doctype html>\n<html lang="en"><head><title>Inventory entry</title></head><body>\n<main><h1>Stock entry</h1><h2>Quantities</h2>\n<img src="product.png" alt="Product package"><label for="sku">SKU</label><input id="sku">\n<label for="quantity">Quantity</label><input id="quantity" type="number">\n<button>Save stock</button><a href="#guide">Inventory guide</a></main></body></html>';
