import json, os, sys
from PIL import Image

region = sys.argv[1]  # e.g. cairo
src_dir = sys.argv[2] if len(sys.argv) > 2 else "/downloads"
repo = "/tmp/g"

manifest_path = f"{repo}/src/game/place-images.{region}.json"
man = json.load(open(manifest_path))
os.makedirs(f"{repo}/public/images/{region}/thumbs", exist_ok=True)
os.makedirs(f"{repo}/public/images/{region}/mids", exist_ok=True)
os.makedirs(f"{repo}/attic/place-png-masters/{region}", exist_ok=True)

for entry in man["images"]:
    fn = entry["file"]
    src = os.path.join(src_dir, fn)
    if not os.path.exists(src):
        print("MISSING", fn); continue
    im = Image.open(src).convert("RGBA")
    im = im.resize((1147, 1147), Image.LANCZOS)
    # content rect from alpha > 16
    alpha = im.split()[3]
    mask = alpha.point(lambda a: 255 if a > 16 else 0)
    bbox = mask.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        entry["content"] = {
            "x": round(x0 / 1147, 4),
            "y": round(y0 / 1147, 4),
            "w": round((x1 - x0) / 1147, 4),
            "h": round((y1 - y0) / 1147, 4),
        }
    base = fn.rsplit(".", 1)[0]
    im.save(f"{repo}/attic/place-png-masters/{region}/{fn}")
    im.resize((256, 256), Image.LANCZOS).save(f"{repo}/public/images/{region}/thumbs/{base}.webp", quality=82)
    im.resize((512, 512), Image.LANCZOS).save(f"{repo}/public/images/{region}/mids/{base}.webp", quality=85)
    print("ok", fn, entry.get("content"))

man["generatedAt"] = "2026-12-02T03:00:00Z"
json.dump(man, open(manifest_path, "w"), ensure_ascii=False, indent=1)
print("DONE", region, len(man["images"]))
