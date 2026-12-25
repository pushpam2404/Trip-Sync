#!/bin/sh
# Renders every picture at final quality, one after another. About 40 minutes on six cores.
for name in road lawn car bike walk train shore railway sea green dry vines trees treeline ridge; do
  start=$(date +%s); nice ./build/scenery $name 1; echo "$name $(($(date +%s) - start))s"
done
nice ./build/scenery forest 0.6; echo forest
