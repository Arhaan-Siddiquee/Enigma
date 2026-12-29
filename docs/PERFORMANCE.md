# Performance

Single Chromium run on the production build, 1440 × 900 headless in a shared Linux environment. The fixture uses 100 columns of 64 px rectangles with 20 px gaps. Most objects in large files are offscreen. Each load opens a previously saved IndexedDB document. These are individual samples under variable load, not percentiles.

| Layers | Load to first tile ms | Select to inspector ms | Pan ticks/s | Zoom ticks/s | Ten-step drag ms | Page SVG ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 579 | 143 | 37 | 34 | 862 | 446 |
| 1,000 | 671 | 67 | 27 | 19 | 587 | 531 |
| 5,000 | 832 | 80 | 41 | 35 | 394 | 1,116 |
| 10,000 | 787 | 125 | 28 | 20 | 639 | 1,312 |

Navigation counted twenty wheel events scheduled one per animation frame. These are scheduling rates, not compositor frame counts. Drag includes browser automation overhead. SVG duration includes serialization and file download. Chromium returned the same rounded 18 MB heap estimate for all four sizes, too coarse to infer memory growth. A representative layer serialized to 189 bytes before transport framing. WebSocket payload sizes were not measured. Sustained 60 FPS is unproven.

Viewport culling skips offscreen unrotated leaves. The layer list renders a window of 80 rows. Root moves reuse unaffected nodes in preview. Commit validation, history and layout still scale with the document. Profile complex nested scenes and dense selections before making throughput claims.
