import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Editor } from "./useEditor";
export default function Model({ e }: { e: Editor }) {
  const original = e.n?.scene3d;
  const pose =
    useRef<
      () => {
        camera: [number, number, number];
        target: [number, number, number];
      }
    >();
  const [ready, readyForInsert] = useState(false);
  const ref = useRef<HTMLCanvasElement>(null),
    [file, F] = useState<File>(),
    [error, E] = useState(""),
    [color, C] = useState(original?.color || "#ff692c"),
    [metal, M] = useState(original?.metal ?? 0.48),
    [light, L] = useState(original?.light ?? 4);
  const update = useRef<(c: string, m: number, l: number) => void>();
  useEffect(() => {
    let live = true;
    readyForInsert(false);
    E("");
    const canvas = ref.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
      });
    } catch {
      E("WebGL 2 is unavailable on this device.");
      return;
    }
    renderer.setSize(900, 600, false);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(38, 1.5, 0.01, 100);
    camera.position.set(0, 0.6, 4);
    const controls = new OrbitControls(camera, canvas);
    controls.maxDistance = 15;
    controls.minDistance = 1;
    if (original && !file) {
      camera.position.fromArray(original.camera);
      controls.target.fromArray(original.target);
    }
    pose.current = () => ({
      camera: camera.position.toArray(),
      target: controls.target.toArray(),
    });
    const key = new T.DirectionalLight(0xffefdc, 4);
    key.position.set(3, 5, 4);
    const rim = new T.DirectionalLight(0x9bbaff, 4);
    rim.position.set(-4, 1, -2);
    scene.add(key, rim, new T.HemisphereLight(0xffeeee, 0x3e3040, 1.6));
    const mat = new T.MeshStandardMaterial({
      color: "#ff692c",
      metalness: 0.48,
      roughness: 0.3,
    });
    const draw = () => renderer.render(scene, camera);
    controls.addEventListener("change", draw);
    update.current = (c, m, l) => {
      mat.color.set(c);
      mat.metalness = m;
      key.intensity = l;
      draw();
    };
    function dispose(root: T.Object3D) {
      root.traverse((v) => {
        if (v instanceof T.Mesh) v.geometry.dispose();
      });
    }
    async function load() {
      let model: T.Object3D;
      if (file || original?.glb) {
        if (file && file.size > 12e6) throw Error("Choose a GLB below 12 MB");
        const manager = new T.LoadingManager();
        manager.setURLModifier((url) => {
          if (!url.startsWith("blob:")) throw Error("Use an embedded GLB");
          return url;
        });
        const gltf = await new GLTFLoader(manager).parseAsync(
          file
            ? await file.arrayBuffer()
            : Uint8Array.from(atob(original!.glb!), (c) => c.charCodeAt(0))
                .buffer,
          ""
        );
        model = gltf.scene;
        model.traverse((v) => {
          if (v instanceof T.Mesh) {
            for (const m of [v.material].flat()) {
              m.map?.dispose();
              m.dispose();
            }
            v.material = mat;
          }
        });
      } else
        model = new T.Mesh(new T.TorusKnotGeometry(0.74, 0.24, 160, 32), mat);
      if (!live) {
        dispose(model);
        return;
      }
      const box = new T.Box3().setFromObject(model);
      if (box.isEmpty()) throw Error("No mesh found");
      const group = new T.Group();
      group.add(model);
      model.position.sub(box.getCenter(new T.Vector3()));
      group.scale.setScalar(
        2.25 / Math.max(...box.getSize(new T.Vector3()).toArray())
      );
      scene.add(group);
      controls.update();
      readyForInsert(true);
      draw();
    }
    load().catch((err) => {
      if (live) E(String(err));
    });
    return () => {
      live = false;
      controls.dispose();
      dispose(scene);
      mat.dispose();
      renderer.dispose();
    };
  }, [file, original]);
  useEffect(() => {
    update.current?.(color, metal, light);
  }, [color, metal, light, file, original]);
  return (
    <>
      <h3>3D stage</h3>
      <p>
        Drag to orbit, scroll to zoom. Import a self-contained GLB. One studio
        material replaces imported materials. Models up to 1.3 MB remain
        editable. Larger files insert as transparent images only.
      </p>
      <input
        type='file'
        accept='.glb'
        onChange={(ev) => F(ev.target.files?.[0])}
      />
      <canvas
        ref={ref}
        style={{ width: "100%", maxHeight: "44vh", objectFit: "contain" }}
      />
      <p>{error}</p>
      <div className='row'>
        <input
          type='color'
          aria-label='Material'
          value={color}
          onChange={(ev) => {
            C(ev.target.value);
          }}
        />
        <label>
          Metalness
          <input
            type='range'
            min='0'
            max='1'
            step='.01'
            value={metal}
            onChange={(ev) => {
              M(+ev.target.value);
            }}
          />
        </label>
        <label>
          Light
          <input
            type='range'
            min='0'
            max='10'
            step='.1'
            value={light}
            onChange={(ev) => {
              L(+ev.target.value);
            }}
          />
        </label>
        <button
          className='primary'
          disabled={!ready || !!error}
          onClick={async () => {
            let glb = original?.glb;
            if (file && file.size <= 1300000) {
              const bytes = new Uint8Array(await file.arrayBuffer());
              let raw = "";
              for (let i = 0; i < bytes.length; i += 8192)
                raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
              glb = btoa(raw);
            }
            const props = {
              name: file?.name || (e.n?.scene3d && e.n.name) || "3D render",
              src: ref.current!.toDataURL("image/png"),
              scene3d:
                file && file.size > 1300000
                  ? undefined
                  : { glb, color, light, metal, ...pose.current!() },
            };
            if (original) e.change(props, [e.n.id]);
            else e.create("image", { ...props, w: 450, h: 300 });
            e.open("");
          }}
        >
          {original ? "Update render" : "Insert render"}
        </button>
      </div>
    </>
  );
}
