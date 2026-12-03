import * as THREE from "three";

/**
 * Whether images can be decoded off the main thread (`createImageBitmap`
 * with options), as three's GLTFLoader decides: not in Safari before 17 nor
 * Firefox before 98.
 */
function decodesBitmaps() {
  if (typeof createImageBitmap === "undefined") return false;
  const agent = navigator.userAgent;
  const safari = /^((?!chrome|android).)*safari/i.test(agent)
    ? Number(agent.match(/Version\/(\d+)/)?.[1] ?? 0)
    : null;
  const firefox = agent.includes("Firefox")
    ? Number(agent.match(/Firefox\/(\d+)\./)?.[1] ?? 0)
    : null;
  return !(
    (safari !== null && safari < 17) ||
    (firefox !== null && firefox < 98)
  );
}

/**
 * The image as a texture of its raw values (no colour conversion, alpha not
 * premultiplied), decoded off the main thread where the browser can. Give it
 * `colorSpace = NoColorSpace` and `flipY = false`: a decoded bitmap ignores
 * both, so the image fallback must match it.
 */
export async function loadImageTexture(src: string) {
  if (!decodesBitmaps()) return new THREE.TextureLoader().loadAsync(src);
  const bitmap = await new THREE.ImageBitmapLoader()
    .setOptions({ premultiplyAlpha: "none", colorSpaceConversion: "none" })
    .loadAsync(src);
  const texture = new THREE.Texture(bitmap);
  texture.needsUpdate = true;
  return texture;
}

/** Frees a texture and, for a decoded bitmap, its pixels. */
export function releaseTexture(texture: THREE.Texture | null) {
  if (!texture) return;
  texture.dispose();
  if (
    typeof ImageBitmap !== "undefined" &&
    texture.image instanceof ImageBitmap
  )
    texture.image.close();
}
