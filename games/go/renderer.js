import { Renderer, BasicNodeLibrary } from "three/webgpu";

// Keep both backend imports dynamic. The standard WebGPURenderer entry imports
// both statically, even when the browser can only use one of them.
export async function createGoRenderer({ forceWebGL = false, ...parameters } = {}, {
  gpu = globalThis.navigator?.gpu,
  loadWebGPU = () => import("three/src/renderers/webgpu/WebGPUBackend.js"),
  loadWebGL = () => import("three/src/renderers/webgl-fallback/WebGLBackend.js"),
  RendererClass = Renderer,
} = {}) {
  async function initialize(useWebGPU) {
    let backend;
    try {
      const { default: Backend } = await (useWebGPU ? loadWebGPU() : loadWebGL());
      backend = new Backend(parameters);
      const renderer = new RendererClass(backend, parameters);
      // All scene materials are already node materials, so regular-material
      // conversion and its unused material implementations are unnecessary.
      renderer.library = new BasicNodeLibrary();
      renderer.isWebGPURenderer = true;
      await renderer.init();
      return renderer;
    } catch (error) {
      // In r185 Renderer.dispose() calls setAnimationLoop(), which retries init
      // on an uninitialized renderer. Release the failed backend directly.
      if (backend && (useWebGPU || backend.gl)) backend.dispose();
      if (useWebGPU) return initialize(false);
      throw error;
    }
  }
  return initialize(!forceWebGL && Boolean(gpu));
}
