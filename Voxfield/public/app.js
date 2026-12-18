"use strict";
const $=id=>document.getElementById(id);
const model=window.SENTIMENT_MODEL;
const colors={positive:'#228870',neutral:'#b9bdbe',negative:'#d66b5d'};
const order=['positive','neutral','negative'];
const sample=[
["Studio headphones",5,"The sound is crisp and clear. Excellent quality and fantastic value."],
["Studio headphones",2,"Poor sound and constant noise. Very disappointed with this purchase."],
["Studio headphones",5,"Amazing battery life and great performance. Would buy again."],
["Studio headphones",4,"Very comfortable fit and beautiful design. Worth every penny."],
["Studio headphones",3,"The product is as described. Average experience overall."],
["Studio headphones",1,"The product stopped working after a week. Very unhappy."],
["Studio headphones",5,"Excellent finish and premium feel. Really impressed by the build quality."],
["Everyday backpack",5,"Sturdy construction and elegant appearance. Great value for money."],
["Everyday backpack",4,"Comfortable fit and good quality. The packaging was neat."],
["Everyday backpack",2,"Wrong size and badly made. The material ripped after one use."],
["Everyday backpack",5,"Perfect size and comfortable. Highly recommended."],
["Everyday backpack",3,"Basic design with standard features. It is okay for the price."],
["Everyday backpack",4,"Arrived quickly and well packaged. Very useful and convenient."],
["Everyday backpack",1,"Poor packaging and damaged product. Not worth the price."],
["Ceramic kettle",5,"Works perfectly and looks great. Easy to use and very helpful."],
["Ceramic kettle",4,"The color is beautiful and accurate. Great product at a reasonable price."],
["Ceramic kettle",2,"The item arrived broken. Refund process was frustrating."],
["Ceramic kettle",3,"The item is as described. The instructions are included."],
["Ceramic kettle",5,"Very durable and reliable. Exceeded my expectations."],
["Ceramic kettle",4,"Smooth experience from start to finish. Fast shipping and excellent support."],
["Ceramic kettle",1,"Does not work and broke immediately. Worst purchase ever."],
["Desk lamp",5,"Beautiful design and excellent finish. Pleasantly surprised and satisfied."],
["Desk lamp",4,"Easy setup and reliable performance. No issues at all."],
["Desk lamp",3,"The cable is one meter long. The product comes in a box."],
["Desk lamp",5,"Better than expected. Excellent quality and fantastic value."],
["Desk lamp",2,"Defective charger and faulty cable. Product failed after a week."],
["Desk lamp",4,"Very happy with my purchase. Fast delivery and good quality."],
["Desk lamp",3,"Received the package yesterday. I have not tried it yet."],
["Travel mug",5,"Keeps drinks warm and works wonderfully. Would buy again."],
["Travel mug",4,"Excellent finish and premium feel. Nice and soft grip."],
["Travel mug",2,"Cheap plastic broke. Disappointing quality."],
["Travel mug",5,"Good quality and affordable. Very useful and convenient."],
["Travel mug",3,"The product is functional. Nothing remarkable."],
["Travel mug",4,"Arrived quickly and well packaged. Beautiful color."],
["Travel mug",1,"Missing parts and damaged packaging. Not recommended."],
["Travel mug",5,"Love this product and would recommend it. Top notch quality."]
];
function classify(text){
 const words=(String(text).toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu)||[]);
 const counts=new Map();
 const add=w=>{const n=model.vocabulary[w];if(Number.isInteger(n))counts.set(n,(counts.get(n)||0)+1)};
 words.forEach((w,i)=>{add(w);if(i)add(words[i-1]+' '+w)});
 const feats=[...counts].map(([i,c])=>[i,(1+Math.log(c))*model.idf[i]]);
 const norm=Math.sqrt(feats.reduce((s,[,v])=>s+v*v,0))||1;
 const logits=model.weights.map((row,j)=>model.intercept[j]+feats.reduce((s,[i,v])=>s+row[i]*v/norm,0));
 const max=Math.max(...logits),exp=logits.map(z=>Math.exp(z-max)),sum=exp.reduce((a,b)=>a+b,0);
 const probabilities=Object.fromEntries(model.classes.map((label,i)=>[label,exp[i]/sum]));
 const best=model.classes[exp.indexOf(Math.max(...exp))];
 return {label:feats.length?best:'neutral',probabilities,coverage:feats.length};
}
function normalizeDate(value){const v=String(value||'').trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;const d=new Date(v+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?v:null}
function row(product,rating,text,date=null){return {product:product||"Unspecified",rating:Number.isFinite(rating)&&rating>=1&&rating<=5?rating:null,text,date:normalizeDate(date), ...classify(text)}}
const getSample=()=>sample.map(([p,r,t],i)=>row(p,r,t,new Date(Date.UTC(2026,9,26+((i*5)%49))).toISOString().slice(0,10)));
function flags(r){const mismatch=r.rating!==null&&((r.rating>=4&&r.label==='negative')||(r.rating<=2&&r.label==='positive'));const uncertain=r.coverage<2||Math.max(...Object.values(r.probabilities))<.60;return {mismatch,uncertain,any:mismatch||uncertain}}
function weekKey(date){if(!date)return null;const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
function groupProducts(data){const map=new Map();for(const r of data){if(!map.has(r.product))map.set(r.product,[]);map.get(r.product).push(r)}return [...map].map(([name,list])=>{const c=countLabels(list),rated=list.filter(r=>r.rating!==null);return {name,count:list.length,c,positive:percent(c.positive,list.length),negative:percent(c.negative,list.length),average:rated.length?rated.reduce((a,r)=>a+r.rating,0)/rated.length:null,flags:list.filter(r=>flags(r).any).length,topics:countThemes(list)}})}

let rows=getSample(),datasetName="Sample e-commerce reviews",isSample=true,filtered=rows,lastAnalysis=null;
const el=(tag,cls,value)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(value!==undefined)a.textContent=value;return a};
const percent=(n,t)=>t?Math.round(n/t*100):0;
function countLabels(data){return Object.fromEntries(order.map(l=>[l,data.filter(x=>x.label===l).length]))}
const themeDefs=[["Quality",/\b(quality|durable|sturdy|broke|broken|defective|material|build|finish|ripped|damaged)\b/i],["Value",/\b(value|price|money|affordable|overpriced|penny|worth)\b/i],["Delivery",/\b(delivery|shipping|arrived|packaging|package|late)\b/i],["Performance",/\b(performance|works|working|battery|sound|charger|setup|controls|charge)\b/i],["Design & fit",/\b(design|fit|comfortable|color|size|appearance|beautiful)\b/i],["Support",/\b(support|service|refund|return|customer)\b/i]];
function countThemes(data){return themeDefs.map(([name,re])=>({name,count:data.filter(x=>re.test(x.text)).length,negative:data.filter(x=>x.label==='negative'&&re.test(x.text)).length})).sort((a,b)=>b.count-a.count)
}
function buildReviewRows(target,data){
 target.replaceChildren();
 if(!data.length){target.append(el('p','empty','No matching reviews. Try a different filter.'));return}
 const frag=document.createDocumentFragment();
 data.forEach(r=>{
 const div=el('div','review-row');
 const p=el('div','product-cell'), t=el('div','review-text',r.text), s=el('span','stars',r.rating===null?'Not rated':'★ '+r.rating.toFixed(1)+' / 5'), b=el('span','badge '+r.label,r.label),status=el('div','status-cell');p.append(el('strong','',r.product),el('small','',r.date||'Undated'));
 b.title='Model estimate; may be incorrect';status.append(b);const f=flags(r);if(f.any)status.append(el('small','',f.mismatch&&f.uncertain?'Mismatch · uncertain':f.mismatch?'Rating mismatch':'Uncertain'));
 div.append(p,t,s,status);frag.append(div)
 });target.append(frag);
}
function render(){
 const n=rows.length,c=countLabels(rows),rat=rows.filter(x=>x.rating!==null),avg=rat.length?rat.reduce((a,x)=>a+x.rating,0)/rat.length:null;
 $('dataset-name').textContent=datasetName;$('dataset-size').textContent=n+' reviews · '+new Set(rows.map(x=>x.product)).size+' products';$('dataset-mode').textContent=isSample?'Sample dataset':'Local dataset';$('nav-count').textContent=n;
 $('metric-total').textContent=n;$('metric-positive').textContent=percent(c.positive,n)+'%';$('metric-negative').textContent=percent(c.negative,n)+'%';$('metric-rating').textContent=avg===null?'—':avg.toFixed(1)+' / 5';
 $('positive-note').textContent=c.positive+' estimated positive';$('negative-note').textContent=c.negative+' estimated negative';$('rating-note').textContent=rat.length+' rated reviews';
 $('donut-total').textContent=n;$('metric-flags').textContent=rows.filter(r=>flags(r).any).length;
 const a=n?c.positive/n*100:0,b=n?(c.positive+c.neutral)/n*100:0;
 $('donut').style.background=n?'conic-gradient('+colors.positive+' 0 '+a+'%, '+colors.neutral+' '+a+'% '+b+'%, '+colors.negative+' '+b+'% 100%)':'#e9ebf0';
 $('donut').setAttribute('aria-label',order.map(l=>l+': '+c[l]).join(', '));$('donut').setAttribute('role','img');
 $('legend').replaceChildren();
 order.forEach(l=>{const d=el('div','legend-row'),sw=el('span','swatch');sw.style.background=colors[l];const txt=el('div','',l[0].toUpperCase()+l.slice(1));txt.append(el('small','',c[l]+' reviews'));d.append(sw,txt,el('strong','',percent(c[l],n)+'%'));$('legend').append(d)});
 $('rating-bars').replaceChildren();
 for(let i=5;i>=1;i--){const count=rat.filter(x=>Math.round(x.rating)===i).length;const d=el('div','bar-line'),bar=el('div','bar-track'),fill=el('div','bar-fill');fill.style.width=percent(count,rat.length)+'%';bar.append(fill);d.append(el('span','bar-label',i+' ★'),bar,el('span','bar-num',count));$('rating-bars').append(d)}
 const themes=countThemes(rows);$('themes').replaceChildren();
 themes.forEach(t=>{const d=el('div','theme-row'),bar=el('div','theme-track'),fill=el('span','theme-fill');fill.style.width=percent(t.count,n)+'%';bar.append(fill);d.append(el('span','',t.name),bar,el('span','theme-num',t.count));$('themes').append(d)});
 $('signals').replaceChildren();
 const problem=[...themes].sort((a,b)=>b.negative-a.negative)[0],positiveTheme=countThemes(rows.filter(r=>r.label==='positive'))[0];
 const sig=(good,title,description)=>{const div=el('div','signal'),icon=el('span','signal-marker'+(good?' good':''),good?'↗':'!'),content=el('div');content.append(el('strong','',title),el('p','',description));div.append(icon,content);$('signals').append(div)};
 sig(false,problem.negative?problem.name+' needs attention':'No concentrated negative theme',problem.negative?problem.negative+' model-negative reviews mention '+problem.name.toLowerCase()+'. Check their wording for recurring issues.':'Investigate individual reviews for more context.');
 sig(true,positiveTheme.count?positiveTheme.name+' is a recurring positive theme':'No positive theme detected',positiveTheme.count?positiveTheme.count+' model-positive reviews mention '+positiveTheme.name.toLowerCase()+'. Review these before making decisions.':'Import a larger dataset to explore themes.');
 buildReviewRows($('recent-rows'),[...rows].reverse().sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,4));
 const pf=$('product-filter'),selected=pf.value;pf.replaceChildren(new Option('All products','all'));[...new Set(rows.map(x=>x.product))].sort().forEach(p=>pf.add(new Option(p,p)));pf.value=[...pf.options].some(x=>x.value===selected)?selected:'all';
 renderTrend();renderProducts();applyFilters()
}
function renderTrend(){
 const map=new Map(),dated=rows.filter(r=>r.date);
 for(const r of dated){const k=weekKey(r.date);if(!map.has(k))map.set(k,[]);map.get(k).push(r)}
 const buckets=[...map].sort((a,b)=>a[0].localeCompare(b[0])).slice(-16);const chart=$('trend-chart');chart.replaceChildren();$('date-coverage').textContent=dated.length+' / '+rows.length+' dated';
 if(!buckets.length){chart.append(el('p','empty','No dates available. Add a date column in YYYY-MM-DD format.'));$('trend-note').textContent='Undated reviews are included in other insights.';return}
 const max=Math.max(...buckets.map(([,list])=>list.length));
 for(const [key,list] of buckets){const c=countLabels(list),col=el('div','trend-col'),stack=el('div','trend-stack');stack.style.height=Math.max(5,list.length/max*126)+'px';stack.setAttribute('role','img');stack.setAttribute('aria-label',key+': '+order.map(l=>c[l]+' '+l).join(', '));for(const l of order){const bar=el('div','trend-segment');bar.style.height=(c[l]/list.length*100)+'%';bar.style.background=colors[l];stack.append(bar)}const d=new Date(key+'T00:00:00Z');col.append(el('span','trend-total',list.length),stack,el('span','trend-label',d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})));chart.append(col)}
 $('trend-note').textContent=(map.size>buckets.length?'Showing latest 16 populated weeks. ':'Weeks start Monday. ')+(rows.length-dated.length)+' undated reviews excluded from trend only.';
}
function openProduct(product){resetFilters(false);$('product-filter').value=product;applyFilters();go('reviews')}
function stackFor(p){const bar=el('div','stacked-bar');bar.setAttribute('role','img');bar.setAttribute('aria-label',order.map(l=>p.c[l]+' '+l).join(', '));for(const l of order){let b=el('i');b.style.width=p.c[l]/p.count*100+'%';b.style.background=colors[l];bar.append(b)}return bar}
function productTable(target,data){
 target.replaceChildren();const wrap=el('div','product-table-wrap'),table=el('table','product-table'),head=el('thead'),header=el('tr');['Product','Reviews','Sentiment mix','Positive','Negative','Avg rating','Flags'].forEach(x=>{const th=el('th','',x);th.scope='col';header.append(th)});head.append(header);const tbody=el('tbody');
 for(const p of data){const tr=el('tr'),name=el('button','product-name',p.name);name.title='Explore '+p.name;name.addEventListener('click',()=>openProduct(p.name));const cells=[name,String(p.count),stackFor(p),p.positive+'%',p.negative+'%',p.average===null?'—':p.average.toFixed(1)+' / 5',String(p.flags)];cells.forEach((x,i)=>{const td=el('td',i===3?'positive-text':i===4?'negative-text':i===6?'flag-text':'');if(typeof x==='string')td.textContent=x;else td.append(x);tr.append(td)});tbody.append(tr)}table.append(head,tbody);wrap.append(table);target.append(wrap)
}
function renderProducts(){const groups=groupProducts(rows),byVolume=[...groups].sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name));productTable($('product-preview'),byVolume.slice(0,5));const mode=$('product-sort').value;const sortValue=p=>mode==='negative'?p.negative:mode==='positive'?p.positive:mode==='rating'?p.average??-1:mode==='flags'?p.flags:p.count;const sorted=[...groups].sort((a,b)=>sortValue(b)-sortValue(a)||a.name.localeCompare(b.name));productTable($('product-table'),sorted);
 const matrix=$('topic-matrix');matrix.replaceChildren();const wrap=el('div','matrix-wrap'),table=el('table','matrix'),headers=el('tr'),thead=el('thead'),body=el('tbody');['Product',...themeDefs.map(([k])=>k)].forEach(x=>{const h=el('th','',x);h.scope='col';headers.append(h)});thead.append(headers);const max=Math.max(1,...sorted.flatMap(p=>p.topics.map(t=>t.negative)));
 for(const p of sorted){const tr=el('tr');tr.append(el('td','',p.name));for(const [name] of themeDefs){const c=p.topics.find(t=>t.name===name).negative,cell=el('td'),heat=el('span','heat',c);heat.style.background=c?'rgba(214,107,93,'+(.09+.38*c/max)+')':'#f3f4f0';cell.append(heat);tr.append(cell)}body.append(tr)}table.append(thead,body);wrap.append(table);matrix.append(wrap);
}
function resetFilters(renderNow=true){$('search').value='';$('sentiment-filter').value='all';$('product-filter').value='all';$('theme-filter').value='all';$('flag-filter').value='all';if(renderNow)applyFilters()}
function applyFilters(){const q=$('search').value.toLowerCase().trim(),s=$('sentiment-filter').value,p=$('product-filter').value,t=$('theme-filter').value,f=$('flag-filter').value,theme=themeDefs.find(([name])=>name===t);filtered=rows.filter(r=>{const flag=flags(r);const flagMatch=f==='all'||(f==='flagged'&&flag.any)||(f==='mismatch'&&flag.mismatch)||(f==='uncertain'&&flag.uncertain)||(f==='clear'&&!flag.any);return (!q||(r.text+' '+r.product).toLowerCase().includes(q))&&(s==='all'||r.label===s)&&(p==='all'||r.product===p)&&(!theme||theme[1].test(r.text))&&flagMatch});$('filter-count').textContent='Showing '+filtered.length+' of '+rows.length+' reviews';buildReviewRows($('review-rows'),filtered)}
function go(page,updateHash=true){if(!['overview','products','reviews','analyze'].includes(page))page='overview';document.querySelectorAll('.pane').forEach(p=>p.hidden=p.id!==page);document.querySelectorAll('[data-nav]').forEach(b=>{b.classList.toggle('active',b.dataset.nav===page);if(b.dataset.nav===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});$('page-title').textContent={overview:'Overview',products:'Product insights',reviews:'Review explorer',analyze:'Sentiment analyzer'}[page];if(updateHash&&location.hash!=='#'+page)location.hash=page;window.scrollTo({top:0,behavior:'instant'})}
document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.nav)));document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));window.addEventListener('hashchange',()=>go(location.hash.slice(1),false));
['search','sentiment-filter','product-filter','theme-filter','flag-filter'].forEach(id=>$(id).addEventListener(id==='search'?'input':'change',applyFilters));
for(const [name] of themeDefs)$('theme-filter').add(new Option(name,name));
$('clear-filters').addEventListener('click',()=>resetFilters());
$('overview-flags').addEventListener('click',()=>{resetFilters(false);$('flag-filter').value='flagged';applyFilters();go('reviews')});
$('product-sort').addEventListener('change',renderProducts);
let toastTimer;function toast(msg){$('toast').textContent=msg;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',4000)}
function safeCSV(value){let s=String(value??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function downloadCSV(data,name,includeSentiment=true){const fields=includeSentiment?['product','rating','review_text','date','sentiment','model_probability','rating_mismatch','uncertain_model']:['product','rating','review_text','date'];const csv=[fields.join(','),...data.map(r=>[r.product,r.rating,r.text,r.date,...(includeSentiment?[r.label,r.probabilities[r.label].toFixed(3),flags(r).mismatch,flags(r).uncertain]:[])].map(safeCSV).join(','))].join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('export-products').addEventListener('click',()=>{const data=groupProducts(rows);const csv=[['product','reviews','positive','neutral','negative','average_rating','flagged_reviews'].join(','),...data.map(p=>[p.name,p.count,p.c.positive,p.c.neutral,p.c.negative,p.average?.toFixed(2),p.flags].map(safeCSV).join(','))].join('\r\n');const u=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));const a=el('a');a.href=u;a.download='voxfield-product-summary.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('Product summary exported.')});
['export','side-export'].forEach(id=>$(id).addEventListener('click',()=>{downloadCSV(rows,'voxfield-report.csv');toast('CSV report exported.')}));$('export-filtered').addEventListener('click',()=>{downloadCSV(filtered,'voxfield-filtered.csv');toast('Filtered reviews exported.')});
function parseCSV(input){
 const lines=[];let line=[],field='',inQuotes=false,afterQuote=false;input=input.replace(/^\uFEFF/,'');
 for(let i=0;i<input.length;i++){const c=input[i];if(inQuotes){if(c==='"'){if(input[i+1]==='"'){field+='"';i++}else{inQuotes=false;afterQuote=true}}else field+=c;continue}
 if(c==='"'&&!field&&!afterQuote){inQuotes=true;continue}
 if(c===','){line.push(field);field='';afterQuote=false;continue}
 if(c==='\n'||c==='\r'){if(c==='\r'&&input[i+1]==='\n')i++;line.push(field);lines.push(line);line=[];field='';afterQuote=false;continue}
 if(afterQuote){if(!/\s/.test(c))throw Error('Invalid character after a quoted field.');continue}
 field+=c}
 if(inQuotes)throw Error('CSV has an unclosed quoted field.');
 if(field.length||line.length||afterQuote){line.push(field);lines.push(line)}
 return lines.filter(r=>r.some(v=>v.trim()!==''))
}
const normalizeHeader=s=>s.trim().toLowerCase().replace(/[\s-]+/g,'_');
function findHeader(headers,aliases){return headers.findIndex(h=>aliases.includes(h))}
function importData(text){const parsed=parseCSV(text);if(parsed.length<2)throw Error('Provide a header and at least one review.');if(parsed.length>2001)throw Error('Please limit CSV files to 2,000 reviews.');const headers=parsed[0].map(normalizeHeader),ti=findHeader(headers,['review','text','review_text','comment','feedback','body','review_body','review_content']),pi=findHeader(headers,['product','product_name','item','item_name','title']),ri=findHeader(headers,['rating','stars','score','star_rating']),di=findHeader(headers,['date','review_date','created_at','timestamp','published_at']);if(ti<0)throw Error('No review column found. Add a column named review_text, review, text or comment.');const out=[];for(const a of parsed.slice(1)){const review=(a[ti]||'').trim();if(!review)continue;if(review.length>10000)throw Error('A review exceeds 10,000 characters. Please shorten it.');let rating=ri>=0&&String(a[ri]||'').trim()!==''?Number(a[ri]):null;out.push(row(pi>=0?(a[pi]||'').trim().slice(0,140):'Imported review',rating,review,di>=0?a[di]:null))}if(!out.length)throw Error('No non-empty review texts found.');return out}
const importDialog=$('import-dialog');['import','side-import'].forEach(id=>$(id).addEventListener('click',()=>{$('import-status').textContent='';$('file-input').value='';importDialog.showModal()}));document.querySelector('.close').addEventListener('click',()=>importDialog.close());$('sample-template').addEventListener('click',()=>downloadCSV(getSample().slice(0,5),'voxfield-example.csv',false));
$('file-input').addEventListener('change',async()=>{const f=$('file-input').files[0];if(!f)return;try{if(f.size>2*1024*1024)throw Error('The file is larger than 2 MB.');const next=importData(await f.text());rows=next;isSample=false;datasetName=f.name.slice(0,100);resetFilters(false);render();importDialog.close();go('overview');toast('Imported and analyzed '+rows.length+' reviews.')}catch(e){$('import-status').textContent=e.message||'Could not read this file.'}});
$('reset').addEventListener('click',()=>{if(!isSample&&!confirm('Replace the imported local dataset with the sample reviews?'))return;rows=getSample();datasetName='Sample e-commerce reviews';isSample=true;resetFilters(false);render();toast('Sample dataset restored.')});
$('try-example').addEventListener('click',()=>{$('review-input').value='Excellent quality and fantastic value. The headphones sound crisp and clear, and I would buy them again.';$('review-input').dispatchEvent(new Event('input'));$('review-input').focus()});
$('review-input').addEventListener('input',()=>{lastAnalysis=null;$('add-review').disabled=true;$('analyze-status').textContent='';$('analysis-result').className='analysis-empty';$('analysis-result').textContent='Your result will appear here.'});
$('analyze-btn').addEventListener('click',()=>{const text=$('review-input').value.trim();if(!text){$('analyze-status').textContent='Enter a review first.';return}lastAnalysis=row('Manual review',null,text,new Date().toISOString().slice(0,10));const target=$('analysis-result');target.className='analysis-result';target.replaceChildren();const label=el('div','big-label',lastAnalysis.label);label.style.color=colors[lastAnalysis.label];target.append(label);
 order.forEach(l=>{const p=lastAnalysis.probabilities[l],line=el('div','prob-row'),track=el('div','bar-track'),fill=el('div','bar-fill');fill.style.background=colors[l];fill.style.width=Math.round(p*100)+'%';track.append(fill);line.append(el('span','',l),track,el('strong','',Math.round(p*100)+'%'));target.append(line)});
 target.append(el('p','result-note',lastAnalysis.coverage?'Estimated probabilities, not calibrated confidence.':'No recognizable model features; neutral fallback.'));$('analyze-status').textContent='Review analyzed.';$('add-review').disabled=false});
$('add-review').addEventListener('click',()=>{if(!lastAnalysis)return;rows.push(lastAnalysis);lastAnalysis=null;$('add-review').disabled=true;if(isSample){isSample=false;datasetName='Sample + manual reviews'}render();toast('Review added to your local dataset.');$('analyze-status').textContent='Added to dataset.'});
render();go(location.hash.slice(1)||'overview',false);
