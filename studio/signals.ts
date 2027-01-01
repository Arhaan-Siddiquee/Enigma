import { useEffect, useRef, useState } from "react";
import type { Inputs } from "./creative";
import { request } from "./cloud";
export function useSignals(active: boolean) {
  const input = useRef<Inputs>({
    time: 0,
    scroll: 0,
    "pointer X": 0.5,
    "pointer Y": 0.5,
    sound: 0,
    "hand X": 0,
    "hand Y": 0,
    pinch: 0,
  });
  const [sample, set] = useState(input.current),
    [status, report] = useState(""),
    [mode, M] = useState("");
  const cleanup = useRef(() => {}),
    generation = useRef(0);
  function stop() {
    generation.current++;
    cleanup.current();
    cleanup.current = () => {};
    Object.assign(input.current, {
      sound: 0,
      "hand X": 0,
      "hand Y": 0,
      pinch: 0,
    });
    M("");
    report("");
  }
  useEffect(
    () => () => {
      generation.current++;
      cleanup.current();
    },
    []
  );
  useEffect(() => {
    if (!active) return;
    const start = performance.now() - input.current.time * 1000;
    const timer = setInterval(() => {
      input.current.time = (performance.now() - start) / 1000;
      set({ ...input.current });
    }, 33);
    return () => clearInterval(timer);
  }, [active]);
  async function start(kind: "hands" | "mic" | "file", file?: File) {
    stop();
    const id = generation.current;
    const live = () => id === generation.current;
    M(kind);
    report("Connecting…");
    const end: (() => void)[] = [];
    cleanup.current = () => {
      for (const fn of end) fn();
    };
    try {
      if (kind === "hands") {
        await request("assist", { nodes: [] });
        if (!live()) return;
        const { FilesetResolver, HandLandmarker } = await import(
          "@mediapipe/tasks-vision"
        );
        const wasm = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm"
        );
        if (!live()) return;
        const tracker = await HandLandmarker.createFromOptions(wasm, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
          },
          runningMode: "VIDEO",
          numHands: 1,
        });
        if (!live()) {
          tracker.close();
          return;
        }
        end.push(() => tracker.close());
        const video = document.createElement("video");
        video.muted = true;
        video.playsInline = true;
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
        });
        const release = () => stream.getTracks().forEach((t) => t.stop());
        if (!live()) {
          release();
          return;
        }
        end.push(release);
        video.srcObject = stream;
        await video.play();
        if (!live()) return;
        const timer = setInterval(() => {
          if (video.readyState < 2) return;
          const hand = tracker.detectForVideo(video, performance.now())
            .landmarks[0];
          if (!hand) return;
          input.current["hand X"] = 1 - hand[8].x;
          input.current["hand Y"] = hand[8].y;
          input.current.pinch = Math.max(
            0,
            1 - 6 * Math.hypot(hand[8].x - hand[4].x, hand[8].y - hand[4].y)
          );
        }, 66);
        end.push(() => clearInterval(timer));
      } else {
        const ac = new AudioContext();
        end.push(() => void ac.close());
        await ac.resume();
        if (!live()) return;
        const analyzer = ac.createAnalyser();
        analyzer.fftSize = 256;
        if (file) {
          const player = ac.createBufferSource();
          const buffer = await ac.decodeAudioData(await file.arrayBuffer());
          if (!live()) return;
          player.buffer = buffer;
          player.loop = true;
          player.connect(analyzer);
          analyzer.connect(ac.destination);
          player.start();
        } else {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
          });
          const release = () => stream.getTracks().forEach((t) => t.stop());
          if (!live()) {
            release();
            return;
          }
          end.push(release);
          ac.createMediaStreamSource(stream).connect(analyzer);
        }
        const bins = new Uint8Array(analyzer.frequencyBinCount);
        const timer = setInterval(() => {
          analyzer.getByteFrequencyData(bins);
          input.current.sound =
            bins.reduce((a, b) => a + b, 0) / (255 * bins.length);
        }, 33);
        end.push(() => clearInterval(timer));
      }
      report(kind + " active");
    } catch (err) {
      if (live()) {
        stop();
        report(String(err));
      }
    }
  }
  return { input, sample, status, mode, stop, start };
}
