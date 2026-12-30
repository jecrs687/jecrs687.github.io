#!/bin/zsh
# Keeps the files the game loads: pack-game.sh <baked folder>
set -e
out=${0:A:h}/../../public/world/malta/stjohns; mkdir -p $out
cp $1/square.bin.gz $out/church.bin.gz
for f in light light-s sun sun-s dirt-s leaf; do cp $1/$f.webp $out/; done
for f in sandstone_blocks_08 beige_wall_002; do for k in c n r; do cp $1/$f-$k.webp $1/$f-$k-s.webp $out/; done; done
for f in $1/{dark_paneled_wood,green_metal_rust,metal_trash_can*,outdoor_table*,standing_chalk*}-[cnr]-s.webp; do cp $f $out/; done
du -sh $out
