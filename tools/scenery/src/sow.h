#pragma once
#include "land.h"

/** Adds a copy, and again past each border it comes near, so shadows and leaves carry on across the seam. A size of 0 does not wrap. */
inline void addWrapped(Scene& scene, const Instance& one, float sizeX, float sizeY, float margin) {
  for (int dx = sizeX > 0 ? -1 : 0; dx <= (sizeX > 0 ? 1 : 0); dx++) {
    for (int dy = sizeY > 0 ? -1 : 0; dy <= (sizeY > 0 ? 1 : 0); dy++) {
      Vec by{dx * sizeX, dy * sizeY, 0}, at = one.origin + by;
      if (sizeX > 0 && (at.x < -margin || at.x > sizeX + margin)) { continue; }
      if (sizeY > 0 && (at.y < -margin || at.y > sizeY + margin)) { continue; }
      Instance copy = one;
      copy.origin = at; copy.lo += by; copy.hi += by;
      scene.add(copy);
    }
  }
}

/** Drops copies on a jittered grid, and again past each border so shadows and leaves wrap. */
template <class Choose>
void sow(Land& land, float step, int seed, float margin, Choose choose) {
  int n = int(std::lround(land.size / step));
  step = land.size / n;
  for (int j = 0; j < n; j++) {
    for (int i = 0; i < n; i++) {
      Rng rng(uint32_t(i + j * n) * 7919u + uint32_t(seed));
      float x = (i + rng()) * step, y = (j + rng()) * step;
      Instance one;
      if (!choose(x, y, rng, one)) { continue; }
      addWrapped(land.scene, one, land.size, land.size, margin);
    }
  }
}
