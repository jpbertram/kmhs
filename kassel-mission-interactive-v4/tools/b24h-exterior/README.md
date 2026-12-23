# Formation B-24H exterior

`build.py` turns the mesh export of JP's 1:48 B-24H display model into
`aircraft/km-b24h-445th.glb`, the hull all 35 bombers share.

    python3 build.py design.json ../../aircraft/km-b24h-445th.glb

Needs numpy, scipy, pillow and meshoptimizer. `design.json` (14 MB, not in the
repo) is exported from the display model with the gear up and bomb doors shut.

- Dimensions: AN 01-5E-2, Erection and Maintenance Instructions B-24D, G, H, J, L
  (Museum of Flight digital collections, node 30802). `test-b24h-exterior.js`
  checks span, fin height, engine spacing and leading-edge sweep.
- Left out: crew, bombs, ball turret, interior, stand and print pins. Guns are
  the display model's plain rods.
- Frame: metres, +X port, +Y up, +Z nose. `nativeFit` in `km3d-v3.js` places it
  exactly where the previous model sat, so exits, damage and cameras still fit.
- Markings are painted per ship at load time by `b24h-markings.js`.
