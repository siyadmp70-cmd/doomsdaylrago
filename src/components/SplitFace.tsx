"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { gsap } from "@/lib/motion";

/* x of the image's lightning seam, top → bottom (0..1 of width), traced from the art */
const SEAM = [
  0.5027, 0.5015, 0.4992, 0.5048, 0.5087, 0.5061, 0.5094, 0.5117, 0.5058, 0.5015, 0.5023, 0.4717, 0.4999, 0.5027, 0.5053,
  0.5054, 0.5046, 0.4957, 0.5, 0.4891, 0.4908, 0.4972, 0.5054, 0.5152, 0.5175, 0.5025, 0.5112, 0.5081, 0.5053, 0.5023, 0.5,
  0.5023, 0.4914, 0.5029, 0.5051, 0.5096, 0.5077, 0.5027, 0.5002, 0.4958, 0.4963, 0.4919, 0.4932, 0.4983, 0.4614, 0.4736,
  0.4791, 0.4823, 0.4897, 0.4985, 0.5007, 0.5045, 0.5041, 0.5027, 0.5014, 0.5196, 0.5254, 0.5048, 0.5077, 0.5067, 0.5043,
  0.5026, 0.5058, 0.5051,
];
const ASPECT = 1104 / 1962;

/** fired on every strike so the hero can flash and shake with it */
export const STRIKE_EVENT = "doom:strike";

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uImg;
  uniform sampler2D uSeam;   // 64x1, x encoded in R (hi) + G (lo)
  uniform float uTime;
  uniform float uStrike;     // 0..1 bolt head travelling down
  uniform float uBolt;       // bolt brightness
  uniform float uReveal;     // 0..1 faces burn open from the seam
  uniform float uLive;       // idle crackle along the seam
  uniform vec2  uMouse;      // -1..1
  uniform float uNear;       // cursor closeness to the seam
  uniform float uAspect;
  varying vec2 vUv;

  const vec3 DOOM = vec3(0.224, 1.0, 0.533);
  const vec3 HOT  = vec3(0.82, 1.0, 0.9);

  float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float seamAt(float yTop) {
    float f = clamp(yTop, 0.0, 1.0) * 63.0;
    float i = floor(f);
    vec4 a = texture2D(uSeam, vec2((i + 0.5) / 64.0, 0.5));
    vec4 b = texture2D(uSeam, vec2((min(i + 1.0, 63.0) + 0.5) / 64.0, 0.5));
    float xa = (a.r * 255.0 * 256.0 + a.g * 255.0) / 65535.0;
    float xb = (b.r * 255.0 * 256.0 + b.g * 255.0) / 65535.0;
    return mix(xa, xb, f - i);
  }

  void main() {
    vec2 uv = vUv;
    float yTop = 1.0 - uv.y;
    float sx = seamAt(yTop);
    float d = uv.x - sx;                       // signed distance to the seam
    float dA = abs(d) * uAspect;               // in height units

    vec3 img = texture2D(uImg, uv).rgb;

    // ---- cursor picks a side: that face is lit, the other sinks
    float side = smoothstep(-0.015, 0.015, d);  // 0 = Doom, 1 = Stark
    float m = uMouse.x;
    float lift = mix(0.22 * max(-m, 0.0) - 0.14 * max(m, 0.0), 0.22 * max(m, 0.0) - 0.14 * max(-m, 0.0), side);
    vec3 col = img * (1.0 + lift);
    col += DOOM * img.g * 0.25 * max(lift, 0.0);

    // ---- reveal: burns outward from the seam with a ragged green edge
    float n = noise(vec2(yTop * 14.0, uTime * 0.6)) * 0.07 + noise(vec2(yTop * 46.0, 3.1)) * 0.03;
    float r = uReveal * 0.72;
    float vis = smoothstep(r, r - 0.05, abs(d) + n - 0.01);
    float edgeBand = exp(-pow((abs(d) + n - r) / 0.012, 2.0)) * (1.0 - smoothstep(0.92, 1.0, uReveal));

    // ---- the bolt: jagged, flickering, struck from the top down
    float jag = (noise(vec2(yTop * 26.0, floor(uTime * 18.0))) - 0.5) * 0.028
              + (noise(vec2(yTop * 95.0, floor(uTime * 24.0) + 7.0)) - 0.5) * 0.01;
    float bd = abs(uv.x - (sx + jag)) * uAspect;
    float head = uStrike * 1.12;
    float lit = smoothstep(head, head - 0.04, yTop);
    float tip = exp(-pow((yTop - head + 0.02) / 0.03, 2.0)) * step(uStrike, 0.999);
    float core = exp(-pow(bd / 0.0018, 2.0));
    float glow = 0.006 / (bd + 0.006);
    // a forked branch splitting off mid-way
    float by = clamp((yTop - 0.38) / 0.3, 0.0, 1.0);
    float bx = sx + jag * 0.6 + by * by * 0.09 + (noise(vec2(yTop * 60.0, floor(uTime * 20.0))) - 0.5) * 0.012;
    float branch = exp(-pow(abs(uv.x - bx) * uAspect / 0.0014, 2.0)) * step(0.38, yTop) * step(yTop, 0.68) * (1.0 - by);
    float bolt = (core * 1.6 + glow * 0.55 + branch * 0.9 + tip * glow * 1.5) * lit * uBolt;

    // ---- live current: sparks racing down the seam, hotter near the cursor
    float run = pow(fract(yTop * 2.2 - uTime * 1.3 + noise(vec2(uTime * 2.0, 1.0)) * 0.3), 14.0);
    float hum = 0.55 + 0.45 * noise(vec2(uTime * 9.0, yTop * 8.0));
    float seamGlow = exp(-dA / 0.016) * (0.16 * hum + run * 0.7) * uLive * (1.0 + uNear * 1.4);

    col = col * vis;
    col += DOOM * edgeBand * 1.8 + HOT * edgeBand * 0.6;
    col += mix(DOOM, HOT, clamp(core * lit * uBolt, 0.0, 1.0)) * bolt;
    col += DOOM * seamGlow * vis;

    // ---- feather the frame into the hall: soft sides, top and bottom
    float lum = dot(img, vec3(0.299, 0.587, 0.114));
    float faces = exp(-pow((uv.x - 0.52) / 0.36, 2.0) - pow((yTop - 0.55) / 0.46, 2.0));
    float matte = mix(smoothstep(0.025, 0.12, lum), 1.0, smoothstep(0.2, 0.6, faces));
    float frame = smoothstep(0.0, 0.2, uv.x) * smoothstep(1.0, 0.8, uv.x)
                * smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.9, uv.y);
    float a = vis * matte * frame;
    float fx = clamp(bolt * 0.9 + edgeBand + seamGlow, 0.0, 1.0) * frame;
    float A = clamp(max(a, fx), 0.0, 1.0);
    gl_FragColor = vec4(col * frame, A);
  }
`;

export default function SplitFace({ start }: { start: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ intro: () => void } | null>(null);

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, premultipliedAlpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);

    const img = new THREE.TextureLoader().load("/media/split.webp");
    img.colorSpace = THREE.NoColorSpace;
    img.minFilter = THREE.LinearMipmapLinearFilter;
    img.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const data = new Uint8Array(64 * 4);
    SEAM.forEach((x, i) => {
      const v = Math.round(x * 65535);
      data[i * 4] = v >> 8;
      data[i * 4 + 1] = v & 255;
      data[i * 4 + 3] = 255;
    });
    const seam = new THREE.DataTexture(data, 64, 1);
    seam.magFilter = seam.minFilter = THREE.NearestFilter;
    seam.needsUpdate = true;

    const uniforms = {
      uImg: { value: img },
      uSeam: { value: seam },
      uTime: { value: 0 },
      uStrike: { value: 0 },
      uBolt: { value: 0 },
      uReveal: { value: 0 },
      uLive: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
      uNear: { value: 0 },
      uAspect: { value: ASPECT },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      blending: THREE.NoBlending,
      depthTest: false,
    });
    const scene = new THREE.Scene();
    const camera = new THREE.Camera();
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

    const resize = () => {
      const r = el.getBoundingClientRect();
      renderer.setSize(r.width, r.height, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    // ---- cursor: side lighting, a slow lean, and crackle that grows near the rift
    const target = { x: 0, near: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      target.x = gsap.utils.clamp(-1, 1, (e.clientX - cx) / (window.innerWidth * 0.4));
      target.near = Math.max(0, 1 - Math.abs(e.clientX - cx) / (r.width * 0.45));
    };
    window.addEventListener("pointermove", onMove);
    gsap.set(el, { transformPerspective: 1400, transformOrigin: "50% 70%" });
    const rotY = gsap.quickTo(el, "rotationY", { duration: 1.4, ease: "power3.out" });
    const posX = gsap.quickTo(el, "x", { duration: 1.8, ease: "power3.out" });

    const strike = (power: number, speed = 0.42) => {
      const tl = gsap.timeline();
      tl.set(uniforms.uStrike, { value: 0 })
        .set(uniforms.uBolt, { value: 1 })
        .to(uniforms.uStrike, { value: 1, duration: speed, ease: "power3.in" })
        .add(() => window.dispatchEvent(new CustomEvent(STRIKE_EVENT, { detail: power })))
        .to(uniforms.uBolt, { value: 0, duration: 0.9 + power * 0.6, ease: "power2.out" }, ">0.05");
      return tl;
    };

    // ---- render loop, paused off-screen; idle re-strikes every few seconds
    let visible = true;
    let ready = false;
    let next = 0;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const tick = (t: number, dt: number) => {
      if (!visible) return;
      const k = 1 - Math.pow(0.93, dt / 16.67);
      const mv = uniforms.uMouse.value;
      mv.x += (target.x - mv.x) * k;
      uniforms.uNear.value += (target.near - uniforms.uNear.value) * k;
      rotY(mv.x * 5);
      posX(mv.x * 14);
      uniforms.uTime.value = t;
      if (ready && t > next && window.scrollY < window.innerHeight * 0.3) {
        strike(0.35, 0.22);
        next = t + 6 + Math.random() * 4;
      }
      renderer.render(scene, camera);
    };
    gsap.ticker.add(tick);

    api.current = {
      intro: () => {
        const tl = gsap.timeline({ delay: 0.35 });
        tl.add(strike(1), 0)
          .to(uniforms.uReveal, { value: 1, duration: 2.8, ease: "power3.out" }, 0.44)
          .to(uniforms.uLive, { value: 1, duration: 1.6, ease: "power2.out" }, 1.2)
          .add(() => {
            ready = true;
            next = gsap.ticker.time + 4;
          });
      },
    };

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      io.disconnect();
      material.dispose();
      img.dispose();
      seam.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    if (start) api.current?.intro();
  }, [start]);

  return <div ref={host} className="hero__portrait hero__portrait--split" aria-label="Doom and Stark, split by lightning" role="img" />;
}
