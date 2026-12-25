#include "models.h"
#include "shapes.h"

/** A small hill-railway diesel, like the ones that climb to Matheran: long hood in front, cab behind. */
namespace {
enum { kBody, kRoof, kDeck, kBlack, kGrille, kSteel, kRed, kLamp, kTail, kGlass, kFan };

constexpr float kNose = 2.12f, kCabFront = -0.55f, kCabBack = -1.95f, kHood = 0.56f;

/** A box with its long top edges rolled over, open below. */
void addShell(Mesh& mesh, float back, float front, float half, float low, float high, float power, int material) {
  addSheet(mesh, 60, 80, material, [=](float u, float v) {
    float a = (u - 0.5f) * kPi, end = std::pow(std::sin(std::clamp(v, 0.002f, 0.998f) * kPi), 0.10f);
    float x = half * mix(0.90f, 1.f, end) * std::copysign(std::pow(std::abs(std::sin(a)), power), std::sin(a));
    return Vec{x, mix(back, front, v), low + (high - low) * end * std::pow(std::max(0.f, std::cos(a)), power)};
  });
}

void addDeck(Mesh& mesh) {
  addBox(mesh, {-0.80f, -2.12f, 0.62f}, {0.80f, 2.24f, 0.72f}, kDeck);
  for (float end : {-1.f, 1.f}) {
    float y = end > 0 ? 2.24f : -2.12f;
    addBox(mesh, {-0.80f, std::min(y, y + end * 0.07f), 0.42f}, {0.80f, std::max(y, y + end * 0.07f), 0.76f}, kRed);
    // Centre coupler and two buffers.
    addBox(mesh, {-0.09f, std::min(y, y + end * 0.24f), 0.50f}, {0.09f, std::max(y, y + end * 0.24f), 0.64f}, kBlack);
    for (float s : {-1.f, 1.f}) {
      addTube(mesh, {{s * 0.52f, y, 0.58f}, {s * 0.52f, y + end * 0.17f, 0.58f}}, 0.045f, kBlack);
      addEllipsoid(mesh, {s * 0.52f, y + end * 0.18f, 0.58f}, {0.115f, 0.022f, 0.100f}, kSteel, 0.8f, 28);
      // Steps at each corner.
      addBox(mesh, {std::min(s * 0.80f, s * 0.90f), y - end * 0.36f - 0.12f, 0.36f}, {std::max(s * 0.80f, s * 0.90f), y - end * 0.36f + 0.12f, 0.40f}, kSteel);
    }
  }
  for (float s : {-1.f, 1.f}) {
    addTube(mesh, bend({{s * 0.765f, -0.45f, 1.05f}, {s * 0.765f, 0.9f, 1.05f}, {s * 0.765f, 2.10f, 1.05f}, {s * 0.60f, 2.20f, 1.05f}}), 0.014f, kSteel, 8);
    for (float y = -0.35f; y < 2.2f; y += 0.48f) { addTube(mesh, {{s * 0.765f, y, 0.7f}, {s * 0.765f, y, 1.05f}}, 0.012f, kSteel, 6); }
  }
}

void addHood(Mesh& mesh) {
  addShell(mesh, kCabFront - 0.05f, kNose, kHood, 0.70f, 1.62f, 0.34f, kBody);
  // Radiator with its fan under a wire guard.
  addEllipsoid(mesh, {0, 1.45f, 1.615f}, {0.40f, 0.40f, 0.035f}, kSteel, 0.5f, 40);
  addSheet(mesh, 48, 1, kFan, [](float u, float v) { float a = u * 2 * kPi; return Vec{0.33f * v * std::cos(a), 1.45f + 0.33f * v * std::sin(a), 1.652f}; });
  for (int i = 0; i < 7; i++) {
    float a = i * 2 * kPi / 7;
    addSheet(mesh, 4, 8, kSteel, [=](float u, float v) { float r = mix(0.05f, 0.30f, v), b = a + (u - 0.5f) * 0.42f; return Vec{r * std::cos(b), 1.45f + r * std::sin(b), 1.656f + 0.020f * u}; });
  }
  addEllipsoid(mesh, {0, 1.45f, 1.67f}, {0.06f, 0.06f, 0.02f}, kBlack, 0.8f, 20);
  for (float r : {0.12f, 0.20f, 0.28f}) {
    std::vector<Vec> ring;
    for (int i = 0; i <= 40; i++) { float a = i * 2 * kPi / 40; ring.push_back({r * std::cos(a), 1.45f + r * std::sin(a), 1.695f}); }
    addTube(mesh, ring, 0.0045f, kSteel, 6);
  }
  // Engine-room doors, their hinges, and the exhaust.
  for (float y : {0.02f, 0.46f}) { addBox(mesh, {-0.36f, y, 1.60f}, {0.36f, y + 0.38f, 1.645f}, kBody); addTube(mesh, {{-0.12f, y + 0.19f, 1.665f}, {0.12f, y + 0.19f, 1.665f}}, 0.011f, kSteel, 8); }
  addTube(mesh, {{0.18f, 0.94f, 1.58f}, {0.18f, 0.94f, 1.80f}}, 0.062f, kBlack, 24);
  addEllipsoid(mesh, {0.18f, 0.94f, 1.80f}, {0.040f, 0.040f, 0.004f}, kFan, 1, 20);
  for (float s : {-1.f, 1.f}) { for (int i = 0; i < 7; i++) { float y = 1.10f + i * 0.11f; addBox(mesh, {std::min(s * 0.545f, s * 0.575f), y, 0.95f}, {std::max(s * 0.545f, s * 0.575f), y + 0.05f, 1.45f}, kGrille); } }
  // Headlamp on the nose, marker lamps either side.
  addEllipsoid(mesh, {0, 2.12f, 1.52f}, {0.105f, 0.095f, 0.095f}, kBody, 0.8f, 28);
  addEllipsoid(mesh, {0, 2.185f, 1.52f}, {0.082f, 0.045f, 0.078f}, kLamp, 0.9f, 24);
  for (float s : {-1.f, 1.f}) { addEllipsoid(mesh, {s * 0.40f, 2.10f, 1.15f}, {0.055f, 0.055f, 0.050f}, kLamp, 0.9f, 20); }
}

void addCab(Mesh& mesh) {
  addBox(mesh, {-0.76f, kCabBack + 0.08f, 0.70f}, {0.76f, kCabFront - 0.06f, 1.95f}, kBody);
  addBox(mesh, {-0.66f, kCabFront - 0.07f, 1.62f}, {0.66f, kCabFront - 0.045f, 1.90f}, kGlass);
  // The roof oversails the walls and is ribbed across.
  addSheet(mesh, 60, 60, kRoof, [](float u, float v) {
    float a = (u - 0.5f) * 2, y = mix(kCabBack - 0.04f, kCabFront + 0.10f, v), edge = std::pow(std::abs(a), 8.f);
    return Vec{0.86f * a, y, 2.16f - 0.20f * a * a - 0.05f * edge};
  });
  for (float y : {kCabBack + 0.22f, kCabBack + 0.62f, kCabBack + 1.02f, kCabBack + 1.38f}) {
    std::vector<Vec> rib;
    for (int i = 0; i <= 16; i++) { float a = i / 8.f - 1; rib.push_back({0.85f * a, y, 2.165f - 0.20f * a * a}); }
    addTube(mesh, rib, 0.012f, kRoof, 8);
  }
  addEllipsoid(mesh, {0, -1.33f, 2.19f}, {0.24f, 0.17f, 0.075f}, kRoof, 0.55f, 32);
  for (float s : {-1.f, 1.f}) {
    addTube(mesh, {{s * 0.08f - 0.30f, -0.86f, 2.24f}, {s * 0.08f - 0.30f, -0.60f, 2.24f}}, {0.018f, 0.045f}, kSteel, 16);
    addTube(mesh, bend({{s * 0.89f, kCabBack + 0.15f, 1.75f}, {s * 0.90f, kCabBack + 0.15f, 1.20f}, {s * 0.89f, kCabBack + 0.15f, 0.75f}}), 0.013f, kSteel, 8);
    addEllipsoid(mesh, {s * 0.60f, kCabBack - 0.055f, 1.10f}, {0.065f, 0.050f, 0.060f}, kTail, 0.9f, 20);
  }
}
}  // namespace

MeshPtr makeLoco() {
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.resize(11);
  auto& m = mesh->materials;
  auto grime = [](Vec p) { return 0.70f + 0.50f * fbm(p.x * 3 + 30, p.y * 2 + 30, 4); };
  m[kBody] = paint::lacquer({0.020f, 0.085f, 0.215f});
  m[kBody].base.coat = 0.7f;
  m[kBody].shade = [=](const Vertex& at, Surface& s) {
    // A cream band runs round the shoulders of the hood; dust settles on top.
    float x = std::abs(at.p.x);
    if (at.p.y > kCabFront && x > 0.445f && x < 0.515f && at.p.z > 1.0f) { s.albedo = Vec{0.58f, 0.52f, 0.38f}; }
    s.albedo = mix(s.albedo, Vec{0.17f, 0.15f, 0.12f}, 0.30f * smoothstep(0.45f, 0.75f, fbm(at.p.x * 5 + 60, at.p.y * 3 + 60, 4))) * grime(at.p);
  };
  m[kRoof] = paint::plain({0.50f, 0.47f, 0.39f}, 0.5f);
  m[kRoof].shade = [=](const Vertex& at, Surface& s) {
    float soot = smoothstep(0.50f, 0.78f, fbm(at.p.x * 2.4f + 80, at.p.y * 6 + 80, 4));
    s.albedo = mix(s.albedo, Vec{0.16f, 0.13f, 0.10f}, 0.45f * soot) * grime(at.p);
  };
  m[kDeck] = paint::plain({0.085f, 0.080f, 0.072f}, 0.7f);
  m[kDeck].shade = [=](const Vertex& at, Surface& s) {
    // Chequer plate, worn bright where the crew walk.
    float tread = std::abs(std::sin((at.p.x + at.p.y) * 52) * std::sin((at.p.x - at.p.y) * 52));
    s.albedo = s.albedo * (0.7f + 0.9f * tread) * grime(at.p);
  };
  m[kBlack] = paint::plain(0.022f, 0.6f);
  m[kGrille] = paint::plain(0.030f, 0.5f);
  m[kSteel] = paint::metal(0.52f, 0.34f);
  m[kRed] = paint::plain({0.42f, 0.030f, 0.022f}, 0.5f);
  m[kLamp] = paint::metal(0.80f, 0.10f);
  m[kLamp].base.glow = Vec{1.0f, 0.93f, 0.78f} * 4;
  m[kTail] = paint::lacquer({0.42f, 0.015f, 0.012f});
  m[kTail].base.glow = Vec{1.0f, 0.045f, 0.025f} * 1.6f;
  m[kGlass] = paint::lacquer(0.012f);
  m[kFan] = paint::plain(0.012f, 0.6f);
  addDeck(*mesh);
  addHood(*mesh);
  addCab(*mesh);
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
