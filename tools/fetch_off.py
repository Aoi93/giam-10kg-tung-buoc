#!/usr/bin/env python3
"""Lấy sản phẩm bán tại Việt Nam từ Open Food Facts (ODbL) -> data/off-vn.json.

Dùng API chính thức, giãn request để không vượt giới hạn (tối đa 10 request tìm kiếm mỗi phút).
Dữ liệu: Contains data from Open Food Facts, available under the Open Database License (ODbL).
https://world.openfoodfacts.org/data
"""
import json, pathlib, re, ssl, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
UA = "giam-10kg-tung-buoc/1.0 (https://github.com/Aoi93/giam-10kg-tung-buoc)"
FIELDS = ("code,product_name,product_name_vi,generic_name,brands,quantity,serving_size,serving_quantity,"
          "product_quantity,nutriments,categories_tags,lang")
BASE = "https://world.openfoodfacts.org/api/v2/search"
PAGE = 50

GROUPS = [  # (từ khoá trong categories_tags, nhóm hiển thị)
    ("instant-noodle", "Mì, phở, bún ăn liền"), ("noodle", "Mì, phở, bún ăn liền"), ("pasta", "Mì, phở, bún ăn liền"),
    ("rice", "Gạo, ngũ cốc"), ("cereal", "Gạo, ngũ cốc"),
    ("milk", "Sữa & chế phẩm"), ("dairies", "Sữa & chế phẩm"), ("yogurt", "Sữa & chế phẩm"), ("cheese", "Sữa & chế phẩm"),
    ("beverage", "Đồ uống đóng gói"), ("drink", "Đồ uống đóng gói"), ("juice", "Đồ uống đóng gói"), ("coffee", "Đồ uống đóng gói"), ("tea", "Đồ uống đóng gói"),
    ("snack", "Bánh kẹo & ăn vặt (đóng gói)"), ("biscuit", "Bánh kẹo & ăn vặt (đóng gói)"), ("cookie", "Bánh kẹo & ăn vặt (đóng gói)"),
    ("candy", "Bánh kẹo & ăn vặt (đóng gói)"), ("confectioner", "Bánh kẹo & ăn vặt (đóng gói)"), ("chocolate", "Bánh kẹo & ăn vặt (đóng gói)"),
    ("cake", "Bánh kẹo & ăn vặt (đóng gói)"), ("sweet", "Bánh kẹo & ăn vặt (đóng gói)"),
    ("sauce", "Gia vị, nước chấm"), ("condiment", "Gia vị, nước chấm"), ("spice", "Gia vị, nước chấm"), ("oil", "Gia vị, nước chấm"),
    ("meat", "Thịt, cá, trứng (đóng gói)"), ("fish", "Thịt, cá, trứng (đóng gói)"), ("seafood", "Thịt, cá, trứng (đóng gói)"), ("egg", "Thịt, cá, trứng (đóng gói)"),
    ("fruit", "Trái cây, rau (đóng gói)"), ("vegetable", "Trái cây, rau (đóng gói)"), ("nut", "Trái cây, rau (đóng gói)"),
    ("meal", "Món ăn đóng gói"), ("soup", "Món ăn đóng gói"),
]


NAME_GROUPS = [
    (r"\b(mì|mi goi|mì gói|phở|pho|bún|bun|miến|mien|hủ tiếu|noodle|ramen|pasta|spaghetti|omachi|hảo hảo|hao hao)\b", "Mì, phở, bún ăn liền"),
    (r"sữa|sua |milk|yogurt|yoghurt|probiotic|vinamilk|th true|phô mai|cheese|kem |ice cream", "Sữa & chế phẩm"),
    (r"nước|juice|drink|soda|tea|trà|cà phê|coffee|cola|nectar|smoothie|energy|beer|bia ", "Đồ uống đóng gói"),
    (r"cookie|biscuit|cracker|snack|chip|bánh|banh|kẹo|candy|chocolate|socola|wafer|cake|jerky|puff|nut|hạt|đậu phộng|peanut", "Bánh kẹo & ăn vặt (đóng gói)"),
    (r"gạo|gao|rice|cereal|ngũ cốc|oat|yến mạch|granola", "Gạo, ngũ cốc"),
    (r"tương|sauce|sốt|nước mắm|dầu|oil|giấm|vinegar|muối|seasoning|gia vị|ketchup|mayonnaise", "Gia vị, nước chấm"),
    (r"pizza|bento|sandwich|cơm|soup|súp|cháo|meal|burger", "Món ăn đóng gói"),
]


def name_group(name):
    low = name.lower()
    for pat, g in NAME_GROUPS:
        if re.search(pat, low):
            return g
    return None


def group(tags):
    t = " ".join(tags or [])
    for k, g in GROUPS:
        if k in t:
            return g
    return "Sản phẩm đóng gói khác"


def get(page):
    q = urllib.parse.urlencode({"countries_tags_en": "vietnam", "fields": FIELDS, "page_size": PAGE, "page": page})
    url = f"{BASE}?{q}"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except (ssl.SSLError, urllib.error.URLError) as e:
        if "CERTIFICATE" not in str(e):
            raise
        # Python thiếu chứng chỉ gốc (hay gặp trên macOS): dùng curl của hệ thống, vẫn kiểm tra chứng chỉ
        out = subprocess.run(["curl", "-sSfL", "--max-time", "60", "-A", UA, url], capture_output=True, check=True)
        return json.loads(out.stdout)


def num(n, k):
    v = n.get(k)
    return float(v) if isinstance(v, (int, float)) else None


def regroup():
    path = ROOT / "data" / "off-vn.json"
    d = json.loads(path.read_text(encoding="utf-8"))
    keep = []
    for x in d["foods"]:
        est = 4 * x["p"] + 9 * x["f"] + 4 * x["c"]
        if x["kcal"] < 5 and est > 40:
            continue
        x["cat"] = name_group(x["vn"]) or x["cat"]
        keep.append(x)
    d["foods"] = keep
    path.write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Đã xử lý lại {len(keep)} sản phẩm")


def main():
    if "--regroup" in sys.argv:
        return regroup()
    raw, page, failed = [], 1, 0
    while True:
        d = None
        for attempt in range(1, 6):  # thử lại với thời gian chờ tăng dần
            try:
                d = get(page)
                break
            except Exception as e:
                print(f"Lỗi trang {page} (lần {attempt}): {str(e)[:80]}", file=sys.stderr)
                time.sleep(10 * attempt)
        if d is None:
            failed += 1
            if failed >= 3:
                print("Dừng: lỗi liên tiếp, ghi phần đã lấy được.", file=sys.stderr)
                break
            page += 1
            continue
        failed = 0
        ps = d.get("products", [])
        if not ps:
            break
        raw += ps
        print(f"trang {page}: {len(ps)} (tổng {len(raw)}/{d.get('count')})", file=sys.stderr)
        if page * PAGE >= d.get("count", 0):
            break
        page += 1
        time.sleep(7)  # giới hạn 10 request tìm kiếm mỗi phút
    out, seen, drop = [], set(), 0
    for p in raw:
        n = p.get("nutriments") or {}
        name = (p.get("product_name_vi") or p.get("product_name") or p.get("generic_name") or "").strip()
        kcal, pr, fa, ca = (num(n, "energy-kcal_100g"), num(n, "proteins_100g"), num(n, "fat_100g"), num(n, "carbohydrates_100g"))
        if not name or kcal is None or None in (pr, fa, ca):
            drop += 1; continue
        if not (0 <= kcal <= 900) or pr + fa + ca > 105 or min(pr, fa, ca) < 0:
            drop += 1; continue
        est = 4 * pr + 9 * fa + 4 * ca
        if kcal < 5 and est > 40:
            drop += 1; continue
        if kcal > 30 and not (0.65 * est <= kcal <= 1.35 * est + 20):  # số liệu mâu thuẫn nhau
            drop += 1; continue
        brand = (p.get("brands") or "").split(",")[0].strip()
        key = (name.lower(), brand.lower(), round(kcal))
        if key in seen:
            continue
        seen.add(key)
        portions = []
        sq, pq = p.get("serving_quantity"), p.get("product_quantity")
        try:
            sq = float(sq) if sq not in (None, "") else None
            pq = float(pq) if pq not in (None, "") else None
        except ValueError:
            sq = pq = None
        if sq and 3 <= sq <= 1000:
            portions.append([f"1 khẩu phần ({round(sq)} g)", round(sq, 1)])
        if pq and 5 <= pq <= 3000 and (not sq or abs(pq - sq) > 1):
            portions.append([f"cả gói / hộp ({round(pq)} g)", round(pq, 1)])
        portions.append(["100 g", 100])
        out.append({"id": "o" + p["code"], "vn": name + (f" ({brand})" if brand and brand.lower() not in name.lower() else ""),
                    "cat": name_group(name) or group(p.get("categories_tags")), "kcal": round(kcal, 1), "p": round(pr, 1), "f": round(fa, 1), "c": round(ca, 1),
                    "portions": portions, "src": "off", "off": p["code"]})
    meta = {"source": "Open Food Facts (sản phẩm bán tại Việt Nam)", "url": "https://world.openfoodfacts.org/",
            "license": "Open Database License (ODbL) 1.0",
            "attribution": "Contains data from Open Food Facts, available under the Open Database License."}
    path = ROOT / "data" / "off-vn.json"
    path.write_text(json.dumps({"meta": meta, "foods": out}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Đã ghi {len(out)} sản phẩm (loại {drop}) -> {path}")


if __name__ == "__main__":
    main()
