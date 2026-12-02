`road.pbf` is a 59-byte synthetic OpenMapTiles-compatible vector tile containing one invented line with a `primary` road tag. It contains no OpenStreetMap data. It is used only by `scripts/streaming-browser-diagnostic.mjs` to test movement, streaming failure and recovery without external network dependence.

`scene.pbf` is synthetic as well: two rectangles, one straight road and one water polygon. It contains no real-world features, and is used to exercise the renderer.
