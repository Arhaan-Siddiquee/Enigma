import { useEffect, useState, useRef } from "react";
import type { Editor } from "./useEditor";
const initial = `precision highp float;
uniform float time;
uniform vec2 resolution;
void main(){
 vec2 p=(gl_FragCoord.xy*2.-resolution)/resolution.y;
 float a=atan(p.y,p.x);
 float w=sin(18.*length(p)+4.*sin(a*3.+time)-time*2.);
 vec3 ink=mix(vec3(.09,.03,.08),vec3(1.,.32,.04),.5+.5*w);
 gl_FragColor=vec4(ink+pow(abs(w),16.)*.25,1.);
}`;
export function Shader({ e }: { e: Editor }) {
  const ref = useRef<HTMLCanvasElement>(null),
    [code, C] = useState(initial),
    [source, S] = useState(initial),
    [error, E] = useState(""),
    [paused, P] = useState(false);
  useEffect(() => {
    const gl = ref.current!.getContext("webgl", {
      preserveDrawingBuffer: true,
    });
    if (!gl) {
      E("WebGL unavailable");
      return;
    }
    const program = gl.createProgram()!,
      buffer = gl.createBuffer();
    let raf = 0;
    try {
      for (const [type, src] of [
        [
          gl.VERTEX_SHADER,
          "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}",
        ],
        [gl.FRAGMENT_SHADER, source],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        const log = gl.getShaderInfoLog(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
          throw Error(log || "Compile failed");
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(program) || "Link failed");
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW
      );
      const pos = gl.getAttribLocation(program, "p");
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(gl.getUniformLocation(program, "resolution"), 640, 360);
      const t = gl.getUniformLocation(program, "time");
      const draw = (now: number) => {
        gl.uniform1f(t, now / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!paused) raf = requestAnimationFrame(draw);
      };
      E("");
      if (!paused) draw(performance.now());
    } catch (err) {
      E(String(err));
    }
    return () => {
      cancelAnimationFrame(raf);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [source, paused]);
  return (
    <>
      <h3>GLSL fragment shader</h3>
      <p>
        Edit locally. Only the current rendered frame is inserted into your
        design.
      </p>
      <canvas
        width='640'
        height='360'
        ref={ref}
        style={{ width: "100%", maxHeight: 260, objectFit: "contain" }}
      />
      <textarea
        aria-label='Fragment source'
        spellCheck={false}
        style={{ fontFamily: "monospace", height: 210, width: "100%" }}
        value={code}
        onChange={(ev) => C(ev.target.value)}
      />
      <p role='alert'>{error}</p>
      <button
        onClick={() => {
          S(code);
          P(false);
        }}
      >
        Compile
      </button>
      <button onClick={() => P(!paused)}>{paused ? "Resume" : "Pause"}</button>
      <button
        disabled={!!error}
        onClick={() => {
          e.create("image", {
            name: "Shader",
            w: 640,
            h: 360,
            src: ref.current!.toDataURL(),
          });
          e.open("");
        }}
      >
        Insert shader frame
      </button>
    </>
  );
}
