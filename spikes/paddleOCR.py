"""
Lokalni test PaddleOCR-a na računima. Slike ne napuštaju tvoj računar.

Instalacija:  pip install paddlepaddle paddleocr
Pokretanje:   python test_racuna.py racun.jpg [racun2.jpg ...]

Za svaku sliku ispisuje pročitane redove, procjenu ukupnog iznosa i datuma,
a sliku s označenim tekstom sprema u folder "out".
"""
import os
import re
import sys
import time
import glob

import numpy as np
from PIL import Image, ImageOps

MAX_SIDE = 2000  # smanji velike fotke s telefona radi brzine
OUT_DIR = "out"

AMOUNT = re.compile(r"\d{1,3}(?:[.\s]\d{3})*[.,]\d{2}(?!\d)")
DATE = re.compile(r"\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b")
TOTAL_KW = re.compile(r"UKUPNO|TOTAL|ZA\s*(UPLATU|PLATITI|NAPLATU)|IZNOS|SUMA", re.I)


def prepare(path):
    """Ispravi rotaciju iz EXIF-a i smanji sliku. Vraća putanju do pripremljene kopije."""
    img = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
    img.thumbnail((MAX_SIDE, MAX_SIDE))
    os.makedirs(OUT_DIR, exist_ok=True)
    out = os.path.join(OUT_DIR, "prep_" + os.path.splitext(os.path.basename(path))[0] + ".jpg")
    img.save(out, quality=95)
    return out


def group_rows(texts, scores, boxes):
    """Spaja dijelove teksta u redove po y-koordinati (naziv + cijena u istom redu)."""
    items = []
    for t, s, b in zip(texts, scores, boxes):
        x1, y1, x2, y2 = [float(v) for v in b]
        items.append({"t": t, "s": float(s), "x": x1, "yc": (y1 + y2) / 2, "h": y2 - y1})
    if not items:
        return []
    tol = 0.6 * float(np.median([i["h"] for i in items]))
    items.sort(key=lambda i: i["yc"])
    rows, cur = [], [items[0]]
    for it in items[1:]:
        if abs(it["yc"] - np.mean([c["yc"] for c in cur])) <= tol:
            cur.append(it)
        else:
            rows.append(cur)
            cur = [it]
    rows.append(cur)
    return [sorted(r, key=lambda i: i["x"]) for r in rows]


def to_float(s):
    s = s.replace(" ", "")
    if "," in s and "." in s:
        s = s.replace(".", "").replace(",", ".")
    else:
        s = s.replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def analyze(lines):
    full = "\n".join(lines)
    date = DATE.search(full)
    total = None
    for ln in lines:
        if TOTAL_KW.search(ln):
            amts = [a for a in (to_float(x) for x in AMOUNT.findall(ln)) if a is not None]
            if amts:
                total = amts[-1]
                break
    if total is None:
        amts = [a for a in (to_float(x) for x in AMOUNT.findall(full)) if a is not None]
        total = max(amts) if amts else None
    return total, (date.group(0) if date else None)


def run(ocr, path):
    img_path = prepare(path)
    t0 = time.time()
    res = ocr.predict(img_path)[0]
    dt = time.time() - t0

    texts, scores, boxes = res["rec_texts"], res["rec_scores"], res["rec_boxes"]
    res.save_to_img(OUT_DIR)
    base = os.path.splitext(os.path.basename(img_path))[0]
    vis = sorted(glob.glob(os.path.join(OUT_DIR, f"{base}*ocr_res*")))

    rows = group_rows(texts, scores, boxes)
    lines = ["   ".join(i["t"] for i in r) for r in rows]

    print(f"\n=== {os.path.basename(path)} ===")
    print(f"Vrijeme OCR-a: {dt:.1f}s | dijelova teksta: {len(texts)} | "
          f"prosj. pouzdanost: {np.mean(scores) if len(scores) else 0:.2f}\n")
    for r, ln in zip(rows, lines):
        flag = "   <-- nesigurno" if min(i["s"] for i in r) < 0.8 else ""
        print(ln + flag)

    total, date = analyze(lines)
    print("\n--- Procjena (regex) ---")
    print("Ukupno:", f"{total:.2f}" if total is not None else "-")
    print("Datum: ", date or "-")
    if vis:
        print("Slika s označenim tekstom:", vis[-1])


def main():
    paths = sys.argv[1:]
    if not paths:
        print("Upotreba: python test_racuna.py racun.jpg [racun2.jpg ...]")
        sys.exit(1)
    missing = [p for p in paths if not os.path.isfile(p)]
    if missing:
        print("Ne postoji:", ", ".join(missing))
        sys.exit(1)

    print("Učitavam PaddleOCR model (prvi put skida modele)...")
    # Zaobilazi poznati bug na Windowsu (oneDNN: ConvertPirAttribute2RuntimeAttribute)
    os.environ.setdefault("FLAGS_use_mkldnn", "0")
    os.environ.setdefault("FLAGS_enable_pir_api", "0")
    from paddleocr import PaddleOCR

    # Različite verzije PaddleOCR-a podržavaju različite kodove jezika.
    # Probaj redom dok jedan ne prođe (č, ć, š, ž, đ rade u svim osim "en").
    options = [
        {"lang": "bs"},
        {"lang": "hr"},
        {"lang": "latin", "ocr_version": "PP-OCRv5"},
        {"lang": "latin", "ocr_version": "PP-OCRv3"},
        {"lang": "en"},
    ]
    ocr, last_err = None, None
    for opt in options:
        try:
            kw = dict(
                use_doc_orientation_classify=False,
                use_doc_unwarping=False,
                use_textline_orientation=True,
                **opt,
            )
            try:
                ocr = PaddleOCR(enable_mkldnn=False, **kw)
            except TypeError:  # starije verzije nemaju enable_mkldnn
                ocr = PaddleOCR(**kw)
            print("Koristim model:", opt)
            break
        except ValueError as e:
            last_err = e
            print("Nije dostupno:", opt)
    if ocr is None:
        print("Nijedan model nije dostupan:", last_err)
        sys.exit(1)

    for p in paths:
        run(ocr, p)


if __name__ == "__main__":
    main()