#include "models.h"
#include "shapes.h"

namespace {
/** One leaf: a strip that arches from its root, `fold`ed along the middle. */
void addLeaf(Mesh& mesh, Vec root, float bearing, float rise, float size, float width, float bow, int steps, float shape) {
  Vec out{std::cos(bearing), std::sin(bearing), 0}, across{-out.y, out.x, 0};
  uint32_t base = uint32_t(mesh.verts.size());
  for (int s = 0; s <= steps; s++) {
    float q = float(s) / steps, w = width * 0.5f * (shape > 0 ? std::pow(std::sin(kPi * mix(0.06f, 0.99f, q)), shape) : 1 - q * q) + width * 0.02f;
    Vec p = root + out * (size * q * std::cos(rise)) + Vec{0, 0, size * (q * std::sin(rise) - bow * q * q)};
    mesh.verts.push_back({p + across * w + Vec{0, 0, w * 0.35f}, {}});
    mesh.verts.push_back({p, {}});
    mesh.verts.push_back({p - across * w + Vec{0, 0, w * 0.35f}, {}});
    if (!s) { continue; }
    uint32_t b = base + s * 3;
    for (uint32_t k : {0u, 1u}) { mesh.tri(b - 3 + k, b - 2 + k, b + 1 + k, 0); mesh.tri(b - 3 + k, b + 1 + k, b + k, 0); }
  }
}

std::shared_ptr<Mesh> leafy(Vec albedo) {
  auto mesh = std::make_shared<Mesh>();
  mesh->materials.push_back(paint::plain(albedo, 0.45f));
  mesh->materials[0].base.leaf = 0.4f;
  return mesh;
}

MeshPtr finish(std::shared_ptr<Mesh> mesh) {
  mesh->smoothNormals();
  mesh->build();
  return mesh;
}
}  // namespace

MeshPtr makeTuft(int seed, float height, Vec albedo) {
  auto mesh = leafy(albedo);
  Rng rng(uint32_t(seed) * 31 + 3);
  for (int i = 0; i < 46; i++) {
    float a = rng() * 2 * kPi, r = 0.55f * height * std::sqrt(rng());
    addLeaf(*mesh, {r * std::cos(a), r * std::sin(a), 0}, rng() * 2 * kPi, 0.75f + 0.7f * rng(), height * (0.6f + 0.6f * rng()), height * 0.055f, 0.25f + 0.5f * rng(), 3, 0);
  }
  return finish(mesh);
}

MeshPtr makeScrub(int seed, float radius, float height, Vec albedo) {
  auto mesh = leafy(albedo);
  Rng rng(uint32_t(seed) * 53 + 11);
  // A few stems, each with a crown of its own, leaning out of a common root.
  int stems = 4 + int(rng() * 4);
  for (int k = 0; k < stems; k++) {
    float b = rng() * 2 * kPi, reach = radius * (k ? 0.35f + 0.35f * rng() : 0.f), r = radius * (0.30f + 0.32f * rng()), top = height * (0.55f + 0.45f * rng());
    for (int i = 0; i < 190; i++) {
      float a = rng() * 2 * kPi, t = std::sqrt(rng()), ragged = 1 + 0.55f * (rng() - 0.5f), leaf = radius * (0.09f + 0.09f * rng());
      float z = top * (0.45f + 0.55f * std::sqrt(std::max(0.f, 1 - t * t))) * (0.75f + 0.35f * rng());
      addLeaf(*mesh, {reach * std::cos(b) + r * t * ragged * std::cos(a), reach * std::sin(b) + r * t * ragged * std::sin(a), z}, rng() * 2 * kPi, 0.9f - 1.0f * t + 0.6f * (rng() - 0.5f), leaf, leaf * 0.5f, 0.25f, 3, 0.7f);
    }
  }
  return finish(mesh);
}

MeshPtr makeBush(int seed, int leaves, float radius, float height, float leafSize, Vec albedo) {
  auto mesh = leafy(albedo);
  Rng rng(uint32_t(seed) * 91 + 7);
  for (int i = 0; i < leaves; i++) {
    float a = rng() * 2 * kPi, t = std::sqrt(rng()), z = height * (0.35f + 0.65f * std::sqrt(std::max(0.f, 1 - t * t)) * (0.7f + 0.3f * rng()));
    float bearing = a + (rng() - 0.5f) * 1.6f;
    addLeaf(*mesh, {radius * t * 0.85f * std::cos(a), radius * t * 0.85f * std::sin(a), z}, bearing, 0.5f - 0.7f * t + 0.3f * rng(), leafSize * (0.7f + 0.6f * rng()), leafSize * 0.62f, 0.25f, 4, 0.7f);
  }
  return finish(mesh);
}
