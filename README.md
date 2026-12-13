# FAST-DOLLARS

مشروع بيع منتجات على **Fab** (متجر Epic Games) — دراسة سوق + منتج جاهز للنشر.

## 1. `fab-research/` — الدراسة

تحليل سوق Fab: خريطة الفرص، تحليل منافسين، تسعير، مواصفة منتج، خطة إطلاق 90 يوم،
نموذج مالي، ودليل الضرايب والدفع من مصر.

ابدأ من: [`fab-research/SUMMARY.md`](fab-research/SUMMARY.md)

**أهم الأرقام:** ~420 ألف Listing على Fab، ~24 مليون دولار في 2025،
و**68.4% من المنتجات بدون أي Review**. الوسيط السعري $72.49، والسوق **bimodal**
(فجوة ميتة بين $50–100). 67% من المنتجات فوق $100 عندها ≥5 reviews.

## 2. `products/dialogue-suite/` — المنتج

**Dialogue Suite Pro** — نظام حوار متفرّع لـ Unreal Engine 5 بدعم عربي/RTL كامل.

| | |
|---|---|
| الكود | 26 ملف C++ · موديولان (Runtime + Editor) · ~3,200 سطر |
| التوثيق | 36 صفحة إنجليزي · 30 Recipe · API reference كامل |
| الصور | 6 صور 1920×1080 جاهزة للجاليري |
| الحزمة | `dist/DialogueSuite.zip` — موثّق ومتحقق منه |
| الفحوصات | `bash tools/run_all_tests.sh` → 6 مجموعات، 0 فشل |

**التميّز:** مفيش بلجن حوار على Fab بيدعم العربي/RTL. المنافس الوحيد
("RTL Kit") بـ $24.99 و **0 reviews**.

- اقرأ: [`products/dialogue-suite/README.md`](products/dialogue-suite/README.md)
- صفحة البيع: [`products/dialogue-suite/listing/listing-page.md`](products/dialogue-suite/listing/listing-page.md)
- التوثيق: [`products/dialogue-suite/docs/docs/index.md`](products/dialogue-suite/docs/docs/index.md)

## 3. التشغيل السريع

```bash
cd products/dialogue-suite
bash tools/run_all_tests.sh    # كل الفحوصات (بدون Unreal)
python3 tools/package.py        # يبني حزمة الرفع
```

## 4. اللي لسه محتاج Unreal

1. بناء الـ Demo Map — [`products/dialogue-suite/DEMO_MAP.md`](products/dialogue-suite/DEMO_MAP.md)
2. تجربة البناء على 5.4 و5.8
3. 5 screenshots من المحرك (الـ 6 التانية جاهزة)
