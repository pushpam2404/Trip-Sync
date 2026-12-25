#include "models.h"
#include "shapes.h"

/** A coconut palm: a leaning trunk and about 28 arching fronds, each with its own folded leaflets. */
MeshPtr makePalm(int seed) {
  enum { kGreen, kYoung, kDry, kStem, kTrunk, kNut };
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.resize(6);
  auto leaf = [&](int i, Vec albedo) {
    Material m = paint::plain(albedo, 0.32f);
    m.base.leaf = 0.35f;
    mesh->materials[i] = m;
  };
  leaf(kGreen, {0.090f, 0.150f, 0.030f});
  leaf(kYoung, {0.170f, 0.225f, 0.045f});
  leaf(kDry, {0.30f, 0.205f, 0.095f});
  mesh->materials[kStem] = paint::plain({0.27f, 0.27f, 0.10f}, 0.5f);
  mesh->materials[kTrunk] = paint::plain({0.23f, 0.195f, 0.155f}, 0.9f);
  mesh->materials[kNut] = paint::plain({0.20f, 0.22f, 0.05f}, 0.45f);

  Rng rng(uint32_t(seed) * 77 + 5);
  constexpr float kHeight = 7.5f;
  addTube(*mesh, bend({{0.9f, -0.7f, 0}, {0.55f, -0.45f, 2.5f}, {0.15f, -0.1f, 5.2f}, {0, 0, kHeight}}), 0.15f, kTrunk);
  for (int i = 0; i < 9; i++) {
    float a = rng() * 2 * kPi;
    addEllipsoid(*mesh, {0.27f * std::cos(a), 0.27f * std::sin(a), kHeight - 0.25f - 0.25f * rng()}, {0.12f, 0.12f, 0.14f}, kNut, 1, 10);
  }

  constexpr int kFronds = 28;
  for (int f = 0; f < kFronds; f++) {
    float age = float(f) / (kFronds - 1);  // youngest stand up in the middle, oldest hang
    float bearing = f * 2.39996f + (rng() - 0.5f) * 0.35f;
    float reach = mix(2.4f, 4.3f, std::sqrt(age)) * (0.92f + 0.16f * rng());
    float rise = mix(1.25f, -0.10f, std::pow(age, 0.8f)), droop = mix(0.10f, 0.26f, age) * (0.85f + 0.4f * rng());
    float sway = (rng() - 0.5f) * 0.55f;
    int tone = age > 0.93f ? kDry : age < 0.30f || rng() < 0.2f ? kYoung : kGreen;
    auto spine = [&](float t) {
      float d = reach * t * (1 - 0.12f * rise * (1 - t)), turn = bearing + sway * t * t;
      return Vec{d * std::cos(turn), d * std::sin(turn), kHeight + 0.1f + rise * d * (1 - 0.25f * t) - droop * d * d * 0.55f};
    };
    std::vector<Vec> stem;
    std::vector<float> thick;
    for (int i = 0; i <= 24; i++) { stem.push_back(spine(i / 24.f)); thick.push_back(mix(0.035f, 0.005f, i / 24.f)); }
    addTube(*mesh, stem, thick, tone == kDry ? kDry : kStem, 7);

    constexpr int kLeaflets = 92;
    for (int i = 0; i < kLeaflets; i++) {
      float t = mix(0.16f, 0.995f, float(i) / kLeaflets);
      Vec root = spine(t), along = normalize(spine(std::min(t + 0.01f, 1.f)) - spine(t - 0.01f));
      Vec out = normalize(cross(along, {0, 0, 1}));
      for (float side : {-1.f, 1.f}) {
        if (rng() < (tone == kDry ? 0.35f : 0.03f)) { continue; }
        float size = 0.92f * std::pow(std::sin(kPi * std::pow(t * 0.94f + 0.04f, 0.72f)), 0.55f) * (0.85f + 0.3f * rng());
        float sweep = mix(0.45f, 1.5f, t * t) + (rng() - 0.5f) * 0.22f;
        Vec way = normalize(out * side + along * sweep + Vec{0, 0, 0.18f - 0.25f * rng()});
        Vec flat = normalize(cross(way, {0, 0, 1}));
        float hang = 0.35f + 0.5f * rng();
        uint32_t base = uint32_t(mesh->verts.size());
        constexpr int kSteps = 5;
        for (int s = 0; s <= kSteps; s++) {
          float q = float(s) / kSteps, w = 0.026f * (1 - std::pow(q, 2.2f)) + 0.002f;
          Vec mid = root + way * (size * q) - Vec{0, 0, hang * size * q * q * size};
          // Folded along its midrib like a shallow roof.
          mesh->verts.push_back({mid + flat * w - Vec{0, 0, w * 0.7f}, {}});
          mesh->verts.push_back({mid, {}});
          mesh->verts.push_back({mid - flat * w - Vec{0, 0, w * 0.7f}, {}});
          if (s) {
            uint32_t b = base + s * 3;
            for (uint32_t k : {0u, 1u}) { mesh->tri(b - 3 + k, b - 2 + k, b + 1 + k, tone); mesh->tri(b - 3 + k, b + 1 + k, b + k, tone); }
          }
        }
      }
    }
  }
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
