import { useEffect, useMemo, useState } from "react";
import { useLoader } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { analyzeScene } from "../services/modelInfo.js";

// A 16x16 checkerboard. If it looks even and square on the model, the UV unwrap is good.
function makeChecker() {
  const size = 512;
  const cells = 16;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const step = size / cells;
  for (let y = 0; y < cells; y += 1) {
    for (let x = 0; x < cells; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f2f2f2" : "#3a3f48";
      ctx.fillRect(x * step, y * step, step, step);
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function materialList(material) {
  return Array.isArray(material) ? material : [material];
}

// Shows one texture map (normal, roughness...) flat on the surface so it can be inspected.
function channelMaterial(obj, slot, fallback) {
  if (!obj.userData.channelMats) obj.userData.channelMats = {};
  const cache = obj.userData.channelMats;
  if (cache[slot] === undefined) {
    const source = materialList(obj.userData.origMaterial).find((m) => m[slot]);
    cache[slot] = source ? new THREE.MeshBasicMaterial({ map: source[slot] }) : null;
  }
  return cache[slot] || fallback;
}

// Shared by .glb and .obj: reports model info and applies the chosen view mode.
function ModelView({ scene, revision = 0, look, wireframe, onInfo }) {
  const checker = useMemo(() => new THREE.MeshStandardMaterial({ map: makeChecker(), roughness: 0.9 }), []);
  const plain = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b9bec7", roughness: 0.85 }), []);

  useEffect(() => {
    onInfo(analyzeScene(scene));
  }, [scene, revision]);

  useEffect(() => {
    scene.traverse((obj) => {
      if (!obj.isMesh) return;
      if (!obj.userData.origMaterial) obj.userData.origMaterial = obj.material;

      let material = obj.userData.origMaterial;
      if (look === "checker") material = checker;
      else if (look === "plain") material = plain;
      else if (look.startsWith("map:")) material = channelMaterial(obj, look.slice(4), plain);

      obj.material = material;
      materialList(material).forEach((m) => {
        m.wireframe = wireframe;
        m.needsUpdate = true;
      });
    });
  }, [scene, look, wireframe, checker, plain]);

  // Loaders cache their scenes, so always put the original materials back.
  useEffect(
    () => () => {
      scene.traverse((obj) => {
        if (!obj.isMesh || !obj.userData.origMaterial) return;
        obj.material = obj.userData.origMaterial;
        materialList(obj.material).forEach((m) => {
          m.wireframe = false;
        });
      });
    },
    [scene]
  );

  return <primitive object={scene} />;
}

function GlbModel({ source, ...view }) {
  const { scene } = useGLTF(source.url);
  return <ModelView scene={scene} {...view} />;
}

function ObjModel({ source, ...view }) {
  const loaded = useLoader(OBJLoader, source.url);
  const [revision, setRevision] = useState(0);

  // OBJ files carry no materials, so give every mesh a neutral one.
  const scene = useMemo(() => {
    const copy = loaded.clone(true);
    copy.traverse((obj) => {
      if (!obj.isMesh) return;
      if (!obj.geometry.attributes.normal) obj.geometry.computeVertexNormals();
      obj.material = new THREE.MeshStandardMaterial({
        color: source.textureUrl ? "#ffffff" : "#b9bec7",
        roughness: 0.85,
      });
    });
    return copy;
  }, [loaded, source.textureUrl]);

  // Apply the optional texture image once it has loaded.
  useEffect(() => {
    if (!source.textureUrl) return undefined;
    let cancelled = false;
    new THREE.TextureLoader().load(source.textureUrl, (texture) => {
      if (cancelled) return;
      texture.colorSpace = THREE.SRGBColorSpace;
      scene.traverse((obj) => {
        if (!obj.isMesh) return;
        const material = obj.userData.origMaterial || obj.material;
        material.map = texture;
        material.needsUpdate = true;
      });
      setRevision((r) => r + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [scene, source.textureUrl]);

  return <ModelView scene={scene} revision={revision} {...view} />;
}

export default function ModelScene({ source, ...view }) {
  return source.kind === "obj" ? <ObjModel source={source} {...view} /> : <GlbModel source={source} {...view} />;
}
