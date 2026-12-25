#!/bin/sh
# Renders every picture at final quality, one after another. About 50 minutes on six cores.
draw() { q=$1; shift; for name; do start=$(date +%s); nice ./build/scenery $name $q; echo "$name $(($(date +%s) - start))s"; done; }
draw 1 road
draw 0.6 car bike walk train railway forest
draw 0.7 shore ridge treeline lawn trees
draw 0.8 sea green dry vines
