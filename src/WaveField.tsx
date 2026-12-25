import { useEffect, useRef, useState } from "react";

const vertexSource = `
attribute vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentSource = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_pointer;
uniform float u_scroll;

vec3 palette(float t) {
  vec3 c1 = vec3(1.00, 0.49, 0.28);
  vec3 c2 = vec3(0.68, 0.34, 0.96);
  vec3 c3 = vec3(0.18, 0.85, 0.72);
  vec3 c4 = vec3(0.98, 0.72, 0.33);
  float x = fract(t);
  if (x < 0.25) return mix(c1, c2, smoothstep(0.0, 0.25, x));
  if (x < 0.50) return mix(c2, c3, smoothstep(0.25, 0.50, x));
  if (x < 0.75) return mix(c3, c4, smoothstep(0.50, 0.75, x));
  return mix(c4, c1, smoothstep(0.75, 1.0, x));
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
  vec2 m = (u_pointer - 0.5) * vec2(aspect, 1.0);
  float dist = length(p - m);
  p += normalize(p - m + 0.0001) * exp(-dist * 2.4) * 0.05;

  float t = u_time * 0.2;
  float shift = u_scroll * 0.35;
  vec3 col = vec3(0.045, 0.048, 0.056);

  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float freq = 1.65 + fi * 0.55;
    float speed = t * (0.75 + fi * 0.2) + fi * 1.4;
    float yWave =
      sin(p.x * freq + speed + shift) * (0.16 - fi * 0.015) +
      cos(p.x * (freq * 1.7) - speed * 0.8 + p.y * 1.3) * 0.08 +
      (fi - 1.5) * 0.19 - shift * 0.18;

    float d = abs(p.y - yWave);
    float core = exp(-d * (8.5 + fi * 1.8));
    float halo = exp(-d * 2.6) * 0.42;
    float ridge = smoothstep(0.09, 0.0, d) * 0.32;

    vec3 ribbonColor = palette(fi * 0.24 + p.x * 0.14 + t * 0.18);
    col += ribbonColor * (core * 0.28 + halo * 0.24 + ridge * 0.22);
  }

  col += palette(t * 0.2 + 0.12) * (exp(-dist * 2.1) * 0.1);
  float vig = smoothstep(1.35, 0.2, length(p * vec2(0.75, 1.0)));
  col *= mix(0.68, 1.0, vig);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export default function WaveField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, vertexSource);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!vs || !fs || !program) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      if (program) gl.deleteProgram(program);
      setFallback(true);
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
      setFallback(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, "position");
    const resLoc = gl.getUniformLocation(program, "u_res");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const ptrLoc = gl.getUniformLocation(program, "u_pointer");
    const scrollLoc = gl.getUniformLocation(program, "u_scroll");

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0.55, y: 0.35, tx: 0.55, ty: 0.35 };
    let scrollVal = 0;

    // Render smooth organic waves at 0.5x screen scale to eliminate GPU fill bottlenecks during scroll.
    const resize = () => {
      const w = Math.max(160, Math.floor(window.innerWidth * 0.5));
      const h = Math.max(160, Math.floor(window.innerHeight * 0.5));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    const onMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(window.innerWidth, 1);
      pointer.ty = 1 - e.clientY / Math.max(window.innerHeight, 1);
    };
    const onScroll = () => {
      scrollVal = (window.scrollY % 2400) / 2400;
    };

    resize();
    onScroll();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    let raf = 0;
    let lastDraw = 0;
    const start = performance.now();
    const render = (now: number) => {
      if (!reduced && !document.hidden) {
        raf = requestAnimationFrame(render);
      }
      // Cap wave shader updates at ~24fps so scroll compositing keeps full frame budget.
      if (lastDraw && now - lastDraw < 40) return;
      lastDraw = now;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const elapsed = reduced ? 1.8 : (now - start) / 1000;
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(ptrLoc, pointer.x, pointer.y);
      gl.uniform1f(scrollLoc, scrollVal);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const onVis = () => {
      if (!document.hidden && !reduced && !raf) {
        raf = requestAnimationFrame(render);
      } else if (document.hidden && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      gl.deleteBuffer(buffer);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div
      className={`wave-field ${fallback ? "wave-fallback" : ""}`}
      aria-hidden="true"
    >
      {!fallback && <canvas ref={canvasRef} />}
    </div>
  );
}
