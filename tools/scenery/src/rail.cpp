#include "rail.h"
#include "shapes.h"

namespace {
constexpr float kSleeper = 0.6f;

void addRib(Mesh& mesh, float y, float from, float to, float halfWidth, float top, int material) {
  addSheet(mesh, 24, 1, material, [&](float u, float v) {
    float a = (u - 0.5f) * 2;
    return Vec{mix(from, to, v), y + halfWidth * a, top + 0.030f * (1 - a * a)};
  });
}
}  // namespace

/** Bridge deck running east-west: parapets, ballast, sleepers and two rails. Wraps every `length` metres. */
MeshPtr makeRailBed(float length) {
  enum { kConcrete, kBallast, kSleeperMat, kRail, kRust };
  auto mesh = std::make_shared<Mesh>();
  float a = -length, b = 2 * length;
  ImagePtr gravel = loadImage("assets/gravel_ground_01/diff.jpg"), bumps = loadImage("assets/gravel_ground_01/disp.jpg", false), stain = loadImage("assets/asphalt_02/diff.jpg");
  float gravelMean = luminance(gravel->mean()), stainMean = luminance(stain->mean());
  mesh->materials.resize(5);
  mesh->materials[kConcrete] = paint::plain(0.35f, 0.9f);
  mesh->materials[kConcrete].shade = [=](const Vertex& at, Surface& s) {
    float x = at.p.x / length, streak = fbm(x * 40, at.p.y * 1.5f, 3, 80, 40);
    s.albedo = Vec{0.215f, 0.205f, 0.185f} * mix(1.f, luminance(stain->sample(x * 4, at.p.y / 3)) / stainMean, 0.55f) * (0.70f + 0.5f * streak);
    float joint = std::abs(at.p.x / 6 - std::round(at.p.x / 6)) * 6;
    if (joint < 0.015f) { s.albedo = s.albedo * 0.2f; }
  };
  mesh->materials[kBallast] = paint::plain(0.2f, 0.95f);
  mesh->materials[kBallast].shade = [=](const Vertex& at, Surface& s) {
    // Brown with brake dust between the rails, greyer at the edges.
    float rust = std::exp(-at.p.y * at.p.y / 0.9f);
    s.albedo = gravel->sample(at.p.x / length * 6, at.p.y / 2) / gravelMean * mix(Vec{0.125f, 0.120f, 0.115f}, Vec{0.085f, 0.062f, 0.048f}, rust) * (0.35f + 1.3f * noise2(at.p.x * 22 + 900, at.p.y * 22 + 90));
  };
  mesh->materials[kSleeperMat] = paint::plain({0.155f, 0.140f, 0.122f}, 0.9f);
  mesh->materials[kRail] = paint::metal(0.62f, 0.22f);
  mesh->materials[kRust] = paint::plain({0.14f, 0.075f, 0.045f}, 0.8f);
  addSheet(*mesh, int(3 * length / 0.03f), 130, kBallast, [&](float u, float v) {
    float x = mix(a, b, u), y = mix(-1.9f, 1.9f, v);
    return Vec{x, y, 6.02f + 0.10f * bumps->sample(x / length * 6, y / 2).x + 0.05f * noise2(x * 2 + 100, y * 2 + 9) + 0.045f * noise2(x * 18 + 900, y * 18 + 90)};
  });
  for (float x = a; x < b; x += kSleeper) { addBox(*mesh, {x, -1.30f, 5.9f}, {x + 0.24f, 1.30f, 6.16f}, kSleeperMat); }
  for (float side : {-1.f, 1.f}) {
    addBox(*mesh, {a, side * 0.838f - 0.070f, 6.1f}, {b, side * 0.838f + 0.070f, 6.21f}, kRust);
    addBox(*mesh, {a, side * 0.838f - 0.034f, 6.2f}, {b, side * 0.838f + 0.034f, 6.335f}, kRail);
    addBox(*mesh, {a, std::min(side * 1.9f, side * 2.25f), 5}, {b, std::max(side * 1.9f, side * 2.25f), 7.0f}, kConcrete);
    addBox(*mesh, {a, std::min(side * 2.25f, side * 2.62f), 4.8f}, {b, std::max(side * 2.25f, side * 2.62f), 6.0f}, kConcrete);
    // Handrail along the inspection path.
    addTube(*mesh, {{a, side * 2.54f, 7.0f}, {b, side * 2.54f, 7.0f}}, 0.025f, kRust, 8);
    for (float x = a; x < b; x += 1.5f) { addTube(*mesh, {{x, side * 2.54f, 6}, {x, side * 2.54f, 7}}, 0.022f, kRust, 6); }
  }
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}

/** Red and grey LHB coach, or the electric engine that pulls them (nose to the east). */
MeshPtr makeCoach(bool engine) {
  enum { kRoof, kSide, kUnit, kDark, kFan, kSteel, kGlassy };
  auto mesh = std::make_shared<Mesh>();
  float half = kCoachLength / 2 - 0.35f, wide = 1.62f;
  mesh->materials.resize(7);
  auto grime = [](Vec p) { return (0.55f + 0.75f * fbm(p.x * 0.9f + 70, p.y * 2.2f + 70, 6)) * (0.85f + 0.3f * noise2(p.x * 14 + 200, p.y * 3 + 90)); };
  Vec red{0.30f, 0.030f, 0.022f}, grey{0.215f, 0.220f, 0.215f};
  mesh->materials[kRoof] = paint::plain(grey, 0.45f);
  mesh->materials[kRoof].base.specular = engine ? 0.04f : 0.14f;
  mesh->materials[kRoof].shade = [=](const Vertex& at, Surface& s) {
    float y = std::abs(at.p.y);
    s.albedo = (engine ? (y > 1.05f || at.p.x > half - 2.4f ? Vec{0.42f, 0.41f, 0.38f} : Vec{0.105f, 0.105f, 0.100f}) : y > 1.36f ? red : grey) * grime(at.p);
    if (engine && at.p.x > half - 0.75f) { s.albedo = red * grime(at.p); }
    // Roof sheets overlap every few metres.
    float sheet = at.p.x / 2.35f, lap = (sheet - std::floor(sheet)) * 2.35f;
    s.albedo *= lap < 0.030f ? 0.45f : 0.90f + 0.22f * noise2(std::floor(sheet) + 50, 3);
    // Soot and rain streaks run off the crown to the gutters.
    s.albedo *= 1 - 0.30f * smoothstep(0.55f, 0.8f, fbm(at.p.x * 7 + 300, y * 0.9f + 20, 3)) * smoothstep(0.1f, 0.9f, y);
  };
  mesh->materials[kSide] = paint::plain(red, 0.4f);
  mesh->materials[kUnit] = paint::plain({0.27f, 0.27f, 0.26f}, 0.5f);
  mesh->materials[kUnit].shade = [=](const Vertex& at, Surface& s) { s.albedo *= grime(at.p * 1.7f); };
  mesh->materials[kDark] = paint::plain(0.03f, 0.6f);
  mesh->materials[kFan] = paint::plain(0.018f, 0.5f);
  mesh->materials[kFan].shade = [](const Vertex& at, Surface& s) {
    float blade = at.u * 7 + 0.35f * at.v;
    s.albedo = at.v < 0.22f ? 0.10f : blade - std::floor(blade) < 0.55f ? 0.045f + 0.05f * at.v : 0.008f;
    if (std::abs(at.v - 0.62f) < 0.03f) { s.albedo = 0.16f; }
  };
  mesh->materials[kSteel] = paint::metal(0.5f, 0.35f);
  mesh->materials[kGlassy] = paint::lacquer(0.015f);

  // Shell: a flattened arch that turns down into the sides, ends slightly rounded in plan.
  addSheet(*mesh, 90, 240, kRoof, [&](float u, float v) {
    float a = (u - 0.5f) * kPi, x = mix(-half, half, v), end = saturate((half - std::abs(x)) / (engine && x > 0 ? 1.3f : 0.15f));
    float pinch = engine && x > 0 ? 0.80f + 0.20f * std::sqrt(1 - (1 - end) * (1 - end)) : 0.97f + 0.03f * end;
    float y = wide * pinch * std::copysign(std::pow(std::abs(std::sin(a)), 0.80f), std::sin(a));
    return Vec{x, y, 9.05f + 0.95f * std::pow(std::max(0.f, std::cos(a)), 0.55f) - 0.25f * (1 - end)};
  });
  for (float side : {-1.f, 1.f}) { addSheet(*mesh, 1, 1, kSide, [&](float u, float v) { return Vec{mix(-half, half, u), side * wide * 0.995f, mix(7.0f, 9.05f, v)}; }); }
  for (float end : {-1.f, 1.f}) { addSheet(*mesh, 1, 1, kDark, [&](float u, float v) { return Vec{end * half, mix(-1.5f, 1.5f, u) * (engine && end > 0 ? 0.8f : 1.f), mix(7.0f, 9.2f, v)}; }); }
  // Gangway between coaches.
  addBox(*mesh, {-half - 0.36f, -0.62f, 7.2f}, {-half, 0.62f, 9.55f}, kDark);
  if (!engine) { addBox(*mesh, {half, -0.62f, 7.2f}, {half + 0.36f, 0.62f, 9.55f}, kDark); }

  if (!engine) {
    for (float y = -1.2f; y < 1.21f; y += 0.2f) { addRib(*mesh, y, -half + 3.6f, half - 3.6f, 0.035f, 9.05f + 0.95f * std::pow(std::cos(std::asin(std::pow(std::abs(y) / wide, 1.25f))), 0.55f) - 0.004f, kRoof); }
    // Air conditioners at both ends, each with two fans.
    for (float end : {-1.f, 1.f}) {
      float x = end * (half - 2.0f);
      addEllipsoid(*mesh, {x, 0, 9.98f}, {1.35f, 0.98f, 0.24f}, kUnit, 0.28f, 40);
      for (float f : {-0.62f, 0.62f}) {
        addSheet(*mesh, 40, 1, kFan, [&](float u, float v) { float a = u * 2 * kPi; return Vec{x + f + 0.36f * v * std::cos(a), 0.36f * v * std::sin(a), 10.226f}; });
        for (int i = 0; i < 4; i++) { float a = i * kPi / 4; addTube(*mesh, {{x + f - 0.36f * std::cos(a), -0.36f * std::sin(a), 10.24f}, {x + f + 0.36f * std::cos(a), 0.36f * std::sin(a), 10.24f}}, 0.010f, kSteel, 6); }
      }
    }
    for (float x : {-5.2f, 0.4f, 5.6f}) { addEllipsoid(*mesh, {x, 0.62f, 9.93f}, {0.20f, 0.20f, 0.09f}, kUnit, 0.8f, 20); }
  } else {
    addSheet(*mesh, 30, 6, kGlassy, [&](float u, float v) { float y = mix(-1.08f, 1.08f, u); return Vec{half - 0.62f + 0.55f * v - 0.20f * y * y, y, 9.80f - 0.55f * v}; });
    for (float x : {-7.0f, -3.6f, 0.2f, 3.8f}) { addEllipsoid(*mesh, {x, 0, 9.97f}, {1.25f, 0.92f, 0.16f}, kUnit, 0.25f, 36); for (float f : {-0.6f, 0.6f}) { addSheet(*mesh, 40, 1, kFan, [&](float u, float v) { float a = u * 2 * kPi; return Vec{x + f + 0.38f * v * std::cos(a), 0.38f * v * std::sin(a), 10.136f}; }); } }
    // Two pantographs, the rear one up, with their insulators and the roof cable.
    for (float x : {-9.3f, 6.6f}) {
      float up = x < 0 ? 0.9f : 0.25f;
      for (float s : {-1.f, 1.f}) {
        addTube(*mesh, {{x - 0.9f, s * 0.55f, 10.05f}, {x + 0.4f, s * 0.35f, 10.05f + up * 0.6f}, {x - 0.1f, s * 0.45f, 10.05f + up}}, 0.028f, kSteel, 8);
        addTube(*mesh, bend({{x - 0.1f + s * 0.14f, -0.95f, 9.95f + up}, {x - 0.1f + s * 0.14f, -0.6f, 10.08f + up}, {x - 0.1f + s * 0.14f, 0.6f, 10.08f + up}, {x - 0.1f + s * 0.14f, 0.95f, 9.95f + up}}), 0.030f, kDark, 8);
        for (float d : {-0.9f, 0.5f}) { addEllipsoid(*mesh, {x + d, s * 0.62f, 10.02f}, {0.09f, 0.09f, 0.14f}, kSide, 0.8f, 14); }
      }
      addBox(*mesh, {x - 0.95f, -0.62f, 10.03f}, {x - 0.88f, 0.62f, 10.09f}, kSteel);
      addBox(*mesh, {x + 0.45f, -0.62f, 10.03f}, {x + 0.52f, 0.62f, 10.09f}, kSteel);
    }
    addTube(*mesh, {{-8.6f, 1.02f, 10.05f}, {5.9f, 1.02f, 10.05f}}, 0.022f, kSteel, 8);
  }
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
