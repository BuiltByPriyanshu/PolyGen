import { Suspense, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Html, OrbitControls, useProgress } from "@react-three/drei";
import ViewerErrorBoundary from "./ViewerErrorBoundary.jsx";
import ModelScene from "./ModelScene.jsx";
import ModelInfo from "./ModelInfo.jsx";
import LookControls from "./LookControls.jsx";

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

  const url = source ? source.url : null;
  useEffect(() => {
    setInfo(null);
    setLook("normal");
  }, [url]);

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
        <Canvas camera={{ position: [2, 1.5, 3], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.7} />
          <directionalLight position={[5, 8, 5]} intensity={1.6} />
          <directionalLight position={[-4, 2, -3]} intensity={0.5} />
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
        <a className="secondary" href={source.url} download={source.name || ""} target="_blank" rel="noreferrer">
          Download model
        </a>
      </div>
    </div>
  );
}
