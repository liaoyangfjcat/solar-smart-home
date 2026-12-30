(()=>{
const MIN=20, rec=[]; let header=null, done=false;   // MIN = 記錄幾分鐘
function getTable(r=document){
  for(const e of r.querySelectorAll('*')){
    if(e.tagName==='TABLE') return e;
    if(e.shadowRoot){const x=getTable(e.shadowRoot); if(x) return x;}
  }
}
function split(s){const m=s.match(/^(-?[\d.]+)\s*(.*)$/); return m?[m[1],m[2]]:[s,''];}
function save(){
  if(done) return; done=true; clearInterval(timer);
  const csv='\ufeff'+[header,...rec].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='vtsmartsolar.csv'; a.click();
}
const timer=setInterval(()=>{
  const tb=getTable(); if(!tb) return;
  const rows=[...tb.querySelectorAll('tr')]
    .map(tr=>[...tr.cells].map(c=>c.innerText.trim()))
    .filter(r=>r.length>=2 && r[0]!=='Name');
  if(!header) header=['Time',...rows.map(r=>{const u=split(r[1])[1]; return u?`${r[0]} (${u})`:r[0];})];
  rec.push([new Date().toLocaleTimeString('en-GB'),...rows.map(r=>split(r[1])[0])]);
},1000);
setTimeout(save,MIN*60000);
window.vtSave=save; window.vtData=rec;
console.log('開始記錄 '+MIN+' 分鐘');
})();