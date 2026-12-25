#pragma once
#include "render.h"

/** How much of each light there is, and its colour. The one place that decides what time it is. */
struct TimeOfDay {
  Vec sun, sky, lamp;
  float exposure;
};
extern const TimeOfDay kDay, kDusk, kNight;

/** Light to 8-bit colour through one film curve, so every picture matches. */
Vec develop(Vec light, float exposure);

/** The subject alone. `contact` keeps the soft shadow the sky leaves under it, `cast` the sun's shadow. */
Picture subject(const Film& film, const TimeOfDay& time, bool contact, bool cast);
/** Only the sun's shadow, to be laid under the subject and turned separately. */
Picture sunShadow(const Film& film, const TimeOfDay& time);
/** Pulls a texture to a given average (0..1 on screen) and a gentler contrast, for ground that has words on it. */
Picture levelled(const Picture& p, Vec mean, float contrast);
Picture shrink(const Picture& p, int factor);
