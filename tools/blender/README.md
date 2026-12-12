# Asset pipeline (Blender, open source)

All materials and flowers in the scene are generated here — no stock assets.

```bash
uv venv -p 3.11 blender-env && uv pip install -p blender-env/bin/python bpy   # Blender 5 as a Python module
blender-env/bin/python bake_textures.py raw 2048   # bake procedural PBR channels (Cycles)
python3 process.py out                              # seamless tiling, normal maps, pietra dura floor, carved relief, door, leaf
blender-env/bin/python flowers.py glb               # marigold (hi/lo), rose, jasmine GLBs with vertex colours
```
Copy `out/hd`, `out/sd` to `public/tex/` and `glb/*.glb` to `public/models/`.
Lighting uses `venice_sunset_1k.hdr` from the three.js examples (CC0, Poly Haven).
