#pragma once
#include "render.h"

/** A square of country that wraps on all four sides. */
struct Land {
  Scene scene;
  float size;
};
enum class Country { Green, Dry, Vines, Lawn, Stubble };
Land makeFields(Country country, float size, int seed);
/** Closed canopy on a hillside. */
Land makeForest(float size, int seed);
Land makeSea(float size, int seed);

/** Long pieces that wrap one way and end raggedly the other, to hide where two grounds meet. */
Scene makeTreeline(float length, int seed);
Scene makeRidge(float length, int seed);
/** Boulders below a sea wall with surf breaking on them. The water is on the side `seaward` points to. */
Scene makeShore(float length, Vec seaward, int seed);
