"use client";

import { useSyncExternalStore } from "react";

/**
 * Renderers that draw WebGL on the processor (no GPU: SwiftShader, Mesa's
 * llvmpipe/softpipe/lavapipe, Windows' Basic Render Driver). There every
 * frame of the sword or the dither blocks the page for ~100 ms.
 */
const SOFTWARE_RENDERER =
  /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render driver/i;

let supported: boolean | null = null;

function rendererName(gl: WebGL2RenderingContext) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return String(
    gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? "",
  );
}

function detectWebGL2() {
  if (supported === null) {
    try {
      const gl = document
        .createElement("canvas")
        .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
      supported = gl ? !SOFTWARE_RENDERER.test(rendererName(gl)) : false;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      supported = false;
    }
  }
  return supported;
}

const subscribe = () => () => {};

/**
 * `null` while rendering on the server, then whether WebGL2 runs on a GPU.
 * Without one (or without WebGL2) the static fallbacks are used.
 */
export function useWebGLSupport() {
  return useSyncExternalStore(subscribe, detectWebGL2, () => null);
}
