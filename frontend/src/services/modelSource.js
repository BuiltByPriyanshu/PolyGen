// Describes where a model comes from: the backend (a URL) or a file picked from the user's computer.
export function kindFromName(name = "") {
  return /\.obj($|\?)/i.test(name) ? "obj" : "glb";
}

const MODEL_EXTENSIONS = [".glb", ".gltf", ".obj"];
const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];
const MAX_LOCAL_BYTES = 100 * 1024 * 1024;

function extensionOf(name) {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

// Turns the chosen files into a model source, or returns { error }.
export function buildLocalSource(fileList) {
  const files = Array.from(fileList);
  const model = files.find((f) => MODEL_EXTENSIONS.includes(extensionOf(f.name)));
  if (!model) return { error: "Choose a .glb, .gltf or .obj file." };
  if (model.size > MAX_LOCAL_BYTES) return { error: "That file is over 100 MB." };

  const image = files.find((f) => IMAGE_EXTENSIONS.includes(extensionOf(f.name)));
  return {
    source: {
      url: URL.createObjectURL(model),
      kind: extensionOf(model.name) === ".obj" ? "obj" : "glb",
      name: model.name,
      textureUrl: image ? URL.createObjectURL(image) : null,
      textureName: image ? image.name : null,
      local: true,
    },
  };
}

// Frees the temporary browser URLs created for a local file.
export function releaseSource(source) {
  if (!source || !source.local) return;
  URL.revokeObjectURL(source.url);
  if (source.textureUrl) URL.revokeObjectURL(source.textureUrl);
}
