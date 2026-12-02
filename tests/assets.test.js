import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';

// Check the self-hosted character and scenery are actually packaged for Pages.
test('world assets and avatar animation clips are present', async () => {
  const root = new URL('../public/assets/world/', import.meta.url);
  for (const file of ['paving-diff.jpg', 'paving-normal.jpg', 'sky.hdr', 'grass-diff.jpg', 'grass-normal.jpg', 'island_tree_01.glb', 'island_tree_02.glb', 'LICENSE-avatar.txt', 'vehicle/sedan.glb', 'vehicle/Textures/colormap.png', 'vehicle/README.txt']) {
    assert.ok((await stat(new URL(file, root))).size > 0, file);
  }
  const buffer = await readFile(new URL('survivor.glb', root));
  assert.equal(buffer.toString('ascii', 0, 4), 'glTF');
  const length = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + length));
  const clips = gltf.animations.map(clip => clip.name);
  assert.ok(clips.includes('Idle_Loop'));
  assert.ok(clips.includes('Walk_Loop'));
});
