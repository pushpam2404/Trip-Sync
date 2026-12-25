#include "car_body.h"

namespace body {
namespace {
constexpr float kBase = 0.845f;

/** Where the plan starts closing towards the nose or the tail, 0..1 along that stretch. */
float closing(float y) { return y > 1.22f ? (y - 1.22f) / (kNose - 1.22f) : y < -1.46f ? (-1.46f - y) / (-1.46f - kTail) : 0; }

struct Cabin { float windscreen, roof, rear, side, top; };

Cabin cabinAt(float x, float y) {
  static const Curve belt{{-1.78f, 0.66f}, {-1.45f, 0.715f}, {-0.6f, 0.765f}, {0.2f, 0.77f}, {0.75f, 0.735f}, {1.0f, 0.70f}};
  static const Curve roofLine{{-1.75f, 1.425f}, {-1.45f, 1.462f}, {-0.9f, 1.502f}, {-0.35f, 1.52f}, {0.1f, 1.497f}, {0.4f, 1.45f}};
  float ax = std::abs(x);
  Cabin c;
  float bow = ax / 0.7f;
  float cowl = 1.02f - 0.30f * bow * bow, up = cowl - y;
  c.windscreen = 0.985f + up * 0.60f - 0.035f * up * up;
  c.roof = roofLine(y) - 0.050f * (ax / 0.56f) * (ax / 0.56f);
  float tail = -1.755f + 0.11f * bow * bow;
  c.rear = 1.02f + (y - tail) * 1.75f;
  float in = belt(y) - ax;
  c.side = 0.985f + in * 2.75f - 1.6f * in * std::abs(in);
  c.top = smoothMin(smoothMin(c.windscreen, c.roof, 0.045f), smoothMin(c.side, c.rear, 0.06f), 0.055f);
  // Two shallow pressed ribs stiffen the roof.
  float rib = (ax - 0.27f) / 0.022f;
  c.top -= 0.006f * std::exp(-rib * rib) * smoothstep(0.02f, -0.10f, y) * smoothstep(-1.40f, -1.25f, y);
  return c;
}

float lowerBody(float x, float y) {
  static const Curve spine{{-1.93f, 0.68f}, {-1.880f, 0.72f}, {-1.865f, 0.76f}, {-1.81f, 0.90f}, {-1.77f, 0.965f}, {-1.72f, 0.985f}, {-1.4f, 0.995f}, {0.7f, 0.995f}, {0.95f, 0.985f}, {1.25f, 0.945f}, {1.55f, 0.885f}, {1.78f, 0.80f}, {1.93f, 0.70f}};
  float ax = std::abs(x), w = halfWidth(y);
  float across = ax / std::max(w, 0.05f);
  float z = spine(y) - 0.045f * across * across;
  // Two creases run from the lamps to the screen pillars; the bonnet between them stands a little proud.
  float crease = 0.36f + 0.20f * smoothstep(1.75f, 0.85f, y);
  float bonnet = smoothstep(0.80f, 1.0f, y) * smoothstep(1.86f, 1.55f, y);
  z += bonnet * 0.016f * smoothstep(crease + 0.028f, crease - 0.012f, ax);
  // Front wings rise over the wheels.
  float wing = (y - 1.16f) / 0.42f, over = (ax - 0.70f) / 0.10f;
  z += 0.020f * std::exp(-wing * wing - over * over);
  // Rounded away towards the outline: tight along the doors, generous at nose and tail.
  float t = closing(y);
  float inward = w - ax;
  if (t > 0) {
    float limit = y > 0 ? kNose - 1.22f : -1.46f - kTail;
    float q = std::pow(across * w / kBase, 2.7f) + std::pow(t, 3.2f);
    float gx = 2.7f * std::pow(ax / kBase + 1e-4f, 1.7f) / kBase, gy = 3.2f * std::pow(t, 2.2f) / limit;
    inward = std::max(0.f, 1 - q) / std::max(std::hypot(gx, gy), 0.4f);
  }
  float r = mix(0.085f, y > 0 ? 0.20f : 0.12f, smoothstep(0.1f, 0.8f, t));
  float low = mix(0.60f, 0.52f, smoothstep(0.1f, 0.8f, t));
  float u = saturate(inward / r);
  z = low + (z - low) * std::sqrt(std::max(0.f, 1 - (1 - u) * (1 - u)));
  // The pressed line along the shoulder of the doors.
  float door = smoothstep(1.35f, 1.1f, y) * smoothstep(-1.55f, -1.3f, y);
  return z + door * 0.007f * smoothstep(0.050f, 0.058f, inward);
}

const std::vector<Point> kHeadlamp = rounded({{0.45f, 1.800f}, {0.56f, 1.735f}, {0.665f, 1.60f}, {0.735f, 1.40f}, {0.772f, 1.24f}, {0.800f, 1.25f}, {0.822f, 1.42f}, {0.790f, 1.62f}, {0.70f, 1.765f}, {0.58f, 1.852f}, {0.48f, 1.872f}});
const std::vector<Point> kTailLamp = rounded({{0.60f, -1.862f}, {0.655f, -1.76f}, {0.715f, -1.62f}, {0.745f, -1.47f}, {0.775f, -1.40f}, {0.812f, -1.45f}, {0.812f, -1.62f}, {0.765f, -1.77f}, {0.69f, -1.865f}, {0.62f, -1.89f}});
}  // namespace

float halfWidth(float y) {
  auto arch = [y](float axle) { float d = (y - axle) / 0.36f; return 0.020f * std::exp(-d * d); };
  float w = kBase + arch(1.16f) + arch(-1.29f);
  float t = std::min(closing(y), 1.f);
  return w * std::pow(std::max(0.f, 1 - std::pow(t, 3.2f)), 1 / 2.7f);
}

float height(float x, float y) { return smoothMax(lowerBody(x, y), cabinAt(x, y).top, 0.022f); }

Region regionAt(float x, float y) {
  float ax = std::abs(x);
  float head = -polygonDistance(kHeadlamp, ax, y), tail = -polygonDistance(kTailLamp, ax, y);
  if (head > 0) { return {Part::Headlamp, head}; }
  if (tail > 0) { return {Part::TailLamp, tail}; }
  Cabin c = cabinAt(x, y);
  float base = lowerBody(x, y);
  // Each pane is where its own plane is the lowest of the cabin's; the margins to the others round its corners.
  float screen = smoothMin(smoothMin((c.roof - c.windscreen) / 0.55f, (c.side - c.windscreen) / 2.4f - 0.018f, 0.10f), (c.windscreen - base) / 0.6f - 0.012f, 0.05f);
  if (screen > 0) { return {Part::Windscreen, screen}; }
  float back = smoothMin(smoothMin((c.roof - c.rear) / 1.5f - 0.004f, (c.side - c.rear) / 2.6f - 0.045f, 0.06f), (c.rear - base) / 1.5f - 0.012f, 0.04f);
  if (back > 0) { return {Part::RearGlass, back}; }
  // Side windows: from the screen pillar to a quarter light that tapers behind the back door.
  float slope = 2.3f;
  float pane = smoothMin((c.roof - c.side) / slope - 0.010f, (c.side - 1.0f) / slope - 0.004f, 0.02f);
  float ends = std::min((c.windscreen - c.side) / 0.9f - 0.045f, y + 1.30f + (c.side - 1.2f) * 0.35f);
  float side = smoothMin(pane, ends, 0.03f);
  if (side > 0) { return std::abs(y + 0.27f) < 0.045f ? Region{Part::BlackTrim, side} : Region{Part::SideGlass, side}; }
  if (side > -0.010f && c.side > 0.99f) { return {Part::BlackTrim, 0}; }
  // Plastic tray under the wipers.
  if (y > 0.62f && screen > -0.036f && c.windscreen - base < 0.012f) { return {Part::BlackTrim, 0}; }
  if (ax < 0.40f && y > 1.876f - 0.12f * ax * ax && y < 1.894f - 0.12f * ax * ax) { return {Part::Intake, 0}; }
  return {Part::Panel, 0};
}

float shutLine(float x, float y) {
  float ax = std::abs(x);
  static const std::vector<Point> bonnet = flowing({{0.728f, 0.70f}, {0.735f, 1.02f}, {0.715f, 1.30f}, {0.655f, 1.585f}, {0.55f, 1.725f}, {0.44f, 1.798f}, {0.22f, 1.832f}, {0.f, 1.842f}});
  static const std::vector<Point> hatch = flowing({{0.545f, -1.505f}, {0.60f, -1.60f}, {0.632f, -1.72f}, {0.60f, -1.80f}, {0.42f, -1.838f}, {0.f, -1.850f}});
  static const std::vector<Point> hinge{{0.f, -1.492f}, {0.40f, -1.497f}, {0.545f, -1.505f}};
  static const std::vector<Point> gutter{{0.560f, 0.16f}, {0.585f, -0.35f}, {0.575f, -1.0f}, {0.540f, -1.49f}};
  float d = std::min({lineDistance(bonnet, ax, y), lineDistance(hatch, ax, y), lineDistance(hinge, ax, y), lineDistance(gutter, ax, y) - 0.0025f});
  if (ax > 0.755f) { d = std::min({d, std::abs(y - 0.745f), std::abs(y + 0.27f), std::abs(y + 1.16f - (ax - 0.75f) * 0.8f)}); }
  // Bumpers meet the wings below the lamps.
  if (ax > 0.80f) { d = std::min({d, std::abs(y - 1.50f), std::abs(y + 1.55f)}); }
  return 0.85f * smoothstep(0.0040f, 0.0010f, d);
}
}  // namespace body
