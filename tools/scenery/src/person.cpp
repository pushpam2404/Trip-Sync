#include "models.h"
#include "shapes.h"

namespace {
enum { kSkin, kHair, kShirt, kTrousers, kCap, kPack, kStrap, kShoe, kSole, kRoll, kMetal };

/** Woven cloth: creases across the pull of the fabric and a slightly uneven dye. */
Material cloth(Vec dye, float crease) {
  Material m = paint::plain(dye, 0.85f);
  m.shade = [crease](const Vertex& at, Surface& s) {
    float fold = fbm(at.p.x * 9 + 40, at.p.y * 9 + at.p.z * 7 + 40, 3, 5);
    s.normal = normalize(s.normal + Vec{fbm(at.p.x * 14 + 9, at.p.y * 14 + 50, 2, 6) - 0.5f, fold - 0.5f, 0} * crease);
    s.albedo = s.albedo * (0.72f + 0.56f * fold);
  };
  return m;
}

void addLimb(Mesh& mesh, Vec a, Vec b, Vec c, float from, float to, int upper, int lower) {
  std::vector<Vec> path = bend({a, b, c}, 8);
  std::vector<float> radius;
  size_t half = path.size() / 2;
  for (size_t i = 0; i < path.size(); i++) { radius.push_back(mix(from, to, float(i) / (path.size() - 1))); }
  addTube(mesh, {path.begin(), path.begin() + half + 1}, {radius.begin(), radius.begin() + half + 1}, upper, 20);
  addTube(mesh, {path.begin() + half, path.end()}, {radius.begin() + half, radius.end()}, lower, 20);
}

void addPack(Mesh& mesh) {
  addEllipsoid(mesh, {0, -0.235f, 1.20f}, {0.165f, 0.120f, 0.27f}, kPack, 0.55f, 48);
  addEllipsoid(mesh, {0, -0.215f, 1.43f}, {0.150f, 0.120f, 0.07f}, kPack, 0.6f, 40);
  addEllipsoid(mesh, {0, -0.360f, 1.14f}, {0.115f, 0.050f, 0.15f}, kPack, 0.55f, 36);
  // Bedroll tied across the top.
  addTube(mesh, {{-0.215f, -0.265f, 1.535f}, {0.215f, -0.265f, 1.535f}}, 0.062f, kRoll, 28);
  for (float s : {-1.f, 1.f}) {
    addEllipsoid(mesh, {s * 0.215f, -0.265f, 1.535f}, {0.012f, 0.058f, 0.058f}, kStrap, 1, 24);
    addTube(mesh, bend({{s * 0.11f, -0.330f, 1.52f}, {s * 0.11f, -0.270f, 1.605f}, {s * 0.11f, -0.195f, 1.53f}}), 0.009f, kStrap, 8);
    addTube(mesh, bend({{s * 0.10f, -0.140f, 1.46f}, {s * 0.115f, -0.020f, 1.525f}, {s * 0.12f, 0.085f, 1.44f}, {s * 0.13f, 0.125f, 1.25f}}), 0.021f, kStrap, 12);
    addEllipsoid(mesh, {s * 0.175f, -0.235f, 1.10f}, {0.040f, 0.055f, 0.11f}, kMetal, 0.7f, 24);
  }
}
}  // namespace

MeshPtr makeWalker() {
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.resize(11);
  auto& m = mesh->materials;
  m[kSkin] = paint::plain({0.30f, 0.165f, 0.100f}, 0.5f);
  m[kHair] = paint::plain(0.014f, 0.45f);
  m[kShirt] = cloth({0.52f, 0.54f, 0.52f}, 0.9f);
  m[kTrousers] = cloth({0.075f, 0.105f, 0.175f}, 0.8f);
  m[kCap] = cloth({0.40f, 0.035f, 0.030f}, 0.3f);
  m[kPack] = cloth({0.52f, 0.265f, 0.022f}, 0.5f);
  m[kStrap] = paint::plain(0.030f, 0.8f);
  m[kShoe] = paint::plain({0.40f, 0.39f, 0.37f}, 0.7f);
  m[kSole] = paint::plain(0.05f, 0.8f);
  m[kRoll] = cloth({0.035f, 0.150f, 0.135f}, 0.6f);
  m[kMetal] = paint::metal(0.55f, 0.3f);

  // Mid-stride: the left arm goes with the right leg.
  for (float s : {-1.f, 1.f}) {
    float stride = s > 0 ? 1.f : -1.f, swing = -stride;
    Vec foot{s * 0.105f, stride * 0.36f - 0.03f, stride > 0 ? 0.08f : 0.13f};
    addLimb(*mesh, {s * 0.095f, 0, 0.92f}, {s * 0.105f, stride * 0.16f + 0.06f, 0.50f}, foot, 0.092f, 0.055f, kTrousers, kTrousers);
    addEllipsoid(*mesh, foot + Vec{0, 0.060f, -0.025f}, {0.052f, 0.140f, 0.050f}, kShoe, 0.75f, 28);
    addEllipsoid(*mesh, foot + Vec{0, 0.060f, -0.062f}, {0.055f, 0.146f, 0.016f}, kSole, 0.7f, 28);
    Vec hand{s * 0.285f, swing * 0.30f + 0.06f, 0.92f + 0.08f * std::max(0.f, swing)};
    addLimb(*mesh, {s * 0.205f, -0.005f, 1.42f}, {s * 0.275f, swing * 0.10f - 0.02f, 1.15f}, hand, 0.058f, 0.034f, kShirt, kSkin);
    addEllipsoid(*mesh, hand + Vec{0, swing * 0.035f, -0.03f}, {0.030f, 0.052f, 0.045f}, kSkin, 0.8f, 20);
    addEllipsoid(*mesh, {s * 0.180f, 0, 1.425f}, {0.082f, 0.080f, 0.070f}, kShirt, 0.9f, 28);
  }
  addEllipsoid(*mesh, {0, 0, 0.93f}, {0.165f, 0.115f, 0.13f}, kTrousers, 0.85f, 32);
  addEllipsoid(*mesh, {0, 0, 1.22f}, {0.190f, 0.120f, 0.27f}, kShirt, 0.8f, 40);
  addTube(*mesh, {{0, 0.005f, 1.42f}, {0, 0.020f, 1.56f}}, 0.055f, kSkin);
  addEllipsoid(*mesh, {0, 0.035f, 1.64f}, {0.078f, 0.098f, 0.115f}, kSkin, 0.95f, 32);
  addEllipsoid(*mesh, {0, 0.005f, 1.655f}, {0.086f, 0.096f, 0.105f}, kHair, 1, 32);
  // A cap with its peak forward.
  addEllipsoid(*mesh, {0, 0.020f, 1.700f}, {0.094f, 0.112f, 0.085f}, kCap, 0.9f, 40);
  addSheet(*mesh, 24, 12, kCap, [](float u, float v) {
    float a = (u - 0.5f) * 0.80f * kPi, r = mix(0.6f, 1.f, v);
    return Vec{0.090f * std::sin(a) * mix(1.f, 0.95f, v), 0.045f + 0.155f * r * std::cos(a), 1.690f - 0.022f * v - 0.030f * std::sin(a) * std::sin(a)};
  });
  addEllipsoid(*mesh, {0, 0.020f, 1.786f}, {0.010f, 0.010f, 0.006f}, kCap, 1, 12);
  for (int i = 0; i < 6; i++) {
    float a = i * kPi / 3;
    addTube(*mesh, bend({{0, 0.020f, 1.785f}, {0.066f * std::sin(a), 0.020f + 0.080f * std::cos(a), 1.760f}, {0.093f * std::sin(a), 0.020f + 0.111f * std::cos(a), 1.705f}}, 6), 0.0022f, kStrap, 6);
  }
  addPack(*mesh);
  // Pressed flat: from above only the shadow tells, and a full-height one would cross the next lane.
  for (Vertex& v : mesh->verts) { v.p.z *= 0.55f; }
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
