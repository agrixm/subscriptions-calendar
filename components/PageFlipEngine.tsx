"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ABOVE, bend, COLS, HEIGHT, MARGIN, ROWS, type Turn } from "../lib/paper";
import { prepareInk, printPage } from "../lib/print";
import type { Renewal } from "../lib/calendar";

export interface Page {
  month: number;
  items: Renewal[];
}
export type Draw = (turn: Turn) => void;
type Render = (turn: Turn, page: HTMLCanvasElement, width: number) => ReturnType<typeof bend>;
const frameHeight = ABOVE + HEIGHT + MARGIN;

const vertexShader = `
  attribute float light;
  varying float brightness;
  varying vec2 coord;
  varying vec2 surface;
  uniform float paperWidth;
  void main() {
    coord = uv;
    brightness = light;
    surface = position.yz;
    gl_Position = vec4(
      position.x * 2. / (paperWidth + ${2*MARGIN}.),
      (position.y - ${ABOVE}.) * 2. / ${frameHeight}. + 1.,
      -position.z / 500., 1.);
  }`;
const fragmentShader = `
  uniform sampler2D ink;
  uniform float paperWidth;
  varying float brightness;
  varying vec2 coord;
  varying vec2 surface;
  void main() {
    if (surface.x < 0. && surface.y < -0.01) discard;
    vec2 q = (abs(coord-0.5)-0.5) * vec2(paperWidth, ${HEIGHT}.) + 23.;
    float edge = length(max(q,0.)) + min(max(q.x,q.y),0.) - 23.;
    if (edge > 0.) discard;
    vec3 paper = gl_FrontFacing && surface.y >= 0. ? texture2D(ink, coord).rgb : vec3(1.,1.,.994);
    float fiber = fract(sin(dot(floor(coord*860.), vec2(12.9898,78.233))) * 43758.5453);
    vec3 shade = paper * min(1., brightness + fiber*.007);
    gl_FragColor = vec4(mix(shade, vec3(.78), smoothstep(-1.35,-.12,edge)*.68), 1.);
  }`;

function PaperMesh({ renderer }: { renderer: RefObject<Render | null> }) {
  const { gl, scene, camera } = useThree();
  const mesh = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, COLS, ROWS);
    const light = new THREE.BufferAttribute(new Float32Array((COLS+1)*(ROWS+1)), 1);
    geometry.setAttribute("light", light);
    const material = new THREE.ShaderMaterial({
      uniforms: { ink: { value: null }, paperWidth: { value: 0 } },
      side: THREE.DoubleSide, vertexShader, fragmentShader,
    });
    const obj = new THREE.Mesh(geometry, material);
    obj.frustumCulled = false;
    return obj;
  }, []);
  useLayoutEffect(() => {
    const pos = mesh.geometry.getAttribute("position");
    const light = mesh.geometry.getAttribute("light");
    const uniforms = mesh.material.uniforms;
    let texture: THREE.CanvasTexture | undefined;
    renderer.current = (turn, page, width) => {
      if (texture?.image !== page) {
        texture?.dispose();
        texture = new THREE.CanvasTexture(page);
        texture.anisotropy = Math.min(4, gl.capabilities.getMaxAnisotropy());
        uniforms.ink.value = texture;
        uniforms.paperWidth.value = width;
      }
      const bounds = bend(pos.array as Float32Array, light.array as Float32Array, width, turn);
      pos.needsUpdate = light.needsUpdate = true;
      gl.render(scene, camera);
      return bounds;
    };
    return () => {
      renderer.current = null;
      mesh.geometry.dispose();
      mesh.material.dispose();
      texture?.dispose();
    };
  }, [gl, scene, camera, mesh, renderer]);
  return <primitive object={mesh} />;
}

// Project rows of the same bent sheet if WebGL is unavailable or still loading.
function software(canvas: HTMLCanvasElement, width: number, page: HTMLCanvasElement): Render {
  const n = (ROWS+1)*(COLS+1);
  const xyz = new Float32Array(n*3), light = new Float32Array(n);
  canvas.width = (width + 2*MARGIN)*2;
  canvas.height = frameHeight*2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.translate(width/2+MARGIN, ABOVE);
  return turn => {
    const bounds = bend(xyz, light, width, turn);
    ctx.clearRect(-canvas.width/2, -ABOVE, canvas.width, frameHeight);
    for (let row=0; row<ROWS; row++) {
      const i = row*(COLS+1), middle = (i+COLS/2)*3;
      const y = -xyz[middle+1], dy = -xyz[middle+1+(COLS+1)*3] - y;
      if (y > 0 && xyz[middle+2] < 0) continue;
      const inset = Math.max(0, 23 - Math.min(row, ROWS-1-row)*HEIGHT/ROWS);
      const half = xyz[(i+COLS)*3] - 23 + Math.sqrt(529-inset*inset);
      const h = Math.abs(dy)+0.75, top = Math.min(y,y+dy);
      if (dy>0 && xyz[middle+2]>=0) ctx.drawImage(page, 0, row*page.height/ROWS, page.width,
        page.height/ROWS, -half, top, 2*half, h);
      else {
        ctx.fillStyle = "#fffefa";
        ctx.fillRect(-half, top, 2*half, h);
      }
      ctx.fillStyle = "rgba(0,0,0," + Math.max(0,1-light[i]) + ")";
      ctx.fillRect(-half, top, 2*half, h);
    }
    return bounds;
  };
}

export default function PageFlipEngine({ page, draw, turn }: {
  page: Page | null;
  draw: RefObject<Draw | null>;
  turn: RefObject<Turn>;
}) {
  const [webgl, setWebgl] = useState(false);
  const renderer = useRef<Render | null>(null);
  const fallback = useRef<HTMLCanvasElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void prepareInk().catch(() => {});
    const probe = document.createElement("canvas").getContext("webgl2");
    setWebgl(!!probe);
    probe?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  useLayoutEffect(() => {
    if (!page) return;
    const canvas = fallback.current!;
    const shade = shadow.current!;
    const width = shade.parentElement!.getBoundingClientRect().width;
    const ink = printPage(width, page.month, page.items, getComputedStyle(shade).fontFamily);
    let fallbackRender: Render | undefined;
    draw.current = state => {
      const render = renderer.current ?? (fallbackRender ??= software(canvas, width, ink));
      canvas.hidden = !!renderer.current;
      const {top, bottom} = render(state, ink, width);
      const p = state.progress;
      const lift = Math.sin(Math.PI*p);
      shade.style.top = top + "px";
      shade.style.height = bottom-top + 8*lift + "px";
      shade.style.opacity = String(lift * .2);
      shade.style.filter = "blur(" + (3+lift*11) + "px)";
    };
    draw.current(turn.current);
    return () => { draw.current = null; };
  }, [page, draw, turn]);
  return <>
    <div ref={shadow} className="cast-shadow" hidden={!page} />
    <div className="flip" aria-hidden style={{ top: -ABOVE, bottom: -MARGIN, left: -MARGIN,
      right: -MARGIN, visibility: page ? "visible" : "hidden" }}>
      {webgl && <Canvas frameloop="never" dpr={[1.5, 2.5]}
        gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}>
        <PaperMesh renderer={renderer} />
      </Canvas>}
      <canvas ref={fallback} className="absolute inset-0 size-full" />
    </div>
  </>;
}
