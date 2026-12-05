# Alex + Saeed diorama generation (handoff, 2026-12-02)

State: the image tool hit its daily cap (210/day, resets at user's local midnight, Cairo). 31 tiles still to generate.
Missing files (all go to /downloads/ with these exact names):
- alex (8): alex_02, 25, 26, 28, 29, 31, 32, 33  (_island.png)
- saeed (23): saeed_01, 02, 04, 06, 07, 08, 09, 11, 12, 14, 15, 16, 18, 19, 21, 23, 25, 26, 28, 29, 31, 32, 33  (_island.png)
(alex_01 and the other 14 alex tiles already exist in /downloads and are installed.)

Do NOT use the Gemini browser for these. Style must match Cairo/Giza.

## Run (after the cap resets)
Prompts: lab/region-gen/prompts/{region}_{tile}.txt (workspace box; `--prompt-file` reads workspace files).
Style reference: docs/images/egypt/gov_cairo_island.png
In the tools box, per tile (fast mode is what the other regions used; run async, ~8 at a time):

    ref='[{"file_path":"/tmp/g/docs/images/egypt/gov_cairo_island.png","filename":"style-ref.png","mime_type":"image/png"}]'
    tools image edit --model-mode fast --image-size 1K --aspect-ratio 1:1 --reference-images "$ref" \
      --output-filename alex_02_island.png --prompt-file /tmp/g/lab/region-gen/prompts/alex_02.txt --json --async al-02

Then `tools async wait ...`. Outputs land in /downloads/. Key/alpha check: the old tiles are RGBA with ~42% transparent border;
check each new PNG has alpha (python PIL) and run the same keying used for earlier regions if the background is opaque.
Visual QA: montage vs gov_cairo_island.png and a couple of existing alex tiles before installing.

## Install (from /tmp/g)
    python3 lab/region-gen/install_region.py alex
    python3 lab/region-gen/install_region.py saeed
(it reads /downloads, writes public/images/{region}/thumbs+mids, attic masters, and updates src/game/place-images.{region}.json content rects.)
Then vite build, e2e (match renders at 390x844, scripts/_e2e-scroll6.mjs), `bash /tmp/publish.sh "<msg>"` (branch arena/30e73a27-repo, never main, never delete), report commit hash + 1-2 screenshots to main.
The user approved no change to the reel; do not touch it.
