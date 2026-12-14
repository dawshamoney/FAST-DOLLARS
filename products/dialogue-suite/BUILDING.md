# بناء وتجربة البلجن على جهازك

> ده الدليل الوحيد اللي محتاج جهاز محلي. كل حاجة تانية (توثيق، صور، اختبارات،
> الحزمة) اتعملت بالفعل وموجودة في الريبو.

**مش محتاج GitHub Codespaces.** Codespaces بيدي 32 GB قرص ومن غير GPU، و
Unreal محتاج 50–120 GB مع المحرك — يعني مستحيل يبني هنا حتى لو رفعت البادجت.

---

## 1. المتطلبات (كلها مجانية)

| البرنامج | الحجم | ملاحظات |
|---|---|---|
| **Epic Games Launcher** | ~500 MB | نزّله من epicgames.com |
| **Unreal Engine 5.4** | ~60 GB | من الـ Launcher → Unreal Engine → Library |
| **Visual Studio 2022 Community** | ~15 GB | لازم، مش اختياري |
| مساحة فاضية | ~150 GB | المحرك + المشتقات + مشروع الاختبار |

### إعداد Visual Studio (أهم خطوة)

في الـ Installer اختار **Game development with C++**. ده بيسطّب:

- MSVC v143 compiler
- Windows 10/11 SDK
- **Unreal Engine installer** component (موجود تحت القسم ده)

لو نسيت الـ component ده، الـ Rebuild هيفشل برسالة غامضة عن `UnrealBuildTool`.

> **UE 5.4 بالتحديد** محتاج **.NET 6 SDK**. الـ Launcher بيحاول يثبّته تلقائيًا،
> ولو فشل نزّله يدويًا من dotnet.microsoft.com.

---

## 2. مشروع الاختبار

محتاج مشروع **C++** (مش Blueprint-only) عشان البلجن يترجم.

```
1. Epic Launcher → Launch UE 5.4
2. Games → Blank
3. اختار C++  (مش Blueprint)
4. Target Platform: Desktop
5. Quality: Maximum (أو Scalable — مش فارق)
6. سمّيه  DialogueTest
```

بعد ما يفتح، اقفل المحرر.

---

## 3. تركيب البلجن

### الطريقة اليدوية (الأضمن)

```bash
# عندك الريبو فين ما كان
cp -r FAST-DOLLARS/products/dialogue-suite/plugin/DialogueSuite \
      DialogueTest/Plugins/DialogueSuite
```

فولدر `Plugins` مش موجود افتراضيًا — اعمله.

### لو معندكش Git

GitHub → **Code → Download ZIP** → فك الضغط → انسخ فولدر `plugin/DialogueSuite`
لـ `DialogueTest/Plugins/`.

### تأكد من الشكل

```
DialogueTest/
└── Plugins/
    └── DialogueSuite/
        ├── DialogueSuite.uplugin     ← لازم يكون هنا مباشرة
        ├── Config/
        ├── Content/
        ├── Resources/
        └── Source/
```

لو حطيت فولدر زيادة في النص (`plugin/` مثلًا)، المحرك مش هيشوف البلجن خالص.

---

## 4. البناء

افتح `DialogueTest.uproject` → هيسألك:

> "The following modules are missing or built with a different engine version...
> Would you like to rebuild them now?"

**دوس Yes.**

أول build بياخد **5–15 دقيقة**. لو نجح، المحرر هيفتح وفيه:

- Content Browser → كليك يمين → **Dialogue** (نوع asset جديد)
- Tools menu → قسم **Dialogue Suite**

---

## 5. أول تجربة (5 دقايق)

```
1. Content Browser → كليك يمين → Dialogue → سمّيه DA_Test
2. افتحه → toolbar → Import CSV
3. اختار  Plugin/DialogueSuite/Content/Dialogue/DS_SampleGuard.csv
4. لازم تشوف:  "Imported 9 node(s)"  ومفيش أخطاء
5. Tools → Dialogue Suite → Open Plugin Folder  (يتأكد إن المسارات سليمة)
```

بعدها جرّب الديمو: Empty Level + `Dialogue Demo Game Mode` → Play. (`DEMO.md`)

---

## 6. لو البيلد فشل

ابعتلي **نص الخطأ كامل** من `Saved/Logs/DialogueTest.log` أو من نافذة الـ output.
بس دي أكتر الأخطاء المتوقعة وإصلاحها:

### `Unrecognized type 'FKey'`

مش المفروض يحصل — `InputCoreTypes.h` متضمّن في الهيدر. لو ظهر، اتأكد إنك بتستخدم
النسخة الصح من الريبو (`git log -1`).

### `EAllowShrinking was not declared` / `Pop() is deprecated`

الـ API ده اتغير بين 5.4 و5.6. الكود بيستخدم `RemoveAt` عشان يشتغل على الاتنين.
لو ظهر تاني، معناه إن في مكان تاني لسه بيستخدم `Pop`.

### `GetDisplayNameTextByValue` / `StaticEnum`

مشكلة template deduction. الكود بيستخدم `StaticEnum<EDialogueNodeType>()` صريح.

### `Cannot open include file: 'X.generated.h'`

الـ build مش لاقي ملفات UHT المولّدة. الحل:
```
1. اقفل المحرر
2. امسح  Binaries/  و  Intermediate/  من مشروع الاختبار (مش من البلجن)
3. افتح .uproject تاني → Rebuild
```
**متلمسش** فولدر `Source` في البلجن.

### `The following modules are missing` بيفضل يتكرر

عادةً Visual Studio مش متسطّب صح. شغّل الـ `.uproject` بصلاحيات Administrator،
أو اعمله build من Visual Studio مباشرة:
```
File → Open → DialogueTest.sln → Configuration: Development Editor → Build
```

---

## 7. بعد ما ينجح البيلد

| الخطوة | المرجع |
|---|---|
| ابنِ الـ Demo Map | `DEMO_MAP.md` |
| صوّر 5 screenshots من المحرك | `listing/listing-page.md` قسم 5 |
| ابنِ الحزمة من جديد | `python3 tools/package.py` |
| ارفع | `dist/DialogueSuite.zip` |

**جرّب على 5.4 و5.8** قبل الرفع. Fab بيبني البلجن على كل نسخة بتختارها، وأي فشل
بيرجّع الملف Draft.

---

## 8. نصيحة واحدة

خلّي **مشروع الاختبار منفصل** عن أي مشروع شغل حقيقي. البلجن هيتغيّر كتير في أول
أسبوع، ومشروع نظيف بيخليك تعرف إن المشكلة من البلجن مش من المشروع.
