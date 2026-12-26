#include <cstdio>
#include <cstdlib>
#include <filesystem>
#include <functional>
#include <map>
#include <string>
#include "grade.h"
#include "land.h"
#include "models.h"
#include "rail.h"
#include "road.h"

// Every picture the site uses, by name. Run `scenery <name> [quality] [size]`: 1 and 1 are final, `0.1 0.5` a quick look.
namespace {
float quality = 1, size = 1;

const Sky& sky() {
  static const Sky loaded("assets/sky.hdr");
  return loaded;
}
int samples(int wanted) { return std::max(4, int(wanted * quality)); }
Film shoot(const Scene& scene, View view) {
  view.pixelsPerMetre *= size;
  return render(scene, sky(), view);
}
void save(const Picture& p, const std::string& name) { p.save("out/" + name + ".png"); }

Scene sceneOf(Instance one) {
  Scene scene;
  scene.add(std::move(one));
  scene.build();
  return scene;
}

/**
 * Cars and bikes come twice, driving up and driving down the page, so the sun stays put when they turn round.
 * The sun's shadow is its own picture: the page swings it back on bends.
 */
/** Between day and dusk: the ridge stands between a daylit forest and the evening. */
const TimeOfDay kLate{kDay.sun * 0.45f + kDusk.sun * 0.55f, kDay.sky * 0.45f + kDusk.sky * 0.55f, kDusk.lamp, 1.f};

/** Night under a brighter moon, for what is too dark to make out otherwise. */
TimeOfDay moonlit(float moon) { return {kNight.sun * moon, kNight.sky * moon, kNight.lamp, kNight.exposure}; }

/** What you drive has to come out of the ghat the colour it went in: plain light, under half the day's, with its lamps on. */
const TimeOfDay kLamplit{{0.400f, 0.400f, 0.410f}, {0.128f, 0.130f, 0.140f}, 1.f, 1.f};

void vehicle(const std::string& name, MeshPtr mesh, float scale, bool turns = true) {
  Scene scene = sceneOf(place(std::move(mesh), {}, 0, scale));
  for (bool down : {false, true}) {
    if (down && !turns) { return; }
    std::string way = name + (down ? "-down" : "-up");
    View view{-1.6f, -2.5f, 3.2f, 5.0f, 120, samples(500)};
    view.sunTurn = down ? 180.f : 0.f;
    Film body = shoot(scene, view);
    save(subject(body, kDay, true, false), way + "-day");
    save(subject(body, kLamplit, true, false), way + "-night");
    view = {-3.2f, -3.9f, 6.4f, 7.8f, 60, samples(200), true, 0.1f, view.sunTurn};
    view.shadowOnly = true;
    save(sunShadow(shoot(scene, view), kDay), way + "-shadow");
  }
}

/** Trees stand in a frame 1.8 crowns wide with the trunk 36% in, which leaves room for the shadow. */
void tree(const std::string& name, Scene scene, float crown) {
  scene.build();
  Film film = shoot(scene, {-0.65f * crown, -1.15f * crown, 1.8f * crown, 1.8f * crown, 640 / (1.8f * crown), samples(220)});
  save(subject(film, kDay, true, true), name + "-day");
  save(subject(film, kDusk, true, true), name + "-dusk");
  save(subject(film, kNight, true, true), name + "-night");
}

void trees() {
  Vec olive{1.55f, 1.75f, 1.15f}, fresh{2.0f, 1.8f, 0.9f};
  MeshPtr mango = loadPlant("island_tree_01", 6, olive), neem = loadPlant("tree_small_02", 6, fresh), rain = loadPlant("jacaranda_tree", 6, {1.3f, 1.4f, 0.65f}), babul = loadPlant("island_tree_02", 6, olive);
  auto group = [](std::initializer_list<Instance> all) { Scene s; for (const Instance& i : all) { s.add(i); } return s; };
  // Sunk trunks bring the crowns down, so shadows land beside them and not a tree's height away.
  tree("round-1", group({place(rain, {0, 0, -1.6f}, 0.4f), place(rain, {0.5f, -0.4f, -2.2f}, 2.6f, 0.85f)}), 6);
  tree("round-2", group({place(neem, {-0.4f, 0.2f, -2.4f}, 0.8f, 0.95f), place(neem, {0.7f, -0.2f, -2.8f}, 2.5f, 0.9f), place(neem, {0, 0.4f, -3.1f}, 4.4f, 0.9f)}), 6);
  tree("wide-1", group({place(mango, {0, 0, -1.8f}, 1.1f), place(mango, {0.4f, 0.5f, -2.3f}, 3.3f, 0.85f)}), 6);
  tree("wide-2", group({place(babul, {-0.5f, 0.3f, -1.9f}, 2.0f, 0.95f), place(rain, {0.9f, -0.7f, -2.4f}, 5.0f, 0.72f), place(mango, {-0.3f, -0.6f, -2.6f}, 4.2f, 0.75f)}), 6);
  tree("palm-1", group({place(makePalm(1), {0, 0, -4.2f})}), 8);
  tree("palm-2", group({place(makePalm(5), {0, 0, -3.6f}, 1.0f)}), 8);
}

void ground(const std::string& name, const Land& land, const std::map<std::string, TimeOfDay>& times) {
  View view{0, 0, land.size, land.size, 36, samples(56)};
  view.cutOut = false;
  view.wrapX = view.wrapY = true;
  Film film = shoot(land.scene, view);
  for (const auto& [when, time] : times) { save(subject(film, time, false, false), name + "-" + when); }
}

View wrapped(View view, bool along) {
  (along ? view.wrapX : view.wrapY) = true;
  return view;
}

void strip(const std::string& name, const Scene& scene, View view, const std::map<std::string, TimeOfDay>& times) {
  Film film = shoot(scene, view);
  for (const auto& [when, time] : times) { save(subject(film, time, true, true), name + "-" + when); }
}

void lawn() {
  Land land = makeFields(Country::Lawn, 20, 5);
  View view{0, 0, 20, 20, 32, samples(120)};
  view.cutOut = false;
  view.wrapX = view.wrapY = true;
  Film film = shoot(land.scene, view);
  // A mown field by day and by night, held close to one colour: words sit on this.
  save(levelled(subject(film, kDay, false, false), {0.655f, 0.755f, 0.500f}, 0.42f), "lawn-day");
  save(levelled(subject(film, kNight, false, false), {0.027f, 0.067f, 0.055f}, 0.45f), "lawn-night");
  // The same for the plots that carry words on the front page.
  Picture day = subject(film, kDay, false, false), dusk = subject(film, kDusk, false, false);
  save(levelled(day, {0.82f, 0.765f, 0.58f}, 0.34f), "plot-noon");
  save(levelled(day, {0.135f, 0.265f, 0.150f}, 0.30f), "plot-ghat");
  save(levelled(dusk, {0.345f, 0.195f, 0.115f}, 0.40f), "plot-dusk");
}

void railway() {
  strip("rail-bed", sceneOf(place(makeRailBed(12), {})), wrapped({0, -7.6f, 12, 10.4f, 64, samples(200)}, true), {{"day", kDay}});
  for (bool engine : {false, true}) {
    // Lowered until the rails are the ground, so its shadow lands on the deck. Its neighbours shade it too.
    Scene train;
    MeshPtr coach = makeCoach(false);
    for (float at : {-1.f, 0.f, 1.f}) {
      if (engine && at > 0) { continue; }
      train.add(place(engine && at == 0 ? makeCoach(true) : coach, {at * kCoachLength, 0, -6.3f}));
    }
    train.build();
    View view{-kCoachLength / 2, -2.62f, kCoachLength + (engine ? 3 : 0), 5.02f, 64, samples(200)};
    view.wrapX = !engine;
    strip(engine ? "engine" : "coach", train, view, {{"day", kDay}});
  }
}

void shore() {
  strip("shore-left", makeShore(28, {-1, 0, 0}, 11), wrapped({-8.6f, 0, 8.8f, 28, 53, samples(100)}, false), {{"day", kDay}});
  strip("shore-right", makeShore(28, {1, 0, 0}, 23), wrapped({-0.2f, 0, 8.8f, 28, 53, samples(100)}, false), {{"day", kDay}});
  strip("shore-up", makeShore(42, {0, 1, 0}, 31), wrapped({0, -0.5f, 42, 9.1f, 53, samples(100)}, true), {{"day", kDay}});
}

const std::map<std::string, std::function<void()>> kPictures{
    {"car", [] { vehicle("car", makeCar(), 1); }},
    // Larger than life: at true scale it is lost beside the words on the road.
    {"bike", [] { vehicle("bike", makeBike(), 1.75f); }},
    {"walk", [] { vehicle("walk", makeWalker(), 2.7f, false); }},
    {"train", [] { vehicle("train", makeLoco(), 0.95f, false); }},
    {"trees", trees},
    {"green", [] { ground("green", makeFields(Country::Green, 56, 3), {{"day", kDay}, {"night", moonlit(2)}}); }},
    {"dry", [] { ground("dry", makeFields(Country::Dry, 56, 8), {{"day", kDay}, {"dusk", kDusk}}); }},
    {"vines", [] { ground("vines", makeFields(Country::Vines, 56, 3), {{"night", kNight}}); }},
    {"forest", [] { ground("forest", makeForest(56, 3), {{"day", kDay}}); }},
    {"sea", [] { ground("sea", makeSea(56, 3), {{"day", kDay}}); }},
    {"lawn", lawn},
    {"treeline", [] { strip("treeline", makeTreeline(48, 5), wrapped({0, -9, 48, 18, 42, samples(90)}, true), {{"day", kDay}, {"dusk", kDusk}, {"night", kNight}}); }},
    {"ridge", [] { strip("ridge", makeRidge(104, 4), wrapped({0, -17, 104, 32, 28, samples(100)}, true), {{"dusk", kLate}}); }},
    {"shore", shore},
    {"railway", railway},
    {"road", [] {
       save(makeTar(1280, {0.165f, 0.184f, 0.204f}, 0.32f), "tar-day");
       save(makeTar(1280, {0.125f, 0.149f, 0.173f}, 0.28f), "tar-night");
       for (bool night : {false, true}) {
         Picture edge = makeShoulder(72, 1024, 1 / 35.f, night ? 0.09f : 1);
         save(edge, night ? "shoulder-night" : "shoulder-day");
         save(mirrored(edge), night ? "shoulder-right-night" : "shoulder-right-day");
       }
       save(makeGravel(256, 1 / 35.f, 0.30f), "gravel-thin");
       save(makeGravel(256, 1 / 35.f, 0.75f), "gravel-thick");
       save(makeWornPaint(256, {0.965f, 0.969f, 0.957f}), "worn-white");
       save(makeWornPaint(256, {0.957f, 0.761f, 0.051f}), "worn-yellow");
       save(makeBeam(420, 720, 1 / 72.f, true), "beam-car");
       save(makeBeam(420, 720, 1 / 72.f, false), "beam-bike");
     }},
};
}  // namespace

int main(int argc, char** argv) {
  std::string name = argc > 1 ? argv[1] : "";
  if (argc > 3) { size = float(std::atof(argv[3])); }
  if (argc > 2) { quality = float(std::atof(argv[2])); }
  std::filesystem::create_directories("out");
  auto job = kPictures.find(name);
  if (job == kPictures.end()) {
    std::fprintf(stderr, "scenery <name> [quality]\n");
    for (const auto& [known, _] : kPictures) { std::fprintf(stderr, "  %s\n", known.c_str()); }
    return 1;
  }
  job->second();
  return 0;
}
