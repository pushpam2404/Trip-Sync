#include "models.h"
#include "shapes.h"
#include "sow.h"

namespace {
/** Swell as a sum of waves that fit the tile a whole number of times, with chop from noise: crossing short waves weave a plaid. */
float waves(float x, float y, float size, int seed) {
  Rng rng(uint32_t(seed) * 13 + 1);
  float z = 0, k = 2 * kPi / size;
  // Domain wobble keeps the crests from running dead straight.
  float bendX = 1.6f * fbm(x / size * 6, y / size * 6, 3, seed, 6), bendY = 1.6f * fbm(x / size * 6, y / size * 6, 3, seed + 7, 6);
  for (int i = 0; i < 18; i++) {
    float n = 4 * std::pow(1.095f, float(i)), towards = 0.55f + (rng() - 0.5f) * 1.1f;
    int kx = int(std::lround(n * std::cos(towards))), ky = int(std::lround(n * std::sin(towards)));
    float amplitude = 0.95f / std::pow(std::hypot(float(kx), float(ky)) + 1, 1.12f);
    float phase = k * (kx * (x + bendX) + ky * (y + bendY)) + rng() * 2 * kPi;
    z += amplitude * (1 - std::pow(std::abs(std::sin(phase * 0.5f)), 1.4f) * 1.6f);
  }
  float u = x / size + bendX * 0.012f, v = y / size + bendY * 0.012f;
  float chop = std::abs(2 * fbm(u * 44, v * 44, 3, seed + 11, 44) - 1), ripple = std::abs(2 * fbm(u * 130, v * 130, 2, seed + 12, 130) - 1);
  return z - 0.22f * chop - 0.07f * ripple;
}

/** Lacy sea foam: thin curls between bubbles of open water. */
float foam(float x, float y, int seed, int period) {
  float a = std::abs(2 * fbm(x, y, 4, seed, period) - 1), b = std::abs(2 * fbm(x * 2, y * 2, 4, seed + 9, period * 2) - 1);
  return 1 - std::min(a * 3.2f, 1.f) * std::min(b * 2.4f + 0.25f, 1.f);
}
/** The scans are rusty sandstone; Mumbai's shore is grey-brown. */
MeshPtr basalt(const std::string& name, float spread) {
  auto mesh = std::make_shared<Mesh>(*loadPlant(name, spread));
  for (Material& m : mesh->materials) { m.shade = [](const Vertex&, Surface& s) { s.albedo = mix(s.albedo, Vec{1.04f, 1.0f, 0.93f} * luminance(s.albedo), 0.72f); }; }
  return mesh;
}
}  // namespace

Land makeSea(float size, int seed) {
  Land land{{}, size};
  auto mesh = std::make_shared<Mesh>();
  float margin = 2;
  int n = int((size + 2 * margin) / 0.07f);
  addSheet(*mesh, n, n, 0, [&](float u, float v) { float x = u * (size + 2 * margin) - margin, y = v * (size + 2 * margin) - margin; return Vec{x, y, waves(x, y, size, seed)}; });
  Material water = paint::plain({0.030f, 0.062f, 0.058f}, 0.12f);
  water.base.specular = 0.022f;
  water.shade = [=](const Vertex& at, Surface& s) {
    float x = at.p.x / size, y = at.p.y / size;
    // Silt in slow clouds, then foam trailing off the steeper crests.
    s.albedo = mix(Vec{0.026f, 0.060f, 0.060f}, Vec{0.062f, 0.088f, 0.070f}, smoothstep(0.3f, 0.75f, fbm(x * 5, y * 5, 4, seed + 3, 5)));
    float crest = smoothstep(0.2f, 0.7f, at.p.z), patch = smoothstep(0.50f, 0.70f, fbm(x * 9, y * 9, 3, seed + 4, 9));
    // Foam is thickest along its curls and thins to bubbles beside them.
    float bubbles = fbm(x * 420, y * 420, 3, seed + 6, 420), lace = foam(x * 34, y * 34, seed + 5, 34) * saturate(patch + 0.20f * crest * patch);
    float white = smoothstep(0.42f, 1.0f, lace + 0.55f * (bubbles - 0.55f));
    s.albedo = mix(s.albedo, 0.60f, 0.80f * white);
    s.roughness = mix(0.40f, 0.85f, white);
  };
  mesh->materials.push_back(water);
  mesh->smoothNormals();
  mesh->build();
  land.scene.add(place(mesh, {}));
  land.scene.build();
  return land;
}

Scene makeShore(float length, Vec seaward, int seed) {
  // Laid out with the wall along `along`; `out` metres count towards the water.
  Scene scene;
  Vec along{std::abs(seaward.y), std::abs(seaward.x), 0};
  float sizeX = along.x * length, sizeY = along.y * length;
  auto at = [&](float s, float out, float z) { return along * s + seaward * out + Vec{0, 0, z}; };
  Rng rng{uint32_t(seed)};
  std::vector<MeshPtr> rocks{basalt("namaqualand_boulder_02", 1.5f), basalt("namaqualand_boulder_04", 1.4f), basalt("namaqualand_boulder_05", 1.6f)};
  int n = int(length * 8);
  for (int i = 0; i < n; i++) {
    float s = rng() * length, out = 0.3f + 4.6f * std::pow(rng(), 0.85f) + 1.2f * (fbm(s / length * 6, 0.5f, 2, seed, 6) - 0.5f);
    Instance one = place(rocks[size_t(rng() * 3) % 3], at(s, out, 0.75f - 0.26f * out + 0.2f * rng()), rng() * 6.28f, 0.45f + 0.75f * rng(), 0.9f * rng(), rng() * 6.28f);
    // Wet and weedy near the water.
    float wet = smoothstep(2.6f, 4.3f, out);
    one.tone = mix(Vec{0.60f, 0.58f, 0.56f}, Vec{0.20f, 0.21f, 0.19f}, wet) * (0.6f + 0.6f * rng());
    addWrapped(scene, one, sizeX, sizeY, 3);
  }
  // Surf: a sheet full of holes, thick against the rocks and torn to lace further out.
  constexpr int kWide = 4096, kHigh = 1200;
  auto holes = std::make_shared<Image>(kWide, kHigh);
  int period = int(length * 1.4f);
  int fine = int(length * 11);
  for (int j = 0; j < kHigh; j++) {
    for (int i = 0; i < kWide; i++) {
      float s = float(i) / kWide, out = 8.0f * j / kHigh;
      float reach = 5.6f + 3.0f * (fbm(s * 7, 0.2f, 3, seed + 5, 7) - 0.5f);
      float dense = smoothstep(reach + 1.6f, reach - 1.6f, out);
      // Bubbles let the water show between them, so the edge of the foam is a scatter and not a line.
      float cover = smoothstep(0.25f, 1.05f, foam(s * period, out / length * period, seed + 6, period) * mix(0.25f, 1.f, dense)) * mix(0.35f, 0.92f, dense) + 0.10f * dense;
      float bubble = smoothstep(0.30f, 0.62f, fbm(s * fine, out / length * fine, 3, seed + 7, fine));
      holes->at(i, j) = std::min(0.94f, cover * mix(0.45f, 1.25f, bubble));
    }
  }
  auto surf = std::make_shared<Mesh>();
  addSheet(*surf, 300, 60, 0, [&](float u, float v) { return at((u * 3 - 1) * length, v * 8, 0.10f + 0.12f * fbm(u * 60, v * 12, 3, seed + 8)); });
  for (Vertex& v : surf->verts) { v.u *= 3; }
  surf->materials.push_back(paint::plain({0.55f, 0.58f, 0.57f}, 0.9f));
  surf->materials[0].mask = holes;
  surf->materials[0].sheer = true;
  surf->smoothNormals();
  surf->build();
  scene.add(place(surf, {}));
  // The sea wall: weathered concrete with a joint every three metres.
  auto wall = std::make_shared<Mesh>();
  Vec a = at(-length, -0.45f, -1), b = at(2 * length, 0.15f, 0.95f);
  addBox(*wall, min(a, b), max(a, b), 0);
  ImagePtr stain = loadImage("assets/asphalt_02/diff.jpg");
  float mean = luminance(stain->mean());
  wall->materials.push_back(paint::plain(0.4f, 0.9f));
  wall->materials[0].shade = [=](const Vertex& p, Surface& s) {
    float run = dot(p.p, along), joint = std::abs(run / 3 - std::round(run / 3)) * 3;
    s.albedo = Vec{0.23f, 0.215f, 0.195f} * mix(1.f, luminance(stain->sample(p.p.x / length * 4, p.p.y / length * 4)) / mean, 0.6f) * (0.75f + 0.5f * fbm(p.p.x + 50, p.p.y + 50, 3));
    if (joint < 0.012f) { s.albedo = s.albedo * 0.25f; }
  };
  wall->smoothNormals();
  wall->build();
  scene.add(place(wall, {}));
  scene.build();
  return scene;
}
