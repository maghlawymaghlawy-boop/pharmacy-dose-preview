/* حاسبة الجرعات — وحدة مستقلة */

const WHO_PDF = 'https://iris.who.int/bitstream/handle/10665/44309/9789241599320_eng.pdf';
if(!window.WHO_ADULT_SRC) window.WHO_ADULT_SRC={url:'https://iris.who.int/bitstream/handle/10665/44053/9789241547659_eng.pdf'};

const DS_ELEM_F={
 'calcium carbonate':0.40,'calcium citrate':0.21,'calcium gluconate':0.09,'calcium lactate':0.13,'calcium phosphate':0.38,'calcium chloride':0.27,
 'magnesium carbonate':0.29,'magnesium oxide':0.60,'magnesium citrate':0.16,'magnesium sulfate':0.10,'magnesium lactate':0.12,'magnesium chloride':0.12,
 'zinc sulfate':0.23,'zinc gluconate':0.13,'zinc oxide':0.80,'zinc citrate':0.31,'zinc acetate':0.30,
 'ferrous sulfate':0.20,'ferrous fumarate':0.33,'ferrous gluconate':0.12,'iron bisglycinate':0.20,
 'sodium chloride':0.39,'potassium chloride':0.52,'potassium citrate':0.36,'cupric oxide':0.80,'manganese sulfate':0.33
};
const DS_SALT = new Set('sodium potassium calcium magnesium hydrochloride hcl dihydrate monohydrate sulfate sulphate succinate fumarate tartrate citrate maleate mesylate besylate phosphate nitrate acetate propionate dipropionate valerate benzoate carbonate bicarbonate gluconate lactate oxalate palmitate stearate chloride bromide iodide hydrate anhydrous'.split());
const DS_SYN = {acetaminophen:'paracetamol', albuterol:'salbutamol', acyclovir:'aciclovir', cephalexin:'cefalexin',
  adrenaline:'epinephrine (adrenaline)', epinephrine:'epinephrine (adrenaline)', methylprednisolone:'prednisolone',
  phytonadione:'phytomenadione', 'vitamin k1':'phytomenadione', cotrimoxazole:'sulfamethoxazole + trimethoprim',
  'co-trimoxazole':'sulfamethoxazole + trimethoprim', zinc:'zinc sulfate', cholecalciferol:'colecalciferol',
  'vitamin d3':'colecalciferol', 'vitamin a':'retinol', 'vitamin c':'ascorbic acid', 'vitamin b6':'pyridoxine',
  'vitamin b1':'thiamin','b1':'thiamin','thiamine':'thiamin','thiamin':'thiamin', 'vitamin b2':'riboflavin','b2':'riboflavin','riboflavin':'riboflavin', 'vitamin b3':'niacin','b3':'niacin', 'vitamin b5':'pantothenic acid','b5':'pantothenic acid','pantothenic':'pantothenic acid', 'vitamin b7':'biotin','b7':'biotin', 'vitamin k':'vitamin k','vitamin k1':'vitamin k','vitamin k2':'vitamin k','phylloquinone':'vitamin k','phytonadione':'vitamin k', 'choline':'choline','manganese':'manganese','chromium':'chromium','molybdenum':'molybdenum', 'potassium':'potassium','phosphorus':'phosphorus','phosphate':'phosphorus','fluoride':'fluoride', chlorpheniramine:'chlorphenamine', chlorphenamine:'chlorphenamine', phenobarbitone:'phenobarbital', phenobarbitol:'phenobarbital', 'phenobarbitone sodium':'phenobarbital', frusemide:'furosemide', frusemide:'furosemide', lignocaine:'lidocaine', pethidine:'meperidine', rifampicin:'rifampicin', salbutamol:'salbutamol', beclomethasone:'beclometasone', oestradiol:'estradiol', amoxycillin:'amoxicillin', ampicilline:'ampicillin', erythromycine:'erythromycin'};
function dsBaseActives(a){
  const out=[];
  for(const part of String(a||'').toLowerCase().split(/[+\/]/)){
    for(const seg of part.split(/[()\[\]]/)){
      const w=seg.replace(/[^a-z0-9\- ]/g,' ').split(/\s+/).filter(x=>x && !DS_SALT.has(x) && !/^(hydrochloride|hcl|sodium|potassium|calcium|magnesium|sulphate|sulfate|phosphate|succinate|fumarate|tartrate|citrate|maleate|besylate|mesylate|acetate|propionate|dipropionate|valerate|hydrate|anhydrous|gluconate|nitrate|carbonate|bicarbonate|lactate|oxide|chloride|bromide|iodide|picolinate|orotate|bisglycinate|glycinate|ascorbate|pantothenate|malate|sebacate|undecylenate|edetate|dipropionate|hemihydrate|mononitrate|dinitrate)$/.test(x));
      if(w.length){ const nm=w.join(' '); if(!out.includes(nm)) out.push(nm); }
      else { const raw=seg.trim().split(/\s+/).filter(x=>x); if(raw.length){ const nm=raw[0]; if(!out.includes(nm)) out.push(nm); } }
    }
  }
  return out;
}
function dsWhoFor(active){
  const D = window.WHO_DOSE || {};
  for(const b of dsBaseActives(active)){
    const key = DS_SYN[b] || b;
    if(D[key]) return D[key];
    if(D[b]) return D[b];
  }
  return null;
}
function dsSegment(text, ageMonths){
  const t = String(text||'');
  const marks = [
    {k:'neonate', re:/\bneonate|\bnewborn/i, max:1},
    {k:'infant', re:/\binfant|\bchild|\bchildren/i, max:144},
    {k:'over10', re:/\bover 10 years|\bover 12 years|\badolescent/i, max:216},
    {k:'adult', re:/\badult/i, max:1200}
  ];
  const found = [];
  const re = /\b(neonate|newborn|infant or child|infant|child|children|over 10 years|over 12 years|adolescent|adult)\b/ig;
  let m;
  while((m = re.exec(t))){
    found.push({pos:m.index, label:m[0].toLowerCase()});
  }
  if(!found.length) return t;
  const segs = found.map((f,i)=>({label:f.label, text:t.slice(f.pos, i+1<found.length? found[i+1].pos : t.length)}));
  const has=(lbl)=>segs.find(s=>s.label===lbl);
  const pick = ()=>{
    if(ageMonths===null || ageMonths===undefined){
      return has('infant or child') || has('child') || has('children') || segs[0];
    }
    if(ageMonths < 1) return has('neonate') || has('newborn') || has('infant') || segs[0];
    if(ageMonths < 12) return has('infant or child') || has('infant') || has('child') || segs[0];
    if(ageMonths <= 144) return has('infant or child') || has('child') || has('children') || has('infant') || segs[0];
    return has('over 12 years') || has('over 10 years') || has('adolescent') || has('adult') || segs[segs.length-1];
  };
  return pick().text;
}
const DS_SUPP_ALIAS={'vitamin b12':'vitamin b12','b12':'vitamin b12','cyanocobalamin':'vitamin b12',
 'vitamin e':'vitamin e','vit e':'vitamin e','tocopherol':'vitamin e',
 'folic acid':'folic acid','folate':'folic acid','vitamin b9':'folic acid',
 'iron':'iron','ferrous fumarate':'iron','ferrous sulfate':'iron','ferrous gluconate':'iron',
 'vitamin c':'vitamin c','vit c':'vitamin c','ascorbic acid':'vitamin c',
 'vitamin d':'vitamin d','vitamin d3':'vitamin d','cholecalciferol':'vitamin d','vit d':'vitamin d',
 'vitamin b6':'vitamin b6','b6':'vitamin b6','pyridoxine':'vitamin b6',
 'vitamin a':'vitamin a','retinol':'vitamin a',
 'calcium':'calcium','magnesium':'magnesium','zinc':'zinc','biotin':'biotin','niacin':'niacin',
 'selenium':'selenium','copper':'copper',
 'vitamin k':'vitamin k','vitamin k1':'vitamin k','vitamin k2':'vitamin k','phylloquinone':'vitamin k','phytonadione':'vitamin k','menaquinone':'vitamin k',
 'vitamin b1':'thiamin','b1':'thiamin','thiamine':'thiamin','thiamin':'thiamin',
 'vitamin b2':'riboflavin','b2':'riboflavin','riboflavin':'riboflavin',
 'vitamin b3':'niacin','b3':'niacin','nicotinamide':'niacin',
 'vitamin b5':'pantothenic acid','b5':'pantothenic acid','pantothenic acid':'pantothenic acid','pantothenate':'pantothenic acid',
 'vitamin b7':'biotin','b7':'biotin',
 'choline':'choline','manganese':'manganese','chromium':'chromium','molybdenum':'molybdenum',
 'potassium':'potassium','phosphorus':'phosphorus','phosphate':'phosphorus','fluoride':'fluoride'};
function dsIngredientList(active){
  const out=[];
  for(const part of String(active||'').toLowerCase().replace(/sulph/g,'sulf').split(/[+/]/)){
    const seg=part.split('(')[0].trim();
    if(!seg) continue;
    const w=seg.replace(/[^a-z0-9\- ]/g,' ').split(/\s+/).filter(x=>x && !DS_SALT.has(x));
    const nm=w.length? w.join(' ') : seg.split(/\s+/)[0];
    if(nm && !out.includes(nm)) out.push(nm);
  }
  return out;
}
function dsAdultFor(active){
  const D=window.WHO_ADULT||{};
  const F=window.FDA_DOSE||{};
  for(const b of dsBaseActives(active)){
    const k=DS_SYN[b]||b;
    if(D[k]) return D[k];
    if(D[b]) return D[b];
    if(F[k] && F[k].adult) return F[k].adult;
    if(F[b] && F[b].adult) return F[b].adult;
  }
  return null;
}
function dsDoseSrcHtml(d){
  const link='https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid='+encodeURIComponent(d.setid||'');
  if(d.src==='openFDA') return `الجرعة منقولة من ملصق الدواء على DailyMed/openFDA${d.brand? ' — '+esc(d.brand):''}${d.effective? ' (تحديث '+esc(d.effective)+')':''} · <a href="${link}" target="_blank" rel="noopener">افتح الملصق</a>`;
  return `الجرعة منقولة من WHO Model Formulary 2008 — صفحة ${d.page} · <a href="${(window.WHO_ADULT_SRC||{}).url||''}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`;
}
function dsBandHtml(row, fdc){
  const w=dsWeight();
  const ageY = DS.ageUnit==='month' ? (parseFloat(DS.age)||0)/12 : (parseFloat(DS.age)||0);
  const head=`<div class="ds-dose-big" style="font-size:17px;">جرعة الأطفال حسب الوزن</div>`;
  if(fdc.minAgeYears && !(ageY>0)) return head+`<div class="ds-hint">الملصق بيحدد الجرعة من سن ${fdc.minAgeYears} سنة وفوق — اكتب السن الأول.</div>`;
  if(ageY>0 && ageY<fdc.minAgeYears) return head+`<div class="empty-state">الملصق بيقول إن الجرعة مش معتمدة تحت ${fdc.minAgeYears} سنة للمادة دي.</div>`;
  const src=`<button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
    <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
      <div class="ds-src">${dsDoseSrcHtml(fdc)}</div>
      <div class="ds-quote">${esc(fdc.text||'')}</div>
      <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
    </div>`;
  if(!w.kg) return head+`<div class="empty-state">اكتب الوزن عشان نختار نطاق الوزن الصح من جدول الملصق.</div>${src}`;
  const kg=w.kg;
  let band=null;
  for(const b of fdc.bands){ if(kg>=b.min && (b.max===null||kg<=b.max)){ band=b; break; } }
  if(!band) return head+`<div class="empty-state">الوزن ${kg} كجم برّه نطاقات جدول الملصق (${fdc.bands[0].min} كجم وأكثر).</div>${src}`;
  const range = band.max===null? `أكثر من ${band.min} كجم` : `${band.min}–${band.max} كجم`;
  return `${head}
    <div class="dg-kv"><span>الوزن المستخدم</span><b>${kg} كجم ${w.est?'<span class="dg-diff">تقديري من السن</span>':''}</b></div>
    <div class="dg-kv"><span>نطاق الوزن في الملصق</span><b dir="ltr" style="unicode-bidi:isolate;">${range}</b></div>
    <div class="ds-dose-big" style="margin-top:6px;">${band.start} <span>جرعة البداية مرة يوميًا</span></div>
    <div class="dg-kv"><span>أقصى جرعة</span><b dir="ltr" style="unicode-bidi:isolate;">${band.maxd}</b></div>
    ${fdc.conc? `<div class="ds-hint">تركيز الشراب ${esc(fdc.conc)} — الجرعة بالمل من جدول الملصق حسب الوزن (مش حساب مجم/كجم).</div>`:''}
    ${src}`;
}
function dsSuppFor(active){
  const D=window.ODS_DOSE||{};
  const bases=dsBaseActives(active);
  if(bases.length!==1) return null;   // المركبات مش مكمل واحد
  for(const b of bases){
    const k=DS_SUPP_ALIAS[b]||DS_SUPP_ALIAS[b.replace(/\s+/g,' ')]||b;
    if(k && D[k]) return D[k];
  }
  return null;
}
function dsSegCap(seg){
  const t=String(seg||'');
  const m1=t.match(/\(\s*(?:usual\s+)?maximum\s+(?:dose\s+)?([\d.]+)\s*(mg|g|microgram|micrograms|mcg)\s*(?:\/\s*day|daily|per day)?\s*\)/i);
  const m2=t.match(/maximum\s+(?:daily\s+)?(?:dose\s+)?([\d.]+)\s*(mg|g)\s*(?:\/\s*day|daily|per day)?/i);
  const mm=m1||m2;
  if(!mm) return null;
  let v=parseFloat(mm[1]); const u=mm[2].toLowerCase();
  if(u==='g') v*=1000;
  if(u==='microgram'||u==='micrograms'||u==='mcg') v/=1000;
  const perDay=/\/\s*day|daily|per day/i.test(mm[0]);
  return {v, perDay};
}
function dsParseDose(text, ageMonths){
  const t = dsSegment(text, ageMonths);
  const m = t.match(/(\d+(?:\.\d+)?)(?:\s*[–\-]\s*(\d+(?:\.\d+)?))?\s*mg\/kg/i);
  if(!m) return null;
  const low = parseFloat(m[1]), high = m[2]? parseFloat(m[2]) : low;
  let times = null;
  const ev = t.match(/every\s+(\d+)(?:\s*[–\-]\s*(\d+))?\s*(hours|h)\b/i);
  let intervalNote='';
  if(ev){ const a=parseInt(ev[1],10); const b=ev[2]?parseInt(ev[2],10):a;
    const lo=Math.min(a,b), hi=Math.max(a,b);
    times = Math.max(1, Math.round(24/lo));
    if(lo!==hi) intervalNote=`المرجع: كل ${lo}–${hi} ساعة — حسبنا على ${lo} ساعة (${times} جرعات).`;
  }
  if(!times){
    const wd = t.match(/\b(once|twice|thrice|three\s+times|four\s+times)\s+(?:a\s+)?daily\b/i);
    if(wd){ const wm={'once':1,'twice':2,'thrice':3,'three times':3,'four times':4}; times=wm[wd[1].toLowerCase().replace(/\s+/g,' ')]||null; }
  }
  if(!times){
    const td = t.match(/(one|two|three|four|five|\d+)\s*(?:or\s*(one|two|three|four|five|\d+))?\s*times\s+daily/i);
    if(td){ const map={one:1,two:2,three:3,four:4,five:5}; const a=map[td[1]]||parseInt(td[1],10); const b=td[2]?(map[td[2]]||parseInt(td[2],10)):a; times=Math.max(a,b); }
  }
  const maxM = t.match(/maximum daily dose is (\d+(?:\.\d+)?)\s*mg\/kg/i);
  const tail = t.slice(m.index, m.index+80);
  const perDay = /mg\/kg\s*\/\s*(?:day|24\s*hours)/i.test(tail) || /mg\/kg\/day/i.test(tail) || /mg\/kg\s+per day/i.test(tail) || /mg\/kg\s+daily\b/i.test(tail) || /mg\/kg\s+once\s+(?:a\s+)?day\b/i.test(tail);
  return {low, high, times, perDay, intervalNote, maxPerKgDay: maxM? parseFloat(maxM[1]) : null, seg:t};
}
let DS = {q:'', row:null, mode:'child', weight:'', age:'', ageUnit:'year', prod:null, srcOpen:false};
function dsNorm(t){ return String(t||'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^\w\u0600-\u06ff]+/g,' ').trim(); }
function dsApls(ageYears){ return Math.round(2*(ageYears+4)*10)/10; }
function dsAgeMonths(){
  const a=parseFloat(DS.age);
  if(!(a>0)) return null;
  return DS.ageUnit==='month'? a : a*12;
}
function dsWeight(){
  const w=parseFloat(DS.weight);
  if(w>0) return {kg:w, est:false};
  const a=parseFloat(DS.age);
  if(a>0){
    const years = DS.ageUnit==='month'? a/12 : a;
    if(years>=1 && years<=10) return {kg:dsApls(years), est:true};
    return {kg:null, est:true, outOfRange:true};
  }
  return {kg:null};
}
function dsSearch(q){
  if(typeof DG_ROWS==='undefined' || !DG_ROWS.length) return [];
  const n=dsNorm(q); if(!n) return [];
  const qw=n.split(' ').filter(Boolean);
  const out=[];
  for(let i=0;i<DG_ROWS.length;i++){
    const r=DG_ROWS[i];
    const en=dsNorm(r[0]), ar=dsNorm(r[1]), ac=dsNorm(r[3]);
    const nameAll=(en+' '+ar).trim();
    const nameWords=nameAll.split(' ').filter(Boolean);
    const actWords=ac.split(' ').filter(Boolean);
    let score=-1;
    if(nameAll.startsWith(n)) score=0;
    else if(nameWords.includes(n) || (' '+nameAll+' ').includes(' '+n+' ')) score=1;
    else if(qw.every(w=>nameWords.some(x=>x.startsWith(w)))) score=2;
    else if(qw.every(w=>actWords.some(x=>x.startsWith(w)))) score=4;
    if(score<0) continue;
    out.push({i, en:r[0], ar:r[1], active:r[3], form:r[4], st:r[5], score});
  }
  out.sort((a,b)=> a.score-b.score || String(a.en).length-String(b.en).length || String(a.en).localeCompare(String(b.en)));
  // لو فيه نتايج بالاسم، منخلطش نتايج المادة الفعالة
  const byName = out.filter(x=>x.score<=2);
  const list = byName.length ? byName : out;
  const seen=new Set(); const final=[];
  for(const x of list){
    const k=dsNorm(x.en)+'|'+dsNorm(x.active);
    if(seen.has(k)) continue;
    seen.add(k); final.push(x);
    if(final.length>=40) break;
  }
  return final;
}
function dsLoadData(){
  if(typeof DG_ROWS!=='undefined' && DG_ROWS.length) return;
  if(window.__dsLoading) return;
  window.__dsLoading=true;
  const files=['drugs-data.js','drugs-extra.js'];
  const next=(k)=>{
    if(k>=files.length){ window.__dsLoading=false;
      DG_ROWS=(window.DRUGS_DATA&&window.DRUGS_DATA.rows)?window.DRUGS_DATA.rows.concat(window.DRUGS_EXTRA||[]):DG_ROWS;
      DG_IDX=null;
      if(window.DG_DOSE_VIEW||window.DS_PREVIEW){ dsRender(); return; }
      try{ const f=document.querySelector('.dg-foot'); if(f&&typeof dgFoot==='function') f.outerHTML=dgFoot(); }catch(e){}
      try{ if(typeof dgState!=='undefined'&&dgState.q&&typeof dgRenderResults==='function') dgRenderResults(document); }catch(e){}
      return; }
    const sc=document.createElement('script'); sc.src=files[k]; sc.onload=()=>next(k+1); sc.onerror=()=>{window.__dsLoading=false;};
    document.body.appendChild(sc);
  };
  next(0);
}
function dsVolume(mg, strength){
  const m=String(strength||'').match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/\s*(\d+(?:\.\d+)?)\s*ml|\/\s*ml)/i);
  if(!m) return null;
  const mgAmt=parseFloat(m[1]), mlAmt=m[2]?parseFloat(m[2]):1;
  if(!(mgAmt>0)||!(mlAmt>0)) return null;
  return Math.round((mg/(mgAmt/mlAmt))*10)/10;
}
function dsLiquids(active){
  if(typeof DG_ROWS==='undefined' || !DG_ROWS.length) return [];
  const bases=dsBaseActives(active); if(!bases.length) return [];
  const out=[];
  for(let i=0;i<DG_ROWS.length && out.length<30;i++){
    const r=DG_ROWS[i];
    const rb=dsBaseActives(r[3]);
    if(!rb.length || !bases.some(b=>rb.includes(b))) continue;
    const _form=String(r[4]||'');
    if(!/شراب|معلق|نقط|قطرة|محلول/.test(_form)) continue;
    if(/قطرة|نقط/.test(_form) && /(عين|أذن|اذن|أنف|انف|ocular|otic|nasal)/i.test(_form)) continue;
    if(/قطرة|نقط/.test(_form) && /(عين|أذن|اذن|أنف|انف|ophthal|otic|nasal|eye|ear)/i.test(String(r[0]||'')+' '+String(r[1]||''))) continue;
    if(/(عين|أذن|اذن|أنف|انف|ophthalmic|otic|nasal|eye drop|ear drop)/i.test(String(r[0]||'')+' '+String(r[1]||''))) continue;
    if(/كريم|مرهم|جل|لوشن|شامبو|غسول|صابون|مرطب|لبوس|تحاميل|بخاخ|سبراي/.test(_form)) continue;
    if(/قطرة|نقط/.test(_form) && !/فموي|عن طريق الفم|oral/i.test(_form)) continue;
    let st=String(r[5]||'');
    if(!/mg/i.test(st)||!/ml/i.test(st)){
      const m2=String(r[0]||'').match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/\s*\d+(?:\.\d+)?\s*ml|\/\s*ml)/i);
      if(m2) st=m2[0];
    }
    if(!/mg/i.test(st)||!/ml/i.test(st)) continue;
    if(dsVolume(1,st)===null) continue;
    out.push({i, en:r[0], ar:r[1], st});
  }
  return out;
}
function dsRender(){
  const root=document.getElementById('tabContent'); if(!root) return;
  const row=DS.row;
  const who=row? dsWhoFor(row.active) : null;
  const list=DS.q? dsSearch(DS.q) : [];
  root.innerHTML = `
    ${window.DS_PREVIEW? '<div style="position:sticky;top:0;z-index:40;background:#FBEAE8;color:#B8443A;font-size:12px;font-weight:800;text-align:center;padding:8px 10px;border-bottom:1px solid #f0cfcb;margin:-2px 0 8px;">نسخة معاينة للتجربة فقط — مش للاستخدام في شغل الصيدلية لحد ما المراجعة تخلص</div>' : (window.DG_DOSE_VIEW? ((typeof dgSegHtml==='function')? dgSegHtml() : '<div class="dg-screen-title" style="margin:0 0 8px;">حاسبة الجرعات</div>') : '')}
    ${window.DG_DOSE_VIEW? '':'<div class="dg-screen-title">حاسبة الجرعات</div>'}
    <div class="card" style="margin-bottom:12px;">
      <input id="dsSearch" type="search" placeholder="اكتب اسم الدواء أو المادة الفعالة..." value="${esc(DS.q)}" autocomplete="off">
      <div class="ds-list" id="dsList">
        ${list.slice(0,10).map(x=>`<button type="button" class="ds-chip${row&&row.i===x.i?' on':''}" data-i="${x.i}">${esc(x.en)}<span>${esc(x.active||'')}</span></button>`).join('') || (DS.q? '<div class="empty-state">مفيش نتيجة</div>':'')}
      </div>
      ${(typeof DG_ROWS==='undefined'||!DG_ROWS.length)? '<div class="ds-hint">بيتحمل كتالوج الأصناف…</div>':''}
    </div>
    ${row? `
    <div class="card" style="margin-bottom:12px;">
      <p class="section-title" style="margin-bottom:6px;">${esc(row.en)} <span class="dg-sub">${esc(row.active||'المادة الفعالة غير محددة')}</span></p>
      <div class="ds-seg">
        <button type="button" data-mode="child" class="${DS.mode==='child'?'on':''}">طفل</button>
        <button type="button" data-mode="adult" class="${DS.mode==='adult'?'on':''}">كبير</button>
      </div>
      ${DS.mode==='child'? `
      <div class="ds-inputs">
        <label>الوزن (كجم)<input id="dsWeight" type="number" inputmode="decimal" min="0" step="0.1" value="${esc(DS.weight)}" placeholder="مثال 14"></label>
        <label>أو السن<input id="dsAge" type="number" inputmode="decimal" min="0" step="0.1" value="${esc(DS.age)}" placeholder="مثال 4"></label>
        <label>وحدة السن<select id="dsAgeUnit"><option value="year"${DS.ageUnit==='year'?' selected':''}>سنة</option><option value="month"${DS.ageUnit==='month'?' selected':''}>شهر</option></select></label>
      </div>
      <div class="ds-hint">الوزن المكتوب يدويًا هو الأساس. لو كتبت السن بس: الوزن = 2 × (السن + 4) — تقديري (APLS) للأعمار 1–10 سنة.</div>`:''}
    </div>
    <div class="card" id="dsResult">${dsResultHtml(row, who)}</div>`:''}
    ${dgFoot()}
  `;
  const inp=root.querySelector('#dsSearch');
  if(inp){
    inp.addEventListener('input', ()=>{ DS.q=inp.value; clearTimeout(window.__dsT); window.__dsT=setTimeout(dsRenderList,120); });
    inp.addEventListener('keydown', (e)=>{ if(e.key==='Enter'){ e.preventDefault(); } });
  }
  root.querySelectorAll('.ds-chip').forEach(b=> b.onclick=async ()=>{ const i=Number(b.dataset.i); const r=DG_ROWS[i]; DS.row={i, en:r[0], ar:r[1], active:r[3], form:r[4], st:r[5]}; DS.prod=null; dsRender(); try{ await dsAmtSyncDown(DS.row); }catch(e){} dsUpdate(); });
  root.querySelectorAll('.ds-seg button').forEach(b=> b.onclick=()=>{ DS.mode=b.dataset.mode; dsRender(); });
  const w=root.querySelector('#dsWeight'); if(w) w.oninput=()=>{ DS.weight=w.value; dsUpdate(); };
  const a=root.querySelector('#dsAge'); if(a) a.oninput=()=>{ DS.age=a.value; dsUpdate(); };
  const au=root.querySelector('#dsAgeUnit'); if(au) au.onchange=()=>{ DS.ageUnit=au.value; dsUpdate(); };
  dsWireProd();
}
function dsRenderList(){
  const box=document.getElementById('dsList'); if(!box) return;
  const list=DS.q? dsSearch(DS.q):[];
  box.innerHTML = list.slice(0,10).map(x=>`<button type="button" class="ds-chip${DS.row&&DS.row.i===x.i?' on':''}" data-i="${x.i}">${esc(x.en)}<span>${esc(x.active||'')}</span></button>`).join('')
    || (DS.q? '<div class="empty-state">مفيش نتيجة</div>':'');
  box.querySelectorAll('.ds-chip').forEach(b=> b.onclick=async ()=>{
    const i=Number(b.dataset.i); const r=DG_ROWS[i];
    DS.row={i, en:r[0], ar:r[1], active:r[3], form:r[4], st:r[5]}; DS.prod=null; dsRender();
    try{ await dsAmtSyncDown(DS.row); }catch(e){}
    dsUpdate();
  });
}
function dsUpdate(){
  const box=document.getElementById('dsResult'); if(!box||!DS.row) return;
  box.innerHTML=dsResultHtml(DS.row, dsWhoFor(DS.row.active));
  dsWireProd(); dsWireSrc(); dsWireAmt();
}
function dsAgePick(rows){
  if(!rows||!rows.length) return null;
  const ageM=dsAgeMonths(); if(ageM===null) return null;
  const y=ageM/12;
  let idx=0;
  if(y<0.5) idx=0; else if(y<1) idx=1; else if(y<4) idx=2; else if(y<9) idx=3; else if(y<14) idx=4; else if(y<19) idx=5; else idx=6;
  return rows[Math.min(idx, rows.length-1)];
}
const DS_AMT_KEY='ds_comp_amounts_v1';
const DS_AMT_URL='https://bgcttovuwvmrjfufqinv.supabase.co/rest/v1/';
const DS_AMT_PK='sb_publishable_yy0_ZA7bnwENS6BHO6oaIQ_CMVriKnb';
function dsAmtHeaders(prefer){ return {'apikey':DS_AMT_PK,'Authorization':'Bearer '+DS_AMT_PK,'Content-Type':'application/json','Prefer':prefer||'return=representation'}; }
const DS_AMT_MEM={};
function dsAmtAll(){ try{ return JSON.parse(localStorage.getItem(DS_AMT_KEY)||'{}')||{}; }catch(e){ return {}; } }
function dsAmtKeyOf(row){ return String(row.en||'').trim().toLowerCase()+'#'+String(row.st||'').trim().toLowerCase(); }
function dsAmtGet(row){ const k=dsAmtKeyOf(row); if(DS_AMT_MEM[k]) return DS_AMT_MEM[k]; const a=dsAmtAll(); return a[k]||null; }
function dsAmtSet(row,obj){ const k=dsAmtKeyOf(row); DS_AMT_MEM[k]=obj; const a=dsAmtAll(); a[k]=obj; try{ localStorage.setItem(DS_AMT_KEY,JSON.stringify(a)); }catch(e){} }
function dsAmtConfirmed(row){ try{ return sessionStorage.getItem('ds_conf_'+dsAmtKeyOf(row))==='1'; }catch(e){ return false; } }
function dsAmtConfirm(row){ try{ sessionStorage.setItem('ds_conf_'+dsAmtKeyOf(row),'1'); }catch(e){} }
function dsUnitOf(v){ const m=String(v||'').match(/(mcg|µg|mg|g|iu)\b/i); return m? m[1].toLowerCase().replace('µg','mcg') : ''; }
function dsNumOf(v){ const m=String(v||'').replace(/,/g,'').match(/([\d.]+)/); return m? parseFloat(m[1]) : null; }
function dsMass(v,u){ if(u==='g') return v*1000; if(u==='mg') return v; if(u==='mcg') return v/1000; return null; }
function dsCompAmountsHtml(row, items){
  const saved=dsAmtGet(row)||{};
  const editing=DS.amtEdit===true;
  const confirmed=dsAmtConfirmed(row);
  const has=Object.keys(saved).length>0;
  if(!has || editing){
    const fields=items.map(x=>{
      const cur=saved[x.b]||{};
      return `<div class="ds-amt-row" style="display:flex;gap:6px;align-items:center;margin:6px 0;">
        <span dir="ltr" style="flex:1;font-size:12.5px;">${esc(x.b)}</span>
        <input class="ds-amt-in" data-b="${esc(x.b)}" type="number" inputmode="decimal" min="0" step="0.01" value="${cur.v!==undefined?esc(String(cur.v)):''}" placeholder="0" style="width:80px;">
        <select class="ds-amt-un" data-b="${esc(x.b)}" style="width:70px;">
          ${['mg','mcg','IU','g'].map(u=>`<option value="${u}"${((cur.u||'mg')===u)?' selected':''}>${u}</option>`).join('')}
        </select>
      </div>`;
    }).join('');
    return `<div class="ds-dose-big" style="font-size:15px;">تركيزات المواد الفعالة</div>
      <div class="ds-hint">اكتب كمية كل مادة في الصنف (من النشرة أو العلبة). بتتحفظ على السيرفر وتظهر على كل الأجهزة.</div>
      <div style="margin-top:6px;">${fields}</div>
      <button type="button" class="btn small" id="dsAmtSave" style="margin-top:6px;">حفظ التركيزات</button>
      <div class="ds-hint" style="margin-top:6px;">مفيش حساب جرعة قبل ما التركيزات تتحفظ وتتراجع.</div>`;
  }
  if(!confirmed){
    return `<div class="ds-dose-big" style="font-size:15px;">راجع تركيزات المواد الفعالة قبل حساب الجرعة</div>
      <div class="ds-hint">التركيزات دي محفوظة على السيرفر، ومتاحة على كل الأجهزة.</div>
      <div style="margin-top:6px;">${items.map(x=>{const c=saved[x.b]; return c? `<div class="dg-kv"><span dir="ltr">${esc(x.b)}</span><b dir="ltr" style="unicode-bidi:isolate;">${esc(String(c.v))} ${esc(c.u||'mg')}</b></div>`:'';}).join('')}</div>
      <div style="display:flex;gap:8px;margin-top:8px;">
        <button type="button" class="btn small" id="dsAmtOk">تمام</button>
        <button type="button" class="btn secondary small" id="dsAmtEdit">تعديل التركيزات</button>
      </div>`;
  }
  // الأرقام المعروضة: الكميات كما هي — مفيش نسب مئوية
  const lines=[];
  for(const x of items){
    const c=saved[x.b]; if(!c) continue;
    const uRaw=c.u||'mg';
    const nm=x.el||x.b;
    const nmAr=({calcium:'كالسيوم',magnesium:'ماغنيسيوم',zinc:'زنك',iron:'حديد',potassium:'بوتاسيوم',sodium:'صوديوم','vitamin d':'فيتامين د','vitamin c':'فيتامين ج','vitamin b12':'فيتامين ب12','folic acid':'فوليك أسيد'})[nm]||nm;
    lines.push(`<div class="dg-kv"><span dir="ltr">${esc(nmAr)}</span><b dir="ltr" style="unicode-bidi:isolate;">${esc(String(c.v))} ${esc(uRaw)}${x.f? ` <span style="font-size:11px;color:#888;">(${esc(x.b)})</span>`:''}</b></div>`);
  }
  return `<div class="ds-dose-big" style="font-size:15px;">تركيزات المواد الفعالة</div>
    <div style="margin-top:6px;">${lines.join('')}</div>
    <div class="ds-hint">الكميات دي تركيب الصنف من النشرة — مش جرعة.</div>
    <button type="button" class="btn secondary small" id="dsAmtEdit" style="margin-top:6px;">تعديل التركيزات</button>`;
}
function dsComboKeyOf(active){
  const list=dsIngredientList(active).slice().sort();
  return list.join('|');
}
function dsComboFor(active){
  const C=window.COMBO_DOSE||{}; const k=dsComboKeyOf(active);
  if(C[k]) return C[k];
  // tolerant: try matching on the two main ingredients in any order
  const list=dsIngredientList(active);
  for(const key in C){
    const parts=key.split('|');
    if(parts.length===list.length && parts.every(x=>list.indexOf(x)>=0)) return C[key];
  }
  return null;
}
function dsComboStrengthBase(combo, row){
  const st=(String(row.st||'')+' '+String(row.en||'')).toLowerCase().replace(/\s+/g,'');
  const isLiq=/شراب|معلق|نقط|قطرة|محلول|سائل/.test(String(row.form||''));
  const table=isLiq? (combo.liquid||[]) : (combo.solid||[]);
  for(const pair of table){
    const total=pair[0], base=pair[1];
    if(st.indexOf(String(total))>=0) return {total:total, base:base, liquid:isLiq};
  }
  // fallback: زوج «a/b» زي 1gm/125mg أو 400/80mg — الأساسي حسب ترتيبه
  const pm=st.match(/(\d+(?:\.\d+)?)\s*(gm|g|mg)?\s*\/\s*(\d+(?:\.\d+)?)\s*(mg|g|gm)?/);
  if(pm){
    const conv=(v,u)=>{ const n=parseFloat(v); return (u==='g'||u==='gm')? n*1000 : n; };
    const a=conv(pm[1], pm[2]), b=conv(pm[3], pm[4]);
    const base = combo.basePos==='second'? b : a;
    if(base>0) return {total:a+b, base:base, liquid:isLiq};
  }
  return null;
}
const DS_VERIFIED_COMBO = new Set(['amoxicillin|clavulanic acid','sulfamethoxazole|trimethoprim']);
function dsComboHtml(row){
  const combo=dsComboFor(row.active);
  if(!combo) return null;
  if(!DS_VERIFIED_COMBO.has(dsComboKeyOf(row.active))){
    return `<div class="ds-dose-big" style="font-size:15px;">منتج مركّب — نص المرجع</div>
      <div class="ds-quote" style="margin-top:6px;">${esc(String(combo.child&&combo.child.dose||'').slice(0,500))}</div>
      <div class="ds-ref">التركيبة دي لسه تحت المراجعة — مفيش حساب آلي. راجع النشرة.</div>`;
  }
  const note=`<div class="ds-hint" style="margin-top:6px;">الجرعة محسوبة على ${esc(combo.baseAr)} (${esc(combo.base)}) — مش على مجموع المادتين.</div>`;
  const srcBtn=(d)=>`<button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
    <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
      <div class="ds-src">${d.src==='WHO2010'
        ? `الجرعة منقولة من WHO Model Formulary for Children 2010 — صفحة ${d.page} · <a href="${WHO_PDF}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`
        : `الجرعة منقولة من WHO Model Formulary 2008 — صفحة ${d.page} · <a href="${(window.WHO_ADULT_SRC||{}).url||''}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`}</div>
      <div class="ds-quote">${esc(d.dose)}</div>
      ${combo.setid? `<div class="ds-src" style="margin-top:6px;">تركيب الشراب من ملصق DailyMed/openFDA · <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(combo.setid)}" target="_blank" rel="noopener">افتح الملصق</a></div>`:''}
      <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
    </div>`;
  if(DS.mode==='adult'){
    const ad=combo.adult;
    const seg=String(ad.dose).match(/(ADULT[^;]*?(?:;|$))/i);
    return `<div class="ds-dose-big" style="font-size:17px;">جرعة الكبار — ${esc(combo.baseAr)}</div>
      <div class="ds-quote" style="margin-top:6px;">${esc(seg? seg[1] : String(ad.dose).replace(/^\(?\s*\d+(\.\d+)*\s*(,\s*\d+(\.\d+)*\s*)*\)?\s*/,'').replace(/^\d+\.\d+\s+/,'').replace(/^[•·]\s*/,'').slice(0,320))}</div>
      ${note}${srcBtn(ad)}`;
  }
  const w=dsWeight();
  const ageM=dsAgeMonths();
  if(!w.kg) return `<div class="ds-dose-big" style="font-size:17px;">جرعة الأطفال — ${esc(combo.baseAr)}</div>
    <div class="empty-state">اكتب الوزن (أو السن) عشان نحسب الجرعة.</div>${note}${srcBtn(combo.child)}`;
  const ageY = ageM!==null? ageM/12 : null;
  const comp=dsComboStrengthBase(combo, row);
  const labelSrc=(d)=>`<button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
    <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
      <div class="ds-src">الجرعة منقولة من ملصق الصنف على DailyMed/openFDA${d.brand? ' — '+esc(d.brand):''} · <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(d.setid||'')}" target="_blank" rel="noopener">افتح الملصق</a></div>
      <div class="ds-quote">${esc(d.dose)}</div>
      <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
    </div>`;
  // 1) جرعة الوزن من ملصق الصنف (الأولوية الأولى)
  if(combo.childLabel && (ageY===null || ageY>=0.25) && w.kg>=4){
    const L=combo.childLabel;
    const lo=L.mgPerKgPerDay[0]*w.kg, hi=L.mgPerKgPerDay[1]*w.kg;
    const t=L.times||2;
    const loD=lo/t, hiD=hi/t;
    let volHtml='';
    if(comp && comp.liquid){
      const perMl=comp.base/5;
      const mlo=Math.round((loD/perMl)*10)/10, mhi=Math.round((hiD/perMl)*10)/10;
      volHtml=`<div class="ds-ml">${mlo===mhi? mlo : mlo+' – '+mhi} مل · ${t} مرات يوميًا <span>(التركيز ${comp.base} مجم ${esc(combo.base)} في 5 مل)</span></div><div class="ds-hint">الإجمالي: ${Math.round(lo*5/comp.base*10)/10}–${Math.round(hi*5/comp.base*10)/10} مل في اليوم</div>`;
    } else if(comp){
      volHtml=`<div class="ds-hint">الجرعة بالوحدة: ${Math.round(loD)}–${Math.round(hiD)} مجم ${esc(combo.base)} — قارنها بتركيز العلبة.</div>`;
    } else {
      const savedC=dsAmtGet(row)||{}; const cObj=savedC['__baseconc']||null; const conc=cObj? parseFloat(cObj.v):null;
      if(conc){
        const mlo=Math.round((loD*5/conc)*10)/10, mhi=Math.round((hiD*5/conc)*10)/10;
        volHtml=`<div class="ds-ml">${mlo===mhi? mlo : mlo+' – '+mhi} مل · ${t} مرات يوميًا <span>(التركيز ${esc(String(conc))} مجم ${esc(combo.base)} في 5 مل)</span></div>`;
      } else {
        volHtml=`<div class="ds-hint">تركيز ${esc(combo.baseAr)} مش مسجل في الكارت — اكتبه من العلبة:</div>
          <div style="display:flex;gap:6px;align-items:center;margin-top:6px;">
            <input class="ds-baseconc-in" type="number" inputmode="decimal" min="0" step="0.01" placeholder="مثال 400" style="width:110px;">
            <span style="font-size:12.5px;">مجم ${esc(combo.base)} في 5 مل</span>
            <button type="button" class="btn small" id="dsBaseConcSave">حفظ التركيز</button>
          </div>`;
      }
    }
    const alt = L.altMgPerKgPerDay? (()=>{
      const at=L.altTimes||3;
      const alo=L.altMgPerKgPerDay[0]*w.kg, ahi=L.altMgPerKgPerDay[1]*w.kg;
      const aloD=alo/at, ahiD=ahi/at;
      let mlTxt='';
      if(comp && comp.liquid){ const perMl=comp.base/5; const m1=Math.round((aloD/perMl)*10)/10, m2=Math.round((ahiD/perMl)*10)/10; mlTxt=` = ${m1}–${m2} مل كل جرعة`; }
      return `<div class="ds-hint" style="margin-top:6px;">بديل من نفس الملصق (كل 8 ساعات): ${L.altMgPerKgPerDay[0]}–${L.altMgPerKgPerDay[1]} مجم/كجم/يوم × ${w.kg} كجم = ${Math.round(alo)}–${Math.round(ahi)} مجم/يوم ÷ ${at} جرعات = ${Math.round(aloD)}–${Math.round(ahiD)} مجم كل 8 ساعات${mlTxt}.</div>`;
    })() : '';
    const perDayMl = (comp && comp.liquid)? (()=>{ const perMl=comp.base/5; const m1=Math.round((lo/perMl)*10)/10, m2=Math.round((hi/perMl)*10)/10; return ` = ${m1}–${m2} مل في اليوم`; })() : '';
    return `<div class="ds-dose-big" style="font-size:17px;">جرعة الأطفال — ${esc(combo.baseAr)}</div>
      <div class="dg-kv"><span>الوزن المستخدم</span><b>${w.kg} كجم ${w.est?'<span class="dg-diff">تقديري من السن</span>':''}</b></div>
      <div class="ds-hint" style="margin-top:8px;font-size:13px;"><b>1)</b> الأساس بالوزن: ${esc(L.mgPerKgPerDay[0]===L.mgPerKgPerDay[1]? String(L.mgPerKgPerDay[0]) : L.mgPerKgPerDay[0]+'–'+L.mgPerKgPerDay[1])} مجم/كجم/يوم × ${w.kg} كجم = <b>${Math.round(lo)}–${Math.round(hi)} مجم/يوم</b>${perDayMl}</div>
      <div class="ds-hint" style="font-size:13px;"><b>2)</b> التقسيم: ÷ ${t} جرعات = <b>${Math.round(loD)}–${Math.round(hiD)} مجم كل ${t===2?'12':'8'} ساعة</b></div>
      <div class="ds-hint" style="font-size:13px;"><b>3)</b> بالميللي: <b>${(function(){ if(!(comp&&comp.liquid)) return '—'; const perMl=comp.base/5; const m1=Math.round((loD/perMl)*10)/10, m2=Math.round((hiD/perMl)*10)/10; return m1===m2? m1+' مل كل جرعة' : m1+'–'+m2+' مل كل جرعة'; })()}</b> (تركيز ${comp&&comp.liquid? comp.base+' مجم في 5 مل':'غير معروف'})</div>
      <div class="ds-hint" style="margin-top:6px;">المصدر: <b>ملصق الصنف</b> — الأولوية على المرجع العام.</div>
      ${ageY===null? `<div class="ds-hint" style="color:#B8443A;">السن مش مدخل — حسبنا بجرعة الوزن من الملصق (تنطبق من 3 شهور وأكثر). لو المولود أقل من 3 شهور راجع المرجع العام.</div>`:''}
      ${alt}
      ${volHtml}
      ${note}
      <div class="dg-kv" style="margin-top:8px;"><span>جرعة المرجع العام (بالسن)</span><b style="font-weight:600;font-size:11.5px;">${esc(combo.child.dose.slice(0,80))}…</b></div>
      <div class="ds-ref">جرعة بالسن من المرجع العام — راجع نشرة الصنف قبل الاستخدام.</div>
      ${labelSrc(L)}`;
  }
  // 2) المرجع العام بالسن/الوزن
  let mgPerDose=null, times=null, basis='';
  if(combo.base==='amoxicillin'){
    if(ageY!==null && ageY<1){ mgPerDose=w.kg*20/3; times=3; basis='20 مجم/كجم/يوم ÷ 3 جرعات (تحت سنة)'; }
    else if(ageY!==null && ageY<6){ mgPerDose=125; times=3; basis='125 مجم كل 8 ساعات (1–6 سنين)'; }
    else if(ageY!==null){ mgPerDose=250; times=3; basis='250 مجم كل 8 ساعات (6–12 سنة وأكثر)'; }
  } else if(combo.base==='trimethoprim'){
    mgPerDose=w.kg*4; times=2; basis='4 مجم/كجم/جرعة مرتين يوميًا (أقصى 160 مجم)';
    if(mgPerDose>160) mgPerDose=160;
  }
  if(mgPerDose===null) return `<div class="empty-state">التركيبة دي محتاجة وزن أو سن — اكتبهم.</div>${note}${srcBtn(combo.child)}`;
  let volHtml='';
  if(comp && comp.liquid){
    const mgPerMl = comp.base/5;
    const ml = Math.round((mgPerDose/mgPerMl)*10)/10;
    volHtml=`<div class="ds-ml">${ml} مل · ${times} مرات يوميًا <span>(التركيز ${comp.base} مجم ${esc(combo.base)} في 5 مل)</span></div>`;
  } else if(comp && !comp.liquid){
    volHtml=`<div class="ds-hint">الجرعة بالقرص/الكيس: ${comp.base} مجم ${esc(combo.base)} في الوحدة — قارنها بالتركيز المكتوب على العلبة.</div>`;
  } else {
    const savedC=dsAmtGet(row)||{};
    const cObj=savedC['__baseconc']||null;
    const conc=cObj? parseFloat(cObj.v):null;
    if(conc){
      const ml=Math.round((mgPerDose*5/conc)*10)/10;
      volHtml=`<div class="ds-ml">${ml} مل · ${times} مرات يوميًا <span>(التركيز ${esc(String(conc))} مجم ${esc(combo.base)} في 5 مل)</span></div>`;
    } else {
      volHtml=`<div class="ds-hint">تركيز ${esc(combo.baseAr)} مش مسجل في الكارت — اكتبه من العلبة:</div>
        <div style="display:flex;gap:6px;align-items:center;margin-top:6px;">
          <input class="ds-baseconc-in" type="number" inputmode="decimal" min="0" step="0.01" placeholder="مثال 400" style="width:110px;">
          <span style="font-size:12.5px;">مجم ${esc(combo.base)} في 5 مل</span>
          <button type="button" class="btn small" id="dsBaseConcSave">حفظ التركيز</button>
        </div>`;
    }
  }
  return `<div class="ds-dose-big" style="font-size:17px;">جرعة الأطفال — ${esc(combo.baseAr)}</div>
    <div class="ds-dose-big">${Math.round(mgPerDose*10)/10} مجم <span>للجرعة</span></div>
    <div class="dg-kv"><span>الوزن المستخدم</span><b>${w.kg} كجم ${w.est?'<span class="dg-diff">تقديري من السن</span>':''}</b></div>
    <div class="dg-kv"><span>عدد المرات</span><b>${times} مرة يوميًا</b></div>
    <div class="ds-hint">${esc(basis)}</div>
    ${volHtml}
    ${note}
    <div class="ds-ref">جرعة بالسن من المرجع العام — راجع نشرة الصنف قبل الاستخدام.</div>
    ${srcBtn(combo.child)}`;
}
function dsComboLabelFor(active){
  const L=window.COMBO_LABEL||{};
  const parts=String(active||'').toLowerCase().split('+').map(x=>x.trim()).sort();
  for(const k in L){
    const kp=k.toLowerCase().split('+').map(x=>x.trim()).sort();
    if(kp.length===parts.length && kp.every((x,i)=>x===parts[i])) return L[k];
  }
  return null;
}
function dsCompoundHtml(row){
  const D=window.ODS_DOSE||{};
  const raw=String(row.active||'').split('+').map(x=>x.trim()).filter(Boolean);
  const items=raw.map(name=>{
    const low=name.toLowerCase().replace(/\s+/g,' ').trim();
    let f=null;
    if(DS_ELEM_F[low]!==undefined) f=DS_ELEM_F[low];
    else { for(const k in DS_ELEM_F){ if(low.indexOf(k)===0){ f=DS_ELEM_F[k]; break; } } }
    let elBase;
    if(f!==null) elBase=low.replace(/\s+(carbonate|citrate|gluconate|lactate|oxide|sulfate|sulphate|phosphate|chloride|fumarate|bisglycinate|acetate|hydrochloride)$/,'').trim();
    else elBase=dsIngredientList(name)[0]||low;
    const k=DS_SUPP_ALIAS[elBase]||DS_SUPP_ALIAS[low]||elBase;
    return {b:name, el:elBase, f:f, s:(k&&D[k])?D[k]:null};
  });
  const suppN=items.filter(x=>x.s).length;
  const SD=(window.SUPP_DOSE||{});
  const _key=String(row.en||'').toLowerCase().replace(/\s+/g,' ').trim();
  const sd=SD[_key]||null;
  const cl=dsComboLabelFor(row.active);
  const clBlock = cl? `<div class="ds-dose-big" style="font-size:17px;">الجرعة المعتادة (كبار)</div>
       <div class="ds-quote" style="margin-top:6px;">${esc(cl.dose)}</div>
       <div class="ds-src">النص منقول من ملصق الصنف على DailyMed/openFDA · <a href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(cl.setid||'')}" target="_blank" rel="noopener">افتح الملصق</a></div>
       <div style="border-top:1px dashed var(--border);margin:10px 0 6px;"></div>` : '';
  const doseBlock = sd
    ? `<div class="ds-dose-big" style="font-size:17px;">الجرعة المعتادة</div>
       <div class="ds-dose-big">${esc(sd.dose)}</div>
       ${sd.conc? `<div class="ds-hint">التركيز: ${esc(sd.conc)}</div>`:''}
       <div class="ds-src">النص منقول من ${esc(sd.src||'نشرة المنتج')}${sd.link? ` · <a href="${esc(sd.link)}" target="_blank" rel="noopener">افتح المصدر</a>`:''}</div>`
    : `<div class="ds-dose-big" style="font-size:17px;">الجرعة</div>
       <div class="empty-state">الجرعة: راجع النشرة — مفيش جرعة معتادة مسجلة للصنف ده من مصدر رسمي.</div>`;
  const head=`${clBlock}${doseBlock}<div class="ds-dose-big" style="font-size:15px;margin-top:10px;">منتج مركّب — الجرعات دي لكل مكوّن على حدة، مش جرعة المنتج.</div>`;
  if(suppN>=2){
    const saved=dsAmtGet(row);
    const amountsBlock=dsCompAmountsHtml(row, items);
    const lines=items.map(x=>{
      if(!x.s) return `<div class="dg-kv"><span dir="ltr">${esc(x.b)}</span><b style="color:#8a6d3b;">مش في المرجع</b></div>`;
      const rec=dsAgePick(x.s.rec);
      return `<div class="dg-kv"><span dir="ltr">${esc(x.s.name||x.b)}</span><b dir="ltr" style="unicode-bidi:isolate;">${rec? esc(rec[1]) : 'حدد السن'}</b></div>`;
    }).join('');
    const links=items.filter(x=>x.s).map(x=>`<a href="${esc(x.s.url)}" target="_blank" rel="noopener">${esc(x.s.name||x.b)}</a>`).join(' · ');
    return head + `<div style="margin-top:8px;">${lines}</div>
      <div class="ds-hint">الجرعات دي يومية موصى بها للشخص السليم حسب السن (RDA/AI) من NIH Office of Dietary Supplements — مش جرعة علاجية ومش جرعة المنتج.</div>
      <div style="margin-top:10px;border-top:1px dashed var(--border);padding-top:8px;">${(items.some(x=>!x.s)||saved) ? (saved? amountsBlock : `<div class="ds-ref">التركيب مش مسجل — أدخل تركيزات المواد الفعالة.</div>`+amountsBlock) : ''}</div>
      <button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
      <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
        <div class="ds-src">المصدر: NIH Office of Dietary Supplements · ${links}</div>
        <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
      </div>`;
  }
  return head + `<div class="ds-ref">منتج مركّب — راجع النشرة.</div>
    <div class="ds-hint">المراجع اللي عندنا بتدي جرعة لكل مادة لوحدها؛ ممنوع نجمّع جرعات مكوّنات منتج مركّب أو نحسبها من دواء مشابه.</div>`;
}
function dsWireAmt(){
  const box=document.getElementById('dsResult'); if(!box) return;
  const sv=box.querySelector('#dsAmtSave');
  if(sv) sv.onclick=()=>{
    const obj={};
    box.querySelectorAll('.ds-amt-in').forEach(inp=>{
      const b=inp.dataset.b; const v=parseFloat(inp.value);
      if(!(v>0)) return;
      const sel=box.querySelector('.ds-amt-un[data-b="'+b.replace(/"/g,'\\"')+'"]');
      obj[b]={v:v, u:(sel? sel.value : 'mg')};
    });
    if(!Object.keys(obj).length) return;
    dsAmtSet(DS.row, obj); DS.amtEdit=false; dsAmtConfirm(DS.row); dsUpdate();
    dsAmtPush(DS.row, obj).then(ok=>{ if(!ok){ const b=document.getElementById('dsResult'); if(b){ const n=document.createElement('div'); n.className='ds-ref'; n.style.marginTop='6px'; n.textContent='مش اتحفظت على السيرفر — جرّب تاني.'; b.appendChild(n);} } });
  };
  const ok=box.querySelector('#dsAmtOk');
  if(ok) ok.onclick=()=>{ dsAmtConfirm(DS.row); DS.amtEdit=false; dsUpdate(); };
  const ed=box.querySelector('#dsAmtEdit');
  if(ed) ed.onclick=()=>{ DS.amtEdit=true; dsUpdate(); };
  const bs=box.querySelector('#dsBaseConcSave');
  if(bs) bs.onclick=()=>{
    const inp=box.querySelector('.ds-baseconc-in'); const v=parseFloat(inp?inp.value:0);
    if(!(v>0)) return;
    const cur=dsAmtGet(DS.row)||{}; cur['__baseconc']={v:v,u:'mg/5ml'};
    dsAmtSet(DS.row, cur); dsAmtConfirm(DS.row); dsUpdate();
    dsAmtPush(DS.row, cur).then(ok=>{ if(!ok){ const b2=document.getElementById('dsResult'); if(b2){ const n=document.createElement('div'); n.className='ds-ref'; n.style.marginTop='6px'; n.textContent='مش اتحفظ على السيرفر — جرّب تاني.'; b2.appendChild(n);} } });
  };
  const cs=box.querySelector('#dsConcSave');
  if(cs) cs.onclick=()=>{
    const inp=box.querySelector('.ds-conc-in'); const v=parseFloat(inp?inp.value:0);
    if(!(v>0)) return;
    const cur=dsAmtGet(DS.row)||{}; cur['__conc']={v:v,u:'mg/ml'};
    dsAmtSet(DS.row, cur); dsAmtConfirm(DS.row); dsUpdate();
    dsAmtPush(DS.row, cur).then(ok=>{ if(!ok){ const b=document.getElementById('dsResult'); if(b){ const n=document.createElement('div'); n.className='ds-ref'; n.style.marginTop='6px'; n.textContent='مش اتحفظ على السيرفر — جرّب تاني.'; b.appendChild(n);} } });
  };
}
function dsDoseAmbiguous(dose){
  const txt=String(dose||'').replace(/(?:maximum|max\.?|usual maximum|up to a maximum)[^.;]{0,90}/gi,' ');
  const re=/(\d+(?:\.\d+)?)(?:\s*[–-]\s*(\d+(?:\.\d+)?))?\s*(mg|microgram|mcg|micrograms)\s*\/\s*kg/gi;
  const vals=new Set(); let m;
  while((m=re.exec(txt))){ vals.add(m[1]+'-'+(m[2]||'')); }
  return vals.size>1;
}
const DS_VERIFIED_CHILD = new Set(Object.keys(window.DS_CHILD_QA||{}));
function dsChildCfg(active){
  const C=window.DS_CHILD_QA||{};
  for(const b of dsIngredientList(active)){ const k=DS_SYN[b]||b; if(C[k]) return C[k]; if(C[b]) return C[b]; }
  return null;
}
const DS_VERIFIED_ADULT = new Set(['metformin','chlorphenamine','amlodipine','paracetamol','solifenacin','rosuvastatin','atorvastatin','pregabalin','empagliflozin'].concat(Object.keys(window.FDA_DOSE||{})));
function dsVerifiedChild(row){
  if(!dsChildCfg(row.active)) return false;
  const who=dsWhoFor(row.active);
  if(!who) return false;
  if(who.src==='openFDA' && !who.setid) return false;   // بلا setid/لينك = مش متحقق
  return true;
}
function dsVerifiedAdult(row){ return dsIngredientList(row.active).some(b=>DS_VERIFIED_ADULT.has(b)); }
function dsTextOnly(who, label){
  const src = who.src==='openFDA'
    ? `الجرعة منقولة من ملصق الدواء على DailyMed/openFDA · <a href="${esc(who.link||'')}" target="_blank" rel="noopener">افتح الملصق</a>`
    : `النص من WHO Model Formulary — صفحة ${who.page} · <a href="${WHO_PDF}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`;
  return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
      <span style="background:#FBEAE8;color:#B8443A;font-size:11px;font-weight:800;border-radius:12px;padding:3px 10px;">تحت المراجعة</span>
      <span style="font-size:13px;font-weight:800;color:var(--primary-dark);">${esc(label)} — نص المرجع</span>
    </div>
    <div class="ds-quote" style="margin-top:6px;">${esc(String(who.dose||'').slice(0,600))}</div>
    <div class="ds-ref">المادة دي لسه تحت المراجعة — مفيش حساب آلي. راجع النشرة.</div>
    <div class="ds-src" style="margin-top:6px;">${src}</div>`;
}
function dsMatAgeIssue(row, ageMonths){
  if(ageMonths==null) return null;
  const c=dsChildCfg(row.active)||{};
  if(c.minAgeMonths==null && c.minAgeYears==null) return null;
  const min=c.minAgeMonths!=null? c.minAgeMonths : c.minAgeYears*12;
  if(ageMonths<min) return `المرجع بيحدد المادة دي من سن ${min>=12? (min/12)+' سنة' : min+' شهر'} وفوق — مفيش حساب آلي تحت السن ده. ${c.warn||''}`.trim();
  return null;
}
function dsFormAgeIssue(row, ageMonths){
  if(ageMonths==null) return null;
  const f=String(row.form||''), nm=String(row.en||'');
  const liquid=/شراب|معلق|نقط|محلول|قطرة فموية/i.test(f);
  const tablet=/أقراص|اقراص|قرص|كبسول|tab|cap/i.test(f+nm);
  const supp=/لبوس|تحاميل/i.test(f);
  const er=/(مديد|مغلف|retard|\bsr\b|\bxr\b|\ber\b|f\.c\.|sustained|extended)/i.test(f+' '+nm);
  if(liquid) return null;
  if(supp) return null;
  if(tablet && ageMonths < 72) return er? 'الشكل ده أقراص مديدة الإفراج/مغلفة — مش مناسب للأطفال (راجع النشرة).' : 'أقراص/كبسولات مش مناسبة تحت 6 سنين — استخدم الشكل المناسب لنفس المادة لو متوفر (راجع النشرة).';
  if(er && ageMonths < 144) return 'الشكل مديد الإفراج/مغلف — مش مناسب للأطفال تحت 12 سنة (راجع النشرة).';
  return null;
}
function dsNonOralForm(row){
  const f=String(row.form||''), n=String(row.en||'')+' '+String(row.ar||'');
  if(/فموي|oral|عن طريق الفم/i.test(f)) return null;
  if(/محلول|لوشن|سبراي|سبراى|دهان|صبغة|جيل|ايمولجيل|إيمولجيل|topical|lotion|spray|solution|emulgel|gel/i.test(f)) return f;
  if(!f.trim()){
    if(/(gel|cream|ointment|eye|ear|ophthal|otic|nasal|suppositor|drop|شامبو|غسول|قطرة|كريم|مرهم|لبوس|تحاميل|جل)/i.test(n)) return 'شكل مش مسجل (الاسم موضعي)';
    return null;
  }
  if(/قطرة|نقط|لبوس|تحاميل|تحميلة|كريم|مرهم|جل|لوشن|شامبو|غسول|صابون|مرطب|بخاخ|سبراي/.test(f)) return f;
  if(/(eye|ear|ophthal|otic|nasal|rectal|vaginal|drop|ointment|cream|gel|lotion|shampoo)/i.test(f)) return f;
  if(/(قطرة|نقط|مرهم|كريم|لبوس)/.test(n) && /(عين|أذن|اذن|أنف|انف|شرجي)/.test(n)) return f||n;
  return null;
}
function dsResultHtml(row, who){
  if(DS.mode==='child'){
    const _ma=dsMatAgeIssue(row, dsAgeMonths());
    if(_ma) return `<div class="ds-dose-big" style="font-size:17px;">الجرعة</div>
      <div class="empty-state">غير مناسب لهذا السن</div>
      <div class="ds-ref">${esc(_ma)}</div>`;
    const _iss=dsFormAgeIssue(row, dsAgeMonths());
    if(_iss) return `<div class="ds-dose-big" style="font-size:17px;">الجرعة</div>
      <div class="empty-state">غير مناسب لهذا السن</div>
      <div class="ds-ref">${esc(_iss)}</div>`;
  }
  const _no=dsNonOralForm(row);
  if(_no){
    const _lab = DS.mode==='adult'? 'جرعة الكبار':'جرعة الأطفال';
    const _src = who || (DS.mode==='adult'? dsAdultFor(row.active) : null);
    if(_src && (_src.dose||_src.text)) return dsTextOnly(_src, _lab) + `<div class="ds-ref">الشكل الصيدلي (${esc(_no)}) مش فموي — مفيش جرعة فموية بتعرض ليه. راجع النشرة.</div>`;
    return `<div class="ds-dose-big" style="font-size:15px;">${_lab}</div><div class="empty-state">الشكل الصيدلي (${esc(_no)}) مش فموي — مفيش جرعة فموية بتعرض ليه.</div><div class="ds-ref">راجع النشرة.</div>`;
  }
  // AWaRe 2022 (Table 50.1) — لو المادة عندها صف في جدول الأطفال الرسمي، ده بياخد الأولوية
  if(DS.mode!=='adult' && window.AWARE_RENDER){
    try{
      const _aw=window.AWARE_RENDER.for(row.active, row.form);
      if(_aw) return window.AWARE_RENDER.html(_aw, row);
    }catch(e){}
  }
  if(dsIngredientList(row.active).length>1){
    try{ const c=dsComboHtml(row); if(c) return c; }catch(e){}
    return dsCompoundHtml(row);
  }
  if(DS.mode==='adult'){
    const ad=dsAdultFor(row.active);
    if(!ad) return `<div class="empty-state">مفيش جرعة للكبار في المصادر للمادة: ${esc(row.active||'')}</div>
      <div class="ds-ref">ممنوع نعرض جرعة الأطفال على الكبار.</div>`;
    if(!dsVerifiedAdult(row)) return dsTextOnly(ad, 'جرعة الكبار');
    const seg=ad.src==='openFDA' ? null : String(ad.dose).match(/(ADULT[^;]*?(?:;|$))/i);
    return `<div class="ds-dose-big" style="font-size:17px;">جرعة الكبار</div>
      ${!String(row.form||'').trim()? `<div class="ds-hint" style="color:#8a6d3b;">الشكل الصيدلي مش مسجل في الكتالوج — الجرعة دي من ملصق المادة الفعالة. راجع العلبة.</div>`:''}
      ${ad.ind? `<div class="dg-kv"><span>الاستطباب</span><b dir="ltr" style="font-weight:600;font-size:12px;text-align:left;unicode-bidi:isolate;">${esc(ad.ind)}</b></div>`:''}
      ${ad.max? `<div class="dg-kv"><span>أقصى جرعة في الملصق</span><b dir="ltr" style="unicode-bidi:isolate;">${esc(ad.max)}</b></div>`:''}
      <div class="ds-quote" style="margin-top:6px;">${esc(seg? seg[1] : String(ad.dose).replace(/^\(?\s*\d+(\.\d+)*\s*(,\s*\d+(\.\d+)*\s*)*\)?\s*/,'').replace(/^\d+\.\d+\s+/,'').replace(/^[•·]\s*/,'').slice(0,320))}</div>
      <button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
      <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
        <div class="ds-src">${dsDoseSrcHtml(ad)}</div>
        <div class="ds-quote">${esc(ad.dose)}</div>
        <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
      </div>`;
  }
  const supp=dsSuppFor(row.active);
  if(supp) return dsSuppHtml(row, supp);
  if(who && !dsVerifiedChild(row)) return dsTextOnly(who, 'جرعة الأطفال');
  try{
    const F=window.FDA_DOSE||{};
    for(const b of dsBaseActives(row.active)){
      const k=DS_SYN[b]||b;
      const f=(F[k]&&F[k].child)||(F[b]&&F[b].child);
      if(f) return dsBandHtml(row, f);
    }
  }catch(e){}
  const topical=/كريم|مرهم|جل|لوشن|شامبو|غسول|صابون|مرطب/.test(String(row.form||''));
  if(!who){
    if(topical) return `<div class="empty-state">المستحضر ده موضعي/تجميلي (${esc(row.form||'')}) — مفيش جرعة فموية ليه.</div>
      <div class="ds-ref">مفيش أي رقم من برّه المرجع.</div>`;
    return `<div class="empty-state">الجرعة مش متوفرة في المرجع (WHO Model Formulary for Children 2010) للمادة الفعالة: ${esc(row.active||'غير محددة')}</div>
      <div class="ds-ref">مفيش أي رقم من برّه المرجع.</div>`;
  }
  const ageM = DS.mode==='child' ? dsAgeMonths() : null;
  const cfgC = dsChildCfg(row.active)||{};
  const formTxt=String(row.form||'');
  const injectableF=/أمبول|امبول|فيال|حقن|وريد|عضل|infusion|injection|vial|ampoule/i.test(formTxt);
  const nonOralF=/قطرة|نقط|لبوس|تحاميل|كريم|مرهم|جل|لوشن|بخاخ|سبراي/i.test(formTxt) && /(عين|أذن|اذن|أنف|انف|شرجي|مهبلي|ophthal|otic|nasal|rectal)/i.test(formTxt+String(row.en||'')+String(row.ar||''));
  const ageGate=(()=>{
    const hasMin = cfgC.minAgeMonths!=null || cfgC.minAgeYears!=null;
    if(!hasMin) return null;
    if(ageM==null) return `<div class="ds-hint">المادة دي ليها شرط سني في المرجع — اكتب السن الأول.</div>`;
    const minM = cfgC.minAgeMonths!=null? cfgC.minAgeMonths : cfgC.minAgeYears*12;
    if(ageM<minM) return `<div class="empty-state">المرجع بيحدد المادة دي من سن ${minM>=12? (minM/12)+' سنة' : minM+' شهر'} وفوق — مفيش حساب آلي تحت السن ده.</div>
      <div class="ds-ref">${esc(cfgC.warn||'راجع النشرة قبل أي استخدام.')}</div>`;
    return null;
  })();
  let segTxt = ageGate? null : dsSegment(who.dose, ageM);
  if(injectableF && segTxt){
    const pm=String(who.dose).match(/((?:Slow\s+)?(?:Deep\s+)?(?:IV infusion|IV or IM|IM or IV|IV|IM)\s*:[\s\S]*)$/i);
    if(pm) segTxt = dsSegment(pm[1], ageM) || pm[1];
  }
  if(cfgC && cfgC.maxKg){
    const _kg=dsWeight().kg;
    if(_kg && _kg>cfgC.maxKg) return dsTextOnly(who, 'جرعة الأطفال') + `<div class="ds-ref">المرجع بيفرّق فوق ${cfgC.maxKg} كجم — ${esc(cfgC.warn||'راجع النشرة')}</div>`;
  }
  if(cfgC){
    const segHasParenteral=/\bIV\b|\bIM\b|intravenous|intramuscular|infusion|injection/i.test(String(who.dose||''));
    if(nonOralF) return dsTextOnly(who, 'جرعة الأطفال') + `<div class="ds-ref">الشكل الصيدلي (${esc(formTxt)}) مش فموي — جرعة المرجع دي مش ليه. راجع النشرة.</div>`;
    if(injectableF && !segHasParenteral) return dsTextOnly(who, 'جرعة الأطفال') + `<div class="ds-ref">الشكل ده حقن، وجرعة المرجع فموية — مفيش حساب آلي. راجع النشرة.</div>`;
  }
  const parsed = ageGate? null : (dsDoseAmbiguous(segTxt) ? null : dsParseDose(segTxt, ageM));
  const hasCapCfg = cfgC.capPerDose!=null||cfgC.capPerDay!=null||cfgC.capPerKgDay!=null||cfgC.capPerKgPerDose!=null;
  let body='';
  if(ageGate){ body=ageGate; }
  else if(parsed && !hasCapCfg){ body=`<div class="ds-hint">المادة دي مش مستوفية شرط السقف المكتوب صراحة (قيمة + للجرعة/لليوم + الاستطباب + الفئة السنوية) — مفيش حساب آلي.</div><div class="ds-ref">راجع النص المنقول تحت ونشرة الصنف.</div>`; }
  else if(!parsed){
    body = `<div class="ds-hint">الجرعة في المرجع فيها أكتر من فئة سنية/وزنية أو مش بصيغة مجم/كجم واضحة — مفيش حساب آلي.</div>
      <div class="ds-ref">راجع النص المنقول تحت ونشرة الصنف قبل الحساب — مفيش رقم من غير مصدر واضح.</div>`;
  } else {
    const w=dsWeight();
    if(!w.kg){ body=`<div class="empty-state">${w.outOfRange? 'معادلة الوزن من السن للأعمار 1–10 سنة بس — اكتب الوزن' : 'اكتب الوزن أو السن'}</div>`; }
    else {
      const times=parsed.times;
      const perDay=!!parsed.perDay;
      const lowTxt=parsed.low===parsed.high? String(parsed.low) : parsed.low+'–'+parsed.high;
      let lo=Math.round(parsed.low*w.kg*10)/10, hi=Math.round(parsed.high*w.kg*10)/10;
      let dayLo=Math.round(parsed.low*w.kg*(times||1)*10)/10, dayHi=Math.round(parsed.high*w.kg*(times||1)*10)/10;
      const capDose = cfgC.capPerDose!=null? cfgC.capPerDose : null;
      const capDay  = cfgC.capPerDay!=null? cfgC.capPerDay : null;
      let perDoseCap = capDose!=null? capDose : (capDay!=null? (times&&times>1? Math.round(capDay/times*10)/10 : capDay) : null);
      let perDayCap  = capDay!=null? capDay : (capDose!=null? capDose*(times||1) : null);
      if(cfgC.capPerKgDay!=null){ const kc=cfgC.capPerKgDay*w.kg; perDayCap = perDayCap!=null? Math.min(perDayCap,kc) : kc; }
      if(cfgC.capPerKgPerDose!=null){ const kd=cfgC.capPerKgPerDose*w.kg; perDoseCap = perDoseCap!=null? Math.min(perDoseCap,kd) : kd; }
      let capHit=false;
      if(perDoseCap!=null){ if(hi>perDoseCap){ hi=perDoseCap; capHit=true; } if(lo>perDoseCap){ lo=perDoseCap; capHit=true; } }
      if(perDayCap!=null){ if(dayHi>perDayCap){ dayHi=Math.round(perDayCap*10)/10; capHit=true; } if(dayLo>perDayCap){ dayLo=Math.round(perDayCap*10)/10; capHit=true; } }
      body = `<div class="ds-dose-big">${lo===hi? lo+' مجم' : lo+' – '+hi+' مجم'} <span>${perDay? 'في اليوم':'للجرعة'}</span></div>
        <div class="dg-kv"><span>الوزن المستخدم</span><b>${w.kg} كجم ${w.est?'<span class="dg-diff">تقديري من السن</span>':''}</b></div>
        <div class="ds-hint" style="font-size:13px;"><b>1)</b> الأساس بالوزن: ${lowTxt} مجم/كجم${perDay?'/يوم':'/جرعة'} × ${w.kg} كجم = <b>${lo===hi? lo : lo+'–'+hi} مجم${perDay?'/يوم':'/جرعة'}</b>${(!perDay&&times)? (dayLo===dayHi? ` = ${dayLo} مجم/يوم` : ` = ${dayLo}–${dayHi} مجم/يوم`):''}</div>
        ${parsed.intervalNote? `<div class="ds-hint" style="font-size:12.5px;">${esc(parsed.intervalNote)}</div>`:''}
        ${(!perDay&&times)? `<div class="ds-hint" style="font-size:13px;"><b>2)</b> التقسيم: ${times} جرعات يوميًا = <b>${lo===hi? lo : lo+'–'+hi} مجم كل ${times===2?'12':(times===3?'8':Math.round(24/times))} ساعة</b></div>`:''}
        ${(perDoseCap!=null||perDayCap!=null)? `<div class="dg-kv"><span>${esc(cfgC.capLabel||'السقف من المرجع')}</span><b dir="ltr" style="unicode-bidi:isolate;">${perDoseCap!=null? perDoseCap+' مجم/جرعة':''}${perDoseCap!=null&&perDayCap!=null? ' · ':''}${perDayCap!=null? Math.round(perDayCap*10)/10+' مجم/يوم':''}</b></div>`:''}
        ${capHit? `<div class="ds-hint" style="color:#B8443A;">الجرعة المحسوبة كانت فوق السقف — اتعرض السقف من المرجع.</div>`:''}
        ${cfgC.warn? `<div class="ds-hint" style="color:#B8443A;">${esc(cfgC.warn)}</div>`:''}
        ${dsProductsHtml(row, hi, times)}`;
    }
  }
  body = dsLiquidFirst(body, /شراب|معلق|نقط|قطرة|محلول/.test(String(row.form||'')));
  return `${body}
    <button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
    <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
    <div class="ds-src">${who.src==='openFDA'
      ? `الجرعة منقولة من ملصق الدواء على DailyMed/openFDA · <a href="${esc(who.link||'')}" target="_blank" rel="noopener">افتح الملصق</a>`
      : `الجرعة منقولة من WHO Model Formulary for Children 2010 — صفحة ${who.page} · <a href="${WHO_PDF}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`}</div>
    <div class="ds-quote">${esc(who.dose)}</div>
    <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
    </div>`;
}
function dsSuppHtml(row, supp){
  const ageM=dsAgeMonths();
  const _k=String(row.en||'').toLowerCase().replace(/\s+/g,' ').trim();
  const _sd=(window.SUPP_DOSE||{})[_k];
  const doseFirst = _sd? `<div class="ds-dose-big" style="font-size:17px;">الجرعة المعتادة</div>
    <div class="ds-quote" style="margin-top:6px;">${esc(_sd.dose)}</div>
    ${_sd.conc? `<div class="ds-hint">التركيز: ${esc(_sd.conc)}</div>`:''}
    <div class="ds-src">${esc(_sd.src||'نشرة المنتج')}${_sd.link? ` · <a href="${esc(_sd.link)}" target="_blank" rel="noopener">افتح المصدر</a>`:''}</div>
    <div style="border-top:1px dashed var(--border);margin:10px 0 6px;"></div>` : '';
  const pick=(rows)=>{
    if(!rows||!rows.length) return null;
    if(ageM===null) return null;
    const y=ageM/12;
    let idx=0;
    if(y<0.5) idx=0; else if(y<1) idx=1; else if(y<4) idx=2; else if(y<9) idx=3; else if(y<14) idx=4; else if(y<19) idx=5; else idx=6;
    return rows[Math.min(idx, rows.length-1)];
  };
  const rec=pick(supp.rec), ul=pick(supp.ul);
  return `${doseFirst}<div class="ds-dose-big" style="font-size:19px;">جرعة يومية موصى بها <span>(مش جرعة علاجية)</span></div>
    ${ageM!==null? `<div class="dg-kv"><span>حسب سنك</span><b>${esc(rec?rec[0]:'—')}: ${esc(rec?rec[1]:'—')}</b></div>`:''}
    ${ul? `<div class="dg-kv"><span>حد الأمان (UL)</span><b>${esc(ul[1])}</b></div>`:''}
    <div class="ds-hint">الجرعة دي للشخص السليم حسب السن (RDA/AI) من NIH Office of Dietary Supplements — مش جرعة علاجية ومش مرتبطة بالوزن.</div>
    <button type="button" class="ds-srcbtn" id="dsSrcBtn">${DS.srcOpen?'▾':'▸'} المرجع والنص الأصلي</button>
    <div class="ds-srcblock" id="dsSrcBlock" style="${DS.srcOpen?'':'display:none'}">
      <div class="ds-src">الجرعات من NIH Office of Dietary Supplements · <a href="${esc(supp.url)}" target="_blank" rel="noopener">افتح الصفحة</a></div>
      <div class="ds-quote">${supp.rec.map(r=>esc(r[0])+': '+esc(r[1])).join('\n')}${supp.ul&&supp.ul.length? '\n\nحد الأمان:\n'+supp.ul.map(r=>esc(r[0])+': '+esc(r[1])).join('\n'):''}</div>
      <div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي — راجع النشرة</span></div>
    </div>`;
}

// قاعدة المستخدم: الرقم الأساسي للسوائل = المللي، والمجم تفصيل صغير تحته.
function dsLiquidFirst(html, isLiquid){
  if(!isLiquid) return html;
  let out=html;
  out=out.replace('<div class="ds-dose-big">','<div class="ds-ml-sub" style="font-size:13px;color:var(--muted);font-weight:700;margin-top:2px;">');
  if(out.indexOf('class="ds-ml"')>-1) out=out.replace('<div class="ds-ml">','<div class="ds-ml" style="font-size:28px;line-height:1.2;">');
  return out;
}
function dsProductsHtml(row, mg, times){
  const _t=times||null;
  const _timesTxt=_t? (_t>1? _t+' مرات يوميًا' : 'مرة يوميًا') : null;
  const isLiquid = /شراب|معلق|نقط|قطرة|محلول/.test(String(row.form||''));
  if(!isLiquid) return `<div class="ds-hint" style="margin-top:8px;">الصنف ده مش سائل (${esc(row.form||'شكل غير محدد')}) — الجرعة بالمجم فوق.</div>`;
  const prods=dsLiquids(row.active);
  if(!prods.length){
    const savedC=dsAmtGet(row)||{};
    const cObj=savedC['__conc']||null;
    const conc=cObj? parseFloat(cObj.v) : null;
    const box=`<div class="ds-prod">
      <div class="ds-prod-h">تركيز الشراب (مجم/مل) — مش مسجل في الكاتالوج</div>
      <div class="ds-hint">اكتب تركيز الشراب من العلبة، والجرعة بالمل هتتحسب على طول.</div>
      <div style="display:flex;gap:6px;align-items:center;margin-top:6px;">
        <input class="ds-conc-in" type="number" inputmode="decimal" min="0" step="0.01" value="${conc!==null?esc(String(conc)):''}" placeholder="مثال 120" style="width:110px;">
        <span style="font-size:12.5px;">مجم/مل</span>
        <button type="button" class="btn small" id="dsConcSave">حفظ التركيز</button>
      </div>
      ${conc? `<div class="ds-ml">${dsVolume(mg, conc+' mg/ml')} مل${_timesTxt? ' · '+_timesTxt:''} <span>(التركيز ${esc(String(conc))} مجم/مل)</span></div>${_timesTxt&&_t>1? `<div class="ds-hint">الإجمالي: ${Math.round(parseFloat(dsVolume(mg, conc+' mg/ml'))*_t*10)/10} مل في اليوم</div>`:''}`:''}
    </div>`;
    return box;
  }
  const selfIn = prods.some(p=>p.i===row.i);
  let selIdx = (DS.prod!==null && prods.some(p=>p.i===DS.prod)) ? DS.prod : (selfIn ? row.i : prods[0].i);
  const sel = prods.find(p=>p.i===selIdx);
  const note = selfIn ? '' : `<div class="ds-hint" style="margin-top:6px;">التركيز مش مسجل للصنف ده — دي أقرب تركيزات متاحة لنفس المادة.</div>`;
  return `<div class="ds-prod">
    <div class="ds-prod-h">كام مل من الشراب الموجود عندنا</div>
    ${note}
    <select id="dsProd">
      ${prods.map(p=>`<option value="${p.i}"${p.i===selIdx?' selected':''}>${esc(p.en)} — ${esc(p.st)}</option>`).join('')}
    </select>
    ${sel? `<div class="ds-ml">${dsVolume(mg, sel.st)} مل${_timesTxt? ' · '+_timesTxt:''} <span>(التركيز ${esc(sel.st)})</span></div>${_timesTxt&&_t>1? `<div class="ds-hint">الإجمالي: ${Math.round(parseFloat(dsVolume(mg, sel.st))*_t*10)/10} مل في اليوم</div>`:''}`:''}
  </div>`;
}
function dsWireSrc(){
  const btn=document.getElementById('dsSrcBtn');
  if(!btn) return;
  btn.onclick=()=>{
    DS.srcOpen=!DS.srcOpen;
    const blk=document.getElementById('dsSrcBlock');
    if(blk) blk.style.display = DS.srcOpen? '' : 'none';
    btn.textContent = (DS.srcOpen?'▾':'▸') + ' المرجع والنص الأصلي';
  };
}
function dsWireProd(){
  const sel=document.getElementById('dsProd');
  if(sel) sel.onchange=()=>{ DS.prod=sel.value? Number(sel.value):null; dsUpdate(); };
}

// ربط الحاسبة داخل تاب المساعد الدوائي
document.addEventListener('click', function(e){
  const b=e.target.closest && e.target.closest('#dsBack');
  if(b){ window.DG_DOSE_VIEW=false; if(typeof renderActiveTab==='function') renderActiveTab(); }
  const open=e.target.closest && e.target.closest('#dsOpenCalc');
  if(open){ window.DG_DOSE_VIEW=true; if(typeof renderActiveTab==='function') renderActiveTab(); }
});
