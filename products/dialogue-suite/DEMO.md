# الديمو — يشتغل بدون أي `.uasset`

> **المشكلة:** ملفات `.uasset` باينري بيعملها محرر Unreal بس. مش ممكن تتكتب بالكود.
> **الحل:** الديمو مبني **جوه الـ C++** — مفيش أصل واحد محتاج محرر.

---

## إيه اللي اتبنى

البلجن فيه دلوقتي:

| الملف | إيه فيه |
|---|---|
| `DialogueDemoNPC.h/.cpp` | `ADialogueDemoNPC` — الـ NPC اللي بيولّد حواره بنفسه |
| نفسه | `ADialogueDemoGameMode` — بيولّد الـ NPC تلقائيًا |

**`ADialogueDemoNPC` بيعمل كل ده في `BeginPlay`:**

1. يولّد `UDialogueAsset` كامل بالكود (9 عُقد إنجليزي / 4 عربي)
2. يعمل Box trigger + Capsule mesh + نص عائم فوق الرأس
3. يلاقي الـ Player Controller ويضيف عليه `Dialogue Runner` لو مش موجود
4. ينشئ `UDialogueWidgetBase` جوه الـ viewport
5. يمشي الحوار

**مفيش:**
- ❌ `.uasset`
- ❌ Widget Blueprint
- ❌ Material أو Texture أو Mesh مخصص
- ❌ أي خطوة في المحرر

---

## إزاي تجرّبه (3 دقايق)

### الطريقة الوحيدة المطلوبة

```
1. المشروع في المحرر
2. File → New Level → Empty Level
3. World Settings  →  GameMode Override  →  Dialogue Demo Game Mode
4. Play
```

هتلاقي **شخصيتين** قدامك:

| | المحتوى |
|---|---|
| اللي قدامك | الديمو الإنجليزي — 4 اختيارات، واحد منهم مقفول |
| اللي على يمينك | الديمو العربي — RTL كامل + سطر فيه Latin وأرقام |

امشي عليهم، الحوار يبدأ لوحده. **Space** للتقدم، **1–4** للاختيار.

### الطريقة التانية (لو عايز تحطّه في ليفل موجود)

```
1. Place Actors → ابحث عن  Dialogue Demo NPC
2. حطّه في الليفل
3. Play → امشي عليه
```

---

## اللي بيوريه الديمو (وده اللي المراجع بيدوّر عليه)

### 1. الشجرة والفروع
```
N_Start → N_Ask → 4 اختيارات → N_Pass / N_Help / N_Bribe / N_Seal → N_End
                                                    ↘ N_BridgeOpen (Event)
```

### 2. الشرط الرقمي
```
c_bribe  →  Gold >= 50
```
بيظهر لأن `SeedContext` بيحط `Gold = 50`.

### 3. الشرط المنطقي (flag)
```
c_seal  →  HasSilverTongue
```
مش متحقق → الاختيار **ظاهر لكن مقفول** بلون رمادي + النص
`(Requires: the guard's seal)`.

> **دي أهم لحظة في الديمو.** بتفرّق بين «نظام حوار» و«نظام بيحترم التصميم».

### 4. حدث في الوسط
اختيار الرشوة بيدخل نود `Event` اسمه `GiveGold` → بيخصم الـ gold ويسجّل في الـ log.

### 5. العربي
`bUseArabicDemo = true` بيبدّل لسيناريو كامل بالعربي:
- `bForceRTL = true` على كل عقدة
- سطر فيه `50%` وسط جملة عربية (حالة الـ bidi اللي بتكسر أنظمة تانية)

---

## فين ده في الحزمة

```
DialogueSuite/
└── Source/DialogueSuite/
    ├── Public/DialogueDemoNPC.h
    └── Private/DialogueDemoNPC.cpp
```

بيتبني مع البلجن عادي. **مش محتاج تفعله** — موجود تلقائيًا.

---

## ملاحظة على `TSoftObjectPtr`

الـ `FDialogueNode` فيه `SpeakerPortrait` و `VoiceOver` من نوع `TSoftObjectPtr`.
الديمو بيسيبهم فاضيين — الكود بيتعامل مع الفاضي عادي (بيخفي الـ Image).
عشان كده الديمو مش محتاج أي صورة.

---

## لو عايز تحوّله لـ `.uasset` بعدين

مش لازم. بس لو عايز خريطة جاهزة تفتحها في المحرر:

1. اعمل Empty Level
2. حطّ `Dialogue Demo Game Mode` كـ override
3. Save باسم `L_DialogueSuiteDemo` في `Content/DialogueSuite/Maps/`

ساعتها هيبقى عندك `.uasset` حقيقي — بس **الديمو شغّال قبل الخطوة دي وقبلها**.

---

## الفرق عن `DEMO_MAP.md`

| `DEMO_MAP.md` | `DEMO.md` (ده) |
|---|---|
| خريطة كاملة بصناديق وwidgets مصممة يدويًا | ديمو بالكود |
| 40–60 دقيقة عمل في المحرر | 3 دقايق |
| محتاج `.uasset` | مش محتاج |
| أحلى بصريًا | يشتغل على أي مشروع فورًا |

`DEMO_MAP.md` لسه مفيدة لو عايز ديمو مصمم للجاليري. **مش شرط للرفع.**
