#include "render.h"
#include <atomic>
#include <cstdio>
#include <thread>

namespace {
constexpr int kThreads = 6;
constexpr int kBounces = 7;
constexpr float kSunRadius = 0.0065f;  // a touch wider than the real sun: haze softens shadow edges
constexpr float kFireflyLimit = 3;

struct Light { Vec sun, sky, lamp, albedo, normal; };

Vec reflect(Vec d, Vec n) { return d - n * (2 * dot(d, n)); }
float schlick(float f0, float c) { return f0 + (1 - f0) * std::pow(1 - saturate(c), 5.f); }

/** Microfacet highlight (GGX) of a directional light, times the cosine. */
float highlight(Vec n, Vec v, Vec l, float roughness) {
  float a = std::max(roughness * roughness, 0.0025f), a2 = a * a;
  Vec h = normalize(v + l);
  float nh = saturate(dot(n, h)), nl = saturate(dot(n, l)), nv = std::max(dot(n, v), 1e-3f);
  float d = a2 / (kPi * std::pow(nh * nh * (a2 - 1) + 1, 2.f));
  float g = 0.5f / (nl * std::sqrt(nv * nv * (1 - a2) + a2) + nv * std::sqrt(nl * nl * (1 - a2) + a2) + 1e-6f);
  return d * g * nl;
}

Vec facet(Vec n, float roughness, Rng& rng) {
  float a = roughness * roughness, u = rng(), phi = 2 * kPi * rng();
  float c = std::sqrt((1 - u) / (1 + (a * a - 1) * u)), s = std::sqrt(std::max(0.f, 1 - c * c));
  return Frame(n).toWorld({s * std::cos(phi), s * std::sin(phi), c});
}

class Tracer {
 public:
  Tracer(const Scene& scene, const Sky& sky, const View& view) : scene(scene), sky(sky), view(view), sunDir(sky.sunDirection(view.sunTurn)) {}

  /** What is left of light coming from `d` after glass, or nothing if something solid is in the way. */
  Vec clear(Vec p, Vec d) const {
    Vec left = 1;
    for (int i = 0; i < 6; i++) {
      Hit hit;
      Ray ray{p + d * 1e-3f, d};
      if (!scene.intersect(ray, hit)) { return left; }
      Surface s;
      Vec g;
      p = scene.surfaceAt(ray, hit, s, g);
      if (!s.glass) { return 0; }
      left *= s.tint * (1 - schlick(s.specular, -dot(s.normal, d)));
    }
    return 0;
  }

  Vec towardsSun(Rng& rng) const {
    float r = kSunRadius * std::sqrt(rng()), phi = 2 * kPi * rng();
    return normalize(Frame(sunDir).toWorld({r * std::cos(phi), r * std::sin(phi), 1}));
  }

  /** Follows one path; returns false when it falls straight through to the see-through ground. */
  bool trace(Ray ray, Rng& rng, Light& out, Vec& groundPoint) const {
    Vec carry = 1;
    bool subject = false;
    for (int bounce = 0; bounce < kBounces; bounce++) {
      Hit hit;
      bool found = scene.intersect(ray, hit);
      if (view.cutOut && ray.d.z < 0) {
        float t = -ray.o.z / ray.d.z;
        if (t > 0 && t < hit.t) {
          Vec p = ray.o + ray.d * t;
          if (!subject) { groundPoint = p; return false; }
          Surface tar;
          tar.albedo = view.ground;
          tar.normal = {0, 0, 1};
          if (!scatter(p, tar, {0, 0, 1}, ray, carry, out, rng, bounce)) { return true; }
          continue;
        }
      }
      if (!found) {
        add(out.sky, carry * sky.radiance(ray.d), bounce);
        return true;
      }
      Surface s;
      Vec geometric;
      Vec p = scene.surfaceAt(ray, hit, s, geometric);
      if (!subject) { out.albedo += s.albedo; out.normal += s.normal; }
      subject = true;
      if (!scatter(p, s, geometric, ray, carry, out, rng, bounce)) { return true; }
    }
    return true;
  }

  void groundShadow(Vec p, Rng& rng, float& sun, float& skyLeft) const {
    sun = luminance(clear(p, towardsSun(rng)));
    skyLeft = luminance(clear(p, cosineSample({0, 0, 1}, rng)));
  }

 private:
  const Scene& scene;
  const Sky& sky;
  const View& view;
  Vec sunDir;

  static void add(Vec& to, Vec light, int bounce) {
    float peak = maxComponent(light);
    to += bounce && peak > kFireflyLimit ? light * (kFireflyLimit / peak) : light;
  }

  /** Adds direct sunlight, then picks where the path goes next. False ends it. */
  bool scatter(Vec p, const Surface& s, Vec geometric, Ray& ray, Vec& carry, Light& out, Rng& rng, int bounce) const {
    if (maxComponent(s.glow) > 0) { add(out.lamp, carry * s.glow, bounce); }
    Vec v = -ray.d;
    float nv = std::max(dot(s.normal, v), 0.02f);
    float coat = s.coat > 0 ? s.coat * schlick(0.04f, nv) : 0;
    float gloss = s.metal ? 1.f : schlick(s.specular, nv) * (1 - 0.6f * s.roughness);

    Vec l = towardsSun(rng);
    float nl = dot(s.normal, l);
    Vec h = normalize(v + l);
    Vec direct = 0;
    if (nl > 0 && dot(geometric, l) > 0) {
      if (!s.metal && !s.glass) { direct += s.albedo * ((1 - s.leaf) * (1 - gloss) * nl / kPi); }
      Vec f = s.metal ? s.albedo + (Vec(1) - s.albedo) * std::pow(1 - saturate(dot(h, v)), 5.f) : Vec(schlick(s.specular, dot(h, v)));
      direct += f * highlight(s.normal, v, l, std::max(s.roughness, s.glass ? 0.07f : 0.1f));
      if (s.coat > 0) { direct = direct * (1 - coat) + Vec(s.coat * schlick(0.04f, dot(h, v)) * highlight(s.normal, v, l, 0.07f)); }
    } else if (s.leaf > 0) {
      direct = s.albedo * (s.leaf * std::abs(nl) / kPi);
    }
    if (maxComponent(direct) > 1e-5f) { add(out.sun, carry * direct * kPi * clear(p, l), bounce); }

    if (bounce > 2) {
      float keep = std::min(0.95f, maxComponent(carry));
      if (rng() > keep) { return false; }
      carry *= 1 / keep;
    }
    auto go = [&](Vec d) { ray = {p + d * 1e-3f, d}; return true; };
    if (coat > 0 && rng() < coat) {
      Vec d = reflect(ray.d, facet(s.normal, 0.03f, rng));
      return dot(d, geometric) > 0 && go(d);
    }
    if (s.metal || rng() < gloss) {
      Vec d = reflect(ray.d, facet(s.normal, s.roughness, rng));
      if (dot(d, geometric) <= 0) { return false; }
      if (s.metal) { carry *= s.albedo; }
      return go(d);
    }
    if (s.glass) { carry *= s.tint; return go(ray.d); }
    carry *= s.albedo;
    bool through = s.leaf > 0 && rng() < s.leaf;
    Vec side = through ? -s.normal : s.normal;
    Vec d = cosineSample(side, rng);
    if ((dot(d, geometric) > 0) == through) { return false; }
    return go(d);
  }
};
}  // namespace

Sky::Sky(const std::string& path) : map(loadImage(path, false)) {
  // The scan holds the sun itself; it is lit separately, so cap it here, then level the brightness.
  auto capped = std::make_shared<Image>(*map);
  double sum = 0, weight = 0;
  for (int y = 0; y < capped->h / 2; y++) {
    float up = std::cos((y + 0.5f) / capped->h * kPi), solid = std::sin((y + 0.5f) / capped->h * kPi);
    for (int x = 0; x < capped->w; x++) {
      Vec& c = capped->at(x, y);
      float peak = maxComponent(c);
      if (peak > 2.5f) { c = c * (2.5f / peak); }
      sum += luminance(c) * up * solid;
      weight += up * solid;
    }
  }
  map = capped;
  scale = float(weight / sum);
}

Vec Sky::sunDirection(float turn) const {
  // High in the north-west, so every shadow falls down and to the right.
  float elevation = 50 * kPi / 180, bearing = (132 + turn) * kPi / 180;
  return {std::cos(elevation) * std::cos(bearing), std::cos(elevation) * std::sin(bearing), std::sin(elevation)};
}

Vec Sky::radiance(Vec d) const {
  float up = std::asin(std::clamp(d.z, -1.f, 1.f)) / kPi;  // -0.5 .. 0.5
  Vec land{0.17f, 0.18f, 0.13f};
  // Trees and buildings hide the horizon; glossy paint picks up that dark band.
  float horizon = smoothstep(0.02f, 0.07f, up);
  if (horizon <= 0) { return land; }
  float u = std::atan2(d.y, d.x) / (2 * kPi) + 0.5f;
  return mix(land, map->sample(u, 0.5f - up) * scale, horizon);
}

Film render(const Scene& scene, const Sky& sky, const View& view) {
  int w = int(std::lround(view.width * view.pixelsPerMetre)), h = int(std::lround(view.height * view.pixelsPerMetre));
  size_t n = size_t(w) * h;
  Film film{w, h, {w, h}, {w, h}, {w, h}, {w, h}, {w, h}, std::vector<float>(n), std::vector<float>(n, 1), std::vector<float>(n, 1)};
  Tracer tracer(scene, sky, view);
  std::atomic<int> next = 0;
  auto work = [&] {
    for (int y; (y = next++) < h;) {
      for (int x = 0; x < w; x++) {
        Rng rng(uint32_t(y) * 100003u + uint32_t(x));
        Light sum;
        float cover = 0, sun = 0, skyLeft = 0;
        for (int s = 0; s < view.samples; s++) {
          // A slightly wide pixel, as a lens gives: razor-sharp edges look computed.
          float px = x + 0.5f + (rng() + rng() - 1) * 0.95f, py = y + 0.5f + (rng() + rng() - 1) * 0.95f;
          Ray ray{{view.left + px / view.pixelsPerMetre, view.bottom + view.height - py / view.pixelsPerMetre, 200}, {0, 0, -1}};
          Vec ground;
          if (view.shadowOnly) {
            ground = {ray.o.x, ray.o.y, 0};
          } else if (tracer.trace(ray, rng, sum, ground)) { cover++; continue; }
          float a, b;
          tracer.groundShadow(ground, rng, a, b);
          sun += a;
          skyLeft += b;
        }
        size_t i = size_t(y) * w + x;
        float open = view.samples - cover;
        // Light is averaged over the covered part only, which is what straight alpha needs.
        if (cover > 0) { film.sun.px[i] = sum.sun / cover; film.sky.px[i] = sum.sky / cover; film.lamp.px[i] = sum.lamp / cover; film.albedo.px[i] = sum.albedo / cover; film.normal.px[i] = sum.normal / cover; }
        if (open > 0) { film.sunSeen[i] = sun / open; film.skySeen[i] = skyLeft / open; }
        film.cover[i] = cover / view.samples;
      }
    }
  };
  std::vector<std::thread> threads;
  for (int i = 0; i < kThreads; i++) { threads.emplace_back(work); }
  for (std::thread& t : threads) { t.join(); }
  denoise(film, view);
  return film;
}
