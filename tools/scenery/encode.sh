#!/bin/sh
# encode.sh [from] : turns the renders into the WebP files the site ships. `-2x` files are for dense screens, `-sm` for small screens, `-phone` for phones.
cd "$(dirname "$0")"
from=${1:-out}; to=../../client/src/assets/scenery; mkdir -p $to
webp() { # name quality [width] [suffix]
  [ -f "$from/$1.png" ] || { echo "missing $1"; return; }
  if [ -n "$3" ]; then set -- "$1" "$2" "$4" -resize "$3" 0; else set -- "$1" "$2" "$4"; fi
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
for v in walk train; do
  for time in day night; do webp $v-up-$time 84 192; webp $v-up-$time 82 384 -2x; done
  webp $v-up-shadow 50 192
done
soft=65
for t in round-1 round-2 wide-1 wide-2 palm-1 palm-2; do
  for time in day dusk night; do
    case $t-$time in palm*dusk|palm*night) continue;; esac
    webp $t-$time 62 320; webp $t-$time 58 480 -2x
  done
done
for g in sea-day green-day dry-day dry-dusk forest-day vines-night; do webp $g 36 1400; webp $g 38 800 -sm; [ $g = green-day ] || webp $g 28 "" -2x; done
webp green-night 38 800 -sm
for g in green-day green-night; do webp $g 32 1200 -2x; done
soft=60
for s in shore-up-day:1470 treeline-day:1344 treeline-dusk:1344 treeline-night:1344; do webp ${s%:*} 44 ${s#*:}; webp ${s%:*} 38 700 -sm; webp ${s%:*} 34 "" -2x; done
for s in shore-left-day shore-right-day; do webp $s 46 308; webp $s 36 "" -2x; done
webp ridge-dusk 42; webp ridge-dusk 30 1400 -sm
webp rail-bed-day 60 420; webp rail-bed-day 50 "" -2x
webp coach-day 60 800; webp coach-day 50 "" -2x
webp engine-day 60 902; webp engine-day 50 "" -2x
for q in lawn-day lawn-night plot-noon plot-ghat plot-dusk; do webp $q 66; done
for r in tar-day tar-night; do webp $r 80 640; webp $r 62 "" -2x; done
for r in shoulder-day shoulder-night shoulder-right-day shoulder-right-night gravel-thin gravel-thick worn-white worn-yellow; do webp $r 45; done
# Phones held upright show under 480 px of a picture 700 to 1650 px wide: these are the part they see, at full sharpness.
phone() { # name quality share height
  [ -f "$from/$1.png" ] || { echo "missing $1"; return; }
  set -- "$1" "$2" "$3" "$4" $(sips -g pixelWidth -g pixelHeight "$from/$1.png" | awk '/pixel/ {print $2}')
  wide=$(($5 * $3 / 100))
  cwebp -quiet -m 6 -sharp_yuv -q "$2" -alpha_q 60 -crop $((($5 - wide) / 2)) 0 $wide $6 -resize 0 "$4" "$from/$1.png" -o "$to/$1-phone.webp"
}
for g in sea-day green-day dry-day dry-dusk forest-day vines-night; do phone $g 36 48 1400; done
phone shore-up-day 44 69 319
for s in treeline-day treeline-dusk treeline-night; do phone $s 44 69 504; done
phone ridge-dusk 42 45 896
ls -l $to | awk 'NR>1 {print int($5/1024)"K", $NF}'
