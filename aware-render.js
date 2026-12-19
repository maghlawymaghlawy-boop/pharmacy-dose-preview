// عرض جرعات WHO AWaRe 2022 (Table 50.1) داخل حاسبة الجرعات.
// القاعدة: صف autoc:true = حساب آلي بسقف مكتوب في الجدول. autoc:false = نص المرجع + «راجع النشرة» من غير أي رقم.
(function(){
  const PDF='https://iris.who.int/bitstream/handle/10665/365237/9789240062382-eng.pdf';
  function slug(s){ return String(s||'').toLowerCase().replace(/[^a-z0-9+]+/g,'-').replace(/^-|-$/g,''); }
  let IDX=null;
  function build(){
    IDX={};
    const D=window.AWARE_DOSE||{};
    for(const k in D){
      const r=D[k];
      const s=slug(r.m);
      (IDX[s]=IDX[s]||[]).push(r);
    }
    return IDX;
  }
  function bases(active){
    return String(active||'').toLowerCase().replace(/sulph/g,'sulf').split(/[+/]/)
      .map(p=>p.split('(')[0].replace(/\b(hcl|hydrochloride|sodium|potassium|sulfate|sulphate|dihydrate|trihydrate|monohydrate|calcium)\b/g,'').replace(/\s+/g,' ').trim())
      .filter(Boolean);
  }
  function pick(active, form){
    if(!IDX) build();
    const b=bases(active);
    if(!b.length) return null;
    const key=b.join('+');
    const list=IDX[slug(key)];
    if(!list||!list.length) return null;
    const f=String(form||'');
    const wantsOral=/شراب|معلق|كبسول|أقراص|اقراص|قرص|لبوس فموي|susp|syrup|tab|caps|oral/i.test(f);
    const wantsIV=/أمبول|امبول|فيال|حقن|وريد|عضل|vial|amp|inj/i.test(f);
    const score=r=>{
      let s=0;
      if(wantsIV && /iv|im/i.test(r.form)) s+=2;
      if(wantsOral && /oral/i.test(r.form)) s+=2;
      if(r.autoc) s+=1;
      return s;
    };
    return list.slice().sort((a,b2)=>score(b2)-score(a))[0];
  }
  function capMg(row){
    const m=String(row.max||'').match(/(\d+(?:\.\d+)?)\s*(g|mg)\s*\/?\s*day/i);
    if(!m) return null;
    const v=parseFloat(m[1]);
    return /g/i.test(m[2]) ? v*1000 : v;
  }
  function parseDose(row){
    const t=String(row.dose||'');
    let mgKgDay=null, mgKgDose=null;
    let m=t.match(/(\d+(?:\.\d+)?)\s*(?:–|-|to)\s*(\d+(?:\.\d+)?)\s*mg\/kg\/day/i);
    if(m) mgKgDay=[parseFloat(m[1]),parseFloat(m[2])];
    if(!mgKgDay){ m=t.match(/(\d+(?:\.\d+)?)\s*mg\/kg\/day/i); if(m) mgKgDay=[parseFloat(m[1]),parseFloat(m[1])]; }
    m=t.match(/(\d+(?:\.\d+)?)\s*(?:–|-|to)?\s*(\d+(?:\.\d+)?)?\s*mg\/kg\/dose/i);
    if(m) mgKgDose=[parseFloat(m[1]), parseFloat(m[2]||m[1])];
    let times=null;
    m=t.match(/every\s*(\d+)\s*hours/i);
    if(m) times=24/parseInt(m[1],10);
    if(!times && /once daily/i.test(t)) times=1;
    if(!times && /every\s*12\s*hours/i.test(t)) times=2;
    return {mgKgDay, mgKgDose, times};
  }
  function bandFor(row, kg){
    if(!kg) return null;
    const arr=row.bandsArr||[];
    for(const p of arr){ if(kg>=p.min && (p.max===null || kg<p.max)) return p; }
    return null;
  }
  function srcLine(row){
    return `الجرعة والسقف من WHO AWaRe antibiotic book 2022 — ${row.src_ref||'Table 50.1'}${row.page? ' (ص '+row.page+')':''} · <a href="${PDF}" target="_blank" rel="noopener">افتح المرجع (PDF)</a>`;
  }
  function strengthOf(product){
    const st=String((product&&(product.st||product.strength))||'');
    const m=st.match(/(\d+(?:\.\d+)?)\s*mg\s*(?:\/\s*(\d+(?:\.\d+)?)\s*ml|\/\s*ml)/i);
    if(!m) return null;
    const mg=parseFloat(m[1]), ml=m[2]?parseFloat(m[2]):1;
    return (mg>0&&ml>0)? {mgPerMl:mg/ml, label:st} : null;
  }
  function mlLine(mg, times, product){
    const c=strengthOf(product);
    if(!c) return null;
    const ml=Math.round((mg/c.mgPerMl)*10)/10;
    return {ml, conc:c.label, times};
  }
  function html(row, product){
    const head=`<div class="ds-dose-big" style="font-size:16px;">جرعة الأطفال</div>`;
    if(!row.autoc){
      return `${head}
        <div style="display:flex;align-items:center;gap:8px;margin:4px 0 6px;">
          <span style="background:#FBEAE8;color:#B8443A;font-size:11px;font-weight:800;border-radius:12px;padding:3px 10px;">تحت المراجعة</span>
          <span style="font-size:12.5px;font-weight:700;color:var(--primary-dark);">${esc(row.status||'')}</span>
        </div>
        <div class="ds-quote">${esc(row.dose||'')}${row.bands? '<br>'+esc(row.bands):''}</div>
        ${row.note? `<div class="ds-ref">${esc(row.note)}</div>`:''}
        <div class="ds-ref">مفيش حساب آلي للمادة دي — راجع النشرة.</div>
        <div class="ds-src" style="margin-top:6px;">${srcLine(row)}</div>`;
    }
    const kg=(typeof dsWeight==='function')? (dsWeight().kg||null) : null;
    const p=parseDose(row);
    const cap=capMg(row);
    let out=`${head}`;
    if(row.ind) out+=`<div class="dg-kv"><span>الاستطباب</span><b dir="ltr" style="font-weight:600;font-size:12px;text-align:left;unicode-bidi:isolate;">${esc(row.ind)}</b></div>`;
    out+=`<div class="dg-kv"><span>الجرعة في الجدول</span><b dir="ltr" style="unicode-bidi:isolate;">${esc(row.dose)}</b></div>`;
    if(cap) out+=`<div class="dg-kv"><span>السقف اليومي</span><b dir="ltr" style="unicode-bidi:isolate;">${esc(row.max)}</b></div>`;
    if(kg){
      const band=bandFor(row,kg);
      if(band){
        out+=`<div class="dg-kv"><span>نطاق الوزن</span><b dir="ltr" style="unicode-bidi:isolate;">${band.min}–${band.max===null? '+':band.max} كجم</b></div>`;
        out+=`<div class="ds-dose-big" style="margin-top:6px;">${esc(band.txt)}</div>`;
      } else if(row.sched && (row.sched.neonate||row.sched.child)){
        const ageM=(typeof dsAgeMonths==='function')? dsAgeMonths() : null;
        const sc=(ageM!=null && ageM<1)? row.sched.neonate : (row.sched.child||row.sched.neonate);
        if(!sc){ out+=`<div class="ds-hint">الجدول بيفرّق بين الوليد والطفل — اكتب السن الأول.</div>`; }
        else {
          const times=24/sc.everyH;
          let perDose=sc.mgKg*kg;
          if(cap) perDose=Math.min(perDose, cap/times);
          const lbl=(ageM!=null && ageM<1)? 'الوليد' : 'الطفل';
          const L=mlLine(perDose, times, product);
          if(L) out+=`<div class="ds-dose-big" style="margin-top:6px;">${L.ml} مل · ${times===1? 'مرة واحدة يوميًا' : times+' مرات يوميًا'}</div><div class="ds-ml-sub" style="font-size:12.5px;color:var(--muted);font-weight:700;">≈ ${Math.round(perDose)} مجم للجرعة · تركيز ${esc(L.conc)}</div>`;
          else out+=`<div class="ds-dose-big" style="margin-top:6px;">${Math.round(perDose)} مجم للجرعة · ${times===1? 'مرة واحدة يوميًا' : times+' مرات يوميًا'}</div><div class="ds-hint">التركيز مش مسجل للصنف ده — اكتب تركيز الشراب من العلبة عشان يطلع بالمل.</div>`;
          out+=`<div class="ds-hint">حساب ${lbl}: ${sc.mgKg} مجم/كجم كل ${sc.everyH} ساعة${cap? ' — السقف اليومي '+esc(row.max):''}.</div>`;
        }
      } else if(p.mgKgDay && p.times){
        const perDose=p.mgKgDay[1]*kg/p.times;
        const capped=cap? Math.min(perDose, cap/p.times) : perDose;
        { const L=mlLine(capped, p.times, product);
        if(L) out+=`<div class="ds-dose-big" style="margin-top:6px;">${L.ml} مل · ${p.times===1? 'مرة واحدة يوميًا' : p.times+' مرات يوميًا'}</div><div class="ds-ml-sub" style="font-size:12.5px;color:var(--muted);font-weight:700;">≈ ${Math.round(capped)} مجم للجرعة · تركيز ${esc(L.conc)}</div>`;
        else out+=`<div class="ds-dose-big" style="margin-top:6px;">${Math.round(capped)} مجم للجرعة · ${p.times===1? 'مرة واحدة يوميًا' : p.times+' مرات يوميًا'}</div><div class="ds-hint">التركيز مش مسجل — اكتب تركيز الشراب من العلبة عشان يطلع بالمل.</div>`; }
      } else if(p.mgKgDose && p.times){
        const perDose=p.mgKgDose[1]*kg;
        const capped=cap? Math.min(perDose, cap/p.times) : perDose;
        { const L=mlLine(capped, p.times, product);
        if(L) out+=`<div class="ds-dose-big" style="margin-top:6px;">${L.ml} مل · ${p.times===1? 'مرة واحدة يوميًا' : p.times+' مرات يوميًا'}</div><div class="ds-ml-sub" style="font-size:12.5px;color:var(--muted);font-weight:700;">≈ ${Math.round(capped)} مجم للجرعة · تركيز ${esc(L.conc)}</div>`;
        else out+=`<div class="ds-dose-big" style="margin-top:6px;">${Math.round(capped)} مجم للجرعة · ${p.times===1? 'مرة واحدة يوميًا' : p.times+' مرات يوميًا'}</div><div class="ds-hint">التركيز مش مسجل — اكتب تركيز الشراب من العلبة عشان يطلع بالمل.</div>`; }
      } else {
        out+=`<div class="ds-hint">الجرعة في الجدول موزّعة على نطاقات وزن — شوف نطاق الوزن في الجدول.</div>`;
      }
    } else {
      out+=`<div class="ds-hint">اكتب الوزن عشان نحسب الجرعة من نطاقات الجدول.</div>`;
    }
    if(row.note) out+=`<div class="ds-ref">${esc(row.note)}</div>`;
    out+=`<div class="dg-use-foot" style="margin-top:8px;"><span class="dg-src">حساب آلي من جدول AWaRe — راجع النشرة</span></div>
      <div class="ds-src" style="margin-top:6px;">${srcLine(row)}</div>`;
    return out;
  }
  window.AWARE_RENDER={for:pick, html:html};
})();
