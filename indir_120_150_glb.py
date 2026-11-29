#!/usr/bin/env python3
# TİM-BÖRÜ için 120-150 adet CC0, gerçekçi görünümlü GLB varlık indirici.
# Kaynak: https://3dassets.dev — API ve lisans bilgisi README'de.
# Gereksinim: Python 3.10+ ve requests (pip install requests)

from __future__ import annotations
import json, re, sys, time
from pathlib import Path
from urllib.parse import urlparse
import requests

API = "https://3dassets.dev/api/v1"
OUT = Path(__file__).resolve().parent.parent / "TİM_BORU_GLB_ASSETS"
TARGET_MIN, TARGET_MAX = 120, 150
TIMEOUT = 45
S = requests.Session()
S.headers.update({"User-Agent": "TIM-BORU-Asset-Collector/1.0 (CC0 game asset selection)"})

# Sadece TİM-BÖRÜ dünyasına yarayan arama kavramları. Sonuçlar katalogda yoksa uydurulmaz.
SEARCHES = [
    ("characters", "realistic soldier tactical character human"),
    ("characters", "realistic civilian human character"),
    ("characters", "realistic worker police security character"),
    ("weapons", "realistic rifle firearm weapon prop"),
    ("props", "tactical helmet body armor vest backpack"),
    ("props", "military radio binoculars compass survival gear"),
    ("props", "ammunition crate supply box medical kit"),
    ("vehicles", "realistic military vehicle armored truck"),
    ("vehicles", "realistic car sedan pickup van bus truck"),
    ("vehicles", "helicopter aircraft boat"),
    ("buildings", "realistic modern apartment building"),
    ("buildings", "realistic modern house warehouse factory"),
    ("buildings", "realistic urban shop office industrial building"),
    ("roads", "realistic road street asphalt sidewalk"),
    ("nature", "realistic tree forest pine oak"),
    ("nature", "realistic grass bush rock cliff terrain"),
    ("props", "realistic street lamp traffic sign barrier fence"),
    ("props", "realistic barrel container pallet crate"),
    ("props", "realistic urban street furniture"),
    ("props", "realistic interior furniture door window"),
]

BAD = re.compile(r"\b(voxel|minecraft|blocky|low.?poly|pixel|cartoon|anime|toon|stylized|chibi|toy|fantasy|medieval)\b", re.I)
GOOD = re.compile(r"\b(realistic|pbr|photogrammetry|modern|urban|military|tactical|industrial|vehicle|building|tree|road|weapon|soldier|human)\b", re.I)

def get_json(url, params=None):
    r = S.get(url, params=params, timeout=TIMEOUT)
    r.raise_for_status()
    return r.json()

def unwrap_list(obj):
    if isinstance(obj, list):
        return obj
    if isinstance(obj, dict):
        for k in ("data", "results", "assets", "items"):
            v = obj.get(k)
            if isinstance(v, list):
                return v
        # Some APIs nest data one level deeper.
        for v in obj.values():
            if isinstance(v, dict):
                got = unwrap_list(v)
                if got:
                    return got
    return []

def text_of(item):
    fields = []
    for k in ("name", "title", "slug", "description", "category", "style", "theme"):
        v = item.get(k)
        if isinstance(v, str):
            fields.append(v)
    for k in ("tags", "categories"):
        v = item.get(k)
        if isinstance(v, list):
            fields.extend(str(x.get("name", x) if isinstance(x, dict) else x) for x in v)
    return " ".join(fields)

def license_is_cc0(item):
    lic = item.get("license") or item.get("licence") or {}
    if isinstance(lic, dict):
        val = " ".join(str(x) for x in lic.values())
    else:
        val = str(lic)
    # Catalog's published policy says all assets are CC0; still require item metadata not to contradict it.
    return not re.search(r"CC.?BY|NC|ND|non.?commercial|restricted|unknown", val, re.I)

def asset_url(item):
    for k in ("cdnUrl", "cdn_url", "downloadUrl", "download_url", "glbUrl", "url"):
        v = item.get(k)
        if isinstance(v, str) and v.startswith("https://"):
            if ".glb" in v.lower() or "cdn.3dassets.dev" in v:
                return v
    return None

def slug_of(item):
    return str(item.get("slug") or item.get("id") or item.get("assetId") or "")

def score(item, wanted_category):
    t = text_of(item)
    if BAD.search(t):
        return -100
    s = 0
    if GOOD.search(t): s += 5
    if re.search(r"\b(realistic|photogrammetry|pbr)\b", t, re.I): s += 8
    if re.search(r"\b(voxel|low.?poly|stylized|toon)\b", t, re.I): s -= 25
    cat = str(item.get("category", "")).lower()
    if wanted_category in cat: s += 4
    # Prefer assets with actual geometry/texture metadata when supplied.
    if item.get("triangleCount") or item.get("triangles"): s += 1
    if item.get("cdnUrl"): s += 2
    return s

def safe_name(value):
    value = re.sub(r"[^A-Za-z0-9._-]+", "_", value).strip("._")
    return (value[:90] or "asset")

def main():
    out = Path(__file__).resolve().parent.parent / "TİM_BORU_GLB_ASSETS"
    out.mkdir(parents=True, exist_ok=True)
    selected = {}
    errors = []

    print("TİM-BÖRÜ için CC0 GLB katalog taraması başlıyor...")
    print("Hedef: 120-150 uygun model. Voxel/low-poly/Minecraft tarzı sonuçlar elenecek.")
    for category, query in SEARCHES:
        try:
            # The documented API supports q, category, style, theme, page and limit.
            params = {"q": query, "style": "realistic", "theme": "modern", "limit": 50, "page": 1}
            try:
                payload = get_json(API + "/assets", params)
            except requests.HTTPError:
                params.pop("theme", None)
                payload = get_json(API + "/assets", params)
            items = unwrap_list(payload)
            # Search fallback: if filters are too restrictive, retry the query without style/theme,
            # then retain only entries with a direct GLB URL and a non-stylized title/description.
            if not items:
                payload = get_json(API + "/assets", {"q": query, "limit": 50, "page": 1})
                items = unwrap_list(payload)
            for item in items:
                if not isinstance(item, dict):
                    continue
                slug = slug_of(item)
                url = asset_url(item)
                if not slug or not url or not license_is_cc0(item):
                    continue
                sc = score(item, category)
                if sc < 4:
                    continue
                item["_score"] = sc
                item["_category_hint"] = category
                if slug not in selected or sc > selected[slug]["_score"]:
                    selected[slug] = item
            print(f"  + {category}: {len(items)} katalog sonucu, {len(selected)} benzersiz aday")
            time.sleep(0.15)
        except Exception as e:
            errors.append(f"{category} / {query}: {e}")
            print(f"  ! Arama atlandı: {e}")

    ranked = sorted(selected.values(), key=lambda x: x.get("_score", 0), reverse=True)
    ranked = ranked[:TARGET_MAX]
    if len(ranked) < TARGET_MIN:
        print(f"\nUYARI: Filtrelerden yalnızca {len(ranked)} aday çıktı. Kalite/lisans filtresini gevşetip rastgele model indirmiyorum.")
        print("Daha fazla sonuç için SEARCHES listesine arama terimi ekleyip tekrar çalıştır.")
    manifest = []
    for i, item in enumerate(ranked, 1):
        slug = slug_of(item)
        title = str(item.get("name") or item.get("title") or slug)
        url = asset_url(item)
        folder = out / str(item.get("_category_hint", "other"))
        folder.mkdir(parents=True, exist_ok=True)
        filename = f"{i:03d}_{safe_name(title)}.glb"
        dest = folder / filename
        try:
            if not dest.exists():
                with S.get(url, stream=True, timeout=TIMEOUT) as r:
                    r.raise_for_status()
                    ctype = r.headers.get("content-type", "")
                    if "text/html" in ctype.lower():
                        raise ValueError("GLB yerine HTML döndü")
                    with dest.open("wb") as f:
                        for chunk in r.iter_content(1024 * 256):
                            if chunk:
                                f.write(chunk)
            # GLB magic header = glTF
            with dest.open("rb") as f:
                if f.read(4) != b"glTF":
                    dest.unlink(missing_ok=True)
                    raise ValueError("Dosya GLB magic header doğrulamasından geçmedi")
            lic = item.get("license") or item.get("licence") or "3DAssets.dev katalog CC0 1.0"
            manifest.append({
                "index": i, "name": title, "slug": slug,
                "category": item.get("_category_hint"),
                "local_file": str(dest.relative_to(out)),
                "source_url": f"https://3dassets.dev/assets/{slug}",
                "cdn_url": url, "license_metadata": lic,
                "triangles": item.get("triangleCount") or item.get("triangles"),
                "bytes": dest.stat().st_size
            })
            print(f"[{i:03d}/{len(ranked):03d}] OK {title}")
        except Exception as e:
            errors.append(f"{slug}: {e}")
            print(f"[{i:03d}/{len(ranked):03d}] HATA {title}: {e}")

    (out / "ASSET_MANIFEST.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    with (out / "ASSET_MANIFEST.csv").open("w", encoding="utf-8-sig") as f:
        import csv
        cols = ["index","name","slug","category","local_file","source_url","cdn_url","license_metadata","triangles","bytes"]
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for row in manifest: w.writerow(row)
    (out / "INDIRME_HATALARI.txt").write_text("\n".join(errors) if errors else "Hata yok.", encoding="utf-8")
    print("\nBitti.")
    print(f"Başarıyla indirilen ve GLB başlığı doğrulanan dosya: {len(manifest)}")
    print(f"Klasör: {out}")
    print("Not: İndirme sonrası modelleri sahneye koymadan önce görsel kalite, ölçek, pivot, PBR, lisans ve performans kontrolü yap.")
    if len(manifest) < TARGET_MIN:
        sys.exit(2)

if __name__ == "__main__":
    main()
