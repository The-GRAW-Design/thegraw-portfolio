"use client";

import { useEffect, type RefObject } from "react";
import * as THREE from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { SwordMode } from "@/features/hero-sword/types";
import type { DeviceTilt } from "@/hooks/use-device-tilt";
import { heroWaitsForScroll } from "@/features/hero-sword/utils/intro";
import { mixPose, slotPose } from "@/features/hero-sword/utils/pose";
import {
  HERO_REVEAL_SCROLL,
  SWORD_LOAD_DELAY,
  SWORD_REVEAL_DELAY,
} from "@/features/hero-sword/utils/reveal";
import {
  loadRoomMap,
  unpackRoomMap,
} from "@/features/hero-sword/utils/room-map";
import { resetSwordWake, SWORD_WAKE } from "@/features/hero-sword/utils/wake";
import {
  FRAME_SLACK_SECONDS,
  TOUCH_FRAME_SECONDS,
} from "@/constants/frame-rate";
import { EASE, gsap, ScrollTrigger } from "@/lib/gsap";
import { releaseTexture } from "@/lib/three-image-texture";
import { asset } from "@/utils/asset";

const MAX_DPR = 2;
/**
 * Most pixels drawn per frame (a 4K screen at 1x): past it (5K, 4K on a 2x
 * screen) the canvas renders a little under the device resolution, so the
 * full-screen sword keeps its frame rate.
 */
const MAX_PIXELS = 3840 * 2160;
/** A narrow lens: the sword keeps the flat look of the Figma image. */
const FOV = 18;
/** Model units along x: blade tip and pommel end. */
const MODEL = { tip: -0.7461, pommel: 0.2351 };
const MODEL_LENGTH = MODEL.pommel - MODEL.tip;
const MODEL_MID = (MODEL.pommel + MODEL.tip) / 2;
/** Idle motion: float (px), roll around the blade and cursor tilt (rad). */
const IDLE = { float: 5, roll: 0.14, tiltX: 0.16, tiltY: 0.28 };
/**
 * Phones: on top of the lean, the sword slides this far (px) the way the
 * phone tilts, a parallax over the page.
 */
const TILT_SHIFT = 24;
/**
 * Phones: the upright sword turns slowly around its blade in the hero (like
 * a model viewer turntable, 20°/s).
 */
const TURNTABLE_SPEED = THREE.MathUtils.degToRad(20);
/** Share of the room the hilt reflects (the blade reflects all of it). */
const HILT_REFLECTION = 0.3;
/** Blade speed (px/s) that stirs the hero dither at full strength. */
const WAKE_SPEED = 2600;

const dockEase = gsap.parseEase(EASE.inOut);
const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Runs `callback` once the page has loaded and the browser has a moment. */
function afterPageLoad(callback: () => void) {
  let idle = 0;
  let timer = 0;
  const schedule = () => {
    // Safari has no requestIdleCallback.
    if (typeof window.requestIdleCallback === "function")
      idle = window.requestIdleCallback(callback, { timeout: 1000 });
    else timer = window.setTimeout(callback, 50);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idle) window.cancelIdleCallback(idle);
    window.clearTimeout(timer);
  };
}

function setMode(stack: HTMLElement, mode: SwordMode) {
  stack.dataset.sword = mode;
}

function disposeObject(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials: THREE.Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) value.dispose();
      });
      material.dispose();
    });
  });
}

/**
 * The home sword in 3D, drawn on a fixed canvas over the hero stack. It rests
 * in the `[data-sword-slot]` boxes (hero, then "Projetos"), read live every
 * frame, so it moves with the page:
 * - entry, on the first scroll when the site opens on the home on desktop
 *   (the hero shows its background alone until then), or on load (back from
 *   another page, or on phones): flies in tip first, spinning, and lands with a
 *   shockwave through the hero dither (`SWORD_WAKE`);
 * - scroll: while "Projetos" comes up, it turns over and settles into its
 *   slot there, upright on desktop, flat on phones;
 * - idle: floats, rolls a little and leans toward the cursor; on phones it
 *   turns slowly around its blade instead, and leans and slides with the
 *   tilt of the phone (`deviceTilt`).
 * Renders only while the hero or "Projetos" is on screen (the stack also
 * holds the cases, which cover the hero); disposes everything.
 */
export function useSwordScene(
  containerRef: RefObject<HTMLDivElement | null>,
  deviceTilt: RefObject<DeviceTilt>,
) {
  useEffect(() => {
    const container = containerRef.current;
    const stack = container?.closest<HTMLElement>("[data-hero-stack]");
    const heroSlot = stack?.querySelector('[data-sword-slot="hero"]');
    const projectsSlot = stack?.querySelector('[data-sword-slot="projects"]');
    const projects = projectsSlot?.closest("section");
    if (!container || !stack || !heroSlot || !projectsSlot || !projects) return;

    const startedAt = performance.now();
    let disposed = false;
    let visible = true;
    /** "Projetos" has gone past the top: the cases cover the hero. */
    let passed = false;
    /** The site opened on the home: the sword waits for the first scroll. */
    const onScroll = heroWaitsForScroll();
    /** Time for the sword to fly in (the first scroll, or right away). */
    let revealed = !onScroll;
    let model: THREE.Object3D | null = null;
    /** The sword materials: each holds the room map, turned with the slot. */
    const materials: THREE.MeshStandardMaterial[] = [];

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const canvas = renderer.domElement;
    canvas.className = "block size-full";
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    // The room the sword reflects, unpacked once the model has loaded.
    let roomMap: THREE.WebGLRenderTarget | null = null;

    // The light and the reflections turn with the slot angle, so the sword
    // looks the same lying or upright (the Figma uses one photo, rotated).
    const KEY_DIRECTION = new THREE.Vector3(-0.25, 1, 0.45);
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.copy(KEY_DIRECTION);
    // Little fill, so the hilt keeps deep shade on the side away from the key.
    const fill = new THREE.AmbientLight(0xffffff, 0.06);
    scene.add(key, fill);

    const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 10);
    const pivot = new THREE.Group();
    // Spin around the blade first, then lean, then lie at the slot angle.
    pivot.rotation.order = "ZYX";
    pivot.visible = false;
    scene.add(pivot);

    // Viewport px <-> world: z = 0 is the screen plane, 1 unit = 1 CSS px.
    const viewport = { width: 1, height: 1 };
    /** Ticker time of the last frame drawn (s). */
    let lastTime = 0;
    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      viewport.width = width;
      viewport.height = height;
      renderer.setPixelRatio(
        Math.min(
          window.devicePixelRatio,
          MAX_DPR,
          Math.sqrt(MAX_PIXELS / (width * height)),
        ),
      );
      renderer.setSize(width, height, false);
      const distance = height / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
      camera.aspect = width / height;
      camera.position.set(0, 0, distance);
      camera.near = distance * 0.05;
      camera.far = distance * 4;
      camera.updateProjectionMatrix();
      // Resizing cleared the canvas: draw again before the browser paints it
      // (blank until the next frame otherwise, a blink).
      if (model) tick(lastTime, 0);
    };

    // Scroll: 0 in the hero, 1 once "Projetos" is centred on screen.
    let dock = 0;
    const dockTrigger = ScrollTrigger.create({
      trigger: projects,
      start: "top bottom",
      end: "center center",
      onUpdate: (self) => {
        dock = self.progress;
      },
      onRefresh: (self) => {
        dock = self.progress;
      },
    });

    // GSAP-driven: entry flight and the shockwave it leaves.
    const intro = { travel: 1, spin: 0, quiver: 0 };
    const ring = { radius: 0, strength: 0 };

    const pointer = { x: 0, y: 0 };
    const tilt = { x: 0, y: 0 };
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const onPointerMove = (event: PointerEvent) => {
      pointer.x = (event.clientX / viewport.width) * 2 - 1;
      pointer.y = (event.clientY / viewport.height) * 2 - 1;
    };
    if (finePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }

    let last: { x: number; y: number; time: number } | null = null;
    let turntableSpin = 0;
    // Time of the ticks skipped on touch screens, added to the next drawn one.
    let carried = 0;
    let lastScroll = -1;
    const tick = (time: number, tickDelta: number) => {
      if (!model) return;
      carried += tickDelta;
      const scrolled = window.scrollY !== lastScroll;
      lastScroll = window.scrollY;
      // Touch screens: at most ~60 frames a second while the page holds
      // still. While it scrolls, every frame: the sword keeps to the page in
      // the same frame. A direct call after a resize always draws.
      if (
        !finePointer &&
        !scrolled &&
        tickDelta > 0 &&
        carried / 1000 < TOUCH_FRAME_SECONDS - FRAME_SLACK_SECONDS
      )
        return;
      const deltaTime = carried;
      carried = 0;
      lastTime = time;
      const frames = Math.min(deltaTime / (1000 / 60), 4);

      // Rest pose: between the two slots, as the page scrolls.
      const eased = dockEase(dock);
      const heroPose = slotPose(heroSlot);
      const pose = mixPose(heroPose, slotPose(projectsSlot), eased);

      // Phones (upright in the hero): the turntable runs while the hero is
      // on screen alone and holds still once "Projetos" comes up; settling
      // there finishes the turn at the nearest flat side.
      const turntable = heroPose.angle > Math.PI / 4;
      if (turntable && dock < 0.001) {
        turntableSpin -= (deltaTime / 1000) * TURNTABLE_SPEED;
      }
      const flatSide = Math.round(turntableSpin / (Math.PI * 2)) * Math.PI * 2;
      const spin = turntable
        ? turntableSpin + (flatSide - turntableSpin) * eased
        : Math.sin(time * 0.6) * IDLE.roll;

      // Entry: from beyond the hilt end, along the blade, tip first. It
      // starts with the whole blade past the screen edge.
      const toHilt = { x: Math.cos(pose.angle), y: -Math.sin(pose.angle) };
      const toEdge =
        Math.abs(toHilt.x) * (toHilt.x > 0 ? viewport.width - pose.x : pose.x) +
        Math.abs(toHilt.y) * (toHilt.y > 0 ? viewport.height - pose.y : pose.y);
      const reach = toEdge + pose.length * 0.6;
      const x = pose.x + toHilt.x * reach * intro.travel;
      const y =
        pose.y +
        toHilt.y * reach * intro.travel +
        Math.sin(time * 0.9) * IDLE.float * (1 - intro.travel);

      // The cursor, or the phone's tilt (both -1–1 on the screen axes). On
      // phones the tilt only moves it in the hero: it fades out as the sword
      // settles into "Projetos", where it lies still (asked on 2026-12-03).
      const input = finePointer ? pointer : deviceTilt.current;
      const follow = finePointer ? 1 : 1 - eased;
      const lag = 1 - Math.pow(0.92, frames);
      tilt.x += (input.y * follow - tilt.x) * lag;
      tilt.y += (input.x * follow - tilt.y) * lag;
      const shift = finePointer ? 0 : TILT_SHIFT * (1 - intro.travel);

      // Turns over once while it settles into "Projetos".
      const turn = eased * Math.PI * 2;
      const lift = Math.sin(Math.PI * eased) * pose.length * 0.22;
      pivot.position.set(
        x + tilt.y * shift - viewport.width / 2,
        viewport.height / 2 - (y + tilt.x * shift),
        lift,
      );
      pivot.rotation.set(
        intro.spin + turn + spin + tilt.x * IDLE.tiltX,
        tilt.y * IDLE.tiltY,
        pose.angle + Math.sin(time * 38) * 0.035 * intro.quiver,
      );
      pivot.scale.setScalar(pose.length / MODEL_LENGTH);
      materials.forEach((material) => {
        material.envMapRotation.z = pose.angle;
      });
      key.position.copy(KEY_DIRECTION).applyAxisAngle(Z_AXIS, pose.angle);
      renderer.render(scene, camera);

      // The blade, tip to pommel, pushes the hero dither while it moves.
      const half = pose.length / 2;
      SWORD_WAKE.a.x = x - toHilt.x * half;
      SWORD_WAKE.a.y = y - toHilt.y * half;
      SWORD_WAKE.b.x = x + toHilt.x * half;
      SWORD_WAKE.b.y = y + toHilt.y * half;
      const speed = last
        ? Math.hypot(x - last.x, y - last.y) / Math.max(time - last.time, 1e-3)
        : 0;
      last = { x, y, time };
      const target = Math.min(1, speed / WAKE_SPEED);
      SWORD_WAKE.strength +=
        (target - SWORD_WAKE.strength) * (1 - Math.pow(0.8, frames));
      SWORD_WAKE.ring = ring.radius;
      SWORD_WAKE.ringStrength = ring.strength;
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    resize();

    const updateLoop = () => {
      gsap.ticker.remove(tick);
      if (visible && !passed && revealed && model && !disposed) {
        gsap.ticker.add(tick);
        canvas.style.visibility = "visible";
      } else {
        canvas.style.visibility = "hidden";
        resetSwordWake();
        last = null;
      }
    };
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateLoop();
    });
    intersectionObserver.observe(stack);
    const passTrigger = ScrollTrigger.create({
      trigger: projects,
      start: "bottom top",
      onEnter: () => {
        passed = true;
        updateLoop();
      },
      onLeaveBack: () => {
        passed = false;
        updateLoop();
      },
    });

    let flight: gsap.core.Timeline | null = null;
    const fly = () => {
      if (!revealed || !model || flight) return;
      // Back from another page: the knight forms first, as the page starts.
      const elapsed = (performance.now() - startedAt) / 1000;
      flight = gsap
        .timeline({
          delay: onScroll
            ? SWORD_REVEAL_DELAY
            : Math.max(0, SWORD_LOAD_DELAY - elapsed),
          // Nothing shows before the flight.
          onStart: () => {
            pivot.visible = true;
          },
        })
        .fromTo(
          intro,
          { travel: 1, spin: Math.PI * 3 },
          { travel: 0, spin: 0, duration: 1.35, ease: EASE.expo },
        )
        // It bites in: the blade shivers and the shockwave runs out.
        .fromTo(
          intro,
          { quiver: 1 },
          { quiver: 0, duration: 0.9, ease: EASE.out },
          0.22,
        )
        .fromTo(
          ring,
          { radius: 0, strength: 1 },
          {
            radius: () => Math.hypot(viewport.width, viewport.height) * 0.75,
            strength: 0,
            duration: 1.6,
            ease: "power2.out",
          },
          0.2,
        );
    };
    const revealTrigger = onScroll
      ? ScrollTrigger.create({
          start: HERO_REVEAL_SCROLL,
          end: "max",
          once: true,
          onEnter: () => {
            revealed = true;
            fly();
            updateLoop();
          },
        })
      : null;
    // The model and the room it reflects load after the page's own files,
    // and its shaders compile in the background where the browser can
    // (KHR_parallel_shader_compile), so neither holds up the page nor stalls
    // a frame.
    let pending: THREE.Object3D | null = null;
    const prepare = async () => {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const [gltf, room] = await Promise.all([
        loader.loadAsync(asset("/models/sword.glb")),
        loadRoomMap(),
      ]);
      if (disposed) {
        disposeObject(gltf.scene);
        releaseTexture(room);
        return;
      }
      // Disposed with the scene if it goes before the model is ready.
      pending = gltf.scene;
      roomMap = unpackRoomMap(renderer, room);
      const environment = roomMap.texture;
      const anisotropy = renderer.capabilities.getMaxAnisotropy();
      gltf.scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.frustumCulled = false;
        const material = object.material as THREE.MeshStandardMaterial;
        [material.map, material.normalMap, material.roughnessMap].forEach(
          (texture) => {
            if (texture) texture.anisotropy = anisotropy;
          },
        );
        // The room map is set on each material: three only applies
        // `envMapIntensity` to a material's own map, not to the scene's.
        // The hilt (grip, guard, ring, pommel) takes less of the room, so
        // the key light shapes it with visible shade; the blade keeps the
        // full reflection.
        material.envMap = environment;
        material.envMapIntensity = material.name.includes("Lamina")
          ? 1
          : HILT_REFLECTION;
        materials.push(material);
      });
      // Centred between the tip and the pommel end.
      gltf.scene.position.x = -MODEL_MID;
      pivot.add(gltf.scene);
      await renderer.compileAsync(scene, camera);
      if (disposed) return;
      pending = null;
      model = gltf.scene;
      setMode(stack, "live");
      fly();
      updateLoop();
    };
    const cancelPrepare = afterPageLoad(() => {
      prepare().catch(() => {
        if (!disposed) setMode(stack, "static");
      });
    });

    return () => {
      disposed = true;
      cancelPrepare();
      gsap.ticker.remove(tick);
      flight?.kill();
      dockTrigger.kill();
      passTrigger.kill();
      revealTrigger?.kill();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      if (model) disposeObject(model);
      if (pending) disposeObject(pending);
      roomMap?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
      resetSwordWake();
      delete stack.dataset.sword;
    };
  }, [containerRef, deviceTilt]);
}
