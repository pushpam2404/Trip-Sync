#pragma once
#include <string>
#include "scene.h"

/** Straight-down view of a rectangle of ground, in metres. North (+y) is up. */
struct View {
  float left, bottom, width, height;
  float pixelsPerMetre;
  int samples = 64;
  /** The ground at z = 0 is see-through and only collects shadow, for sprites. */
  bool cutOut = true;
  /** Light bounced off the unseen ground onto the undersides of things. */
  Vec ground = {0.1f, 0.1f, 0.1f};
  /** The sprite's own turn: 180 for a car driving down the page under the same sun. */
  float sunTurn = 0;
  /** Which way the picture repeats; the denoiser has to see past the border there. */
  bool wrapX = false, wrapY = false;
  /** Leaves the subject out of the picture and keeps the whole of its shadow, the part under it too. */
  bool shadowOnly = false;
};

/** One render keeps the light of the sun, the sky and lamps apart, so day and night are relights of the same picture. */
struct Film {
  int w, h;
  Image sun, sky, lamp;
  Image albedo, normal;                 // what the eye meets first, to guide the denoiser
  std::vector<float> cover;             // how much of the pixel the subject fills
  std::vector<float> sunSeen, skySeen;  // how much of each still reaches the ground, 1 = no shadow
};

struct Sky {
  explicit Sky(const std::string& path);
  Vec radiance(Vec direction) const;
  Vec sunDirection(float turn) const;
 private:
  ImagePtr map;
  float scale;
};

/** Traces the scene and takes the grain out. */
Film render(const Scene& scene, const Sky& sky, const View& view);
void denoise(Film& film, const View& view);
