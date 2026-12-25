#include "shapes.h"

Curve::Curve(std::initializer_list<Point> p) : points(p), slopes(p.size()) {
  size_t n = points.size();
  auto secant = [&](size_t i) { return (points[i + 1].y - points[i].y) / (points[i + 1].x - points[i].x); };
  for (size_t i = 0; i < n; i++) {
    if (i == 0 || i == n - 1) { slopes[i] = secant(i ? n - 2 : 0); continue; }
    float a = secant(i - 1), b = secant(i);
    slopes[i] = a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }
}

float Curve::operator()(float x) const {
  if (x <= points.front().x) { return points.front().y; }
  if (x >= points.back().x) { return points.back().y; }
  size_t i = 0;
  while (x > points[i + 1].x) { i++; }
  float w = points[i + 1].x - points[i].x, t = (x - points[i].x) / w, t2 = t * t, t3 = t2 * t;
  return points[i].y * (2 * t3 - 3 * t2 + 1) + slopes[i] * w * (t3 - 2 * t2 + t) + points[i + 1].y * (3 * t2 - 2 * t3) + slopes[i + 1] * w * (t3 - t2);
}

float smoothMin(float a, float b, float k) {
  float h = std::max(k - std::abs(a - b), 0.f) / k;
  return std::min(a, b) - h * h * k * 0.25f;
}

float segmentDistance(float x, float y, Point a, Point b) {
  float dx = b.x - a.x, dy = b.y - a.y;
  float t = saturate(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy + 1e-12f));
  return std::hypot(x - a.x - dx * t, y - a.y - dy * t);
}

float lineDistance(const std::vector<Point>& chain, float x, float y) {
  float d = 1e9f;
  for (size_t i = 0; i + 1 < chain.size(); i++) { d = std::min(d, segmentDistance(x, y, chain[i], chain[i + 1])); }
  return d;
}

float polygonDistance(const std::vector<Point>& p, float x, float y) {
  float d = 1e9f;
  bool inside = false;
  for (size_t i = 0, j = p.size() - 1; i < p.size(); j = i++) {
    d = std::min(d, segmentDistance(x, y, p[i], p[j]));
    if ((p[i].y > y) != (p[j].y > y) && x < (p[j].x - p[i].x) * (y - p[i].y) / (p[j].y - p[i].y) + p[i].x) { inside = !inside; }
  }
  return inside ? -d : d;
}

void addEllipsoid(Mesh& mesh, Vec c, Vec r, int material, float power, int detail) {
  auto bent = [power](float v) { return std::copysign(std::pow(std::abs(v), power), v); };
  addSheet(mesh, detail * 2, detail, material, [&](float u, float v) {
    float a = u * 2 * kPi, b = (v - 0.5f) * kPi;
    return c + r * Vec{bent(std::cos(b)) * bent(std::cos(a)), bent(std::cos(b)) * bent(std::sin(a)), bent(std::sin(b))};
  });
}

void addBox(Mesh& mesh, Vec lo, Vec hi, int material) {
  for (int axis = 0; axis < 3; axis++) {
    for (int side = 0; side < 2; side++) {
      addSheet(mesh, 1, 1, material, [&](float u, float v) {
        if (!side) { std::swap(u, v); }
        float c[3];
        c[axis] = float(side);
        c[(axis + 1) % 3] = u;
        c[(axis + 2) % 3] = v;
        return lo + (hi - lo) * Vec{c[0], c[1], c[2]};
      });
    }
  }
}

void addTube(Mesh& mesh, const std::vector<Vec>& path, const std::vector<float>& radius, int material, int sides) {
  int last = int(path.size()) - 1;
  // One extra ring at each end closes the bar.
  addSheet(mesh, sides, last + 2, material, [&](float u, float v) {
    int ring = int(std::lround(v * (last + 2))) - 1, i = std::clamp(ring, 0, last);
    Vec d = normalize(path[std::min(i + 1, last)] - path[std::max(i - 1, 0)]);
    Vec side = normalize(cross(d, std::abs(d.z) > 0.9f ? Vec{1, 0, 0} : Vec{0, 0, 1})), up = cross(side, d);
    float r = ring == i ? radius[i] : 0, a = u * 2 * kPi;
    return path[i] + (side * std::cos(a) + up * std::sin(a)) * r;
  });
}

std::vector<Vec> bend(const std::vector<Vec>& p, int steps) {
  std::vector<Vec> out;
  int n = int(p.size());
  for (int i = 0; i + 1 < n; i++) {
    Vec a = p[std::max(i - 1, 0)], b = p[i], c = p[i + 1], d = p[std::min(i + 2, n - 1)];
    for (int s = 0; s < steps; s++) {
      float t = float(s) / steps;
      out.push_back((b * 2 + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * (t * t) + (b * 3 - a - c * 3 + d) * (t * t * t)) * 0.5f);
    }
  }
  out.push_back(p.back());
  return out;
}

void addWheel(Mesh& mesh, Vec c, const std::vector<Point>& outline, int material, int sides) {
  int last = int(outline.size()) - 1;
  addSheet(mesh, sides, last, material, [&](float u, float v) {
    Point p = outline[std::lround(v * last)];
    float a = u * 2 * kPi;
    return c + Vec{p.x, p.y * std::cos(a), p.y * std::sin(a)};
  });
}

std::vector<Point> flowing(const std::vector<Point>& chain) {
  std::vector<Vec> in;
  for (Point p : chain) { in.push_back({p.x, p.y, 0}); }
  std::vector<Point> out;
  for (Vec p : bend(in, 5)) { out.push_back({p.x, p.y}); }
  return out;
}

std::vector<Point> rounded(const std::vector<Point>& polygon) {
  // Run past the join on both sides, then keep one full lap.
  std::vector<Point> lap = polygon;
  lap.insert(lap.begin(), polygon.back());
  lap.push_back(polygon[0]);
  lap.push_back(polygon[1]);
  std::vector<Point> all = flowing(lap);
  return {all.begin() + 5, all.end() - 6};
}
