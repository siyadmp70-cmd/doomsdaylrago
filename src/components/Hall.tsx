"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "@/lib/motion";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/*
 * The throne hall as a 2.5D space. The still is a one-point-perspective
 * corridor, so depth is derived from distance to the vanishing point (frame
 * edges are near, the far window is deep): the cursor swings a virtual camera
 * and near pillars slide further than the far wall. On top: torches flicker,
 * the window's god rays breathe, and a layer of green haze drifts across the
 * floor.
 */
const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uHall;
  uniform sampler2D uFx;   // g: window glow, b: torch flames
  uniform vec2  uMouse;
  uniform float uTime;
  uniform float uCover;    // texture-uv scale so the image covers the canvas
  uniform vec2  uAspect;   // canvas aspect correction
  varying vec2 vUv;

  const vec2 VP = vec2(0.5, 0.43); // vanishing point (uv, y up)

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
  float nearness(vec2 uv) {
    vec2 d = abs(uv - VP) / vec2(0.5, 0.57);
    return clamp(max(d.x, d.y), 0.0, 1.0);
  }

  void main() {
    // cover-fit
    vec2 uv = (vUv - 0.5) * uAspect / uCover + 0.5;

    // parallax: near parts of the hall travel further than the far window
    vec2 shift = uMouse * vec2(0.022, 0.012);
    vec2 p = uv;
    for (int i = 0; i < 3; i++) p = uv + shift * pow(nearness(p), 1.4);

    vec3 col = texture2D(uHall, p).rgb;
    vec4 fx = texture2D(uFx, p);

    // torches: flicker in place, each flame on its own rhythm
    float fl = fbm(vec2(p.x * 14.0, uTime * 2.4)) * 0.9 + 0.35 * sin(uTime * 9.0 + p.x * 40.0);
    col += vec3(1.0, 0.55, 0.15) * fx.b * (fl - 0.35) * 0.55;
    // warm light spilling around each brazier
    col *= 1.0 + fx.b * 0.12 * sin(uTime * 6.0 + p.y * 20.0);

    // window glow breathes, god rays shimmer down from it
    float breath = 0.85 + 0.15 * sin(uTime * 0.8);
    vec2 r = p - vec2(0.5, 0.95);
    float ray = fbm(vec2(atan(r.x, -r.y) * 9.0, uTime * 0.12));
    float rays = smoothstep(0.35, 0.9, ray) * smoothstep(0.55, 0.0, abs(r.x)) * smoothstep(0.0, 0.6, -r.y + 0.2);
    col += vec3(0.25, 1.0, 0.55) * (fx.g * 0.12 * breath + rays * 0.06);

    // floor haze drifting across the aisle
    float haze = fbm(vec2(p.x * 3.0 + uTime * 0.03, p.y * 6.0 - uTime * 0.02));
    col += vec3(0.12, 0.42, 0.24) * smoothstep(0.42, 0.05, p.y) * haze * 0.35;

    // grade: darker, a touch more contrast and colour (was a CSS filter)
    col *= 0.72;
    col = (col - 0.5) * 1.06 + 0.5;
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(l), col, 1.05);
    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

export default function Hall() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const tex = (src: string, srgb = false) => {
      const t = loader.load(src);
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return t;
    };
    const IMG = 2560 / 1280;
    const uniforms = {
      uHall: { value: tex("/media/hall.webp") },
      uFx: { value: tex("/media/hall-fx.webp") },
      uMouse: { value: new THREE.Vector2() },
      uTime: { value: 0 },
      uCover: { value: 1.06 },
      uAspect: { value: new THREE.Vector2(1, 1) },
    };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment });
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    const camera = new THREE.Camera();

    const resize = () => {
      const { width, height } = el.getBoundingClientRect();
      renderer.setSize(width, height, false);
      const a = width / height;
      // cover: shrink whichever axis overflows
      uniforms.uAspect.value.set(a > IMG ? 1 : a / IMG, a > IMG ? IMG / a : 1);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const target = new THREE.Vector2();
    const onMove = (e: PointerEvent) =>
      target.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    window.addEventListener("pointermove", onMove);

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const tick = (t: number, dt: number) => {
      if (!visible) return;
      const k = 1 - Math.pow(0.95, dt / 16.67);
      uniforms.uMouse.value.lerp(target, k);
      uniforms.uTime.value = t;
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      material.dispose();
      uniforms.uHall.value.dispose();
      uniforms.uFx.value.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="hero__hall" aria-hidden />;
}
