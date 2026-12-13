#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
06 — النموذج المالي لمنتج Fab (بائع مقيم في مصر)
=================================================

بيحسب صافي اللي هيوصلك في البنك من مبيعات Fab، بعد:
  1) نسبة Epic (12%)
  2) رسوم الدفع/تحويل العملة (تقديرية، تختلف حسب طريقة الدفع والمنطقة)
  3) الحجب الأمريكي على الـ Royalties (30% افتراضي، أو 15% بمعاهدة مصر)
  4) الضريبة المصرية على الدخل (شرائح 2026)
  5) تحويل EGP

كل متغير قابل للتعديل من CONFIG تحت.

⚠️  ده نموذج تقديري للتخطيط مش إقرار ضريبي.
    الأرقام الرسمية تتأكد من Epic/Fab docs ومن محاسب مصري.

المراجع:
  - نسبة 88/12: [مُتحقَّق] Fab Docs / Distribution Agreement
  - حد السحب $100 + الدفع بعد ~30 يوم: [مُتحقَّق] Fab Docs
  - حجب 30% افتراضي على Royalties لأجانب: [مُتحقَّق] IRS
  - معاهدة مصر–أمريكا: Royalties 15% — Article 13(1) [مُتحقَّق] IRS Treaty Table 1
  - شرائح الضريبة المصرية 2026: [مُتحقَّق] PwC / Law 91 of 2005 as amended by Law 7 of 2024
"""

from dataclasses import dataclass, field
from typing import List

# ============================================================
# CONFIG — عدّل هنا
# ============================================================

FX_EGP_PER_USD = 48.0          # ← حدّثها بسعر البنك يوم التحويل
EPIC_SHARE = 0.12              # Epic تاخد 12%
# رسوم الدفع/التحويل: نطاق مُقتبَس من بائعين = 1.5%–3.5% من سعر البيع
PAYMENT_FEES = 0.025
TREATY_WITHHOLDING = 0.15      # معاهدة مصر مع أمريكا — Royalties
NO_TREATY_WITHHOLDING = 0.30   # الافتراضي بدون معاهدة
# نسبة المبيعات القادمة من مشترين أمريكيين (الأساس اللي بيتحجب عليه)
US_BUYER_SHARE = 0.155         # [مُقتبَس] الولايات المتحدة ~15.5% من ترافيك fab.com
REFUND_RATE = 0.04             # [مُقتبَس] 3–5%

# شرائح الضريبة المصرية 2026 (سنوي، بالجنيه)
EGYPT_BRACKETS = [
    (40_000,     0.00),
    (55_000,     0.10),
    (70_000,     0.15),
    (200_000,    0.20),
    (400_000,    0.225),
    (1_200_000,  0.25),
    (float("inf"), 0.275),
]


# ============================================================
# النموذج
# ============================================================

@dataclass
class Scenario:
    name: str
    price: float                 # سعر النسخة
    units_per_month: int         # عدد المبيعات شهرياً
    months: int = 12
    use_treaty: bool = True
    notes: str = ""


def egypt_tax(annual_egp: float) -> float:
    """الضريبة المصرية السنوية بدقة على الشرائح + قاعدة سقوط الشرائح الدنيا فوق 600 ألف."""
    if annual_egp <= 0:
        return 0.0

    # قاعدة «سقوط الشرائح» (Law 7/2024): فوق 600k الشريحة الصفرية بتسقط، فوق 700k الـ10%، إلخ
    brackets = list(EGYPT_BRACKETS)
    if annual_egp > 1_200_000:
        brackets = [(1_200_000, 0.25), (float("inf"), 0.275)]
    elif annual_egp > 900_000:
        brackets = [(400_000, 0.225), (1_200_000, 0.25), (float("inf"), 0.275)]
    elif annual_egp > 800_000:
        brackets = [(200_000, 0.20), (400_000, 0.225), (1_200_000, 0.25), (float("inf"), 0.275)]
    elif annual_egp > 700_000:
        brackets = [(70_000, 0.15), (200_000, 0.20), (400_000, 0.225), (1_200_000, 0.25), (float("inf"), 0.275)]
    elif annual_egp > 600_000:
        brackets = [(55_000, 0.10), (70_000, 0.15), (200_000, 0.20), (400_000, 0.225), (1_200_000, 0.25), (float("inf"), 0.275)]

    tax, prev = 0.0, 0.0
    for ceiling, rate in brackets:
        if annual_egp <= prev:
            break
        taxable = min(annual_egp, ceiling) - prev
        if taxable > 0:
            tax += taxable * rate
        prev = ceiling
    return tax


def run(s: Scenario) -> dict:
    gross = s.price * s.units_per_month

    # 1) Epic
    after_epic = gross * (1 - EPIC_SHARE)

    # 2) رسوم دفع
    after_fees = after_epic * (1 - PAYMENT_FEES)

    # 3) الاسترداد
    after_refund = after_fees * (1 - REFUND_RATE)

    # 4) الحجب الأمريكي — على الجزء الأمريكي فقط
    wh_rate = TREATY_WITHHOLDING if s.use_treaty else NO_TREATY_WITHHOLDING
    us_part = after_refund * US_BUYER_SHARE
    tax_us = us_part * wh_rate
    net_usd_month = after_refund - tax_us

    # 5) الضريبة المصرية (سنوي)
    annual_usd = net_usd_month * 12
    annual_egp = annual_usd * FX_EGP_PER_USD
    eg_tax_egp = egypt_tax(annual_egp)
    net_egp_after_tax = annual_egp - eg_tax_egp

    return {
        "name": s.name,
        "price": s.price,
        "units": s.units_per_month,
        "gross_month": gross,
        "after_epic": after_epic,
        "after_fees": after_fees,
        "after_refund": after_refund,
        "withholding_rate": wh_rate * 100,
        "tax_us_month": tax_us,
        "net_usd_month": net_usd_month,
        "net_egp_month": net_usd_month * FX_EGP_PER_USD,
        "annual_gross_usd": gross * 12,
        "annual_net_usd": annual_usd,
        "annual_net_egp": annual_egp,
        "egypt_tax_egp": eg_tax_egp,
        "net_after_all_egp": net_egp_after_tax,
        "net_after_all_usd": net_egp_after_tax / FX_EGP_PER_USD,
        "effective_keep": (net_egp_after_tax / FX_EGP_PER_USD) / (gross * 12) if gross else 0,
        "notes": s.notes,
    }


def fmt(n: float, cur: str = "$") -> str:
    if cur == "EGP":
        return f"{n:,.0f} EGP"
    return f"${n:,.2f}"


def print_table(scenarios: List[Scenario]):
    print("=" * 108)
    print(f"FX = {FX_EGP_PER_USD} EGP/USD   |   رسوم دفع {PAYMENT_FEES*100:.1f}%   |   Refunds {REFUND_RATE*100:.0f}%   |   حصة مشترين أمريكيين {US_BUYER_SHARE*100:.1f}%")
    print("=" * 108)
    for s in scenarios:
        r = run(s)
        print(f"\n▸ {r['name']}")
        print(f"  السعر ${r['price']:.0f} × {r['units']} مبيعة/شهر")
        print(f"  إجمالي الشهر                        {fmt(r['gross_month']):>14}")
        print(f"  بعد خصم 12% Epic                    {fmt(r['after_epic']):>14}")
        print(f"  بعد رسوم الدفع                      {fmt(r['after_fees']):>14}")
        print(f"  بعد الاسترداد                       {fmt(r['after_refund']):>14}")
        print(f"  حجب أمريكي ({r['withholding_rate']:.0f}% على الجزء الأمريكي) {fmt(r['tax_us_month']):>10}")
        print(f"  ── صافي الشهر (USD)                 {fmt(r['net_usd_month']):>14}")
        print(f"  ── صافي الشهر (EGP)                 {fmt(r['net_egp_month'], 'EGP'):>14}")
        print(f"  صافي السنة قبل الضريبة المصرية      {fmt(r['annual_net_egp'], 'EGP'):>14}")
        print(f"  ضريبة مصر التقديرية                 {fmt(-r['egypt_tax_egp'], 'EGP'):>14}")
        print(f"  ── صافي السنة بعد كل حاجة          {fmt(r['net_after_all_egp'], 'EGP'):>14}")
        print(f"     (بما يعادل                         {fmt(r['net_after_all_usd']):>14})")
        print(f"     نسبة اللي بيفضل من الإجمالي        {r['effective_keep']*100:>13.1f}%")
        if r["notes"]:
            print(f"     ملاحظة: {r['notes']}")


if __name__ == "__main__":
    scenarios = [
        # ---- سيناريو 1: الوضع الحالي (منتجات رخيصة، بيع منفرد) ----
        Scenario(
            name="السيناريو 1 — الوضع الحالي (منتج رخيص)",
            price=39, units_per_month=8, use_treaty=True,
            notes="مقارنة مرجعية: منتج منفرد بسعر منخفض وحجم متوسط",
        ),
        # ---- سيناريو 2: متحفظ (Suite بسعر $149، مبيعات قليلة) ----
        Scenario(
            name="السيناريو 2 — Suite $129 (متحفظ)",
            price=129, units_per_month=2, use_treaty=True,
            notes="شهر هادي، بدون Event Sale",
        ),
        # ---- سيناريو 3: واقعي (Suite بسعر $149، متوسط) ----
        Scenario(
            name="السيناريو 3 — Suite $129 (واقعي)",
            price=129, units_per_month=5, use_treaty=True,
            notes="سعر الإطلاق + دورة تحديث منتظمة",
        ),
        # ---- سيناريو 4: واقعي (Suite + Professional mix) ----
        Scenario(
            name="السيناريو 4 — Mix $129/$249 (واقعي+)",
            price=177, units_per_month=6, use_treaty=True,
            notes="متوسط مرجّح: 60% Personal ($129) + 40% Professional ($249)",
        ),
        # ---- سيناريو 5: طموح (مع B2B) ----
        Scenario(
            name="السيناريو 5 — Mix + B2B (طموح)",
            price=260, units_per_month=12, use_treaty=True,
            notes="3 عمليات B2B سنوياً + Bundle + Event Sales",
        ),
        # ---- سيناريو 6: بدون معاهدة (تحذير) ----
        Scenario(
            name="السيناريو 6 — نفس #4 لكن بدون W-8BEN معاهدة",
            price=177, units_per_month=6, use_treaty=False,
            notes="الفرق هو تكلفة عدم ملء W-8BEN صح",
        ),
    ]

    print_table(scenarios)

    # ---- حساسية الحجب ----
    print("\n" + "=" * 108)
    print("حساسية: أثر معاهدة الضرايب (على السيناريو 4)")
    print("=" * 108)
    base = run(scenarios[3])
    no_treaty = run(Scenario("x", 177, 6, use_treaty=False))
    diff_egp = base["net_after_all_egp"] - no_treaty["net_after_all_egp"]
    print(f"  مع المعاهدة (15%):   {fmt(base['net_after_all_egp'], 'EGP')}")
    print(f"  بدون معاهدة (30%):   {fmt(no_treaty['net_after_all_egp'], 'EGP')}")
    print(f"  الفرق السنوي:        {fmt(diff_egp, 'EGP')}  ← تكلفة W-8BEN غير مكتمل")

    # ---- سقف السحب ----
    print("\n" + "=" * 108)
    print("حد السحب $100 — هل الرصيد يكفي؟")
    print("=" * 108)
    for s in scenarios:
        r = run(s)
        flag = "✅" if r["net_usd_month"] >= 100 else "⚠️ يترحّل للشهر الجاي"
        print(f"  {r['name'][:45]:<47} {fmt(r['net_usd_month']):>10}  {flag}")

    print("\nملاحظة: أول 3 شهور للبائع الجديد عليها حجز 60 يوم قبل الوصول.")
    print("       مبيعاتك الحالية موجودة بالفعل، فالقاعدة دي ممكن متطبّقش عليك.")
