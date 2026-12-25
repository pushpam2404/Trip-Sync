#pragma once
#include "models.h"

constexpr float kCoachLength = 23.5f;
MeshPtr makeRailBed(float length);
MeshPtr makeCoach(bool engine);
