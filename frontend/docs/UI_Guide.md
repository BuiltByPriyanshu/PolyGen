# PolyGen UI guide

## Studio tab
1. **Describe the object** in the prompt box, or click an example. Prompts must be 3 to 500 characters.
2. Click **Generate model**. The status panel shows Queued, Processing, then Done or Failed, with real elapsed time.
   - **Stop waiting** stops following the job. The server may still finish it.
   - **Try again** resubmits the same prompt after a failure.
3. The model appears in the 3D preview.

## Viewer controls
- Drag to rotate, scroll to zoom, right-drag to pan.
- **Texture / Plain / UV check:** show the real texture, a plain grey surface, or a checkerboard to test the UV unwrap.
- **Channels…:** show a single texture map (base color, normal, roughness, metalness...) when the model has it.
- **Wireframe**, **Auto-rotate**, **Reset view**, **Screenshot** (saves a PNG), **Download model**.
- **Lighting:** choose an HDRI environment, change exposure, show the environment as the background.
- The info card shows triangles, vertices, UV coordinates, texture maps and size.

## Recent models and local files
- **Recent models** reopens the last eight results.
- **Open a local model** previews a `.glb`, `.gltf` or `.obj` from your computer. Select the texture image with an `.obj`.

## Test lab tab
Runs a list of prompts one by one, records the result and time, and lets you add a quality rating and notes.
Export the log as CSV or copy it as a Markdown table for the report.

## Badges
- **Mock data:** the app is using a fixed sample model, not the AI generator.
- **Backend online / offline:** whether the server answers.
