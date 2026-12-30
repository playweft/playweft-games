import { MeshPhysicalNodeMaterial } from "three/webgpu";
import { Fn, If, add, attribute, distance, ivec2, max, positionGeometry,
  positionWorld, reference, smoothstep, texture, textureLoad, varying, vogelDiskSample } from "three/tsl";

export function createGoStoneMaterials() {
  // Polished slate and shell-inspired opaque dielectrics. Both inherit the
  // scene's lighting; roughness and body reflectance distinguish the surfaces.
  return [
    new MeshPhysicalNodeMaterial({ color: "#2b2c2c", roughness: .58,
      metalness: 0, ior: 1.5, specularIntensity: 1, clearcoat: 0 }),
    new MeshPhysicalNodeMaterial({ color: "#e5e3dc", roughness: .4,
      metalness: 0, ior: 1.5, specularIntensity: 1, clearcoat: 0 }),
  ];
}

export function createBowlStoneMaterial(base) {
  const material = base.clone();
  // Evaluate contact patches in the stone's unscaled geometry, then interpolate
  // them just as the old vertex shader did. AO affects indirect light only.
  const contacts = [0, 1, 2].map(i => smoothstep(.08, .38,
    distance(positionGeometry, attribute(`goContact${i}`, "vec3"))).oneMinus());
  const cavity = varying(max(max(contacts[0], contacts[1]), contacts[2]));
  material.aoNode = cavity.mul(.45).oneMinus();
  return material;
}

// Five hardware-PCF samples with a fixed pattern. Per-pixel random rotations
// leave visible grain without temporal accumulation in an on-demand scene.
// Ground receivers get a wider footprint; board stones retain close contact.
export function createGoShadowFilter(fadingCaptures) {
  return Fn(({ depthTexture, shadowCoord, shadow, depthLayer }) => {
    const radius = reference("radius", "float", shadow)
      .mul(positionWorld.y.lessThan(.1).select(3, 1))
      .div(reference("mapSize", "vec2", shadow).x);
    return add(...Array.from({ length: 5 }, (_, i) => {
      const uv = shadowCoord.xy.add(vogelDiskSample(i, 5, 0).mul(radius));
      let sample = texture(depthTexture, uv);
      if (depthTexture.isArrayTexture) sample = sample.depth(depthLayer);
      const visibility = sample.compare(shadowCoord.z).toVar();
      if (fadingCaptures) {
        // Read smooth caster opacity only during the brief fade. Opaque idle
        // scenes retain the same five depth samples and shadow filtering.
        If(fadingCaptures.greaterThan(0), () => {
          let coverage = textureLoad(shadow.map.texture, ivec2(uv.mul(reference("mapSize", "vec2", shadow))));
          if (depthTexture.isArrayTexture) coverage = coverage.depth(depthLayer);
          // Nearest coverage keeps opaque texels (1) and clear texels (0)
          // unchanged, so unrelated stone/bowl shadows cannot pulse mid-fade.
          If(coverage.a.greaterThan(0).and(coverage.a.lessThan(1)), () => {
            visibility.assign(visibility.oneMinus().mul(coverage.a).oneMinus());
          });
        });
      }
      return visibility;
    })).div(5);
  });
}

export const goShadowFilter = createGoShadowFilter();
