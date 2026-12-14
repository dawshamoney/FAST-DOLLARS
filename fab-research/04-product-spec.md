# 04 — مواصفة المنتج: `[Vertical] Production Suite`

> الاسم مؤقت — `<Vertical>` = مجالك اللي بتبيع فيه دلوقتي (Combat / Inventory /
> Locomotion / Save / World / إلخ). استبدل الاسم قبل الإطلاق.
>
> **الهدف الواحد:** منتج يستحق **$299** ويفتح لك باب الـ B2B بأسعار **$499+**.

---

## 0. موضع المنتج (Positioning)

| ❌ المنتج المنفرد | ✅ الـ Suite |
|---|---|
| «نظام قتال بـ $49» | «منظومة قتال جاهزة للإنتاج بـ $299» |
| بيتقارن بـ: 12 منتج تاني بسعر مشابه | بيتقارن بـ: **3 أسابيع عمل مبرمج** |
| يشتريه مطوّر فضولي | يشتريه فريق في وسط إنتاج |
| بيدخل «الرف المزدحم» | بيدخل **B2B / Studio** |

**الجملة التسويقية (One-liner) — تُكتب في أعلى صفحة الـ Listing:**

> "Ship a production-ready `<vertical>` system in a weekend — not six weeks.
> Runtime, editor tooling, sample content, and full documentation. UE 5.4–5.8.
> Unity package included where applicable."

---

## 1. النطاق (Scope) — 4 طبقات إجبارية

### الطبقة 1: النواة التقنية (Runtime)
هنا بيتحدد إن كان المنتج «جامد» ولا لأ. متسيبش حاجة تحتاج «تفهمها بنفسك».

- [ ] نظام Core كامل + Data-Driven (DataAssets / DataTables، مفيش Hardcoding)
- [ ] **Multiplayer-safe من اليوم الأول** (Replication مصمم صح، Server-authoritative)
- [ ] Save/Load مدمج (متوافق مع SaveGame Subsystem)
- [ ] Event-driven API + Delegates موثّقة
- [ ] Performance budget موثق (Target: < 0.3ms/frame للـ tick، مذكور في الوصف)
- [ ] دعم UE 5.4 / 5.5 / 5.6 / 5.7 / 5.8 (مُختبر فعلياً — مش «متوقع»)
- [ ] **مفيش أي Engine modification** — Plugin نقي وقابل للـ Packaging

### الطبقة 2: أدوات الـ Editor (دي اللي بتخلّيه Premium)
المشتري بيدفع عشان يوفّر وقته، مش عشان الكود شغال.

- [ ] لوحة Editor مخصصة (Details Customization / Asset Editor)
- [ ] **Import/Export** من CSV/JSON (مهم جداً: الفرق بين «نظام» و«نظام إنتاج»)
- [ ] Validator: زر «Fix / Diagnose» بيظهر أخطاء الإعداد قبل البلاي تست
- [ ] Live Preview جوه الـ Editor بدون PIE
- [ ] Debug HUD / Runtime Inspector (يشتغل في Build، مش Editor فقط)
- [ ] Bulk operations (Select All → Apply) — الاستوديوهات بتشتري الأدوات دي

### الطبقة 3: المحتوى والمثال (Content & Demo)
- [ ] **مشروع Demo قابل للتشغيل** (Playable Level، مش Scene ثابتة)
- [ ] 10–20 أصل أصلي (أيقونات، مواد، أصوات، UI) — كفاية للإبهار، مش كفاية للاستغناء
- [ ] Template / Example setup (DataAssets جاهزة)
- [ ] **مثال توضيحي بالعربي/الـ RTL** (فرق واضح، شوف الطبقة 5)

### الطبقة 4: التوثيق والدعم (هنا بتكسب أو بتخسر)
> التوثيق هو **أهم أصل تسويقي** للمنتج الغالي — بيقلل الـ Support وبيبني الثقة
> وبيجيب ترافيك عضوي من جوجل [مُقتبَس من بائع خبير].

- [ ] موقع Docs مستقل (MkDocs / Docusaurus) — مش PDF، مش README
  - Quick Start: **من الشراء لشغّال في أقل من 10 دقايق**
  - System Overview + Architecture Diagram
  - API Reference كامل (كل public function/variable/event)
  - **30+ Recipe**: «إزاي أضيف نوع جديد؟» «إزاي أدمجه مع Save system بتاعي؟»
  - Troubleshooting + Known Issues
  - Changelog + Migration notes لكل إصدار
- [ ] فيديو: 60 ثانية Overview + 8-12 دقيقة Deep Dive + فيديو Integration
- [ ] Discord / Support channel + SLA معلن (مثلاً 48 ساعة عمل)
- [ ] FAQ على صفحة الـ Listing (ميزة Fab جديدة 2025) مُعبّأة بالكامل

---

## 2. المكوّن «المميز» اللي بيفرّقك: MENA/RTL Module

**الحقائق:**
- بحث `RTL` في Fab: **منتج واحد** بس ($24.99، صفر Reviews).
- بحث `Arabic`: ~400 منتج، **كلهم تقريباً 3D/بيئات**، ونظام صفر.
- MENA = أكبر سوق ألعاب نامي، ومفيش أدوات إنتاج محلية على أكبر ماركت بليس.

**اللي يتعمل (موديول داخل الـ Suite):**
- [ ] RTL تلقائي لـ UMG (Mirror للـ Widgets بـ Flag)
- [ ] دعم تشكيل وخطوط عربية (Arabic shaping + Ligatures) مع Fallback للاتيني
- [ ] أرقام عربية/هندية + عملات + تواريخ (هجري/ميلادي) + وحدات
- [ ] Localization Pipeline: استخراج CSV → إعادة استيراد → تحقق من النصوص الناقصة
- [ ] Sample scene بلافتات عربية أصيلة (**بدون أي IP أو براندات**)

**قيمة التسويق:** «بيع لاعبي الشرق الأوسط من غير ما تعيد بناء الـ UI»
— جملة بتحوّل المنتج من «أداة تانية» لـ «حل لسوق مش متخدوم».

---

## 3. التسعير (Pricing)

السوق بيقبل نطاق واسع في الأنظمة [من `02-competitors.csv` + `08-market-pricing-analysis.md`].
**P50 = $72.49 · P75 = $139.99 · P90 = $197.99 · و67% من المنتجات فوق $100 عندها 5+ Reviews.**

| Tier | سعر الإطلاق | بعد 10 Reviews | لمين | فيه إيه |
|---|---|---|---|---|
| **Personal** | **$129** | $199 | فرد / فريق صغير < $100K إيراد | Suite كامل + كل التحديثات + دعم Community |
| **Professional** | **$249** | $299 | استوديو / مشروع تجاري | السابق + Demo كامل + دعم أولوية 48h |
| **Studio (B2B)** | **$499** | $799 | شركات / فرق كبيرة | السابق + مصدر C++ كامل + Setup Session + تخصيص محدود |
| **Bundle** | **$349** | $399 | اللي معاه منتجينك الحاليين | Suite + منتجاتك القديمة + خصم ترقية |

**ليه $129 مش $149؟**
$149 بيقع في **الفراغ السعري** ($100–$200) اللي فيه 10 منتجات من 33 — أعلى زحمة
بعد $25–$50. $129 تحت الـ P75 مباشرة = «قيمة واضحة»، و$199 فوق الـ P90 = «بريميوم واضح».
**الحاجة الوحيدة اللي بتوحش هي إنك تقف في النص.**

**قواعد التسعير (من البيانات):**
1. **متبيعش تحت $99.** تحت $25 السوق بيعتبره «هابي» مش «بزنس» [مُقتبَس].
2. الفئة ممكن تستحمل **$499** — فيه منتج 3D بيتباع بـ $1,499.99 بـ 4 Reviews فقط.
3. **خصم الـ Event = 25%.** الاختبار أثبت إن 25% أعلى إيراد من 15% ومن 40% [مُقتبَس].
4. **ممنوع Sale دائم.** لو السعر دايماً مخفّض، الـ Sale بيفقد معناه.
5. **السعر لازم يبقى في الـ Screenshot/الوصف بحدود واضحة** — التباين بيولّد Refunds.
6. **ارفع السعر مع الإثبات، مش قبله.** السعر بيلحق الـ Reviews، مش العكس.

---

## 4. معايير القبول (Definition of Done)

المنتج ميتنشرش غير لما كل بند من دول يبقى أخضر:

| # | المعيار | كيف نقيسه |
|---|---|---|
| 1 | فحص نظيف من Fab Review من أول مرة | مفيش «Changes needed» |
| 2 | Time-to-First-Run < 10 دقايق | اختبار على جهاز نظيف بدون Plugin مثبت |
| 3 | يعمل على 5.4 → 5.8 | BuildPlugin ناجح على كل إصدار |
| 4 | 0 Errors / 0 Warnings في Build Shipping | سجل البناء نظيف |
| 5 | Multiplayer مُختبر على Dedicated Server | تقرير اختبار مكتوب |
| 6 | التوثيق يغطي 100% من الـ API العام | سكربت يعد الدوال المقارنة بالمرجع |
| 7 | 5 Screenshots احترافية + Thumbnail واضح مقروء في 200px | اختبار «هل تفهمه في ثانية» |
| 8 | Trailer 60 ثانية + Deep Dive 10 دقايق | مرفوع ومنشور |
| 9 | 3 Beta Testers خارجيين رجعوا Feedback مكتوب | 3 تقارير |
| 10 | FAQ على الـ Listing فيها 10 أسئلة | مُلزَم بها من Fab |

---

## 5. الاسم والـ Thumbnail (مهم استراتيجياً)

**الـ Thumbnail مش صورة — هو كلمة مفتاحية.**
Fab بيولّد Tags من الـ Thumbnail [مُتحقَّق]. يعني:
- استخدم عناصر بصرية يعرفها المحرك (Character، Blueprint nodes، لوحة UI، HUD).
- **بلاش** صور مجردة أو «فنية» أو داكنة.
- اكتب 3–5 كلمات على الـ Thumbnail نفسه (بس متزحمهوش).

**الاسم — صيغة مقترحة:**
`<Vertical> Runtime + Editor Toolkit — UE 5.4–5.8 | Multiplayer Ready | RTL`

(بيحط كلمات البحث الرئيسية في العنوان، وده بيأثر على Discovery)

---

## 6. المنتجين الحاليين: إيه اللي تعمله فيهم؟

عندك منتجين بالفعل. القاعدة:

1. **متمسحهمش.** Reviews المتراكمة أصول لا تُعوَّض (68% من السوق صفر Reviews).
2. **حدّثهم ليكونوا «Entry Tier»** في سلم التسعير — وضيف في أول الوصف:
   *"This is the standalone module. For the full production suite, see → [link]"*
3. **اعمل Bundle**: منتجيك + الـ Suite بسعر أقل من مجموعهم.
4. **الـ Cross-sell في الـ Changelog** — أي تحديث لمنتج قديم يذكر الـ Suite.
5. **الفيديو المشترك:** فيديو واحد بيغطي المنتجين + الـ Suite (توفير إنتاج + Cross-funnel).

> عملياً: القديمين = «قمع مجاني» بيولّد Reviews وثقة، والـ Suite = «المنتج الغالي».
> ده بالظبط اللي عملته Miguel De Andrade مع ArchViz Lite (مجاني) وPro ($129.99).

---

## 7. الـ Roadmap الداخلي (12 شهر)

| الشهر | الإصدار | المحتوى |
|---|---|---|
| 1–2 | v1.0 Private Beta | Core + Editor tools + Docs (بدون محتوى) |
| 3 | **v1.0 Launch** | Suite كامل بسعر $149/$299 |
| 4–5 | v1.1 | MENA/RTL Module + 2 حزم محتوى |
| 6 | **UEFN System** (منتج تاني) | بسعر $49/$99 |
| 7–8 | v1.2 | Bulk Import/Export + Validator Pro |
| 9 | **Bundle** | Suite + منتجاتك + UEFN بسعر $499 |
| 10–11 | v1.3 | Migration Tool من الأنظمة المنافسة (Migrate-from-GAS وغيرها) |
| 12 | **Studio License B2B** | $799 + Setup Session |

**قاعدة التحديث:** أبدلش كل 3–6 أسابيع. كل تحديث بيرجّع المنتج للـ «Recently Updated»
وده سطح اكتشاف حقيقي [مُقتبَس].
