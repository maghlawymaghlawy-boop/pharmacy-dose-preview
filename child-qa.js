// شروط الحساب الآلي لجرعات الأطفال.
// القاعدة: كل مادة هنا لازم يكون فيها سقف مكتوب صريح (capPerDose و/أو capPerDay) + الاستطباب + الفئة السنية.
// ممنوع قراءة السقف أوتوماتيك من مونوجراف فيه أكتر من استطباب. أي مادة مش مستوفية = نص المرجع + «راجع النشرة».
window.DS_CHILD_QA={
  ibuprofen:{capPerKgDay:40, minAgeMonths:3, ind:'ألم وحرارة', age:'من 3 شهور', warn:'المرجع: من 3 شهور وفوق — أقصى جرعة يومية 40 مجم/كجم.'},
  ofloxacin:{capPerDay:800, ind:'السل المقاوم للأدوية', age:'طفل'},
  cefalexin:{capPerKgPerDose:12.5, capLabel:'سقف الجرعة القياسية', ind:'عدوى بكتيرية', age:'رضيع وطفل', warn:'الجرعة القياسية 6.25–12.5 مجم/كجم/جرعة كل 6 ساعات. العدوى الشديدة ممكن توصل 25 مجم/كجم/جرعة — راجع النشرة.'},
  ceftazidime:{capPerDay:6000, ind:'عدوى بكتيرية (وريد/عضل)', age:'1 شهر–18 سنة'},
  amikacin:{capPerDose:1000, capPerDay:1000, ind:'السل المقاوم للأدوية', age:'رضيع وطفل'},
  azithromycin:{capPerDose:1000, capPerDay:1000, ind:'التراخوما (جرعة واحدة)', age:'كل الأعمار'},
  ciprofloxacin:{capPerDose:750, capPerDay:1500, ind:'عدوى المسالك البولية', age:'طفل'},
  metronidazole:{capPerDose:400, capPerDay:1200, ind:'عدوى لاهوائية', age:'رضيع وطفل'},
  furosemide:{capPerDay:80, ind:'وذمة هبوط القلب', age:'رضيع وطفل'},
  spironolactone:{capPerDay:100, ind:'مدر بول/وذمة', age:'1 شهر–12 سنة'},
  ampicillin:{capPerDose:2000, capPerDay:12000, ind:'عدوى شديدة (وريد/عضل)', age:'1 شهر–12 سنة'},
  prednisolone:{capPerDose:60, capPerDay:60, ind:'التهاب/حساسية', age:'رضيع وطفل'},
  doxycycline:{capPerDose:100, capPerDay:200, minAgeYears:8, ind:'عدوى بكتيرية', age:'فوق 8 سنين', warn:'المرجع: فوق 8 سنين — تحت السن ده خطر تلوين الأسنان.'},
  allopurinol:{capPerDay:400, ind:'فرط يوريك الدم مع العلاج الكيماوي', age:'1 شهر–12 سنة'},
  solifenacin:{minAgeYears:2, ind:'المثانة العصبية', age:'من سنتين'},
  ceftriaxone:{capPerDose:1000, capPerDay:1000, maxKg:50, ind:'عدوى بكتيرية (وريد/عضل)', age:'رضيع وطفل تحت 50 كجم', warn:'المرجع بيفرّق فوق 50 كجم: الجرعة 1–2 جم/يوم — راجع النشرة.'},
  cefotaxime:{capPerDay:12000, ind:'عدوى بكتيرية (وريد/عضل)', age:'1 شهر–18 سنة'}
};
