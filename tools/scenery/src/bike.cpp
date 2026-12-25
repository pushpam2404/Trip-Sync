#include "models.h"
#include "shapes.h"

/** A 110 cc commuter motorcycle, 2.0 m long: tank, seat, engine and the bits that stick out either side. */
namespace {
enum { kTank, kSeat, kBlack, kRubber, kChrome, kAlloy, kEngine, kMirror, kLens, kAmber, kRed, kDial, kPanel };

constexpr float kFront = 0.655f, kRear = -0.625f, kWheel = 0.30f;

void addTank(Mesh& mesh) {
  // Teardrop: broad shoulders by the bars, pinched where the knees go.
  static const Curve width{{-0.05f, 0.075f}, {0.03f, 0.105f}, {0.14f, 0.137f}, {0.26f, 0.147f}, {0.35f, 0.125f}, {0.40f, 0.075f}};
  static const Curve top{{-0.05f, 0.80f}, {0.05f, 0.865f}, {0.18f, 0.915f}, {0.28f, 0.92f}, {0.37f, 0.885f}, {0.40f, 0.84f}};
  addSheet(mesh, 80, 70, kTank, [&](float u, float v) {
    float y = mix(-0.05f, 0.40f, 0.5f - 0.5f * std::cos(v * kPi)), a = (u - 0.5f) * 1.25f * kPi;
    float c = std::copysign(std::pow(std::abs(std::sin(a)), 0.85f), std::sin(a)), h = std::cos(a);
    return Vec{width(y) * c, y, top(y) - 0.17f + 0.17f * (h > 0 ? std::pow(h, 0.75f) : h)};
  });
  addEllipsoid(mesh, {0, 0.215f, 0.920f}, {0.036f, 0.036f, 0.012f}, kChrome, 0.7f, 20);
  addEllipsoid(mesh, {0, 0.215f, 0.928f}, {0.012f, 0.020f, 0.008f}, kBlack, 0.7f, 12);
  // Side panels under the seat and the tail behind it.
  for (float s : {-1.f, 1.f}) { addEllipsoid(mesh, {s * 0.105f, -0.13f, 0.66f}, {0.045f, 0.16f, 0.13f}, kPanel, 0.7f, 24); }
  addSheet(mesh, 40, 30, kTank, [&](float u, float v) {
    float y = mix(-0.42f, -0.80f, v), a = u * 2 * kPi, w = mix(0.120f, 0.055f, v * v), end = std::sqrt(std::max(0.f, 1 - std::pow(v, 8.f)));
    return Vec{w * end * std::copysign(std::pow(std::abs(std::cos(a)), 0.7f), std::cos(a)), y, mix(0.735f, 0.80f, v) + 0.055f * end * std::sin(a)};
  });
}

void addSeat(Mesh& mesh) {
  static const Curve width{{-0.66f, 0.085f}, {-0.60f, 0.112f}, {-0.40f, 0.126f}, {-0.18f, 0.118f}, {0.0f, 0.085f}, {0.06f, 0.050f}};
  static const Curve top{{-0.66f, 0.83f}, {-0.55f, 0.865f}, {-0.36f, 0.862f}, {-0.24f, 0.822f}, {-0.05f, 0.822f}, {0.06f, 0.855f}};
  addSheet(mesh, 60, 90, kSeat, [&](float u, float v) {
    float y = mix(-0.66f, 0.06f, 0.5f - 0.5f * std::cos(v * kPi)), a = (u - 0.5f) * 1.2f * kPi;
    float s = std::sin(a), end = std::pow(std::sin(std::clamp(v, 0.004f, 0.996f) * kPi), 0.2f);
    return Vec{width(y) * end * std::copysign(std::pow(std::abs(s), 0.6f), s), y, top(y) - 0.06f + 0.06f * std::cos(a)};
  });
}

void addWheels(Mesh& mesh) {
  for (float y : {kFront, kRear}) {
    float w = y > 0 ? 0.036f : 0.042f;
    Vec c{0, y, kWheel};
    std::vector<Point> tyre, rim{{-w * 0.6f, 0.232f}, {-w * 0.62f, 0.252f}, {w * 0.62f, 0.252f}, {w * 0.6f, 0.232f}};
    for (int i = 0; i <= 14; i++) { float a = (i / 14.f - 0.5f) * 1.25f * kPi; tyre.push_back({w * std::sin(a), 0.262f + 0.038f * std::cos(a)}); }
    addWheel(mesh, c, tyre, kRubber, 90);
    addWheel(mesh, c, rim, kAlloy, 90);
    addWheel(mesh, c, {{-0.06f, 0.f}, {-0.06f, 0.055f}, {0.06f, 0.055f}, {0.06f, 0.f}}, kAlloy, 24);
    for (int i = 0; i < 6; i++) {
      float a = i * kPi / 3 + 0.3f;
      addTube(mesh, {c + Vec{0, 0.05f * std::cos(a), 0.05f * std::sin(a)}, c + Vec{0, 0.24f * std::cos(a), 0.24f * std::sin(a)}}, 0.012f, kAlloy, 8);
    }
  }
  // Mudguards hug the tyres.
  auto guard = [&](float y, float from, float to, float w, float r, int material) {
    addSheet(mesh, 16, 50, material, [&](float u, float v) {
      float a = mix(from, to, v), s = (u - 0.5f) * 2, taper = std::sqrt(std::max(0.f, 1 - std::pow(std::abs(v * 2 - 1), 10.f)));
      return Vec{w * taper * std::sin(s * 1.4f), y + (r + 0.022f * std::cos(s * 1.4f)) * std::cos(a), kWheel + (r + 0.022f * std::cos(s * 1.4f)) * std::sin(a)};
    });
  };
  guard(kFront, 0.95f, 2.9f, 0.056f, 0.318f, kTank);
  guard(kRear, 0.9f, 2.75f, 0.066f, 0.335f, kBlack);
}

void addSteering(Mesh& mesh) {
  for (float s : {-1.f, 1.f}) {
    addTube(mesh, {{s * 0.088f, kFront, kWheel}, {s * 0.088f, 0.575f, 0.56f}}, 0.024f, kAlloy);
    addTube(mesh, {{s * 0.088f, 0.575f, 0.56f}, {s * 0.088f, 0.455f, 0.93f}}, 0.016f, kChrome);
    // Bar: up from the clamp, out and back to the grip.
    addTube(mesh, bend({{0, 0.445f, 0.965f}, {s * 0.07f, 0.445f, 0.970f}, {s * 0.15f, 0.440f, 1.02f}, {s * 0.24f, 0.405f, 1.035f}, {s * 0.36f, 0.345f, 1.03f}}), 0.011f, kChrome);
    addTube(mesh, {{s * 0.245f, 0.403f, 1.035f}, {s * 0.365f, 0.342f, 1.03f}}, {0.0185f, 0.0175f}, kRubber);
    addEllipsoid(mesh, {s * 0.222f, 0.412f, 1.035f}, {0.026f, 0.024f, 0.024f}, kBlack, 0.6f, 14);
    addTube(mesh, bend({{s * 0.205f, 0.435f, 1.03f}, {s * 0.25f, 0.452f, 1.03f}, {s * 0.36f, 0.405f, 1.022f}, {s * 0.385f, 0.385f, 1.02f}}), 0.0065f, kAlloy, 8);
    // Mirror on its stalk; from above it is a thin dark shell.
    addTube(mesh, bend({{s * 0.205f, 0.425f, 1.04f}, {s * 0.225f, 0.480f, 1.11f}, {s * 0.270f, 0.485f, 1.17f}}), 0.0055f, kBlack, 8);
    addEllipsoid(mesh, {s * 0.305f, 0.482f, 1.185f}, {0.066f, 0.022f, 0.042f}, kMirror, 0.75f, 22);
    // Front winkers.
    addTube(mesh, {{s * 0.08f, 0.56f, 0.86f}, {s * 0.165f, 0.565f, 0.86f}}, 0.008f, kBlack, 8);
    addEllipsoid(mesh, {s * 0.190f, 0.572f, 0.86f}, {0.036f, 0.027f, 0.026f}, kAmber, 0.85f, 16);
  }
  // Cables loop in front of the bars.
  addTube(mesh, bend({{0.21f, 0.42f, 1.02f}, {0.16f, 0.60f, 1.01f}, {0.05f, 0.585f, 0.93f}, {0.03f, 0.42f, 0.84f}}), 0.0050f, kRubber, 8);
  addTube(mesh, bend({{-0.21f, 0.42f, 1.02f}, {-0.14f, 0.595f, 1.02f}, {-0.04f, 0.575f, 0.95f}, {-0.05f, 0.42f, 0.84f}}), 0.0050f, kRubber, 8);
  // Headlamp in its cowl, clocks behind.
  addEllipsoid(mesh, {0, 0.555f, 0.905f}, {0.105f, 0.095f, 0.105f}, kTank, 0.72f, 36);
  addEllipsoid(mesh, {0, 0.632f, 0.885f}, {0.083f, 0.036f, 0.080f}, kLens, 0.8f, 28);
  addEllipsoid(mesh, {0, 0.478f, 0.985f}, {0.098f, 0.046f, 0.030f}, kBlack, 0.55f, 28);
  for (float s : {-1.f, 1.f}) { addEllipsoid(mesh, {s * 0.046f, 0.476f, 1.0f}, {0.037f, 0.034f, 0.018f}, kDial, 0.9f, 24); }
}

void addEngine(Mesh& mesh) {
  addEllipsoid(mesh, {0, 0.02f, 0.36f}, {0.145f, 0.18f, 0.11f}, kEngine, 0.5f, 28);
  for (float s : {-1.f, 1.f}) { addEllipsoid(mesh, {s * 0.14f, 0.0f, 0.36f}, {0.045f, 0.115f, 0.095f}, kAlloy, 0.6f, 24); }
  for (int i = 0; i < 9; i++) { float z = 0.44f + i * 0.020f; addBox(mesh, {-0.105f, 0.07f, z}, {0.105f, 0.27f, z + 0.007f}, kEngine); }
  // Exhaust: out of the front of the engine, down the right side to the silencer.
  addTube(mesh, bend({{0.03f, 0.27f, 0.50f}, {0.06f, 0.35f, 0.38f}, {0.13f, 0.24f, 0.24f}, {0.165f, 0.0f, 0.22f}, {0.170f, -0.24f, 0.25f}}), 0.019f, kChrome);
  addTube(mesh, bend({{0.170f, -0.22f, 0.25f}, {0.175f, -0.30f, 0.265f}, {0.182f, -0.74f, 0.335f}, {0.183f, -0.80f, 0.345f}}), 0.043f, kBlack, 20);
  addTube(mesh, {{0.192f, -0.34f, 0.305f}, {0.200f, -0.68f, 0.36f}}, {0.030f, 0.026f}, kChrome, 16);
  // Pegs, pedals, stand and the chain case.
  for (float s : {-1.f, 1.f}) {
    addTube(mesh, {{s * 0.13f, -0.09f, 0.33f}, {s * 0.20f, -0.09f, 0.33f}}, 0.010f, kBlack, 8);
    addTube(mesh, {{s * 0.20f, -0.09f, 0.335f}, {s * 0.295f, -0.095f, 0.34f}}, 0.017f, kRubber, 10);
    addTube(mesh, {{s * 0.13f, -0.40f, 0.42f}, {s * 0.245f, -0.41f, 0.43f}}, 0.013f, kRubber, 10);
    // Crash bar: every other commuter in India has one.
    addTube(mesh, bend({{s * 0.05f, 0.335f, 0.66f}, {s * 0.20f, 0.345f, 0.64f}, {s * 0.290f, 0.325f, 0.56f}, {s * 0.285f, 0.300f, 0.42f}, {s * 0.12f, 0.250f, 0.30f}}), 0.011f, kChrome, 12);
    addTube(mesh, {{s * 0.055f, kRear, kWheel}, {s * 0.095f, -0.17f, 0.36f}}, 0.019f, kBlack, 10);
    addTube(mesh, {{s * 0.105f, -0.56f, 0.36f}, {s * 0.115f, -0.42f, 0.68f}}, 0.026f, kChrome, 14);
  }
  addTube(mesh, bend({{0.19f, 0.0f, 0.30f}, {0.21f, 0.08f, 0.28f}, {0.20f, 0.13f, 0.28f}}), 0.009f, kChrome, 8);
  addTube(mesh, bend({{-0.18f, 0.04f, 0.30f}, {-0.205f, 0.12f, 0.29f}, {-0.23f, 0.13f, 0.29f}}), 0.009f, kChrome, 8);
  addBox(mesh, {-0.115f, -0.66f, 0.27f}, {-0.075f, -0.14f, 0.39f}, kBlack);
}

void addTailEnd(Mesh& mesh) {
  // Grab rail and carrier.
  std::vector<Vec> rail = bend({{0.125f, -0.36f, 0.80f}, {0.150f, -0.48f, 0.84f}, {0.142f, -0.72f, 0.875f}, {0.085f, -0.86f, 0.88f}, {-0.085f, -0.86f, 0.88f}, {-0.142f, -0.72f, 0.875f}, {-0.150f, -0.48f, 0.84f}, {-0.125f, -0.36f, 0.80f}});
  addTube(mesh, rail, 0.0095f, kChrome);
  for (float y : {-0.69f, -0.75f, -0.81f}) { addTube(mesh, {{-0.135f + (y < -0.8f ? 0.025f : 0.f), y, 0.878f}, {0.135f - (y < -0.8f ? 0.025f : 0.f), y, 0.878f}}, 0.0065f, kChrome, 8); }
  addEllipsoid(mesh, {0, -0.835f, 0.765f}, {0.062f, 0.048f, 0.038f}, kRed, 0.7f, 24);
  for (float s : {-1.f, 1.f}) {
    addTube(mesh, {{s * 0.05f, -0.80f, 0.71f}, {s * 0.155f, -0.80f, 0.71f}}, 0.008f, kBlack, 8);
    addEllipsoid(mesh, {s * 0.178f, -0.803f, 0.71f}, {0.034f, 0.026f, 0.025f}, kAmber, 0.85f, 16);
  }
}
}  // namespace

MeshPtr makeBike() {
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.resize(13);
  auto& m = mesh->materials;
  Vec red{0.36f, 0.012f, 0.014f};
  m[kTank] = paint::lacquer(red);
  m[kTank].shade = [](const Vertex& at, Surface& s) {
    // A pale band with a thin line beside it runs along each side of the tank.
    float band = std::abs(at.p.x) - 0.088f - 0.06f * (at.p.y - 0.2f);
    bool tank = at.p.y > -0.05f && at.p.y < 0.40f;
    if (tank && std::abs(band) < 0.009f) { s.albedo = 0.62f; }
    if (tank && std::abs(band - 0.017f) < 0.0028f) { s.albedo = 0.62f; }
  };
  m[kSeat] = paint::plain(0.024f, 0.62f);
  m[kSeat].shade = [](const Vertex& at, Surface& s) {
    // Stitched ribs across the seat, dusty where people sit.
    float rib = std::sin(at.p.y * 2 * kPi / 0.038f);
    s.normal = normalize(s.normal + Vec{0, 0.18f * std::cos(at.p.y * 2 * kPi / 0.038f), 0});
    s.albedo = 0.022f + 0.012f * saturate(rib) + 0.020f * fbm(at.p.x * 18 + 20, at.p.y * 18 + 20, 3);
  };
  m[kBlack] = paint::plain(0.018f, 0.38f);
  m[kRubber] = paint::plain(0.017f, 0.8f);
  m[kChrome] = paint::metal(0.72f, 0.16f);
  m[kAlloy] = paint::metal(0.46f, 0.38f);
  m[kEngine] = paint::plain(0.030f, 0.5f);
  m[kMirror] = paint::plain(0.020f, 0.25f);
  m[kLens] = paint::metal(0.80f, 0.10f);
  m[kLens].base.coat = 1;
  m[kLens].base.glow = Vec{1.0f, 0.93f, 0.78f} * 6;
  m[kAmber] = paint::lacquer({0.62f, 0.17f, 0.015f});
  m[kRed] = paint::lacquer({0.42f, 0.015f, 0.012f});
  m[kRed].base.glow = Vec{1.0f, 0.045f, 0.025f} * 2.4f;
  m[kDial] = paint::lacquer(0.05f);
  m[kPanel] = paint::lacquer(0.020f);
  addTank(*mesh);
  addSeat(*mesh);
  addWheels(*mesh);
  addSteering(*mesh);
  addEngine(*mesh);
  addTailEnd(*mesh);
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
