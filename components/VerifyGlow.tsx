"use client";

import { useEffect, useRef } from "react";

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
uniform vec2 r;
uniform float t;
uniform float dark;

// Soft, slowly drifting light: three large gaussian glows in Studio1 tones, with fine grain.
float glow(vec2 p, vec2 c, float size){ vec2 d = p - c; return exp(-dot(d, d) / (size * size)); }
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main(){
  vec2 uv = gl_FragCoord.xy / r;
  float aspect = r.x / r.y;
  vec2 p = vec2(uv.x * aspect, uv.y);
  float s = t * 0.06;

  vec2 c1 = vec2(aspect * (0.30 + 0.06 * sin(s * 0.9)), 0.95 + 0.05 * cos(s * 0.7));
  vec2 c2 = vec2(aspect * (0.72 + 0.07 * cos(s * 0.8)), 1.02 + 0.06 * sin(s * 0.6));
  vec2 c3 = vec2(aspect * (0.52 + 0.10 * sin(s * 0.5 + 1.7)), 0.80 + 0.05 * sin(s * 0.9 + 0.4));

  float g1 = glow(p, c1, 0.42);
  float g2 = glow(p, c2, 0.38);
  float g3 = glow(p, c3, 0.30);

  vec3 orange = vec3(0.976, 0.451, 0.086);
  vec3 peach  = vec3(0.992, 0.729, 0.455);
  vec3 rose   = vec3(0.984, 0.604, 0.533);

  vec3 col = (orange * g1 * 0.75 + peach * g2 + rose * g3 * 0.8) / max(0.0001, g1 * 0.75 + g2 + g3 * 0.8);
  float a = clamp(g1 * 0.55 + g2 * 0.6 + g3 * 0.45, 0.0, 1.0);
  a *= smoothstep(0.0, 0.55, uv.y);
  a *= mix(0.5, 0.42, dark);
  a *= 0.94 + 0.06 * hash(gl_FragCoord.xy + floor(t * 12.0));
  gl_FragColor = vec4(col * a, a);
}`;

export function VerifyGlow({ className = "verify-glow" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) {
      canvas.style.display = "none";
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.style.display = "none";
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const uR = gl.getUniformLocation(prog, "r");
    const uT = gl.getUniformLocation(prog, "t");
    const uDark = gl.getUniformLocation(prog, "dark");

    // Render at reduced resolution: it's a soft blur, so this is cheap and looks the same.
    const scale = 0.5;
    const resize = () => {
      const w = Math.max(1, Math.floor(canvas.clientWidth * scale));
      const h = Math.max(1, Math.floor(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const start = performance.now();
    const draw = (now: number) => {
      resize();
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, still ? 12 : (now - start) / 1000 + 12);
      gl.uniform1f(uDark, document.documentElement.getAttribute("data-o-theme") === "dark" ? 1 : 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!still && !document.hidden) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    const onVisible = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisible);
    const obs = new MutationObserver(() => still && requestAnimationFrame(draw));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-o-theme"] });

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVisible);
      obs.disconnect();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
