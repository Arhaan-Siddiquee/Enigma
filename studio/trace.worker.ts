self.onmessage = ({
  data: { pixels, levels, threshold },
}: MessageEvent<{ pixels: ImageData; levels: number; threshold: number }>) => {
  const { width, height, data } = pixels,
    out: Record<string, string> = {};
  function color(i: number) {
    const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4);
    if (a < 100 || (r + g + b) / 3 > threshold) return "";
    return (
      "#" +
      [r, g, b]
        .map((v) =>
          Math.round(
            (Math.round((v * (levels - 1)) / 255) * 255) / (levels - 1)
          )
            .toString(16)
            .padStart(2, "0")
        )
        .join("")
    );
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; ) {
      const key = color(y * width + x),
        start = x++;
      while (x < width && color(y * width + x) === key) x++;
      if (key)
        out[key] =
          (out[key] || "") +
          "M" +
          start +
          " " +
          y +
          "h" +
          (x - start) +
          "v1H" +
          start +
          "Z";
    }
  self.postMessage(out);
};
export {};
