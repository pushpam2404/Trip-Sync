#include <cstdio>
#include <cstdlib>
#include <filesystem>
#include "models.h"
#define CGLTF_IMPLEMENTATION
#include "cgltf.h"

/** The scans keep the leaf cut-out in a file of its own, named after the colour map. */
static ImagePtr findMask(const std::string& colour) {
  std::string path = colour.substr(0, colour.find("_diff_")) + "_alpha.png";
  return std::filesystem::exists(path) ? loadImage(path, false) : nullptr;
}

MeshPtr loadPlant(const std::string& name, float spread, Vec leafTone, bool wood) {
  std::string folder = "assets/" + name + "/";
  cgltf_options options{};
  cgltf_data* data = nullptr;
  if (cgltf_parse_file(&options, (folder + "model.gltf").c_str(), &data) != cgltf_result_success ||
      cgltf_load_buffers(&options, data, (folder + "model.gltf").c_str()) != cgltf_result_success) {
    std::fprintf(stderr, "cannot read %s (run fetch.py first)\n", folder.c_str());
    std::exit(1);
  }
  auto mesh = std::make_shared<Mesh>();
  for (size_t i = 0; i < data->materials_count; i++) {
    Material m = paint::plain(0.1f, 0.8f);
    const cgltf_texture* t = data->materials[i].pbr_metallic_roughness.base_color_texture.texture;
    if (t) {
      std::string path = folder + t->image->uri;
      m.map = loadImage(path);
      m.mask = findMask(path);
    }
    if (m.mask) {
      m.base.leaf = 0.42f;
      m.base.roughness = 0.45f;
      m.shade = [leafTone](const Vertex&, Surface& s) { s.albedo = s.albedo * leafTone; };
    }
    mesh->materials.push_back(m);
  }
  for (size_t n = 0; n < data->nodes_count; n++) {
    const cgltf_node& node = data->nodes[n];
    if (!node.mesh) { continue; }
    float mat[16];
    cgltf_node_transform_world(&node, mat);
    // glTF is y-up; here z is up.
    auto turn = [&](const float* v, float w) {
      Vec p{mat[0] * v[0] + mat[4] * v[1] + mat[8] * v[2] + mat[12] * w, mat[1] * v[0] + mat[5] * v[1] + mat[9] * v[2] + mat[13] * w, mat[2] * v[0] + mat[6] * v[1] + mat[10] * v[2] + mat[14] * w};
      return Vec{p.x, -p.z, p.y};
    };
    for (size_t k = 0; k < node.mesh->primitives_count; k++) {
      const cgltf_primitive& prim = node.mesh->primitives[k];
      int material = int(cgltf_material_index(data, prim.material));
      if (!wood && !mesh->materials[material].mask) { continue; }
      uint32_t base = uint32_t(mesh->verts.size());
      const cgltf_accessor* pos = cgltf_find_accessor(&prim, cgltf_attribute_type_position, 0);
      const cgltf_accessor* nor = cgltf_find_accessor(&prim, cgltf_attribute_type_normal, 0);
      const cgltf_accessor* tex = cgltf_find_accessor(&prim, cgltf_attribute_type_texcoord, 0);
      for (size_t v = 0; v < pos->count; v++) {
        float p[3], q[3] = {0, 1, 0}, uv[2] = {};
        cgltf_accessor_read_float(pos, v, p, 3);
        if (nor) { cgltf_accessor_read_float(nor, v, q, 3); }
        if (tex) { cgltf_accessor_read_float(tex, v, uv, 2); }
        mesh->verts.push_back({turn(p, 1), normalize(turn(q, 0)), uv[0], uv[1]});
      }
      for (size_t f = 0; f + 2 < prim.indices->count; f += 3) {
        auto at = [&](size_t i) { return base + uint32_t(cgltf_accessor_read_index(prim.indices, i)); };
        mesh->tri(at(f), at(f + 1), at(f + 2), material);
      }
    }
  }
  cgltf_free(data);
  Vec lo = 1e30f, hi = -1e30f;
  for (const Vertex& v : mesh->verts) { lo = min(lo, v.p); hi = max(hi, v.p); }
  float scale = spread / std::max(hi.x - lo.x, hi.y - lo.y);
  Vec middle{(lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z};
  for (Vertex& v : mesh->verts) { v.p = (v.p - middle) * scale; }
  mesh->build();
  return mesh;
}
