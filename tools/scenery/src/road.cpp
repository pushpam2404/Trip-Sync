#include "road.h"
#include "grade.h"

namespace {
uint8_t byte(float v) { return uint8_t(std::lround(saturate(v) * 255)); }

/** Candela of one dipped lamp, `right` and `up` in degrees off its axis. */
float lampIntensity(float right, float up) {
  float wide = std::exp(-std::pow(right / 19, 2.f)), hot = std::exp(-std::pow((right + 1.5f) / 7, 2.f));
  // Below the cut-off the light fades slowly towards the bumper; above it there is next to none.
  float below = smoothstep(0.4f, -0.6f, up), fade = std::exp(up / 24), throwFar = std::exp(up / 2.6f);
  return below * (0.55f * wide * fade + 1.2f * hot * throwFar);
}
}  // namespace

Picture makeTar(int size, Vec mean, float contrast) {
  ImagePtr aerial = loadImage("assets/aerial_asphalt_01/diff.jpg"), close = loadImage("assets/asphalt_02/diff.jpg");
  Picture raw(size, size);
  for (int y = 0; y < size; y++) {
    for (int x = 0; x < size; x++) {
      Vec sum = 0;
      for (int j = 0; j < 3; j++) {
        for (int i = 0; i < 3; i++) {
          float u = (x + (i + 0.5f) / 3) / size, v = (y + (j + 0.5f) / 3) / size;
          sum += aerial->sample(u, v) / 9 * 0.5f + close->sample(u * 2 + 0.3f, v * 2) / 9 * 0.5f;
        }
      }
      Vec c = develop(sum, 1);
      uint8_t* p = raw.at(x, y);
      p[0] = byte(c.x); p[1] = byte(c.y); p[2] = byte(c.z); p[3] = 255;
    }
  }
  return levelled(raw, mean, contrast);
}

Picture makeShoulder(int width, int height, float metresPerPixel, float light) {
  ImagePtr gravel = loadImage("assets/gravel_ground_01/diff.jpg"), dirt = loadImage("assets/dirt_aerial_03/diff.jpg");
  Vec gravelMean = gravel->mean(), dirtMean = dirt->mean();
  Picture out(width, height);
  float tall = height * metresPerPixel, wide = width * metresPerPixel;
  int period = std::max(1, int(tall));
  for (int y = 0; y < height; y++) {
    for (int x = 0; x < width; x++) {
      Vec colour = 0;
      float alpha = 0;
      for (int k = 0; k < 9; k++) {
        float mx = (x + (k % 3 + 0.5f) / 3) * metresPerPixel, my = (y + (k / 3 + 0.5f) / 3) * metresPerPixel;
        float s = my / tall * period;  // whole waves down the strip
        float out01 = 1 - mx / wide + 0.34f * (fbm(3.7f, s, 3, 5, period) - 0.5f);
        float grain = 0.50f * noise2(mx * 15, my / tall * std::round(tall * 15), 6, int(std::round(tall * 15))) + 0.50f * fbm(mx * 4, s * 4, 3, 7, period * 4);
        float here = smoothstep(-0.13f, 0.16f, 1.22f - 1.15f * out01 - grain * 0.95f);
        // Spills onto the tar in the last hand's width.
        here *= smoothstep(-0.02f, 0.10f, out01 - 0.10f + 0.22f * (grain - 0.4f));
        colour += (gravel->sample(mx / 2, my / tall * std::max(1.f, std::round(tall / 2))) / luminance(gravelMean) * 0.5f + dirt->sample(mx / 8, my / tall * std::max(1.f, std::round(tall / 8))) / luminance(dirtMean) * 0.5f) * Vec{0.120f, 0.100f, 0.078f} * (0.6f + 0.8f * grain) / 9;
        alpha += here / 9;
      }
      Vec c = develop(mix(Vec(luminance(colour)), colour, 0.55f) * light, 1);
      uint8_t* p = out.at(x, y);
      p[0] = byte(c.x); p[1] = byte(c.y); p[2] = byte(c.z); p[3] = byte(alpha);
    }
  }
  return out;
}

Picture mirrored(const Picture& p) {
  Picture out(p.w, p.h);
  for (int y = 0; y < p.h; y++) {
    for (int x = 0; x < p.w; x++) { std::copy_n(&p.px[(size_t(y) * p.w + x) * 4], 4, out.at(p.w - 1 - x, y)); }
  }
  return out;
}

Picture makeGravel(int size, float metresPerPixel, float cover) {
  ImagePtr gravel = loadImage("assets/gravel_ground_01/diff.jpg");
  float mean = luminance(gravel->mean()), span = size * metresPerPixel;
  int fine = 2 * int(std::round(span * 7)), coarse = int(std::round(span * 3));
  Picture out(size, size);
  for (int y = 0; y < size; y++) {
    for (int x = 0; x < size; x++) {
      Vec colour = 0;
      float alpha = 0;
      for (int k = 0; k < 9; k++) {
        float u = (x + (k % 3 + 0.5f) / 3) / size, v = (y + (k / 3 + 0.5f) / 3) / size;
        float grain = 0.55f * fbm(u * fine * 0.5f, v * fine * 0.5f, 3, 6, fine / 2) + 0.45f * fbm(u * coarse, v * coarse, 3, 7, coarse);
        colour += gravel->sample(u * 2, v * 2) / mean * Vec{0.125f, 0.103f, 0.078f} * (0.6f + 0.8f * grain) / 9;
        alpha += smoothstep(-0.14f, 0.16f, 0.24f + 0.52f * cover - grain) / 9;
      }
      Vec c = develop(colour, 1);
      uint8_t* p = out.at(x, y);
      p[0] = byte(c.x); p[1] = byte(c.y); p[2] = byte(c.z); p[3] = byte(alpha);
    }
  }
  return out;
}

Picture makeWornPaint(int size, Vec colour) {
  Picture out(size, size);
  for (int y = 0; y < size; y++) {
    for (int x = 0; x < size; x++) {
      float u = float(x) / size, v = float(y) / size;
      float wear = 0.6f * fbm(u * 60, v * 60, 3, 12, 60) + 0.4f * fbm(u * 5, v * 5, 3, 13, 5);
      uint8_t* p = out.at(x, y);
      for (int k = 0; k < 3; k++) { p[k] = byte(colour[k]); }
      p[3] = byte(mix(0.96f, 0.35f, smoothstep(0.56f, 0.70f, wear)));
    }
  }
  return out;
}

Picture makeBeam(int width, int height, float metresPerPixel, bool pair) {
  constexpr float kHeight = 0.66f, kDip = 1.0f;
  Picture out(width, height);
  Rng rng(4);
  for (int y = 0; y < height; y++) {
    for (int x = 0; x < width; x++) {
      float ahead = (height - y - 0.5f) * metresPerPixel, across = (x + 0.5f - width * 0.5f) * metresPerPixel, lux = 0;
      for (float lamp : {-0.62f, 0.62f}) {
        float dx = across - (pair ? lamp : 0), ground = std::hypot(dx, ahead), d2 = ground * ground + kHeight * kHeight;
        float right = std::atan2(dx, ahead + 0.25f) * 180 / kPi, up = -std::atan2(kHeight, ground) * 180 / kPi + kDip;
        lux += lampIntensity(right, up) / std::pow(d2, 0.62f) * std::sqrt(kHeight / std::sqrt(d2));
      }
      // Fades out before the picture ends, and never so bright that white words on the road get lost.
      lux *= smoothstep(1.0f, 0.55f, ahead / (height * metresPerPixel)) * smoothstep(1.0f, 0.6f, std::abs(across) / (width * 0.5f * metresPerPixel)) * smoothstep(-0.05f, 0.25f, ahead);
      float alpha = 0.34f * (1 - std::exp(-lux * 11.0f)) + (rng() - 0.5f) / 255;
      uint8_t* p = out.at(x, y);
      p[0] = 255; p[1] = 236; p[2] = 196; p[3] = byte(alpha);
    }
  }
  return out;
}
