import * as THREE from "three";

const MAP_SLOTS = {
  map: "Base color",
  normalMap: "Normal",
  roughnessMap: "Roughness",
  metalnessMap: "Metalness",
  aoMap: "Ambient occlusion",
  emissiveMap: "Emissive",
};

// Reads geometry and material facts from a loaded three.js scene.
export function analyzeScene(scene) {
  let triangles = 0;
  let vertices = 0;
  let meshes = 0;
  let meshesWithUV = 0;
  const materials = new Set();
  const slots = new Map();

  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    meshes += 1;

    const geometry = obj.geometry;
    const position = geometry.attributes.position;
    const count = position ? position.count : 0;
    vertices += count;
    triangles += geometry.index ? geometry.index.count / 3 : count / 3;
    if (geometry.attributes.uv) meshesWithUV += 1;

    // Use the model's own material, even while a view-mode override is active.
    const material = obj.userData.origMaterial || obj.material;
    (Array.isArray(material) ? material : [material]).forEach((m) => {
      materials.add(m);
      Object.keys(MAP_SLOTS).forEach((slot) => {
        if (m[slot]) slots.set(slot, MAP_SLOTS[slot]);
      });
    });
  });

  const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());

  return {
    meshes,
    triangles: Math.round(triangles),
    vertices,
    materials: materials.size,
    hasUVs: meshes > 0 && meshesWithUV === meshes,
    someUVs: meshesWithUV > 0 && meshesWithUV < meshes,
    maps: Array.from(slots.values()),
    slots: Array.from(slots, ([slot, label]) => ({ slot, label })),
    size: [size.x, size.y, size.z],
  };
}
