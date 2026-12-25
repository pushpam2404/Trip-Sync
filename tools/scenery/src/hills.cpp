#include "models.h"
#include "shapes.h"
#include "sow.h"

namespace {
std::vector<MeshPtr> forestTrees() {
  return {loadPlant("island_tree_01", 8, {1.5f, 1.75f, 1.2f}), loadPlant("island_tree_02", 8, {1.5f, 1.75f, 1.2f}), loadPlant("jacaranda_tree", 8, {1.25f, 1.3f, 0.6f}), loadPlant("tree_small_02", 7, {2.0f, 1.7f, 0.9f})};
}
/** Teak, mahua and karanj turn at different times; `turn` keeps whole patches alike. */
Vec foliage(float turn, Rng& rng) {
  return mix(Vec{0.80f, 1.0f, 0.85f}, Vec{1.45f, 1.2f, 0.85f}, smoothstep(0.35f, 0.75f, 0.6f * turn + 0.4f * rng())) * (0.85f + 0.35f * rng());
}
}  // namespace

Land makeForest(float size, int seed) {
  Land land{{}, size};
  std::vector<MeshPtr> trees = forestTrees();
  auto floor = std::make_shared<Mesh>();
  addSheet(*floor, 4, 4, 0, [&](float u, float v) { return Vec{(u * 1.4f - 0.2f) * size, (v * 1.4f - 0.2f) * size, 0}; });
  floor->materials.push_back(paint::plain({0.07f, 0.055f, 0.03f}, 0.95f));
  floor->smoothNormals();
  floor->build();
  land.scene.add(place(floor, {}));
  int whole = std::max(1, int(size / 5));
  sow(land, 3.1f, seed, 11, [&](float x, float y, Rng& rng, Instance& out) {
    if (rng() > 0.96f) { return false; }
    float slope = fbm(x / size * 3, y / size * 3, 2, 70, 3);
    out = place(trees[size_t(rng() * 4) % 4], {x, y, -1.5f + 7 * slope + 1.5f * rng()}, rng() * 6.28f, 0.55f + 0.75f * rng() * rng() + 0.15f * rng(), 0.12f * rng(), rng() * 6.28f);
    out.tone = foliage(fbm(x / size * whole, y / size * whole, 2, 71, whole), rng);
    return true;
  });
  land.scene.build();
  return land;
}

Scene makeTreeline(float length, int seed) {
  Scene scene;
  std::vector<MeshPtr> trees = forestTrees();
  Rng rng{uint32_t(seed)};
  int n = int(length / 1.5f);
  for (int i = 0; i < n; i++) {
    float x = (i + rng()) * length / n, wander = 5 * (fbm(x / length * 4, 0.5f, 2, 72, 4) - 0.5f);
    float size = 0.42f + 0.60f * rng() * rng() + 0.1f * rng();
    // Sunk trunks: the crowns sit low, so their shadows stay close.
    Instance one = place(trees[size_t(rng() * 4) % 4], {x, wander + (rng() - 0.5f) * 4.2f, -3.2f * size}, rng() * 6.28f, size, 0.1f * rng(), rng() * 6.28f);
    one.tone = foliage(fbm(x / length * 9, 3, 2, 73, 9), rng);
    addWrapped(scene, one, length, 0, 9);
  }
  scene.build();
  return scene;
}

Scene makeRidge(float length, int seed) {
  // A basalt spine: the crest wanders, gullies cut both flanks, and it dips under the ground where it ends.
  auto height = [=](float x, float y) {
    float k = 3 / length;
    float bend = 7 * (fbm(x * k, 1.3f, 2, seed, 3) - 0.5f), off = std::abs(y - bend);
    float gully = fbm(x * k * 4, y * k * 4, 5, seed + 1, 12), ridged = 1 - std::abs(2 * fbm(x * k * 3, y * k * 1.3f, 4, seed + 2, 9) - 1);
    float z = 8.5f - 0.78f * off + 5.0f * (ridged - 0.6f) + 5.5f * (gully - 0.5f);
    // Flat lava flows weathered into steps.
    float step = z / 1.7f, f = step - std::floor(step);
    return mix(z, (std::floor(step) + smoothstep(0.35f, 0.75f, f)) * 1.7f, 0.55f) + 0.25f * fbm(x * k * 40, y * k * 40, 3, seed + 4, 120);
  };
  auto mesh = std::make_shared<Mesh>();
  float margin = 8, deep = 17;
  addSheet(*mesh, int((length + 2 * margin) / 0.06f), int(2 * deep / 0.06f), 0, [&](float u, float v) {
    float x = mix(-margin, length + margin, u), y = mix(-deep, deep, v);
    return Vec{x, y, height(x, y)};
  });
  ImagePtr rock = loadImage("assets/aerial_rocks_02/diff.jpg"), rough = loadImage("assets/rocky_terrain_02/diff.jpg"), grass = loadImage("assets/aerial_grass_rock/diff.jpg");
  float rockMean = luminance(rock->mean()), roughMean = luminance(rough->mean()), grassMean = luminance(grass->mean());
  mesh->materials.push_back(paint::plain(0.2f, 0.95f));
  mesh->materials[0].shade = [=](const Vertex& at, Surface& s) {
    float x = at.p.x / length, y = at.p.y / length;
    Vec stone = mix(rock->sample(x * 3, y * 3) / rockMean, rough->sample(x * 7, y * 7) / roughMean, 0.5f) * Vec{0.098f, 0.088f, 0.079f};
    stone = mix(stone, Vec(luminance(stone)), 0.6f);
    Vec turf = grass->sample(x * 4, y * 4) / grassMean * mix(Vec{0.135f, 0.118f, 0.082f}, Vec{0.066f, 0.082f, 0.036f}, fbm(x * 12, y * 12, 3, 74, 12));
    s.albedo = mix(stone, turf, smoothstep(0.80f, 0.95f, at.n.z + 0.10f * (fbm(x * 60, y * 60, 3, 75, 60) - 0.5f)));
  };
  mesh->smoothNormals();
  mesh->build();
  Scene scene;
  scene.add(place(mesh, {}));
  std::vector<MeshPtr> scrub, trees = forestTrees();
  for (int i = 0; i < 4; i++) { scrub.push_back(makeBush(i + 80, 320, 0.55f, 0.65f, 0.09f, {0.085f, 0.105f, 0.030f})); }
  Rng rng{uint32_t(seed) + 9};
  for (int i = 0; i < int(length * 26); i++) {
    float x = rng() * length, y = (rng() * 2 - 1) * deep, z = height(x, y);
    float thick = fbm(x / length * 9, y / length * 9, 3, 76, 9);
    if (z < 0.2f || rng() > smoothstep(0.42f, 0.70f, thick)) { continue; }
    bool tree = rng() < 0.09f;
    Instance one = tree ? place(trees[size_t(rng() * 4) % 4], {x, y, z - 0.6f}, rng() * 6.28f, 0.22f + 0.28f * rng()) : place(scrub[size_t(rng() * 4) % 4], {x, y, z - 0.15f}, rng() * 6.28f, 0.5f + 1.1f * rng() * rng());
    one.tone = foliage(rng(), rng);
    addWrapped(scene, one, length, 0, 6);
  }
  scene.build();
  return scene;
}
