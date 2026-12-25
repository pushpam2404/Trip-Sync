#include "grade.h"

const TimeOfDay kDay{{0.94f, 0.88f, 0.79f}, {0.30f, 0.285f, 0.275f}, 0.02f, 1.0f};
const TimeOfDay kDusk{{0.46f, 0.285f, 0.165f}, {0.115f, 0.110f, 0.135f}, 0.35f, 1.0f};
const TimeOfDay kNight{{0.046f, 0.058f, 0.080f}, {0.017f, 0.022f, 0.030f}, 1.0f, 1.0f};

Vec develop(Vec light, float exposure) {
  auto curve = [&](float x) {
    x = std::max(0.f, x * exposure);
    // Lifts the middle and rolls off softly near white, as a camera's own curve does.
    float y = 2.2f * x / (1 + 1.28f * x);
    y = std::min(y, 1.f);
    return y <= 0.0031308f ? 12.92f * y : 1.055f * std::pow(y, 1 / 2.4f) - 0.055f;
  };
  return {curve(light.x), curve(light.y), curve(light.z)};
}

namespace {
uint8_t byte(float v) { return uint8_t(std::lround(saturate(v) * 255)); }

/** Shares of the ground's light from sun and sky, for multiplying shadows. */
struct Shares { float sun, sky; };
Shares shares(const TimeOfDay& t) {
  float a = luminance(t.sun) * 0.766f, b = luminance(t.sky);
  return {a / (a + b), b / (a + b)};
}
/** How dark a shadow's black must be on screen to scale linear light by `left`. */
float shadowAlpha(float left) { return 1 - std::pow(std::max(left, 0.f), 1 / 2.2f); }
}  // namespace

Picture subject(const Film& f, const TimeOfDay& t, bool contact, bool cast) {
  Picture out(f.w, f.h);
  Shares part = shares(t);
  for (size_t i = 0; i < f.cover.size(); i++) {
    Vec c = develop(f.sun.px[i] * t.sun + f.sky.px[i] * t.sky + f.lamp.px[i] * t.lamp, t.exposure);
    float sunLeft = cast ? f.sunSeen[i] : 1, skyLeft = contact ? f.skySeen[i] : 1;
    float cover = f.cover[i], shade = (1 - cover) * shadowAlpha(part.sun * sunLeft + part.sky * skyLeft);
    float alpha = cover + shade;
    if (shade < 0.004f && cover == 0) { continue; }
    float k = cover / alpha;
    uint8_t* p = &out.px[i * 4];
    p[0] = byte(c.x * k); p[1] = byte(c.y * k); p[2] = byte(c.z * k); p[3] = byte(alpha);
  }
  return out;
}

Picture sunShadow(const Film& f, const TimeOfDay& t) {
  Picture out(f.w, f.h);
  Shares part = shares(t);
  for (size_t i = 0; i < f.cover.size(); i++) {
    // Divided by what the contact shadow already took, so the two layers multiply back to the truth.
    float base = part.sun + part.sky * f.skySeen[i];
    float left = (part.sun * f.sunSeen[i] + part.sky * f.skySeen[i]) / base;
    out.px[i * 4 + 3] = byte(shadowAlpha(left) * (f.cover[i] > 0.98f ? 1.f : 1.f));
  }
  return out;
}

Picture shrink(const Picture& p, int n) {
  Picture out(p.w / n, p.h / n);
  for (int y = 0; y < out.h; y++) {
    for (int x = 0; x < out.w; x++) {
      float sum[4] = {};
      for (int j = 0; j < n; j++) {
        for (int i = 0; i < n; i++) {
          const uint8_t* s = &p.px[(size_t(y * n + j) * p.w + x * n + i) * 4];
          for (int k = 0; k < 3; k++) { sum[k] += s[k] * s[3]; }
          sum[3] += s[3];
        }
      }
      uint8_t* d = out.at(x, y);
      for (int k = 0; k < 3; k++) { d[k] = sum[3] > 0 ? uint8_t(sum[k] / sum[3] + 0.5f) : 0; }
      d[3] = uint8_t(sum[3] / (n * n) + 0.5f);
    }
  }
  return out;
}

Picture levelled(const Picture& p, Vec mean, float contrast) {
  double sum[3] = {};
  for (size_t i = 0; i < p.px.size(); i += 4) { for (int k = 0; k < 3; k++) { sum[k] += p.px[i + k]; } }
  Picture out = p;
  for (size_t i = 0; i < p.px.size(); i += 4) {
    for (int k = 0; k < 3; k++) { out.px[i + k] = byte(mean[k] + (p.px[i + k] - float(sum[k] / (p.px.size() / 4))) / 255.f * contrast); }
  }
  return out;
}
