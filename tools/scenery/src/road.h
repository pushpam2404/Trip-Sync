#pragma once
#include "image.h"

/** Tar, seen close: grain, patches and hairline cracks from a scan, held to an even dark grey because words sit on it. */
Picture makeTar(int size, Vec mean, float contrast);
/** Loose gravel that thins out away from the road; wraps downwards. The road is on the right. */
Picture makeShoulder(int width, int height, float metresPerPixel, float light);
Picture mirrored(const Picture& p);
/** Scattered gravel, `cover` of it, that wraps both ways: laid along curved roads in a few widening bands. */
Picture makeGravel(int size, float metresPerPixel, float cover);
/** Road paint with the tar showing through where tyres have rubbed it thin. */
Picture makeWornPaint(int size, Vec colour);
/** What two dipped headlamps put on the ground ahead: the nose is at the bottom middle. */
Picture makeBeam(int width, int height, float metresPerPixel, bool pair);
