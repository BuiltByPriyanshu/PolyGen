import { Component, Suspense, useEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Environment } from "@react-three/drei";

export const ENV_OPTIONS = [
  ["none", "Simple lights"],
  ["studio", "Studio"],
  ["city", "City"],
  ["sunset", "Sunset"],
  ["warehouse", "Warehouse"],
  ["forest", "Forest"],
  ["local", "Local file (public/hdri/studio.hdr)"],
];

// If the HDRI can't be loaded (offline, missing file), tell the parent instead of crashing the scene.
class EnvBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// Lights, HDRI environment and exposure. Rendered inside the Canvas.
export default function StageEnvironment({ env, exposure, showBackground, onEnvError }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    gl.toneMappingExposure = exposure;
  }, [gl, exposure]);

  const usesEnv = env !== "none";

  return (
    <>
      <ambientLight intensity={usesEnv ? 0.25 : 0.7} />
      <directionalLight position={[5, 8, 5]} intensity={usesEnv ? 0.8 : 1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={usesEnv ? 0.2 : 0.5} />

      {usesEnv && (
        <EnvBoundary key={env} onError={onEnvError}>
          <Suspense fallback={null}>
            {env === "local" ? (
              <Environment files="/hdri/studio.hdr" background={showBackground} />
            ) : (
              <Environment preset={env} background={showBackground} />
            )}
          </Suspense>
        </EnvBoundary>
      )}
    </>
  );
}
