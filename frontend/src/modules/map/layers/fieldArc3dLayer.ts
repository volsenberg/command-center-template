import * as maplibregl from "maplibre-gl";
import type { HeatmapRamp } from "@/modules/programs/data/category-meta";
import type { FieldFlowArc } from "@/modules/programs/types";

interface ArcSegmentPoint {
  mx: number;
  my: number;
  elev: number;
}

interface CompiledArc {
  points: ArcSegmentPoint[];
  color: [number, number, number];
  phase: number;
}

interface ProgramBundle {
  arcProgram: WebGLProgram;
  pulseProgram: WebGLProgram;
}

function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean, 16);
  if (!Number.isFinite(num)) return [0.08, 0.72, 0.65];
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

function sampleRampColor(
  ramp: HeatmapRamp,
  score: number,
): [number, number, number] {
  const stops = [0.05, 0.32, 0.55, 0.76, 0.94];
  if (score <= stops[0]) return hexToRgb01(ramp[0]);
  if (score >= stops[4]) return hexToRgb01(ramp[4]);
  for (let i = 0; i < stops.length - 1; i++) {
    if (score >= stops[i] && score <= stops[i + 1]) {
      const t = (score - stops[i]) / (stops[i + 1] - stops[i]);
      const a = hexToRgb01(ramp[i]);
      const b = hexToRgb01(ramp[i + 1]);
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
    }
  }
  return hexToRgb01(ramp[2]);
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Failed to create WebGL shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`WebGL shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vertSrc: string,
  fragSrc: string,
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const program = gl.createProgram();
  if (!program) throw new Error("Failed to create WebGL program");
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`WebGL program link error: ${info}`);
  }
  return program;
}

function applyProjectionUniforms(
  gl: WebGL2RenderingContext,
  program: WebGLProgram,
  proj: maplibregl.CustomLayerProjectionData,
) {
  const uMat = gl.getUniformLocation(program, "u_projection_matrix");
  if (uMat) gl.uniformMatrix4fv(uMat, false, proj.mainMatrix);

  const uFallback = gl.getUniformLocation(
    program,
    "u_projection_fallback_matrix",
  );
  if (uFallback) gl.uniformMatrix4fv(uFallback, false, proj.fallbackMatrix);

  const uMerc = gl.getUniformLocation(
    program,
    "u_projection_tile_mercator_coords",
  );
  if (uMerc) gl.uniform4fv(uMerc, proj.tileMercatorCoords);

  const uClip = gl.getUniformLocation(program, "u_projection_clipping_plane");
  if (uClip) gl.uniform4fv(uClip, proj.clippingPlane);

  const uOrigin = gl.getUniformLocation(program, "u_projection_tile_origin");
  if (uOrigin) gl.uniform4fv(uOrigin, proj.tileOrigin);

  const uOriginPos = gl.getUniformLocation(
    program,
    "u_projection_tile_origin_position",
  );
  if (uOriginPos) gl.uniform2fv(uOriginPos, proj.tileOriginPosition);

  const uTrans = gl.getUniformLocation(program, "u_projection_transition");
  if (uTrans) gl.uniform1f(uTrans, proj.projectionTransition);
}

const ARC_STEPS = 44;
const ARC_FLOATS_PER_VERTEX = 11;
const PULSE_FLOATS_PER_VERTEX = 6;

export class FieldArc3dLayer implements maplibregl.CustomLayerInterface {
  id: string;
  readonly type = "custom" as const;
  readonly renderingMode = "3d" as const;

  private map: maplibregl.Map | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private programsByDefine = new Map<string, ProgramBundle>();
  private arcBuffer: WebGLBuffer | null = null;
  private pulseBuffer: WebGLBuffer | null = null;

  private arcs: CompiledArc[] = [];
  private arcVertexCount = 0;
  private arcFloatData = new Float32Array(0);
  private pulseFloatData = new Float32Array(0);
  private glowColor: [number, number, number] = [0.6, 0.96, 0.89];

  constructor(id = "field-arc-3d-layer") {
    this.id = id;
  }

  updateData(flows: FieldFlowArc[], ramp: HeatmapRamp): void {
    this.glowColor = hexToRgb01(ramp[1]);
    const outgoing = flows.filter(
      (f) => f.actualAmount > 0 && f.sourceProvinceCode !== f.targetProvinceCode,
    );
    if (outgoing.length === 0) {
      this.arcs = [];
      this.arcVertexCount = 0;
      this.arcFloatData = new Float32Array(0);
      this.pulseFloatData = new Float32Array(0);
      this.map?.triggerRepaint();
      return;
    }

    const maxOutgoing = Math.max(...outgoing.map((f) => f.actualAmount), 1);
    const compiled: CompiledArc[] = [];

    outgoing.forEach((flow, idx) => {
      const normalized = flow.actualAmount / maxOutgoing;
      const shareScore = Math.max(
        0.05,
        Math.min(0.95, Math.pow(normalized, 0.38)),
      );
      const color = sampleRampColor(ramp, shareScore);

      const src = flow.sourceCoordinates;
      const dst = flow.targetCoordinates;
      const distDeg = Math.hypot(dst[0] - src[0], dst[1] - src[1]);
      const peakMeters = Math.min(Math.max(distDeg * 24_000, 65_000), 520_000);

      const points: ArcSegmentPoint[] = [];
      for (let s = 0; s <= ARC_STEPS; s++) {
        const t = s / ARC_STEPS;
        const lng = src[0] + (dst[0] - src[0]) * t;
        const lat = src[1] + (dst[1] - src[1]) * t;
        const mc = maplibregl.MercatorCoordinate.fromLngLat([lng, lat]);
        const elev = Math.sin(Math.PI * t) * peakMeters;
        points.push({ mx: mc.x, my: mc.y, elev });
      }

      compiled.push({
        points,
        color,
        phase: (idx * 0.17) % 1,
      });
    });

    this.arcs = compiled;

    const totalVerts = compiled.length * ARC_STEPS * 6;
    const data = new Float32Array(totalVerts * ARC_FLOATS_PER_VERTEX);
    let offset = 0;

    for (const arc of compiled) {
      const pts = arc.points;
      const [r, g, b] = arc.color;
      for (let s = 0; s < ARC_STEPS; s++) {
        const p0 = pts[s];
        const p1 = pts[s + 1];
        const pNext = s + 1 < ARC_STEPS ? pts[s + 2] : p1;

        const pushVert = (
          px: number,
          py: number,
          pz: number,
          nx: number,
          ny: number,
          nz: number,
          side: number,
        ) => {
          data[offset++] = px;
          data[offset++] = py;
          data[offset++] = pz;
          data[offset++] = nx;
          data[offset++] = ny;
          data[offset++] = nz;
          data[offset++] = side;
          data[offset++] = r;
          data[offset++] = g;
          data[offset++] = b;
          data[offset++] = 1.0;
        };

        pushVert(p0.mx, p0.my, p0.elev, p1.mx, p1.my, p1.elev, -1);
        pushVert(p0.mx, p0.my, p0.elev, p1.mx, p1.my, p1.elev, 1);
        pushVert(p1.mx, p1.my, p1.elev, pNext.mx, pNext.my, pNext.elev, -1);

        pushVert(p0.mx, p0.my, p0.elev, p1.mx, p1.my, p1.elev, 1);
        pushVert(p1.mx, p1.my, p1.elev, pNext.mx, pNext.my, pNext.elev, 1);
        pushVert(p1.mx, p1.my, p1.elev, pNext.mx, pNext.my, pNext.elev, -1);
      }
    }

    this.arcVertexCount = totalVerts;
    this.arcFloatData = data;
    this.pulseFloatData = new Float32Array(
      compiled.length * PULSE_FLOATS_PER_VERTEX,
    );

    if (this.gl && this.arcBuffer) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.arcBuffer);
      this.gl.bufferData(
        this.gl.ARRAY_BUFFER,
        this.arcFloatData,
        this.gl.STATIC_DRAW,
      );
    }

    this.map?.triggerRepaint();
  }

  onAdd(map: maplibregl.Map, gl: WebGL2RenderingContext): void {
    this.map = map;
    this.gl = gl;
    this.arcBuffer = gl.createBuffer();
    this.pulseBuffer = gl.createBuffer();
    if (this.arcBuffer && this.arcFloatData.length > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.arcBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.arcFloatData, gl.STATIC_DRAW);
    }
  }

  onRemove(_map: maplibregl.Map, gl: WebGL2RenderingContext): void {
    for (const bundle of this.programsByDefine.values()) {
      gl.deleteProgram(bundle.arcProgram);
      gl.deleteProgram(bundle.pulseProgram);
    }
    this.programsByDefine.clear();
    if (this.arcBuffer) gl.deleteBuffer(this.arcBuffer);
    if (this.pulseBuffer) gl.deleteBuffer(this.pulseBuffer);
    this.arcBuffer = null;
    this.pulseBuffer = null;
    this.gl = null;
    this.map = null;
  }

  private getPrograms(
    gl: WebGL2RenderingContext,
    shaderData: maplibregl.CustomRenderMethodInput["shaderData"],
  ): ProgramBundle {
    const key = shaderData.define;
    const existing = this.programsByDefine.get(key);
    if (existing) return existing;

    const arcVert = `#version 300 es
${shaderData.vertexShaderPrelude}
${shaderData.define}
uniform vec2 u_viewport;
uniform float u_half_width;
in vec3 a_pos;
in vec3 a_next_pos;
in float a_side;
in vec3 a_color;
in float a_alpha;
out float v_edge;
out vec3 v_color;
out float v_alpha;
void main() {
  vec4 clip0 = projectTileFor3D(a_pos.xy, a_pos.z);
  vec4 clip1 = projectTileFor3D(a_next_pos.xy, a_next_pos.z);
  vec2 ndc0 = clip0.xy / max(abs(clip0.w), 0.0001);
  vec2 ndc1 = clip1.xy / max(abs(clip1.w), 0.0001);
  vec2 dir = (ndc1 - ndc0) * u_viewport;
  float len = length(dir);
  vec2 normal = len > 0.0001 ? vec2(-dir.y, dir.x) / len : vec2(0.0, 1.0);
  vec2 offset = normal * a_side * u_half_width / u_viewport * clip0.w;
  gl_Position = vec4(clip0.xy + offset, clip0.z, clip0.w);
  v_edge = a_side;
  v_color = a_color;
  v_alpha = a_alpha;
}`;

    const arcFrag = `#version 300 es
precision highp float;
in float v_edge;
in vec3 v_color;
in float v_alpha;
out vec4 fragColor;
void main() {
  float d = abs(v_edge);
  float core = smoothstep(0.45, 0.14, d);
  float glow = exp(-3.6 * d * d) * 0.42;
  float a = clamp(core * 0.92 + glow, 0.0, 1.0) * v_alpha;
  vec3 col = mix(v_color, vec3(1.0), core * 0.12);
  fragColor = vec4(col * a, a);
}`;

    const pulseVert = `#version 300 es
${shaderData.vertexShaderPrelude}
${shaderData.define}
uniform float u_point_size;
in vec3 a_pos;
in vec3 a_color;
out vec3 v_color;
void main() {
  gl_Position = projectTileFor3D(a_pos.xy, a_pos.z);
  gl_PointSize = u_point_size;
  v_color = a_color;
}`;

    const pulseFrag = `#version 300 es
precision highp float;
in vec3 v_color;
out vec4 fragColor;
void main() {
  vec2 c = gl_PointCoord - vec2(0.5);
  float r = length(c) * 2.0;
  if (r > 1.0) discard;
  float core = smoothstep(0.42, 0.08, r);
  float halo = exp(-3.5 * r * r) * 0.72;
  float a = clamp(core + halo, 0.0, 1.0);
  vec3 col = mix(v_color, vec3(1.0), core * 0.88);
  fragColor = vec4(col * a, a);
}`;

    const bundle: ProgramBundle = {
      arcProgram: createProgram(gl, arcVert, arcFrag),
      pulseProgram: createProgram(gl, pulseVert, pulseFrag),
    };
    this.programsByDefine.set(key, bundle);
    return bundle;
  }

  render(
    gl: WebGL2RenderingContext,
    options: maplibregl.CustomRenderMethodInput,
  ): void {
    if (this.arcs.length === 0 || !this.arcBuffer || !this.pulseBuffer) {
      return;
    }

    const { arcProgram, pulseProgram } = this.getPrograms(
      gl,
      options.shaderData,
    );
    const canvas = this.map?.getCanvas();
    const width = canvas?.width || 1280;
    const height = canvas?.height || 720;
    const dpr =
      typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);

    gl.useProgram(arcProgram);
    applyProjectionUniforms(gl, arcProgram, options.defaultProjectionData);
    gl.uniform2f(gl.getUniformLocation(arcProgram, "u_viewport"), width, height);
    gl.uniform1f(
      gl.getUniformLocation(arcProgram, "u_half_width"),
      6.0 * dpr,
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, this.arcBuffer);
    const stride = ARC_FLOATS_PER_VERTEX * 4;
    const bindAttr = (name: string, size: number, offsetBytes: number) => {
      const loc = gl.getAttribLocation(arcProgram, name);
      if (loc >= 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offsetBytes);
      }
    };
    bindAttr("a_pos", 3, 0);
    bindAttr("a_next_pos", 3, 12);
    bindAttr("a_side", 1, 24);
    bindAttr("a_color", 3, 28);
    bindAttr("a_alpha", 1, 40);

    gl.drawArrays(gl.TRIANGLES, 0, this.arcVertexCount);

    const now = performance.now();
    const DURATION_MS = 2600;
    let pOff = 0;
    for (const arc of this.arcs) {
      const t = (now / DURATION_MS + arc.phase) % 1;
      const exactIdx = t * (arc.points.length - 1);
      const i = Math.min(Math.floor(exactIdx), arc.points.length - 2);
      const frac = exactIdx - i;
      const a = arc.points[i];
      const b = arc.points[i + 1];
      this.pulseFloatData[pOff++] = a.mx + (b.mx - a.mx) * frac;
      this.pulseFloatData[pOff++] = a.my + (b.my - a.my) * frac;
      this.pulseFloatData[pOff++] = a.elev + (b.elev - a.elev) * frac;
      this.pulseFloatData[pOff++] = this.glowColor[0];
      this.pulseFloatData[pOff++] = this.glowColor[1];
      this.pulseFloatData[pOff++] = this.glowColor[2];
    }

    gl.useProgram(pulseProgram);
    applyProjectionUniforms(gl, pulseProgram, options.defaultProjectionData);
    gl.uniform1f(
      gl.getUniformLocation(pulseProgram, "u_point_size"),
      14.0 * dpr,
    );

    gl.bindBuffer(gl.ARRAY_BUFFER, this.pulseBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.pulseFloatData, gl.DYNAMIC_DRAW);
    const pStride = PULSE_FLOATS_PER_VERTEX * 4;
    const pPosLoc = gl.getAttribLocation(pulseProgram, "a_pos");
    if (pPosLoc >= 0) {
      gl.enableVertexAttribArray(pPosLoc);
      gl.vertexAttribPointer(pPosLoc, 3, gl.FLOAT, false, pStride, 0);
    }
    const pColLoc = gl.getAttribLocation(pulseProgram, "a_color");
    if (pColLoc >= 0) {
      gl.enableVertexAttribArray(pColLoc);
      gl.vertexAttribPointer(pColLoc, 3, gl.FLOAT, false, pStride, 12);
    }

    gl.drawArrays(gl.POINTS, 0, this.arcs.length);

    this.map?.triggerRepaint();
  }
}
