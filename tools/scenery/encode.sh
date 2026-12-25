#!/bin/sh
# encode.sh [from] : turns the renders into the WebP files the site ships. `-2x` files are for dense screens, `-sm` for phones.
cd "$(dirname "$0")"
from=${1:-out}; to=../../client/src/assets/scenery; mkdir -p $to
webp() { # name quality [width] [suffix]
  [ -f "$from/$1.png" ] || { echo "missing $1"; return; }
  if [ -n "$3" ]; then set -- "$1" "$2" "$4" -resize "$3" 0; else set -- "$1" "$2" ""; fi
  name=$1; quality=$2; suffix=$3; shift 3
  cwebp -quiet -m 6 -sharp_yuv -q "$quality" -alpha_q ${soft:-80} "$@" "$from/$name.png" -o "$to/$name$suffix.webp"
}
for v in car bike; do
  for way in up down; do
    for time in day night; do webp $v-$way-$time 84 192; webp $v-$way-$time 82 384 -2x; done
    webp $v-$way-shadow 50 192
  done
  webp beam-$v 60 210
done
soft=65
for t in round-1 round-2 wide-1 wide-2 palm-1 palm-2; do
  for time in day dusk night; do
    case $t-$time in palm*dusk|palm*night) continue;; esac
    webp $t-$time 62 320; webp $t-$time 58 480 -2x
  done
done
for g in sea-day green-day dry-day dry-dusk forest-day vines-night; do webp $g 36; webp $g 38 800 -sm; done
webp green-night 38 800 -sm
for g in green-day green-night; do webp $g 32 1200 -2x; done
soft=60
for s in shore-left-day shore-right-day shore-up-day treeline-day treeline-dusk treeline-night ridge-dusk; do
  webp $s 46; case $s in shore-left*|shore-right*) ;; *) webp $s 38 700 -sm;; esac
done
for r in rail-bed-day coach-day engine-day; do webp $r 60 $([ $r = rail-bed-day ] && echo 420 || echo 800); done
for q in lawn-day lawn-night plot-noon plot-ghat plot-dusk; do webp $q 66; done
for r in tar-day tar-night; do webp $r 72; done
for r in shoulder-day shoulder-night shoulder-right-day shoulder-right-night gravel-thin gravel-thick worn-white worn-yellow; do webp $r 45; done
ls -l $to | awk 'NR>1 {print int($5/1024)"K", $NF}'
