import { EquirectangularReflectionMapping, DirectionalLight, HemisphereLight } from "three/webgpu";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { goShadowFilter } from "./scene-materials.js";

// One HDR environment supplies both diffuse illumination and reflections for
// every physical material. The image is lighting data, not a background.
export function createGoLighting(scene, renderer, { environmentUrl, manager,
  shadowFilter = goShadowFilter, invalidate = () => {}, loader = new HDRLoader(manager) } = {}) {
  let environment, disposed = false;
  scene.environment = null;
  scene.environmentIntensity = .08;
  scene.environmentRotation.set(1.1, Math.PI, 0);
  const fallback = new HemisphereLight("#f8faff", "#b2aaa0", 1.1);
  const supported = !(renderer.backend.isWebGLBackend && !renderer.hasFeature("EXT_color_buffer_float"));
  if (supported) {
    environment = loader.load(environmentUrl, texture => {
      if (disposed) { texture.dispose(); return; }
      scene.environment = texture;
      invalidate();
    }, undefined, error => {
      if (disposed) return;
      console.warn("Go environment unavailable; using diffuse sky", error);
      scene.add(fallback);
      invalidate();
    });
    environment.mapping = EquirectangularReflectionMapping;
  } else scene.add(fallback);

  const sun = new DirectionalLight("#fff4df", 2);
  sun.position.set(-7, 12, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 1.6;
  sun.shadow.autoUpdate = false;
  sun.shadow.filterNode = shadowFilter;
  sun.shadow.bias = -.00003;
  // Less than one shadow texel prevents curved receivers shadowing themselves.
  sun.shadow.normalBias = .0018;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 25;
  scene.add(sun, sun.target);

  return { sun, dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(sun, sun.target);
    scene.remove(fallback);
    if (scene.environment === environment) scene.environment = null;
    sun.shadow.dispose();
    environment?.dispose();
  } };
}
