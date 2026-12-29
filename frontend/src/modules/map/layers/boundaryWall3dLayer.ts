import * as maplibregl from "maplibre-gl";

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

type RingCoords = number[][];

function smoothClosedRing(ring: RingCoords, passes = 2): RingCoords {
  // Copy without duplicate closing vertex if present
  let pts =
    ring.length > 2 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1]
      ? ring.slice(0, -1)
      : ring.slice();

  if (pts.length < 3 || pts.length > 600) return ring;

  for (let p = 0; p < passes; p++) {
    const next: RingCoords = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      next.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]);
      next.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]);
    }
    pts = next;
  }

  // Re-close the ring
  pts.push(pts[0]);
  return pts;
}

function extractOuterRings(
  geometry:
    | { type: "Polygon"; coordinates: RingCoords[] }
    | { type: "MultiPolygon"; coordinates: RingCoords[][] }
    | null
    | undefined,
): RingCoords[] {
  if (!geometry) return [];
  if (geometry.type === "Polygon") {
    return geometry.coordinates.length > 0
      ? [smoothClosedRing(geometry.coordinates[0])]
      : [];
  }
  if (geometry.type === "MultiPolygon") {
    return geometry.coordinates
      .map((poly) => poly[0])
      .filter(
        (ring): ring is RingCoords => Array.isArray(ring) && ring.length > 1,
      )
      .map((ring) => smoothClosedRing(ring));
  }
  return [];
}

// Each vertex: mx, my, heightRatio (0 = ground, 1 = top), along, flareDx, flareDy (damped outward offset dir)
const FLOATS_PER_VERTEX = 6;

export class BoundaryWall3dLayer implements maplibregl.CustomLayerInterface {
  id: string;
  readonly type = "custom" as const;
  readonly renderingMode = "3d" as const;

  private map: maplibregl.Map | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private programsByDefine = new Map<string, WebGLProgram>();
  private buffer: WebGLBuffer | null = null;

  private vertexCount = 0;
  private floatData = new Float32Array(0);
  private colorRgb: [number, number, number] = [0.06, 0.72, 0.65];
  private isDark = false;
  private rayFrequency = 42.0;
  private lastKey = "";

  constructor(id = "boundary-wall-3d-layer") {
    this.id = id;
  }

  clear(): void {
    if (this.vertexCount === 0 && this.lastKey === "") return;
    this.lastKey = "";
    this.vertexCount = 0;
    this.floatData = new Float32Array(0);
    this.map?.triggerRepaint();
  }

  updateGeometry(
    key: string,
    geometry:
      | { type: "Polygon"; coordinates: RingCoords[] }
      | { type: "MultiPolygon"; coordinates: RingCoords[][] }
      | null
      | undefined,
    hexColor: string,
    isDark: boolean,
  ): void {
    this.colorRgb = hexToRgb01(hexColor);
    this.isDark = isDark;

    if (!geometry) {
      this.clear();
      return;
    }

    if (key === this.lastKey && this.vertexCount > 0) {
      this.map?.triggerRepaint();
      return;
    }
    this.lastKey = key;

    const rings = extractOuterRings(geometry);
    if (rings.length === 0) {
      this.vertexCount = 0;
      this.floatData = new Float32Array(0);
      this.map?.triggerRepaint();
      return;
    }

    let segmentCount = 0;
    for (const ring of rings) {
      segmentCount += Math.max(0, ring.length - 1);
    }

    const totalVerts = segmentCount * 6;
    const data = new Float32Array(totalVerts * FLOATS_PER_VERTEX);
    let offset = 0;
    let totalAlong = 0;

    for (const ring of rings) {
      // Convert ring to Mercator points (without duplicate closing point)
      const rawPts =
        ring.length > 2 &&
        ring[0][0] === ring[ring.length - 1][0] &&
        ring[0][1] === ring[ring.length - 1][1]
          ? ring.slice(0, -1)
          : ring;
      const n = rawPts.length;
      if (n < 2) continue;

      const mcPts = rawPts.map((c) =>
        maplibregl.MercatorCoordinate.fromLngLat([c[0], c[1]]),
      );

      // Compute signed area and centroid to consistently orient outward normals
      let signedArea = 0;
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < n; i++) {
        const a = mcPts[i];
        const b = mcPts[(i + 1) % n];
        signedArea += a.x * b.y - b.x * a.y;
        cx += a.x;
        cy += a.y;
      }
      cx /= n;
      cy /= n;
      // In Mercator (y grows southward), positive signed area is clockwise on screen
      const outSign = signedArea >= 0 ? 1 : -1;

      // Raw outward unit normal + curvature-based flare damping at each vertex
      let normals: Array<[number, number]> = new Array(n);
      let flareDamp: number[] = new Array(n);
      for (let i = 0; i < n; i++) {
        const prev = mcPts[(i - 1 + n) % n];
        const curr = mcPts[i];
        const next = mcPts[(i + 1) % n];
        const dx1 = curr.x - prev.x;
        const dy1 = curr.y - prev.y;
        const l1 = Math.hypot(dx1, dy1) || 1;
        const dx2 = next.x - curr.x;
        const dy2 = next.y - curr.y;
        const l2 = Math.hypot(dx2, dy2) || 1;

        // Cosine of turn angle: 1 = straight, 0 = 90° bend, -1 = hairpin reversal
        const dot = (dx1 * dx2 + dy1 * dy2) / (l1 * l2);
        // Smoothly damp flare on sharp or tightly packed bends so rays never cross into spikes
        const segScale = Math.min(1, Math.min(l1, l2) / 0.00018);
        const turnScale = Math.max(0.08, Math.min(1, (dot + 0.25) / 1.1));
        flareDamp[i] = turnScale * (0.35 + 0.65 * segScale);

        const n1x = (dy1 / l1) * outSign;
        const n1y = (-dx1 / l1) * outSign;
        const n2x = (dy2 / l2) * outSign;
        const n2y = (-dx2 / l2) * outSign;
        let nx = n1x + n2x;
        let ny = n1y + n2y;
        const nl = Math.hypot(nx, ny) || 1;
        nx /= nl;
        ny /= nl;
        // Strongly bias toward radial outward vector from centroid to eliminate concave crossings
        const rx = curr.x - cx;
        const ry = curr.y - cy;
        const rl = Math.hypot(rx, ry) || 1;
        nx = nx * 0.2 + (rx / rl) * 0.8;
        ny = ny * 0.2 + (ry / rl) * 0.8;
        const bl = Math.hypot(nx, ny) || 1;
        normals[i] = [nx / bl, ny / bl];
      }

      // Multi-pass neighbor smoothing for both direction and flare damping
      const smoothPasses = Math.min(12, Math.max(5, Math.floor(n / 10)));
      for (let p = 0; p < smoothPasses; p++) {
        const nextNormals: Array<[number, number]> = new Array(n);
        const nextDamp: number[] = new Array(n);
        for (let i = 0; i < n; i++) {
          const iPrev = (i - 1 + n) % n;
          const iNext = (i + 1) % n;
          const prev = normals[iPrev];
          const curr = normals[i];
          const next = normals[iNext];
          const sx = prev[0] + 2 * curr[0] + next[0];
          const sy = prev[1] + 2 * curr[1] + next[1];
          const sl = Math.hypot(sx, sy) || 1;
          nextNormals[i] = [sx / sl, sy / sl];
          nextDamp[i] = (flareDamp[iPrev] + 2 * flareDamp[i] + flareDamp[iNext]) * 0.25;
        }
        normals = nextNormals;
        flareDamp = nextDamp;
      }

      // Bake damping directly into the vertex flare vector
      for (let i = 0; i < n; i++) {
        normals[i] = [
          normals[i][0] * flareDamp[i],
          normals[i][1] * flareDamp[i],
        ];
      }

      let along = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const mc0 = mcPts[i];
        const mc1 = mcPts[j];
        const n0 = normals[i];
        const n1 = normals[j];
        const segLen = Math.hypot(mc1.x - mc0.x, mc1.y - mc0.y);
        const along0 = along;
        const along1 = along + segLen;
        along = along1;

        const pushVert = (
          mx: number,
          my: number,
          h: number,
          a: number,
          nx: number,
          ny: number,
        ) => {
          data[offset++] = mx;
          data[offset++] = my;
          data[offset++] = h;
          data[offset++] = a;
          data[offset++] = nx;
          data[offset++] = ny;
        };

        // Triangle 1: (mc0,0), (mc1,0), (mc0,1)
        pushVert(mc0.x, mc0.y, 0, along0, n0[0], n0[1]);
        pushVert(mc1.x, mc1.y, 0, along1, n1[0], n1[1]);
        pushVert(mc0.x, mc0.y, 1, along0, n0[0], n0[1]);

        // Triangle 2: (mc1,0), (mc1,1), (mc0,1)
        pushVert(mc1.x, mc1.y, 0, along1, n1[0], n1[1]);
        pushVert(mc1.x, mc1.y, 1, along1, n1[0], n1[1]);
        pushVert(mc0.x, mc0.y, 1, along0, n0[0], n0[1]);
      }
      totalAlong += along;
    }

    // Fine organic filament frequency along the perimeter
    this.rayFrequency = totalAlong > 0 ? 180.0 / totalAlong : 24000;
    this.vertexCount = offset / FLOATS_PER_VERTEX;
    this.floatData = data;

    if (this.gl && this.buffer) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
      this.gl.bufferData(this.gl.ARRAY_BUFFER, this.floatData, this.gl.DYNAMIC_DRAW);
    }

    this.map?.triggerRepaint();
  }

  onAdd(map: maplibregl.Map, gl: WebGL2RenderingContext): void {
    this.map = map;
    this.gl = gl;
    this.buffer = gl.createBuffer();
    if (this.buffer && this.floatData.length > 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, this.floatData, this.gl.DYNAMIC_DRAW);
    }
  }

  onRemove(_map: maplibregl.Map, gl: WebGL2RenderingContext): void {
    for (const program of this.programsByDefine.values()) {
      gl.deleteProgram(program);
    }
    this.programsByDefine.clear();
    if (this.buffer) gl.deleteBuffer(this.buffer);
    this.buffer = null;
    this.gl = null;
    this.map = null;
  }

  private getProgram(
    gl: WebGL2RenderingContext,
    shaderData: maplibregl.CustomRenderMethodInput["shaderData"],
  ): WebGLProgram {
    const key = shaderData.define;
    const existing = this.programsByDefine.get(key);
    if (existing) return existing;

    const vertSrc = `#version 300 es
${shaderData.vertexShaderPrelude}
${shaderData.define}
uniform float u_wall_height;
uniform float u_wall_height_merc;
uniform float u_flare_width;
in vec3 a_pos;
in float a_along;
in vec2 a_normal;
out float v_h;
out float v_along;
void main() {
  // Smooth progressive outward flare so the base hugs the border and the top blooms cleanly
  float flareCurve = pow(a_pos.z, 1.35);
  vec2 flared = a_pos.xy + a_normal * (flareCurve * u_flare_width);
  float elevMerc = a_pos.z * u_wall_height_merc;
#ifdef GLOBE_RADIUS
  float elevGlobe = a_pos.z * u_wall_height;
  vec3 spherePos = projectToSphereOffset(flared, flared);
  vec3 elevatedPos = spherePos * (1.0 + elevGlobe / GLOBE_RADIUS) + globeTileOrigin() * (elevGlobe / GLOBE_RADIUS);
  vec4 globePosition = u_projection_matrix * vec4(elevatedPos, 1.0);
  if (u_projection_transition > 0.999) {
    gl_Position = globePosition;
  } else {
    vec4 fallbackPosition = u_projection_fallback_matrix * vec4(flared, elevMerc, 1.0);
    gl_Position = mix(fallbackPosition, globePosition, u_projection_transition);
  }
#else
  gl_Position = u_projection_matrix * vec4(flared, elevMerc, 1.0);
#endif
  v_h = a_pos.z;
  v_along = a_along;
}`;

    const fragSrc = `#version 300 es
precision highp float;
uniform vec3 u_color;
uniform float u_time;
uniform float u_ray_freq;
uniform float u_is_dark;
uniform float u_zoom_fade;
in float v_h;
in float v_along;
out vec4 fragColor;

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

// Smooth 1D organic value noise for non-periodic light filaments
float vnoise1(float x) {
  float i = floor(x);
  float f = fract(x);
  float u = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), u);
}

void main() {
  float h = clamp(v_h, 0.0, 1.0);
  float x = v_along * u_ray_freq;

  // 1. Soft atmospheric glow base (like the diffused light around the reference beam)
  float ambient = pow(1.0 - h, 1.7) * 0.24;
  float basePool = exp(-12.0 * h) * 0.55;

  // 2. Three organic layers of fine vertical light filaments (no robotic sine repetition)
  float nBroad = vnoise1(x * 0.45 + 3.1);
  float nMed   = vnoise1(x * 1.85 + 17.7);
  float nFine  = vnoise1(x * 5.2  + 41.3);
  float nHair  = vnoise1(x * 11.0 + 9.4);

  // Subtle upward breathing drift per filament
  float drift1 = 0.78 + 0.22 * sin(u_time * 1.15 + floor(x * 1.85) * 1.9);
  float drift2 = 0.75 + 0.25 * sin(u_time * 1.7 + floor(x * 5.2) * 3.1);

  float broadRay = smoothstep(0.28, 0.92, nBroad) * pow(1.0 - h, 1.45) * 0.34;
  float medRay   = pow(smoothstep(0.38, 0.96, nMed), 1.6) * pow(1.0 - h, 1.25) * 0.48 * drift1;
  float fineRay  = pow(smoothstep(0.54, 0.98, nFine), 2.1) * pow(1.0 - h, 1.1) * 0.62 * drift2;
  float hairRay  = pow(smoothstep(0.7, 0.99, nHair), 2.5) * pow(1.0 - h, 0.95) * 0.52;

  // 3. Tiny rising sparkling light motes drifting upward through the beam
  vec2 moteUv = vec2(x * 1.6, h * 5.5 - u_time * 0.42);
  vec2 cell = floor(moteUv);
  vec2 local = fract(moteUv) - 0.5;
  float rnd = hash21(cell);
  vec2 offset = vec2(hash21(cell + 13.7) - 0.5, hash21(cell + 29.3) - 0.5) * 0.55;
  float dMote = length(local - offset);
  float mote = step(0.84, rnd) * smoothstep(0.16, 0.02, dMote) * (1.0 - h * 0.75) * 0.85;

  // Smooth fade at the very top edge
  float topFade = 1.0 - smoothstep(0.78, 1.0, h);

  // Seamless rising shimmer wave
  float pulsePos = fract(u_time * 0.28);
  float loopFade = smoothstep(0.0, 0.16, pulsePos) * (1.0 - smoothstep(0.72, 1.0, pulsePos));
  float wave = exp(-14.0 * pow(h - pulsePos, 2.0)) * loopFade * (broadRay + medRay + fineRay) * 0.65;

  float raysSum = broadRay + medRay + fineRay + hairRay + wave;
  float intensity = (ambient + basePool + raysSum + mote) * topFade;

  // Additive luminous palette: bright glowing white-tinted rays so they shine on BOTH light & dark maps
  float coreGlow = clamp(fineRay + hairRay + mote + basePool * 0.65 + wave, 0.0, 1.0);
  vec3 tint = mix(u_color, vec3(1.0), mix(0.28, 0.18, u_is_dark));
  vec3 col = mix(tint, vec3(1.0), coreGlow * 0.62);

  float alphaScale = mix(0.62, 0.92, u_is_dark) * u_zoom_fade;
  float a = clamp(intensity * alphaScale, 0.0, 0.95);

  fragColor = vec4(col * a, a);
}`;

    const program = createProgram(gl, vertSrc, fragSrc);
    this.programsByDefine.set(key, program);
    return program;
  }

  render(
    gl: WebGL2RenderingContext,
    options: maplibregl.CustomRenderMethodInput,
  ): void {
    if (this.vertexCount === 0 || !this.buffer || !this.map) {
      return;
    }

    const program = this.getProgram(gl, options.shaderData);
    const zoom = this.map.getZoom();
    const zoomScale = Math.pow(2, zoom - 4.4);
    // Smoothly lower screen-space wall height & flare when zoomed close (z7.5 -> z12.5)
    const closeT = Math.min(1, Math.max(0, (zoom - 7.5) / 5.0));
    const closeSmooth = closeT * closeT * (3.0 - 2.0 * closeT);
    const screenHeightScale = 1.0 - closeSmooth * 0.72;

    const wallHeightMeters = Math.min(
      Math.max((115_000 / zoomScale) * screenHeightScale, 45),
      175_000,
    );
    // Gently soften ray opacity when zoomed close (zoom 8.2 -> 1.0, 12.2 -> 0.32)
    const zoomFadeT = Math.min(1, Math.max(0, (zoom - 8.2) / 4.0));
    const zoomFade =
      1.0 - zoomFadeT * zoomFadeT * (3.0 - 2.0 * zoomFadeT) * 0.68;
    // Scale outward flare continuously with zoom so close-up kab/kota never blooms off-screen
    const flareWidth = Math.min(
      Math.max((0.00018 / zoomScale) * screenHeightScale, 0.0000004),
      0.00038,
    );
    const nowSec = performance.now() * 0.001;

    const center = this.map.getCenter();
    const metersToMercator = maplibregl.MercatorCoordinate.fromLngLat(
      center,
      1,
    ).z;
    const wallHeightMerc = wallHeightMeters * metersToMercator;

    gl.useProgram(program);
    applyProjectionUniforms(gl, program, options.defaultProjectionData);

    const uHeight = gl.getUniformLocation(program, "u_wall_height");
    if (uHeight) gl.uniform1f(uHeight, wallHeightMeters);

    const uHeightMerc = gl.getUniformLocation(program, "u_wall_height_merc");
    if (uHeightMerc) gl.uniform1f(uHeightMerc, wallHeightMerc);

    const uFlare = gl.getUniformLocation(program, "u_flare_width");
    if (uFlare) gl.uniform1f(uFlare, flareWidth);

    const uColor = gl.getUniformLocation(program, "u_color");
    if (uColor) gl.uniform3fv(uColor, this.colorRgb);

    const uTime = gl.getUniformLocation(program, "u_time");
    if (uTime) gl.uniform1f(uTime, nowSec);

    const uRayFreq = gl.getUniformLocation(program, "u_ray_freq");
    if (uRayFreq) gl.uniform1f(uRayFreq, this.rayFrequency);

    const uDark = gl.getUniformLocation(program, "u_is_dark");
    if (uDark) gl.uniform1f(uDark, this.isDark ? 1.0 : 0.0);

    const uZoomFade = gl.getUniformLocation(program, "u_zoom_fade");
    if (uZoomFade) gl.uniform1f(uZoomFade, zoomFade);

    gl.enable(gl.BLEND);
    // Additive blending on dark map for radiant glow; soft luminous blend on light map
    if (this.isDark) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    } else {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(false);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);

    const stride = FLOATS_PER_VERTEX * 4;
    const aPos = gl.getAttribLocation(program, "a_pos");
    if (aPos >= 0) {
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, stride, 0);
    }

    const aAlong = gl.getAttribLocation(program, "a_along");
    if (aAlong >= 0) {
      gl.enableVertexAttribArray(aAlong);
      gl.vertexAttribPointer(aAlong, 1, gl.FLOAT, false, stride, 3 * 4);
    }

    const aNormal = gl.getAttribLocation(program, "a_normal");
    if (aNormal >= 0) {
      gl.enableVertexAttribArray(aNormal);
      gl.vertexAttribPointer(aNormal, 2, gl.FLOAT, false, stride, 4 * 4);
    }

    gl.drawArrays(gl.TRIANGLES, 0, this.vertexCount);

    if (aPos >= 0) gl.disableVertexAttribArray(aPos);
    if (aAlong >= 0) gl.disableVertexAttribArray(aAlong);
    if (aNormal >= 0) gl.disableVertexAttribArray(aNormal);

    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);

    // Keep animating subtle vertical light rays only while a boundary is hovered
    this.map.triggerRepaint();
  }
}
