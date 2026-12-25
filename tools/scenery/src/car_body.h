#pragma once
#include "shapes.h"

/**
 * The skin of a small hatchback, 3.86 x 1.73 x 1.52 m, as heights over a plan.
 * Seen from straight above a car has no overhangs that matter, so one height per point is
 * enough, and the panels, glass and lamps are regions of the same plan.
 */
namespace body {
constexpr float kNose = 1.93f, kTail = -1.93f;

float halfWidth(float y);
float height(float x, float y);

enum class Part { Panel, Windscreen, SideGlass, RearGlass, BlackTrim, Headlamp, TailLamp, Intake };
struct Region {
  Part part;
  float edge;  // metres inside the region's edge
};
Region regionAt(float x, float y);

/** 1 in the middle of a gap between two panels, 0 a few millimetres away. */
float shutLine(float x, float y);
}  // namespace body
