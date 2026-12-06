import { MeshPhysicalNodeMaterial } from "three/webgpu";
import { Fn, add, attribute, distance, interleavedGradientNoise, max, positionGeometry,
  positionWorld, reference, screenCoordinate, smoothstep, texture, varying, vogelDiskSample } from "three/tsl";

export function createGoStoneMaterials(environment) {
  return [
    new MeshPhysicalNodeMaterial({ color: "#242526", roughness: .34,
      specularIntensity: .6, clearcoat: .04, clearcoatRoughness: .42,
      ...(environment ? { envMap: environment, envMapIntensity: .18 } : {}) }),
    new MeshPhysicalNodeMaterial({ color: "#efeee8", roughness: .34,
      specularIntensity: .55, clearcoat: .06, clearcoatRoughness: .38 }),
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

// Five hardware-PCF samples, using the same sun and shadow map on both backends.
// Ground receivers get a wider footprint; board stones retain close contact.
export const goShadowFilter = Fn(({ depthTexture, shadowCoord, shadow, depthLayer }) => {
  const radius = reference("radius", "float", shadow)
    .mul(positionWorld.y.lessThan(.1).select(3, 1))
    .div(reference("mapSize", "vec2", shadow).x);
  const angle = interleavedGradientNoise(screenCoordinate.xy).mul(Math.PI * 2);
  return add(...Array.from({ length: 5 }, (_, i) => {
    const uv = shadowCoord.xy.add(vogelDiskSample(i, 5, angle).mul(radius));
    let sample = texture(depthTexture, uv);
    if (depthTexture.isArrayTexture) sample = sample.depth(depthLayer);
    return sample.compare(shadowCoord.z);
  })).div(5);
});
