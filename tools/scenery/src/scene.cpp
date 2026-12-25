#include "scene.h"
#include <thread>

void Mesh::tri(uint32_t a, uint32_t b, uint32_t c, int material) {
  index.insert(index.end(), {a, b, c});
  triMaterial.push_back(uint16_t(material));
}

void Mesh::smoothNormals() {
  for (Vertex& v : verts) { v.n = {}; }
  for (size_t t = 0; t < triangles(); t++) {
    Vertex *a = &verts[index[t * 3]], *b = &verts[index[t * 3 + 1]], *c = &verts[index[t * 3 + 2]];
    Vec n = cross(b->p - a->p, c->p - a->p);
    a->n += n; b->n += n; c->n += n;
  }
  for (Vertex& v : verts) { v.n = normalize(v.n); }
}

void Mesh::append(const Mesh& other, Vec offset, float scale) {
  uint32_t base = uint32_t(verts.size());
  int firstMaterial = int(materials.size());
  for (Vertex v : other.verts) { v.p = v.p * scale + offset; verts.push_back(v); }
  for (uint32_t i : other.index) { index.push_back(base + i); }
  for (uint16_t m : other.triMaterial) { triMaterial.push_back(uint16_t(firstMaterial + m)); }
  materials.insert(materials.end(), other.materials.begin(), other.materials.end());
}

bool Mesh::cutOut(uint32_t t, float u, float v) const {
  const Material& m = materials[triMaterial[t]];
  if (!m.mask) { return false; }
  const Vertex &a = verts[index[t * 3]], &b = verts[index[t * 3 + 1]], &c = verts[index[t * 3 + 2]];
  float w = 1 - u - v;
  static thread_local Rng rng(uint32_t(std::hash<std::thread::id>{}(std::this_thread::get_id())));
  return m.mask->sample(a.u * w + b.u * u + c.u * v, a.v * w + b.v * u + c.v * v).x < (m.sheer ? rng() : 0.5f);
}

Vertex Mesh::interpolate(const Hit& hit) const {
  const Vertex &a = verts[index[hit.tri * 3]], &b = verts[index[hit.tri * 3 + 1]], &c = verts[index[hit.tri * 3 + 2]];
  float w = 1 - hit.u - hit.v;
  return {a.p * w + b.p * hit.u + c.p * hit.v, normalize(a.n * w + b.n * hit.u + c.n * hit.v),
          a.u * w + b.u * hit.u + c.u * hit.v, a.v * w + b.v * hit.u + c.v * hit.v};
}

Instance place(MeshPtr mesh, Vec at, float turn, float scale, float tilt, float tiltTowards) {
  Instance i;
  // Tilt about a level axis, then turn about the vertical.
  Vec axis{-std::sin(tiltTowards), std::cos(tiltTowards), 0};
  auto rotate = [](Vec v, Vec k, float a) { return v * std::cos(a) + cross(k, v) * std::sin(a) + k * (dot(k, v) * (1 - std::cos(a))); };
  auto column = [&](Vec v) { return rotate(rotate(v, {0, 0, 1}, turn), axis, tilt); };
  Vec x = column({1, 0, 0}), y = column({0, 1, 0}), z = column({0, 0, 1});
  i.x = x * scale; i.y = y * scale; i.z = z * scale;
  i.ix = x / scale; i.iy = y / scale; i.iz = z / scale;
  i.origin = at;
  Vec lo = mesh->nodes[0].lo, hi = mesh->nodes[0].hi;
  i.lo = 1e30f; i.hi = -1e30f;
  for (int k = 0; k < 8; k++) {
    Vec p = i.point({k & 1 ? hi.x : lo.x, k & 2 ? hi.y : lo.y, k & 4 ? hi.z : lo.z});
    i.lo = min(i.lo, p); i.hi = max(i.hi, p);
  }
  i.mesh = std::move(mesh);
  return i;
}

Vec Scene::surfaceAt(const Ray& ray, const Hit& hit, Surface& out, Vec& geometric) const {
  const Instance& i = instances[hit.instance];
  const Mesh& mesh = *i.mesh;
  Vertex at = mesh.interpolate(hit);
  const Material& m = mesh.materials[mesh.triMaterial[hit.tri]];
  out = m.base;
  out.normal = at.n;
  if (m.map) { out.albedo = m.map->sample(at.u, at.v); }
  if (m.shade) { m.shade(at, out); }
  out.albedo *= i.tone;
  Vec a = mesh.verts[mesh.index[hit.tri * 3]].p;
  geometric = i.normal(normalize(cross(mesh.verts[mesh.index[hit.tri * 3 + 1]].p - a, mesh.verts[mesh.index[hit.tri * 3 + 2]].p - a)));
  out.normal = i.normal(out.normal);
  if (dot(geometric, ray.d) > 0) { geometric = -geometric; }
  if (dot(out.normal, geometric) < 0) { out.normal = -out.normal; }
  return ray.o + ray.d * hit.t;
}
