#pragma once
#include <initializer_list>
#include <vector>
#include "scene.h"

struct Point { float x, y; };

/** Smooth curve through points sorted by x; flat beyond the ends. Never overshoots. */
struct Curve {
  std::vector<Point> points;
  std::vector<float> slopes;
  Curve(std::initializer_list<Point> p);
  float operator()(float x) const;
};

float smoothMin(float a, float b, float k);
inline float smoothMax(float a, float b, float k) { return -smoothMin(-a, -b, k); }
/** Distance to a polygon's edge, negative inside. */
float polygonDistance(const std::vector<Point>& polygon, float x, float y);
float segmentDistance(float x, float y, Point a, Point b);
/** The same line with its corners flowing into each other; `rounded` closes it into an outline. */
std::vector<Point> flowing(const std::vector<Point>& chain);
std::vector<Point> rounded(const std::vector<Point>& polygon);
/** Distance to a chain of segments. */
float lineDistance(const std::vector<Point>& chain, float x, float y);

// Solids are added to `mesh` with the given material number.
void addEllipsoid(Mesh& mesh, Vec centre, Vec radius, int material, float power = 1, int detail = 32);
/** A box with rounded edges; `power` below 1 on an ellipsoid gives the pillow shape of seats and tanks. */
void addBox(Mesh& mesh, Vec lo, Vec hi, int material);
/** A round bar through points, with a radius at each. */
void addTube(Mesh& mesh, const std::vector<Vec>& path, const std::vector<float>& radius, int material, int sides = 14);
inline void addTube(Mesh& mesh, const std::vector<Vec>& path, float radius, int material, int sides = 14) { addTube(mesh, path, std::vector<float>(path.size(), radius), material, sides); }
/** A smooth path through a few points. */
std::vector<Vec> bend(const std::vector<Vec>& points, int steps = 10);
/** Spins an outline (distance along the axle, radius) about an axle lying along x. */
void addWheel(Mesh& mesh, Vec centre, const std::vector<Point>& outline, int material, int sides = 64);
/** A grid of points joined into a surface. */
template <class F>
void addSheet(Mesh& mesh, int across, int along, int material, F at) {
  uint32_t base = uint32_t(mesh.verts.size());
  for (int j = 0; j <= along; j++) {
    for (int i = 0; i <= across; i++) {
      float u = float(i) / across, v = float(j) / along;
      mesh.verts.push_back({at(u, v), {}, u, v});
    }
  }
  for (int j = 0; j < along; j++) {
    for (int i = 0; i < across; i++) {
      uint32_t a = base + j * (across + 1) + i, b = a + across + 1;
      mesh.tri(a, a + 1, b + 1, material);
      mesh.tri(a, b + 1, b, material);
    }
  }
}
