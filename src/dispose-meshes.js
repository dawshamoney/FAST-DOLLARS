export function disposeMeshes(root) {
  const materialsSeen = new Set(), texturesSeen = new Set();
  root.traverse(o => {
    if (!o.isMesh && !o.isPoints) return;
    o.geometry?.dispose();
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    materials.forEach(m => {
      if (!m || materialsSeen.has(m)) return;
      materialsSeen.add(m);
      // Generated canvas maps belong to this neighbourhood; downloaded facade maps
      // are shared by the library and must remain alive for the next neighbourhood.
      for (const value of Object.values(m)) if (value?.isCanvasTexture && !texturesSeen.has(value)) { texturesSeen.add(value); value.dispose(); }
      m.dispose();
    });
  });
}
