# رفع البلجن على Fab — الخطوة اللي جاية

> الهدف من الرفع ده: **نعرف الكود بيترجم ولا لأ.** Fab بيبني البلجن بنفسه، ولو فشل
> بيبعتلك الأخطاء بالتفصيل. يعني ده أرخص فحص ترجمة ممكن، ومجاني.

---

## 0. قبل ما تبدأ — اقرا دي

| الحقيقة | معناها |
|---|---|
| Fab بيبني كود البلجن أوتوماتيك على كل نسخة محرك تختارها | نجاح = الكود سليم |
| فشل البناء → الملف يرجع **Draft** + رسالة فيها الخطأ | مش كارثة، ده اللي إحنا عايزينه |
| بعد البناء، **مراجع بشري** بيفتح المنتج | `Content/` فاضي = mellاحظات أو رفض |
| مفيش بيع قبل ما تعدّي المراجعة | الرفع مش النهاية |

**اتوقع:** الرفع ده ممكن يوقف عند البناء (نعرف الأخطاء) أو عند المراجعة
(بسبب إن مفيش Demo Map وصور من المحرك). **الاتنين معلومات مفيدة.**

> **الأهم:** بعد كل محاولة، ابعتلي نص الرسالة اللي Fab بيرجّعها. كل رسالة بتقرّبنا.

---

## 1. الملف اللي هترفعه

```
products/dialogue-suite/dist/DialogueSuite.zip
```

**متعدّلش الـ zip.** متفكّه وتضغطه تاني، ومتحطّش فولدر جواه. هو مبني صح:
فولدر واحد اسمه `DialogueSuite/` والـ `.uplugin` جواه مباشرة.

لو عايز تتأكد بنفسك:

```bash
unzip -l dist/DialogueSuite.zip | head -5
```

لازم تشوف `DialogueSuite/DialogueSuite.uplugin` — لو شوفت `plugin/DialogueSuite/...`
يبقى الملف غلط.

---

## 2. إنشاء المنتج

```
fab.com  →  انزل تحت الصفحة  →  Sell on Fab  →  Add new product
```

أو من لوحة الـ Publisher: `fab.com/publisher` → **Add new product**.

### نوع المنتج

| الحقل | اختار |
|---|---|
| Product type | **Tools & Plugins** |
| Sub-type | **Code Plugin** |
| Engine | **Unreal Engine** |

> لو اخترت "Game System" بدل "Code Plugin"، Fab هيطلب منك مشروع كامل بدل بلجن.
> إحنا بلجن — فـ Code Plugin.

---

## 3. رفع الملف

في خطوة الـ Files:

1. **Upload** → اختار `DialogueSuite.zip`
2. اختار نسخ المحرك: **5.4** و **5.8**
   - ابدأ بـ **5.4 بس** في أول محاولة. لو نجح، ضيف 5.8 بعدين.
   - كل نسخة بتتبني لوحدها — نسخة تفشل بتوقف الرفع كله.
3. استنى. البناء بياخد **دقايق لربع ساعة**.

### لو ظهرت أخطاء

هتلاقي جدول فيه نسخة المحرك وحالتها. اضغط على **Show log** أو **View details**
وانسخ **الرسالة كاملة** — فيها اسم الملف ورقم السطر والخطأ.

ابعتلي:

```
[نص الخطأ زي ما هو]
```

وأنا أصلحه وأبني لك `dist/DialogueSuite.zip` جديد في نفس اليوم.

---

## 4. لو البناء عدّى — بيانات المنتج

النسخة الكاملة من النص جاهزة في **`listing/listing-page.md`** — انسخ منها مباشرة.

### Title

```
Dialogue Suite Pro - Branching Dialogue with Arabic & RTL for UE5
```

### Description

من `listing/listing-page.md` قسم 2 — انسخه كامل.

### السعر

| Tier | السعر |
|---|---|
| Personal | **$129** |
| Professional | **$249** |

### Tags (20)

من `listing/listing-page.md` قسم 4.

### الصور

`listing/media/` — 6 صور 1920×1080 جاهزة.
ارفعهم كلهم، والأول (`01-hero.png`) هو الـ Thumbnail.

> **مهم:** الـ 6 صور دول **شرائح تصميم** مكتوب عليها `DESIGN SLIDE`. Fab بيراجع
> الجاليري ضد المنتج — متقولش إنها Screenshots من المحرك. قول "UI design slides"
> أو استبدلها بصور حقيقية بعد ما تبني الـ Demo Map.

### تصريح AI

إلزامي (سياسة Epic من مايو 2025). الصيغة في `listing/listing-page.md` قسم 7:

```
Created with AI: Yes — AI was used for code scaffolding and sample dialogue text;
all content was reviewed, tested and edited by the publisher.
```

---

## 5. الديمو — محلول

الـ `Content/` فيه عيّنتين CSV، **ومفيش `.uasset`**. وده مش مشكلة، لأن الديمو
مبني **جوه الـ C++**:

```
Content/Dialogue/DS_SampleGuard.csv     (عيّنة إنجليزي)
Content/Dialogue/DS_SampleArabic.csv    (عيّنة عربي)
Source/.../DialogueDemoNPC.h/.cpp       ← الديمو نفسه
```

بعد ما تفعّل البلجن، افتح **Empty Level** → World Settings → **Dialogue Demo Game Mode**
→ Play. هيظهرلك NPC إنجليزي وآخر عربي، بحوار كامل، بدون أي خطوة في المحرر.

التفاصيل: `DEMO.md`.

---

## 6. الشاشات اللي هتشوفها بالترتيب

```
Add new product
    ↓
Choose product type        ← Tools & Plugins / Code Plugin
    ↓
Upload files               ← ★ هنا Fab بيبني (دقايق)
    ↓
Product details            ← عنوان + وصف + صور (من listing-page.md)
    ↓
Pricing & license
    ↓
Review & submit
    ↓
  2–5 أيام مراجعة
```

---

## 7. بعد الرفع مباشرة

ابعتلي:

1. **نتيجة البناء** لكل نسخة محرك (نجح / فشل + اللوج)
2. **أي رسالة من المراجعة** لو وصلت

وأنا أشتغل على أساسها. لو البناء عدّى من أول مرة، إنت على بعد خطوة واحدة
من منتج شغّال.

---

## 8. لو حصلت مشكلة في الرفع نفسه

| المشكلة | الحل |
|---|---|
| "Invalid file structure" | الـ zip فيه فولدر زيادة — استخدم `dist/DialogueSuite.zip` زي ما هو |
| "Missing .uplugin" | الـ `.uplugin` مش في الروت — نفس الحل |
| Zip كبير | ملفنا 46 كيلوبايت، فمش ده السبب |
| "Plugin failed to compile" | **ده اللي إحنا مستنيينه** — ابعت اللوج |
| مفيش زرار Add new product | لسه محتاج تفعّل حساب الـ Publisher / توقّع الـ Distribution Agreement |
