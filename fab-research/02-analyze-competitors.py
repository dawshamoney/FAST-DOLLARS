#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
02 — تحليل عيّنة المنافسين (توليد أرقام 08-market-pricing-analysis.md)
======================================================================
اقرأ 02-competitors.csv واطبع:
  - إحصاءات لكل فئة
  - توزيع الأسعار
  - ترتيب أفضل المنتجات بإثبات الطلب (Reviews)

الاستخدام:
    python3 02-analyze-competitors.py
    python3 02-analyze-competitors.py --csv 02-competitors.csv --sort reviews
"""

import argparse
import csv
import statistics
from pathlib import Path

BASE = Path(__file__).resolve().parent


def num(x):
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def load(path: Path):
    with path.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["price"] = num(r.get("price_usd")) or 0.0
        r["reviews"] = int(num(r.get("reviews")) or 0)
        r["rating"] = num(r.get("rating"))
    return rows


def pct(values, q):
    if not values:
        return 0.0
    s = sorted(values)
    if len(s) == 1:
        return s[0]
    idx = q * (len(s) - 1)
    lo, hi = int(idx), min(int(idx) + 1, len(s) - 1)
    return s[lo] + (s[hi] - s[lo]) * (idx - lo)


def report(rows):
    print("=" * 84)
    print(f"عدد المنتجات: {len(rows)}   |   عدد الفئات: {len({r['category'] for r in rows})}")
    paid = [r["price"] for r in rows if r["price"] > 0]
    print(f"السعر الوسيط: ${statistics.median(paid):.2f}   |   "
          f"المدى: ${min(paid):.2f} – ${max(paid):.2f}")
    print("=" * 84)

    print(f"\n{'الفئة':<20}{'عدد':>5}{'وسيط السعر':>14}{'أعلى سعر':>12}{'وسيط Reviews':>15}")
    print("-" * 84)
    for cat in sorted({r["category"] for r in rows}):
        sub = [r for r in rows if r["category"] == cat]
        prices = [r["price"] for r in sub if r["price"] > 0]
        revs = [r["reviews"] for r in sub if r["reviews"] > 0]
        print(f"{cat:<20}{len(sub):>5}"
              f"{('$%.2f' % statistics.median(prices)) if prices else '-':>14}"
              f"{('$%.2f' % max(prices)) if prices else '-':>12}"
              f"{(statistics.median(revs) if revs else 0):>15.1f}")

    print("\n" + "=" * 84)
    print("أفضل 10 منتجات بإثبات الطلب (Reviews) — وسعرها")
    print("=" * 84)
    for r in sorted(rows, key=lambda x: -x["reviews"])[:10]:
        rating = f"{r['rating']:.1f}★" if r["rating"] else "  — "
        print(f"  {r['reviews']:>4} review  {rating}  ${r['price']:>8.2f}  "
              f"{r['product'][:52]:<54}  {r['seller'][:18]}")

    print("\n" + "=" * 84)
    print("توزيع الأسعار (مدفوعة فقط)")
    print("=" * 84)
    buckets = [(0, 25), (25, 50), (50, 100), (100, 200), (200, 500), (500, 10**9)]
    for lo, hi in buckets:
        n = sum(1 for p in paid if lo <= p < hi)
        bar = "█" * n
        label = f"${lo}–{hi}" if hi < 10**9 else f"${lo}+"
        print(f"  {label:<12}{n:>3}  {bar}")

    print("\n" + "=" * 84)
    print("خلاصة آلية")
    print("=" * 84)
    p50, p75, p90 = pct(paid, .5), pct(paid, .75), pct(paid, .9)
    print(f"  50% من المنتجات أقل من ${p50:.2f}")
    print(f"  75% أقل من ${p75:.2f}   |   90% أقل من ${p90:.2f}")
    high = [r for r in rows if r["price"] >= 100]
    high_with_proof = [r for r in high if r["reviews"] >= 5]
    print(f"  منتجات ≥ $100: {len(high)}   |   منها عليها ≥5 Reviews: "
          f"{len(high_with_proof)}  →  "
          f"{len(high_with_proof)/len(high)*100 if high else 0:.0f}% إثبات على السعر العالي")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default="02-competitors.csv")
    args = ap.parse_args()
    path = BASE / args.csv if not Path(args.csv).is_absolute() else Path(args.csv)
    report(load(path))


if __name__ == "__main__":
    main()
