import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Html, OrbitControls, useProgress } from "@react-three/drei";
import ViewerErrorBoundary from "./ViewerErrorBoundary.jsx";
import ModelScene from "./ModelScene.jsx";
import ModelInfo from "./ModelInfo.jsx";
import LookControls from "./LookControls.jsx";
import StageEnvironment, { ENV_OPTIONS } from "./StageEnvironment.jsx";

// Shows real download progress while the model is being fetched.
function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <span className="loader">Loading model {Math.round(progress)}%</span>
    </Html>
  );
}

export default function Viewer({ source }) {
  // Changing resetKey remounts the scene, which restores the default camera framing.
  const [resetKey, setResetKey] = useState(0);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [look, setLook] = useState("normal");
  const [info, setInfo] = useState(null);
  const [env, setEnv] = useState("none");
  const [exposure, setExposure] = useState(1);
  const [showBackground, setShowBackground] = useState(false);
  const [notice, setNotice] = useState("");
  const glRef = useRef(null);

  const url = source ? source.url : null;
  useEffect(() => {
    setInfo(null);
    setLook("normal");
  }, [url]);

  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(id);
  }, [notice]);

  function handleEnvError() {
    setEnv("none");
    setNotice("Could not load the lighting environment (offline or file missing). Switched to simple lights.");
  }

  // Saves what the viewer currently shows as a PNG, handy as report evidence.
  function screenshot() {
    const gl = glRef.current;
    if (!gl) return;
    try {
      const base = (source.name || "model").replace(/\.[^.]+$/, "");
      const link = document.createElement("a");
      link.download = `polygen-${base}-${Date.now()}.png`;
      link.href = gl.domElement.toDataURL("image/png");
      link.click();
    } catch {
      setNotice("Could not capture the image. A texture from another website may be blocking it.");
    }
  }

  if (!source) {
    return (
      <div className="stage-message">
        <p className="muted">Your model will appear here.</p>
      </div>
    );
  }

  return (
    <div className="viewer">
      <ViewerErrorBoundary key={`${source.url}-${source.textureUrl}-${resetKey}`}>
        <Canvas
          camera={{ position: [2, 1.5, 3], fov: 45 }}
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true }}
          onCreated={({ gl }) => {
            glRef.current = gl;
          }}
        >
          <StageEnvironment env={env} exposure={exposure} showBackground={showBackground} onEnvError={handleEnvError} />
          <Suspense fallback={<Loader />}>
            {/* Bounds + Center auto-frame any model, whatever its size or origin. */}
            <Bounds fit clip observe margin={1.3}>
              <Center>
                <ModelScene source={source} look={look} wireframe={wireframe} onInfo={setInfo} />
              </Center>
            </Bounds>
          </Suspense>
          <OrbitControls makeDefault enableDamping autoRotate={autoRotate} autoRotateSpeed={2} />
        </Canvas>
      </ViewerErrorBoundary>

      <ModelInfo info={info} source={source} />

      <details className="lighting">
        <summary>Lighting</summary>
        <div className="lighting-body">
          <label>
            Environment
            <select className="select-dark" value={env} onChange={(e) => setEnv(e.target.value)}>
              {ENV_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Exposure {exposure.toFixed(2)}
            <input
              type="range"
              min="0.4"
              max="2"
              step="0.05"
              value={exposure}
              onChange={(e) => setExposure(Number(e.target.value))}
            />
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={showBackground}
              disabled={env === "none"}
              onChange={(e) => setShowBackground(e.target.checked)}
            />
            Show environment as background
          </label>
        </div>
      </details>

      {notice && (
        <p className="viewer-notice" role="status">
          {notice}
        </p>
      )}

      <div className="viewer-actions">
        <LookControls look={look} onLook={setLook} info={info} />
        <button type="button" className="secondary" aria-pressed={wireframe} onClick={() => setWireframe((v) => !v)}>
          Wireframe
        </button>
        <button type="button" className="secondary" aria-pressed={autoRotate} onClick={() => setAutoRotate((v) => !v)}>
          Auto-rotate
        </button>
        <button type="button" className="secondary" onClick={() => setResetKey((k) => k + 1)}>
          Reset view
        </button>
        <button type="button" className="secondary" onClick={screenshot}>
          Screenshot
        </button>
        <a className="secondary" href={source.url} download={source.name || ""} target="_blank" rel="noreferrer">
          Download model
        </a>
      </div>
    </div>
  );
}
