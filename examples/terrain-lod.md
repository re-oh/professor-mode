# Terrain level of detail

The surface area of Earth is approximately 510 million square kilometres, or
510 trillion square metres. A uniformly sampled height field at one metre per
sample would therefore contain roughly 510 trillion samples. At four bytes per
height value, height data alone would require about two petabytes before adding
normals, materials, climate values, metadata, or acceleration structures.

The rendering problem is camera-relative. A finite display cannot show arbitrary
world detail simultaneously, and distant geometric deviations project to fewer
pixels. Terrain systems therefore maintain a bounded working set. Nearby or
visually important regions use fine tiles while distant regions use coarser
approximations.

## Screen-space error

A common decision metric estimates projected geometric error:

    error_pixels ≈ world_error * focal_scale_pixels / camera_distance

`world_error` summarizes the maximum deviation introduced by a tile's
approximation. `focal_scale_pixels` depends on the projection and viewport.
`camera_distance` makes the same physical error less important when distant.
The renderer refines a tile when projected error crosses a chosen pixel
threshold and coarsens it when the error falls safely below that threshold.
Separate split and merge thresholds provide hysteresis and prevent rapid
oscillation at a boundary.

Hierarchies such as quadtrees make this policy practical. A parent tile is a
coarser approximation of its four children. Refinement replaces one parent with
children; coarsening performs the inverse. The hierarchy is not the fundamental
idea. The fundamental idea is allocating a finite geometric budget according to
visible error.
