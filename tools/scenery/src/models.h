#pragma once
#include <string>
#include "scene.h"

// Everything points north (+y) with its middle at the origin and its tyres on z = 0. Metres.
MeshPtr makeCar();
MeshPtr makeBike();
/** Someone out walking with a pack on their back. */
MeshPtr makeWalker();
MeshPtr makeLoco();
/** A scanned plant from assets/, standing up, scaled so its crown is `spread` metres across. */
MeshPtr loadPlant(const std::string& name, float spread, Vec leafTone = 1, bool wood = true);
MeshPtr makePalm(int seed);
/** A clump of grass or stubble. */
MeshPtr makeTuft(int seed, float height, Vec albedo);
/** A wild shrub: several uneven crowns of small leaves. */
MeshPtr makeScrub(int seed, float radius, float height, Vec albedo);
/** A low dome of broad leaves: a crop plant, or a piece of a vine row. */
MeshPtr makeBush(int seed, int leaves, float radius, float height, float leafSize, Vec albedo);

namespace paint {
inline Material plain(Vec albedo, float roughness = 0.6f) {
  Material m;
  m.base.albedo = albedo;
  m.base.roughness = roughness;
  return m;
}
inline Material lacquer(Vec albedo) {
  Material m = plain(albedo, 0.5f);
  m.base.coat = 1;
  return m;
}
inline Material metal(Vec albedo, float roughness) {
  Material m = plain(albedo, roughness);
  m.base.metal = true;
  return m;
}
inline Material glass(Vec tint) {
  Material m = plain(0.f, 0.05f);
  m.base.glass = true;
  m.base.tint = tint;
  return m;
}
}  // namespace paint
