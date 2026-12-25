#include <OpenImageDenoise/oidn.hpp>
#include <cstdio>
#include <cstdlib>
#include "render.h"

namespace {
constexpr int kMargin = 96;

/** Works on copies padded with their own far side, so a tile still meets itself afterwards. */
class Denoiser {
 public:
  Denoiser(const Film& film, const View& view) : film(film), padX(view.wrapX ? kMargin : 0), padY(view.wrapY ? kMargin : 0), w(film.w + 2 * padX), h(film.h + 2 * padY) {
    device.commit();
  }

  /** Colour is weighted by how much of the pixel it fills, or the emptiness beside an edge would bleed into it. */
  void light(Image& image) {
    Image colour = padded([&](size_t i) { return image.px[i] * film.cover[i]; });
    Image albedo = padded([&](size_t i) { return film.albedo.px[i] * film.cover[i]; }), normal = padded([&](size_t i) { return film.normal.px[i] * film.cover[i]; });
    run(colour, &albedo, &normal);
    each([&](size_t i, size_t from) { if (film.cover[i] > 0) { image.px[i] = max(colour.px[from], Vec(0.f)) / film.cover[i]; } });
  }

  void masks(std::vector<float>& one, std::vector<float>& two) {
    Image both = padded([&](size_t i) { return Vec{one[i], two[i], 1} * (1 - film.cover[i]); });
    run(both, nullptr, nullptr);
    each([&](size_t i, size_t from) {
      float open = 1 - film.cover[i];
      if (open > 0.02f) { one[i] = saturate(both.px[from].x / open); two[i] = saturate(both.px[from].y / open); }
    });
  }

 private:
  const Film& film;
  int padX, padY, w, h;
  oidn::DeviceRef device = oidn::newDevice(oidn::DeviceType::CPU);

  template <class Value>
  Image padded(Value value) const {
    Image out(w, h);
    for (int y = 0; y < h; y++) {
      for (int x = 0; x < w; x++) { out.at(x, y) = value(size_t((y - padY + film.h) % film.h) * film.w + (x - padX + film.w) % film.w); }
    }
    return out;
  }
  template <class Visit>
  void each(Visit visit) const {
    for (int y = 0; y < film.h; y++) {
      for (int x = 0; x < film.w; x++) { visit(size_t(y) * film.w + x, size_t(y + padY) * w + x + padX); }
    }
  }

  void run(Image& image, Image* albedo, Image* normal) {
    static_assert(sizeof(Vec) == 3 * sizeof(float));
    auto share = [&](Image& i) { return device.newBuffer(i.px.data(), i.px.size() * sizeof(Vec)); };
    oidn::BufferRef pixels = share(image);
    oidn::FilterRef filter = device.newFilter("RT");
    filter.setImage("color", pixels, oidn::Format::Float3, w, h);
    filter.setImage("output", pixels, oidn::Format::Float3, w, h);
    if (albedo) {
      filter.setImage("albedo", share(*albedo), oidn::Format::Float3, w, h);
      filter.setImage("normal", share(*normal), oidn::Format::Float3, w, h);
      filter.set("hdr", true);
    }
    filter.commit();
    filter.execute();
    const char* problem;
    if (device.getError(problem) != oidn::Error::None) { std::fprintf(stderr, "denoiser: %s\n", problem); std::exit(1); }
  }
};
}  // namespace

void denoise(Film& film, const View& view) {
  Denoiser denoiser(film, view);
  if (!view.shadowOnly) { for (Image* image : {&film.sun, &film.sky, &film.lamp}) { denoiser.light(*image); } }
  if (view.cutOut) { denoiser.masks(film.sunSeen, film.skySeen); }
}
