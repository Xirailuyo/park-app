#!/usr/bin/env python3
"""Build data/catalog.js from the ratings page's item list and your 1-5 ratings.

Usage: python3 tools/build_catalog.py tools/catalog-source.json tools/ratings.json > data/catalog.js
catalog-source.json: the ratings page's item list. ratings.json: {"me":{id:n}, "co":{id:n}} (either may be empty).
Only the averaged rating per item goes into the site, with no names.
"""
import json, sys
items = json.load(open(sys.argv[1]))
rt = json.load(open(sys.argv[2]))
keep = ["n", "f", "d", "b", "sc", "conf", "u", "st", "t", "w"]
cat = {}
for x in items:
    c = {k: x[k] for k in keep if x.get(k) not in (None, "", [], {})}
    if "sc" in c: c["sc"] = round(c["sc"], 2)
    cat[x["id"]] = c
rated = {}
for i in cat:
    v = [r[i] for r in (rt.get("me") or {}, rt.get("co") or {}) if isinstance(r.get(i), (int, float)) and 1 <= r[i] <= 5]
    if v: rated[i] = round(sum(v) / len(v), 1)
print("// Descriptions, what people say, ride facts and blended scores, from your ratings page (built Dec 13, 2026).")
print("// Made by tools/build_catalog.py. Edit the source files and rebuild rather than editing this by hand.")
print("const CAT=" + json.dumps(cat, ensure_ascii=False, separators=(",", ":")) + ";")
print("// How much you want each thing, 1 to 5, from the ratings page (averaged if both of you rated).")
print("const RATED=" + json.dumps(rated, separators=(",", ":")) + ";")
