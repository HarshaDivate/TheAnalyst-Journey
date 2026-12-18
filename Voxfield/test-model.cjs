const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,'public',f),'utf8');
const c={window:{},document:{getElementById(){return null}},console};vm.createContext(c);
vm.runInContext(read('model.js'),c);
const code=read('app.js');
vm.runInContext(code.slice(0,code.indexOf("document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener"))+code.slice(code.indexOf('function parseCSV('),code.indexOf('const importDialog=')),c);
const result=vm.runInContext(`[classify('Excellent quality, fantastic value').label,classify('Terrible quality and a waste of money').label,classify('The product is as described').label,getSample().length,importData('product,rating,review_text,date\\nGadget,5,"Excellent quality, fantastic value",2026-12-08\\nGadget,1,"Terrible quality and a waste of money",2026-12-09\\nOther,3,"The product is as described",bad').map(x=>[x.label,x.date]),parseCSV('a,b\\n"a,b","quoted ""text"""'),weekKey('2026-12-08'),normalizeDate('2026-02-30'),flags(row('A',5,'Terrible quality and a waste of money')).mismatch,flags(row('A',null,'qzxwvv')).uncertain,groupProducts(getSample()).length,groupProducts(getSample()).reduce((s,p)=>s+p.count,0)]`,c);
assert.deepEqual(JSON.parse(JSON.stringify(result)),['positive','negative','neutral',36,[['positive','2026-12-08'],['negative','2026-12-09'],['neutral',null]],[['a','b'],['a,b','quoted "text"']],'2026-12-07',null,true,true,5,36]);
console.log('Classifier, CSV, dates, product aggregation and flags pass.');
