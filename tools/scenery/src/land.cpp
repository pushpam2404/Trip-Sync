#include "land.h"
#include "models.h"
#include "shapes.h"
#include "sow.h"

namespace {
enum class Crop { Ploughed, Rows, YoungRows, Grass, Stubble, DryGrass, Vines };

struct Plot {
  Crop crop;
  bool turned;      // rows run across instead of along
  float spacing;
  Vec tone;
  float edge;       // metres to the nearest bund
  float u, v;       // position in the warped field grid
};

/** Smallholdings: bands of uneven depth, each cut into uneven plots, all pulled out of square. */
class FieldPlan {
 public:
  FieldPlan(Country country, float size, int seed) : country(country), size(size), seed(seed) {
    bands = cut(size, country == Country::Vines ? 26 : 15, seed);
    for (size_t i = 0; i < bands.size(); i++) { cells.push_back(cut(size, country == Country::Vines ? 34 : 19, seed + 17 * int(i + 1))); }
  }

  Plot at(float x, float y) const {
    float k = 2 / size;  // two waves across the tile
    float u = x + 7.0f * (fbm(x * k, y * k, 2, seed + 1, 2) - 0.5f), v = y + 9.0f * (fbm(x * k, y * k, 2, seed + 2, 2) - 0.5f);
    u = wrap(u + 0.10f * (noise2(x * 1.0f, y * 1.0f, seed, int(size)) - 0.5f));
    v = wrap(v);
    auto [band, edgeV] = find(bands, v);
    float shift = size * hash2(band, 5, seed);
    auto [cell, edgeU] = find(cells[band], wrap(u + shift));
    Plot p{Crop::Grass, hash2(band, cell, seed + 3) < 0.4f, 0.7f, 1, std::min(edgeU, edgeV), u, v};
    float pick = hash2(band, cell, seed + 4), shade = hash2(band, cell, seed + 5);
    p.tone = Vec(0.85f + 0.3f * shade);
    switch (country) {
      case Country::Green:
        p.crop = pick < 0.34f ? Crop::Rows : pick < 0.52f ? Crop::YoungRows : pick < 0.68f ? Crop::Ploughed : pick < 0.88f ? Crop::Grass : Crop::Stubble;
        p.spacing = shade < 0.5f ? 0.62f : 0.85f;
        break;
      case Country::Dry:
        p.crop = pick < 0.30f ? Crop::Stubble : pick < 0.55f ? Crop::DryGrass : pick < 0.78f ? Crop::Ploughed : Crop::YoungRows;
        p.spacing = 0.8f;
        break;
      case Country::Vines: p.crop = pick < 0.88f ? Crop::Vines : Crop::Ploughed; p.spacing = 2.4f; p.turned = pick > 0.55f; break;
      case Country::Lawn: p.crop = Crop::Grass; p.edge = 99; p.tone = 1; break;
      case Country::Stubble: p.crop = Crop::DryGrass; p.edge = 99; p.tone = 1; break;
    }
    return p;
  }

  float wrap(float a) const { return a - size * std::floor(a / size); }

  Country country;
  float size;
  int seed;

 private:
  std::vector<float> bands;
  std::vector<std::vector<float>> cells;

  static std::vector<float> cut(float size, float typical, int seed) {
    int n = std::max(2, int(std::lround(size / typical)));
    std::vector<float> at;
    for (int i = 0; i < n; i++) { at.push_back(size * (i + 0.55f * hash2(i, 9, seed)) / n); }
    return at;
  }
  std::pair<int, float> find(const std::vector<float>& cuts, float a) const {
    int n = int(cuts.size()), i = n - 1;
    while (i >= 0 && cuts[i] > a) { i--; }
    float low = i < 0 ? cuts[n - 1] - size : cuts[i], high = i == n - 1 ? cuts[0] + size : cuts[i + 1];
    return {i < 0 ? n - 1 : i, std::min(a - low, high - a)};
  }
};

/** A scan repeated a whole number of times across the tile, so it still wraps. */
Vec scan(const ImagePtr& map, float x, float y, float size, int times) { return map->sample(x / size * times, y / size * times); }

struct Soils {
  ImagePtr mud = loadImage("assets/brown_mud_dry/diff.jpg"), dirt = loadImage("assets/dirt_aerial_03/diff.jpg"), grass = loadImage("assets/aerial_grass_rock/diff.jpg");
  Vec mudMean = mud->mean(), dirtMean = dirt->mean(), grassMean = grass->mean();
};

float rowPhase(const Plot& p) { return (p.turned ? p.v : p.u) / p.spacing; }

float heightAt(const FieldPlan& plan, float x, float y) {
  Plot p = plan.at(x, y);
  float z = 0.05f * fbm(x, y, 3, 60, int(plan.size));
  if (p.crop == Crop::Ploughed) { z += 0.055f * std::sin(rowPhase({p.crop, p.turned, 0.55f, 1, 0, p.u, p.v}) * 2 * kPi) + 0.07f * fbm(x * 5, y * 5, 2, 61, int(plan.size) * 5); }
  if (p.crop == Crop::Rows || p.crop == Crop::YoungRows) { z += 0.04f * std::cos(rowPhase(p) * 2 * kPi); }
  float b = p.edge / 0.38f;
  return z + 0.24f * std::exp(-b * b);
}

MeshPtr makeGround(const FieldPlan& plan) {
  auto mesh = std::make_shared<Mesh>();
  float margin = 2, step = 0.075f, span = plan.size + 2 * margin;
  int n = int(span / step);
  addSheet(*mesh, n, n, 0, [&](float u, float v) { float x = u * span - margin, y = v * span - margin; return Vec{x, y, heightAt(plan, x, y)}; });
  auto soils = std::make_shared<Soils>();
  mesh->materials.push_back(paint::plain(0.2f, 0.95f));
  mesh->materials[0].shade = [plan, soils](const Vertex& at, Surface& s) {
    float x = at.p.x, y = at.p.y, size = plan.size;
    int whole = int(size);
    Plot p = plan.at(x, y);
    Vec mud = scan(soils->mud, x, y, size, std::max(1, whole / 5)) / luminance(soils->mudMean);
    Vec dirt = scan(soils->dirt, x, y, size, std::max(1, whole / 9)) / luminance(soils->dirtMean);
    Vec grass = scan(soils->grass, x, y, size, std::max(1, whole / 12)) / luminance(soils->grassMean);
    float patch = fbm(x * 0.25f, y * 0.25f, 4, 62, std::max(1, whole / 4));
    // Black cotton soil and red laterite, the two soils of the Deccan.
    Vec earth = mix(Vec{0.105f, 0.078f, 0.056f}, Vec{0.185f, 0.128f, 0.085f}, smoothstep(0.35f, 0.65f, patch)) * mix(mud, dirt, 0.5f);
    Vec green = grass * Vec{0.105f, 0.120f, 0.050f}, straw = grass * Vec{0.235f, 0.190f, 0.105f};
    switch (p.crop) {
      case Crop::Ploughed: s.albedo = earth * p.tone * 0.95f; break;
      case Crop::Rows: case Crop::YoungRows: s.albedo = earth; break;
      case Crop::Vines: s.albedo = mix(earth * 1.15f, green, 0.35f * patch); break;
      case Crop::Grass: s.albedo = mix(green, earth, 0.35f); break;
      default: s.albedo = mix(straw, earth, 0.35f); break;
    }
    float bund = smoothstep(0.55f, 0.20f, p.edge + 0.25f * (patch - 0.5f));
    s.albedo = mix(s.albedo, mix(earth * 1.25f, plan.country == Country::Dry ? straw : green, 0.4f), bund);
  };
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}

}  // namespace

Land makeFields(Country country, float size, int seed) {
  Land land{{}, size};
  FieldPlan plan(country, size, seed);
  land.scene.add(place(makeGround(plan), {}));

  std::vector<MeshPtr> grass, straw, crop, vine, scrub;
  for (int i = 0; i < 6; i++) {
    grass.push_back(makeTuft(i, 0.20f, {0.115f, 0.165f, 0.040f}));
    straw.push_back(makeTuft(i + 20, 0.18f, {0.33f, 0.270f, 0.165f}));
    crop.push_back(makeBush(i + 40, 70, 0.26f, 0.30f, 0.13f, {0.115f, 0.165f, 0.028f}));
    vine.push_back(makeBush(i + 60, 260, 0.62f, 0.55f, 0.15f, {0.105f, 0.150f, 0.026f}));
    scrub.push_back(makeBush(i + 80, 320, 0.55f, 0.65f, 0.09f, {0.090f, 0.115f, 0.030f}));
  }
  auto pick = [](const std::vector<MeshPtr>& from, Rng& rng) { return from[size_t(rng() * from.size()) % from.size()]; };
  int whole = int(size);
  bool lawn = country == Country::Lawn, stubble = country == Country::Stubble;

  // Grasses: thick in pasture, thin on the bunds, sparse weeds between rows.
  sow(land, lawn || stubble ? 0.115f : 0.15f, seed + 1, 0.5f, [&](float x, float y, Rng& rng, Instance& out) {
    Plot p = plan.at(x, y);
    float patch = fbm(x * 0.5f, y * 0.5f, 3, 63, std::max(1, whole / 2));
    bool bund = p.edge < 0.55f;
    float chance = bund ? 0.55f : p.crop == Crop::Grass || p.crop == Crop::DryGrass ? 0.55f + 0.5f * patch : p.crop == Crop::Vines ? 0.30f * patch : p.crop == Crop::Ploughed ? 0.02f : 0.06f;
    if (p.crop == Crop::Stubble && !bund) {
      float phase = rowPhase({p.crop, p.turned, 0.32f, 1, 0, p.u, p.v});
      chance = std::abs(phase - std::round(phase)) < 0.2f ? 0.95f : 0.1f;
    }
    if (rng() > chance) { return false; }
    bool dry = p.crop == Crop::Stubble || p.crop == Crop::DryGrass || country == Country::Dry || rng() < 0.12f + 0.25f * (1 - patch);
    if (lawn) { dry = rng() < 0.10f; }
    if (p.crop == Crop::DryGrass) { dry = rng() < 0.55f + 0.7f * patch; }
    out = place(pick(dry ? straw : grass, rng), {x, y, heightAt(plan, x, y) - 0.01f}, rng() * 6.28f, 0.65f + 0.6f * rng());
    out.tone = p.tone * mix(Vec{0.85f, 0.9f, 0.8f}, Vec{1.2f, 1.1f, 1.0f}, patch) * (0.85f + 0.3f * rng());
    return true;
  });
  // Crops in rows, with gaps where seed failed.
  sow(land, 0.16f, seed + 2, 1.2f, [&](float x, float y, Rng& rng, Instance& out) {
    Plot p = plan.at(x, y);
    if (p.edge < 0.75f) { return false; }
    float phase = rowPhase(p), off = std::abs(phase - std::round(phase)) * p.spacing;
    float patch = fbm(x * 0.33f, y * 0.33f, 3, 64, std::max(1, whole / 3));
    if (p.crop == Crop::Vines) {
      if (off > 0.10f || rng() > 0.90f || patch < 0.25f) { return false; }
      out = place(pick(vine, rng), {x, y, 1.0f + 0.35f * rng()}, rng() * 6.28f, 0.75f + 0.45f * rng());
    } else if (p.crop == Crop::Rows || p.crop == Crop::YoungRows) {
      bool young = p.crop == Crop::YoungRows;
      if (off > 0.09f || rng() > 0.85f || patch < 0.24f) { return false; }
      out = place(pick(crop, rng), {x, y, heightAt(plan, x, y) - 0.05f}, rng() * 6.28f, (young ? 0.42f : 0.95f) * (0.75f + 0.5f * rng()) * mix(0.75f, 1.2f, patch));
    } else { return false; }
    out.tone = p.tone * mix(Vec{1.25f, 1.1f, 0.9f}, Vec{0.85f, 1.0f, 0.85f}, patch) * (0.8f + 0.4f * rng());
    return true;
  });
  // Scrub along the bunds.
  if (!lawn && !stubble) {
    sow(land, 0.8f, seed + 3, 2.0f, [&](float x, float y, Rng& rng, Instance& out) {
      Plot p = plan.at(x, y);
      if (p.edge > 0.7f || rng() > 0.55f * smoothstep(0.42f, 0.62f, fbm(x * 0.2f, y * 0.2f, 2, 65, std::max(1, whole / 5)))) { return false; }
      out = place(pick(scrub, rng), {x, y, heightAt(plan, x, y) - 0.1f}, rng() * 6.28f, 0.6f + 1.3f * rng() * rng());
      out.tone = Vec{1.f, 1.f, 1.f} * (0.7f + 0.7f * rng());
      return true;
    });
  }
  land.scene.build();
  return land;
}
