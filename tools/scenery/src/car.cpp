#include "car_body.h"
#include "models.h"

namespace {
enum { kSkin, kGlassFront, kGlassSide, kUnder, kSeat, kPlastic, kRubber, kPaint, kChrome };

const Vec kWhite{0.56f, 0.565f, 0.56f};

/** Colours the skin by region. Panels get their gaps, lamps their insides. */
void shadeSkin(const Vertex& at, Surface& s) {
  using body::Part;
  float x = at.p.x, y = at.p.y;
  body::Region r = body::regionAt(x, y);
  switch (r.part) {
    case Part::Panel: {
      s.albedo = kWhite;
      s.roughness = 0.5f;
      s.coat = 1;
      float gap = body::shutLine(x, y);
      if (gap > 0) { s.albedo = mix(kWhite, 0.012f, gap); s.coat = 1 - gap; }
      // Road dust settles where the panels are flat and along their edges.
      float dust = 0.05f * fbm(x * 5 + 40, y * 5 + 40, 4) + 0.03f * fbm(x * 60 + 90, y * 60 + 90, 2);
      s.albedo *= mix(Vec(1), Vec{0.88f, 0.82f, 0.72f}, dust * 2);
      break;
    }
    case Part::Headlamp: {
      // A clear lens over a grey tray with a round projector and a bright reflector beside it.
      s.coat = 1;
      s.roughness = 0.35f;
      float ax = std::abs(x);
      float projector = std::hypot(ax - 0.715f, y - 1.60f), reflector = std::hypot((ax - 0.60f), (y - 1.765f) * 1.3f);
      if (r.edge < 0.006f) { s.albedo = 0.03f; break; }
      if (projector < 0.050f) { s.metal = true; s.albedo = projector < 0.034f ? Vec{0.12f, 0.14f, 0.17f} : Vec(0.85f); s.roughness = 0.18f; }
      else if (reflector < 0.052f) { s.metal = true; s.albedo = 0.8f; s.roughness = 0.28f; }
      else if (r.edge < 0.022f && ax > 0.70f) { s.albedo = 0.75f; }
      else { s.metal = true; s.albedo = 0.30f + 0.35f * noise2(ax * 38 + 9, y * 24 + 50, 4); s.roughness = 0.30f; }
      if (projector < 0.034f || reflector < 0.034f) { s.glow = Vec{1.0f, 0.93f, 0.78f} * 5; }
      break;
    }
    case Part::TailLamp: {
      s.coat = 1;
      s.roughness = 0.4f;
      s.albedo = r.edge < 0.005f ? Vec(0.03f) : Vec{0.40f, 0.018f, 0.014f};
      float bar = std::abs(r.edge - 0.024f);
      if (bar < 0.008f) { s.albedo = {0.62f, 0.05f, 0.04f}; }
      s.glow = Vec{1.0f, 0.045f, 0.025f} * (bar < 0.010f ? 1.7f : 0.55f);
      break;
    }
    case Part::Intake: s.albedo = 0.015f; s.roughness = 0.4f; break;
    default: s.albedo = 0.014f; s.roughness = 0.35f; s.specular = 0.04f; break;
  }
  // Panes the mesh could not give to a glass material (their black printed border).
  if (r.part == Part::Windscreen || r.part == Part::RearGlass || r.part == Part::SideGlass) { s.albedo = 0.008f; s.coat = 1; }
}

void addSkin(Mesh& mesh) {
  constexpr int across = 460, along = 1000;
  uint32_t base = uint32_t(mesh.verts.size());
  auto point = [](float u, float v) {
    float y = body::kNose * 0.9999f * std::sin((v - 0.5f) * kPi), w = body::halfWidth(y) * 0.9995f;
    float x = w * std::sin((u - 0.5f) * kPi);
    return Vec{x, y, body::height(x, y)};
  };
  addSheet(mesh, across, along, kSkin, point);
  // Give whole panes to real glass, so the cabin shows through.
  for (size_t t = 0; t < mesh.triangles(); t++) {
    if (mesh.index[t * 3] < base) { continue; }
    Vec p = (mesh.verts[mesh.index[t * 3]].p + mesh.verts[mesh.index[t * 3 + 1]].p + mesh.verts[mesh.index[t * 3 + 2]].p) / 3;
    body::Region r = body::regionAt(p.x, p.y);
    if (r.part == body::Part::Windscreen && r.edge > 0.022f) { mesh.triMaterial[t] = kGlassFront; }
    if (r.part == body::Part::RearGlass && r.edge > 0.014f) { mesh.triMaterial[t] = kGlassSide; }
    if (r.part == body::Part::SideGlass && r.edge > 0.006f) { mesh.triMaterial[t] = kGlassSide; }
  }
  // Sides below the widest point, tucked in towards the sills.
  addSheet(mesh, 600, 8, kPaint, [&](float u, float v) {
    float a = u * 2 * kPi, y = body::kNose * 0.9999f * std::sin(a), w = body::halfWidth(y) * 0.9995f * (std::cos(a) < 0 ? -1.f : 1.f);
    return Vec{w * (1 - 0.05f * v * v), y * (1 - 0.02f * v * v), mix(body::height(w, y), 0.20f, v)};
  });
}

void addCabin(Mesh& mesh) {
  // Floor and inner sides, so nothing below shows.
  addSheet(mesh, 1, 1, kUnder, [](float u, float v) { return Vec{mix(-0.74f, 0.74f, u), mix(-1.62f, 1.2f, v), 0.42f}; });
  // Dashboard: a long pillow with a lower shelf running up to the screen.
  addEllipsoid(mesh, {0, 0.56f, 0.80f}, {0.70f, 0.20f, 0.155f}, kPlastic, 0.45f);
  addEllipsoid(mesh, {0, 0.80f, 0.80f}, {0.66f, 0.22f, 0.12f}, kPlastic, 0.5f);
  // Right-hand drive.
  std::vector<Vec> rim;
  for (int i = 0; i <= 40; i++) { float a = i * 2 * kPi / 40; rim.push_back({0.35f + 0.185f * std::cos(a), 0.22f + 0.165f * std::sin(a), 0.93f + 0.085f * std::sin(a)}); }
  addTube(mesh, rim, 0.016f, kPlastic);
  addEllipsoid(mesh, {0.35f, 0.22f, 0.92f}, {0.075f, 0.065f, 0.03f}, kPlastic, 0.7f, 16);
  addTube(mesh, {{0.18f, 0.21f, 0.92f}, {0.52f, 0.21f, 0.92f}}, 0.014f, kPlastic);
  for (float side : {-0.36f, 0.36f}) {
    addEllipsoid(mesh, {side, -0.10f, 0.58f}, {0.25f, 0.27f, 0.10f}, kSeat, 0.55f);
    for (int i = 0; i < 7; i++) {
      float t = i / 6.f;
      addEllipsoid(mesh, {side, -0.36f - 0.17f * t, 0.62f + 0.50f * t}, {0.245f - 0.04f * t * t, 0.075f, 0.085f}, kSeat, 0.6f, 14);
    }
    addEllipsoid(mesh, {side, -0.555f, 1.235f}, {0.135f, 0.055f, 0.085f}, kSeat, 0.65f, 18);
    addEllipsoid(mesh, {side, -1.40f, 1.12f}, {0.13f, 0.05f, 0.07f}, kSeat, 0.65f, 16);
  }
  addEllipsoid(mesh, {0, -0.98f, 0.58f}, {0.64f, 0.27f, 0.10f}, kSeat, 0.4f);
  addEllipsoid(mesh, {0, -1.32f, 0.86f}, {0.63f, 0.10f, 0.24f}, kSeat, 0.4f);
  addEllipsoid(mesh, {0, -1.62f, 0.96f}, {0.60f, 0.21f, 0.03f}, kPlastic, 0.3f);
  // Mirror and its foot behind the screen.
  addEllipsoid(mesh, {0, 0.24f, 1.335f}, {0.115f, 0.018f, 0.032f}, kPlastic, 0.6f, 14);
}

void addFittings(Mesh& mesh) {
  auto onSkin = [](float x, float y, float lift) { return Vec{x, y, body::height(x, y) + lift}; };
  auto wiper = [&](Point foot, Point tip, float bladeLow, float bladeHigh) {
    std::vector<Vec> arm, blade;
    for (int i = 0; i <= 12; i++) {
      float t = i / 12.f, b = mix(bladeLow, bladeHigh, t);
      arm.push_back(onSkin(mix(foot.x, tip.x, t * 0.62f), mix(foot.y, tip.y, t * 0.62f), 0.018f));
      blade.push_back(onSkin(mix(foot.x, tip.x, b), mix(foot.y, tip.y, b) - 0.012f, 0.010f));
    }
    addTube(mesh, arm, 0.0065f, kPlastic, 8);
    addTube(mesh, blade, 0.0060f, kRubber, 8);
  };
  wiper({0.50f, 0.860f}, {-0.12f, 0.895f}, 0.16f, 1.0f);
  wiper({-0.10f, 0.985f}, {-0.60f, 0.745f}, 0.14f, 1.0f);
  wiper({0.0f, -1.715f}, {0.30f, -1.665f}, 0.12f, 1.0f);

  for (float side : {-1.f, 1.f}) {
    // Door mirror: a swept shell on a black foot, with a black lower half.
    addSheet(mesh, 40, 24, kPaint, [&](float u, float v) {
      float a = u * 2 * kPi, b = (v - 0.5f) * kPi, c = std::pow(std::max(std::cos(b), 0.f), 0.7f);
      float out = std::copysign(std::pow(std::abs(std::cos(a)), 0.72f), std::cos(a)) * c, fore = std::copysign(std::pow(std::abs(std::sin(a)), 0.8f), std::sin(a)) * c;
      return Vec{side * (0.925f + 0.108f * out), 0.625f + (fore > 0 ? 0.080f : 0.035f) * fore - 0.035f * out, 1.02f + 0.068f * std::sin(b)};
    });
    addTube(mesh, {{side * 0.76f, 0.665f, 0.965f}, {side * 0.86f, 0.650f, 0.985f}}, {0.030f, 0.022f}, kPlastic);
    for (float y : {0.02f, -0.86f}) {
      addTube(mesh, bend({{side * 0.842f, y + 0.10f, 0.85f}, {side * 0.858f, y + 0.07f, 0.855f}, {side * 0.858f, y - 0.07f, 0.855f}, {side * 0.842f, y - 0.10f, 0.85f}}, 5), 0.012f, kPaint, 10);
    }
    for (float y : {1.16f, -1.29f}) {
      addWheel(mesh, {side * 0.745f, y, 0.295f}, {{-0.09f, 0.17f}, {-0.09f, 0.27f}, {-0.075f, 0.292f}, {0, 0.295f}, {0.075f, 0.292f}, {0.09f, 0.27f}, {0.09f, 0.17f}}, kRubber);
    }
  }
  // Fin aerial at the back of the roof.
  addSheet(mesh, 24, 16, kPlastic, [&](float u, float v) {
    float a = u * 2 * kPi, c = std::cos(a), s = std::sin(a);
    float width = (1 - v) * (1 - v * 0.3f);
    return Vec{0.030f * s * width * (1 - 0.35f * c), -1.27f + 0.072f * c * (1 - v * 0.75f) - 0.045f * v, body::height(0, -1.27f) - 0.006f + 0.058f * std::sin(v * kPi / 2)};
  });
}
}  // namespace

MeshPtr makeCar() {
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.resize(9);
  mesh->materials[kSkin].shade = shadeSkin;
  mesh->materials[kGlassFront] = paint::glass({0.66f, 0.72f, 0.69f});
  mesh->materials[kGlassSide] = paint::glass({0.42f, 0.47f, 0.45f});
  mesh->materials[kUnder] = paint::plain(0.03f, 0.9f);
  mesh->materials[kSeat] = paint::plain({0.17f, 0.165f, 0.16f}, 0.9f);
  mesh->materials[kPlastic] = paint::plain(0.022f, 0.55f);
  mesh->materials[kRubber] = paint::plain(0.016f, 0.8f);
  mesh->materials[kPaint] = paint::lacquer(kWhite);
  mesh->materials[kChrome] = paint::metal(0.7f, 0.2f);
  addSkin(*mesh);
  addCabin(*mesh);
  addFittings(*mesh);
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
