#!/usr/bin/env bash
# يتأكد إن الـ170 ملف صوت للكروت موجودين وسليمين في public/audio/cards/
set -u
cd "$(dirname "$0")/.."
ids=$(node -e "
const fs=require('fs');
const src=fs.readFileSync('src/game/data.ts','utf8');
const re=/\{ id: '([^']+)', deck: '(chance|stamp|legend)'/g;
let m; const ids=[];
while((m=re.exec(src))) ids.push(m[1]);
console.log(ids.join(' '));
")
missing=0; bad=0; total=0; n=0
for id in $ids; do
  f="public/audio/cards/$id.mp3"
  if [ ! -s "$f" ]; then echo "MISSING: $f"; missing=$((missing+1)); continue; fi
  sz=$(stat -c%s "$f"); total=$((total+sz)); n=$((n+1))
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" 2>/dev/null)
  if [ -z "$dur" ]; then echo "CORRUPT: $f"; bad=$((bad+1)); continue; fi
  printf '%s\t%s KB\t%.1fs\n' "$id" $((sz/1024)) "$dur"
done
echo "----"
echo "found: $n/170  missing: $missing  corrupt: $bad  total: $((total/1024/1024)) MB ($((total/1024)) KB)"
