#!/usr/bin/env python3
"""Downloads the CC0 scans (polyhaven.com), three single-header libraries and the Open Image Denoise build the renderer needs. Nothing here is committed."""
import io
import json
import pathlib
import tarfile
import urllib.request

HERE = pathlib.Path(__file__).parent
API = "https://api.polyhaven.com/files/"
MODELS = ["island_tree_01", "island_tree_02", "tree_small_02", "jacaranda_tree", "namaqualand_boulder_02", "namaqualand_boulder_04", "namaqualand_boulder_05"]
TEXTURES = ["aerial_grass_rock", "aerial_asphalt_01", "asphalt_02", "brown_mud_dry", "dirt_aerial_03", "gravel_ground_01",
            "aerial_rocks_02", "rocky_terrain_02"]
SKY = "kloofendal_48d_partly_cloudy_puresky"
LIBS = {
    "cgltf.h": "https://raw.githubusercontent.com/jkuhlmann/cgltf/v1.15/cgltf.h",
    "stb_image.h": "https://raw.githubusercontent.com/nothings/stb/master/stb_image.h",
    "stb_image_write.h": "https://raw.githubusercontent.com/nothings/stb/master/stb_image_write.h",
}

OIDN = "https://github.com/RenderKit/oidn/releases/download/v2.5.1/oidn-2.5.1.arm64.macos.tar.gz"


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "scenery-fetch/1.0"}), timeout=120).read()


def save(url, path):
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    part.write_bytes(get(url))
    part.rename(path)
    print(path.relative_to(HERE), path.stat().st_size // 1024, "KB", flush=True)


def files(name):
    return json.loads(get(API + name))


def model(name):
    info, folder = files(name), HERE / "assets" / name
    gltf = info["gltf"]["1k"]["gltf"]
    save(gltf["url"], folder / "model.gltf")
    for path, entry in gltf["include"].items():
        if path.endswith(".bin") or "_diff_" in path:
            save(entry["url"], folder / path)
    for key, maps in info.items():
        if "alpha" in key.lower():  # the cut-out of the leaves is not part of the glTF
            prefix = key.lower().removesuffix("alpha")
            save(maps["1k"]["png"]["url"], folder / "textures" / f"{name}_{prefix}alpha.png")


def texture(name):
    info, folder = files(name), HERE / "assets" / name
    for key, out in (("Diffuse", "diff"), ("Displacement", "disp")):
        save(info[key]["2k"]["jpg"]["url"], folder / f"{out}.jpg")


for lib, url in LIBS.items():
    save(url, HERE / "lib" / lib)
if not (HERE / "lib" / "oidn").exists():
    with tarfile.open(fileobj=io.BytesIO(get(OIDN))) as tar:
        tar.extractall(HERE / "lib", filter="data")
    (HERE / "lib" / "oidn-2.5.1.arm64.macos").rename(HERE / "lib" / "oidn")
for item in MODELS:
    model(item)
for item in TEXTURES:
    texture(item)
save(files(SKY)["hdri"]["2k"]["hdr"]["url"], HERE / "assets" / "sky.hdr")
