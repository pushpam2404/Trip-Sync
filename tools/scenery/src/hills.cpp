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
  // Seen from above: a basalt crest with spurs running down both flanks, scree in the gullies and forest climbing the foot.
  constexpr float kFoot = 11.0f, kDeep = 17;
  const int turns = int(std::lround(length / 17.3f));  // whole waves along the strip, so its ends meet
  auto fold = [](float n) { return 1 - std::abs(2 * n - 1); };
  ImagePtr boulders = loadImage("assets/aerial_rocks_02/disp.jpg", false), rubble = loadImage("assets/rocky_terrain_02/disp.jpg", false);
  auto crest = [=](float u) { return 6.0f * (fbm(u * turns, 1.3f, 3, seed, turns) - 0.5f); };
  auto height = [=](float x, float y) {
    float u = x / length, off = y - crest(u), down = std::abs(off) / kFoot;
    float lean = 1.4f * (fbm(u * turns * 3, y * 0.17f, 3, seed + 3, turns * 3) - 0.5f);
    // Spurs start narrow at the crest and spread as they fall, each side with its own.
    float side = off > 0 ? 0.f : 40.f;
    float spur = fold(fbm(u * turns * 4 + lean, side + y * 0.05f, 3, seed + 1, turns * 4)), rill = fold(fbm(u * turns * 11 + lean * 2, side + y * 0.11f, 3, seed + 2, turns * 11));
    float z = 9.5f * (1 - std::pow(std::min(down, 1.6f), 1.25f)) + smoothstep(0.02f, 0.45f, down) * (5.0f * (spur - 0.62f) + 1.5f * (rill - 0.6f));
    z += 1.3f * (fbm(u * turns * 6, y * 0.35f, 4, seed + 5, turns * 6) - 0.5f);
    // Old lava flows stand out as low cliffs.
    float step = z / 2.3f + 0.5f * fbm(u * turns * 5, y * 0.3f, 2, seed + 6, turns * 5), f = step - std::floor(step);
    z += 0.75f * (smoothstep(0.40f, 0.60f, f) - f);
    float scan = 0.90f * boulders->sample(u * turns, y / 17.3f).x + 0.35f * rubble->sample(u * turns * 3, y / 5.77f).x;
    return z + scan - 1.4f * smoothstep(0.85f, 1.25f, down);
  };
  auto mesh = std::make_shared<Mesh>();
  float margin = 8;
  addSheet(*mesh, int((length + 2 * margin) / 0.05f), int(2 * kDeep / 0.05f), 0, [&](float u, float v) {
    float x = mix(-margin, length + margin, u), y = mix(-kDeep, kDeep, v);
    return Vec{x, y, height(x, y)};
  });
  ImagePtr rock = loadImage("assets/aerial_rocks_02/diff.jpg"), rough = loadImage("assets/rocky_terrain_02/diff.jpg"), grass = loadImage("assets/aerial_grass_rock/diff.jpg");
  float rockMean = luminance(rock->mean()), roughMean = luminance(rough->mean()), grassMean = luminance(grass->mean());
  mesh->materials.push_back(paint::plain(0.2f, 0.95f));
  mesh->materials[0].shade = [=](const Vertex& at, Surface& s) {
    float u = at.p.x / length, y = at.p.y;
    // The same scan that shaped the stone colours it.
    Vec stone = mix(rock->sample(u * turns, y / 17.3f) / rockMean, rough->sample(u * turns * 3, y / 5.77f) / roughMean, 0.4f);
    stone = mix(Vec(luminance(stone)), stone, 0.35f) * Vec{0.112f, 0.098f, 0.084f} * (0.75f + 0.5f * fbm(u * turns * 8, y * 0.46f, 3, 77, turns * 8));
    float damp = fbm(u * turns * 7, y * 0.4f, 4, 74, turns * 7);
    Vec turf = grass->sample(u * turns * 2, y / 8.65f) / grassMean * mix(Vec{0.112f, 0.108f, 0.056f}, Vec{0.060f, 0.086f, 0.034f}, smoothstep(0.30f, 0.60f, damp));
    float level = at.n.z + 0.45f * (fbm(u * turns * 30, y * 1.73f, 5, 75, turns * 30) - 0.5f) + 0.55f * (damp - 0.55f);
    s.albedo = mix(stone, turf, 0.85f * smoothstep(0.72f, 0.88f, level));
  };
  mesh->smoothNormals();
  mesh->build();
  Scene scene;
  scene.add(place(mesh, {}));
  std::vector<MeshPtr> scrub, trees = forestTrees();
  for (int i = 0; i < 6; i++) { scrub.push_back(makeScrub(i + 80, 0.75f, 0.8f, {0.085f, 0.110f, 0.032f})); }
  Rng rng{uint32_t(seed) + 9};
  for (int i = 0; i < int(length * 90); i++) {
    float x = rng() * length, y = (rng() * 2 - 1) * kDeep, u = x / length, z = height(x, y), down = std::abs(y - crest(u)) / kFoot;
    float thick = fbm(u * turns * 4, y * 0.23f, 3, 76, turns * 4);
    if (z < -1.0f || down > 1.2f) { continue; }
    // Trees hold on in the hollows, and close up into forest at the foot.
    bool tree = rng() < 0.40f;
    float chance = tree ? 0.55f * smoothstep(0.55f, 1.0f, down + 0.7f * (thick - 0.5f)) + 0.04f * smoothstep(0.5f, 0.6f, thick) : 0.55f * smoothstep(0.40f, 0.62f, thick);
    if (rng() > chance) { continue; }
    Instance one = tree ? place(trees[size_t(rng() * 4) % 4], {x, y, z - 1.2f}, rng() * 6.28f, 0.24f + 0.40f * rng() * std::min(down, 1.f), 0.15f * rng(), rng() * 6.28f)
                        : place(scrub[size_t(rng() * 6) % 6], {x, y, z - 0.2f}, rng() * 6.28f, 0.35f + 0.9f * rng() * rng(), 0.3f * rng(), rng() * 6.28f);
    one.tone = foliage(rng(), rng);
    addWrapped(scene, one, length, 0, 6);
  }
  scene.build();
  return scene;
}
