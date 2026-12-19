// شروط الحساب الآلي لجرعات الأطفال — كل مادة هنا اتأكدت من نص المرجع + السقف + السن
// أي مادة مش هنا = نص المرجع الحرفي + «راجع النشرة» بس (مفيش حساب آلي)
window.DS_CHILD_QA={
  ibuprofen:{capPerKgDay:40, minAgeMonths:3, warn:'المرجع: من 3 شهور وفوق — أقصى جرعة يومية 40 مجم/كجم.'},
  ofloxacin:{capPerDay:800},
  cefalexin:{capPerKgPerDose:12.5, capLabel:'سقف الجرعة القياسية', warn:'الجرعة القياسية 6.25–12.5 مجم/كجم/جرعة كل 6 ساعات. العدوى الشديدة ممكن توصل 25 مجم/كجم/جرعة — راجع النشرة.'},
  ceftazidime:{capPerDay:6000},
  amikacin:{capPerDose:1000, capPerDay:1000},
  azithromycin:{capPerDose:1000, capPerDay:1000},
  ciprofloxacin:{capPerDose:750, capPerDay:1500},
  metronidazole:{capPerDose:400, capPerDay:1200},

  furosemide:{capPerDay:80},
  spironolactone:{capPerDay:100},
  ampicillin:{capPerDose:2000, capPerDay:12000},
  prednisolone:{capPerDose:60, capPerDay:60},
  doxycycline:{capPerDose:100, capPerDay:200, minAgeYears:8, warn:'المرجع: فوق 8 سنين — تحت السن ده خطر تلوين الأسنان.'},
  allopurinol:{capPerDay:400},
  solifenacin:{minAgeYears:2},
  ceftriaxone:{capPerDose:1000, capPerDay:1000},
  cefotaxime:{capPerDay:12000},
  fluconazole:{},
  omeprazole:{},
  ondansetron:{},
  dexamethasone:{},
  clindamycin:{},
  lidocaine:{}
};
