"""
مفتاح الخلفية البيضا: صور جيميني 1024 (خلفية بيضا) -> PNG شفاف بنفس تسمية الملفات المتوقعة.
الاستخدام (من /tmp/g):
  python3 lab/region-gen/key_white.py alex  /downloads/gemini  /tmp/keyed/alex
  python3 lab/region-gen/install_region.py alex /tmp/keyed/alex
المدخلات: أي ملف png/jpg/webp اسمه فيه معرّف المربع (مثلا alex_02.png أو alex_02_island.png).
بيفضل 1024 → المُثبّت بيكبّرها 1147 ويطلّع thumbs/mids ويحسب content.
"""
import sys, os, re, json
import numpy as np
try:
    import cv2
except ImportError:
    os.system(f"{sys.executable} -m pip install -q opencv-python-headless"); import cv2
from PIL import Image

region, src, dst = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(dst, exist_ok=True)
man = json.load(open(f"/tmp/g/src/game/place-images.{region}.json"))
want = {e["file"] for e in man["images"]}
def key(im, tol=14):
    rgb = np.array(im.convert("RGB"))
    h, w = rgb.shape[:2]
    # أي بكسل قريب من الأبيض (كل القنوات >= 255-tol) ومتصل بالحواف = خلفية
    near = (rgb.min(axis=2) >= 255 - tol).astype(np.uint8)
    bg = np.zeros((h + 2, w + 2), np.uint8)
    flood = near.copy()
    n, lab = cv2.connectedComponents(near, connectivity=4)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    m = np.isin(lab, list(edge)).astype(np.uint8) * 255      # 255 = خلفية
    fg = cv2.erode(255 - m, np.ones((3, 3), np.uint8), iterations=1)   # نقلّص 1 بكسل لقطع هالة الأبيض
    a = cv2.GaussianBlur(fg, (0, 0), 0.9)
    # إزالة تلوّث الأبيض على الحافة
    af = a.astype(np.float32)[..., None] / 255.0
    f = rgb.astype(np.float32)
    out = np.where(af > 0.02, (f - 255.0 * (1 - af)) / np.maximum(af, 0.02), f)
    out = np.clip(out, 0, 255).astype(np.uint8)
    return Image.fromarray(np.dstack([out, a]), "RGBA")
done = set()
for fn in sorted(os.listdir(src)):
    m = re.search(rf"({region}_\d\d)", fn)
    if not m or not fn.lower().endswith((".png", ".jpg", ".jpeg", ".webp")): continue
    target = f"{m.group(1)}_island.png"
    if target not in want: print("SKIP (مش في المانيفست):", fn); continue
    im = Image.open(os.path.join(src, fn))
    if im.mode == "RGBA" and np.array(im)[..., 3].min() < 250:
        out = im            # شفافة أصلًا
    else:
        out = key(im)
    out.save(os.path.join(dst, target)); done.add(target)
    print("ok", fn, "->", target)
print("جاهز", len(done), "من", len(want), "| ناقص:", sorted(want - done))
