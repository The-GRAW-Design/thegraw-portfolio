import * as THREE from "three";
import { loadImageTexture, releaseTexture } from "@/lib/three-image-texture";
import { asset } from "@/utils/asset";

/**
 * The room the sword reflects, ready to use: three's `RoomEnvironment`
 * filtered by `new PMREMGenerator(renderer).fromScene(room, 0.04)` (its
 * 768×1024 half-float cube-UV map, cube size 256), read back once and
 * stored as RGBE (rgb / 255 × 2^(alpha − 128); alpha 0: unused texel) in a
 * lossless WebP, rows in GL order (bottom first). Filtering it in the
 * browser compiled and ran a 256-sample GGX shader: a few hundred ms of
 * stalled page with a GPU, about a second of CPU without one.
 */
const ROOM_MAP = asset("/models/room-environment.webp");

const DECODE_VERTEX_SHADER = /* glsl */ `
  in vec3 position;

  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const DECODE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform sampler2D uPacked;
  out vec4 outColor;

  void main() {
    vec4 texel = texelFetch(uPacked, ivec2(gl_FragCoord.xy), 0);
    float exponent = round(texel.a * 255.0);
    // Unused texels stay empty, as the generator leaves them.
    outColor = exponent > 0.0
      ? vec4(texel.rgb * exp2(exponent - 128.0), 1.0)
      : vec4(0.0);
  }
`;

/** Fetches and decodes the stored room (`ROOM_MAP`) into its cube-UV map. */
export async function loadRoomMap() {
  return loadImageTexture(ROOM_MAP);
}

/**
 * Unpacks the fetched room into the half-float cube-UV map three's
 * `PMREMGenerator` would have made, for `material.envMap`. One small draw.
 */
export function unpackRoomMap(
  renderer: THREE.WebGLRenderer,
  packed: THREE.Texture,
) {
  // Raw bytes, texel for texel.
  packed.colorSpace = THREE.NoColorSpace;
  packed.flipY = false;
  packed.minFilter = THREE.NearestFilter;
  packed.magFilter = THREE.NearestFilter;
  packed.generateMipmaps = false;
  const { width, height } = packed.image as { width: number; height: number };

  // As the generator makes its maps.
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    colorSpace: THREE.LinearSRGBColorSpace,
    magFilter: THREE.LinearFilter,
    minFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: false,
  });
  target.texture.mapping = THREE.CubeUVReflectionMapping;

  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: { uPacked: { value: packed } },
      vertexShader: DECODE_VERTEX_SHADER,
      fragmentShader: DECODE_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    }),
  );
  quad.frustumCulled = false;
  const previous = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(previous);

  quad.geometry.dispose();
  quad.material.dispose();
  releaseTexture(packed);
  return target;
}
