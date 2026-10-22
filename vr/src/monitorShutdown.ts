/** One GPU animation on the physical curved FBX screen, for desktop and WebXR. */
export const CRT_SHUTDOWN_DURATION_MS = 380

/** Normalised 0..1 timeline, independent of frame rate or XR refresh rate. */
export function crtShutdownProgress(elapsedMs: number): number {
  if (!Number.isFinite(elapsedMs)) return 0
  return Math.max(0, Math.min(1, elapsedMs / CRT_SHUTDOWN_DURATION_MS))
}

/**
 * Replaces MeshBasicMaterial's <map_fragment>. We reuse Three.js's existing
 * map/vMapUv pipeline, so the image collapses *on the curved FBX triangles*,
 * not on an overlay plane or a browser-only CSS element.
 *
 * Phase 1: vertically compress the screen image.
 * Phase 2: a blue-white central beam contracts horizontally to a point.
 * Phase 3: full black; swap back to the original glass material afterwards.
 */
export const CRT_SHUTDOWN_MAP_FRAGMENT = `
#ifdef USE_MAP
  float crtTime = clamp(uCrtShutdown, 0.0, 1.0);
  float crtHeight = 1.0 - smoothstep(0.04, 0.62, crtTime);
  float crtWidth = 1.0 - smoothstep(0.60, 0.95, crtTime);
  vec2 crtOffset = vMapUv - vec2(0.5);
  vec2 crtCompressedUv = clamp(
    vec2(0.5) + crtOffset / vec2(max(crtWidth, 0.001), max(crtHeight, 0.001)),
    vec2(0.0), vec2(1.0)
  );
  vec4 sampledDiffuseColor = texture2D(map, crtCompressedUv);
  diffuseColor *= sampledDiffuseColor;

  float crtEdgeX = 1.0 - smoothstep(
    max(0.0, 0.5 * crtWidth - 0.005), 0.5 * crtWidth + 0.003, abs(crtOffset.x)
  );
  float crtEdgeY = 1.0 - smoothstep(
    max(0.0, 0.5 * crtHeight - 0.004), 0.5 * crtHeight + 0.003, abs(crtOffset.y)
  );
  float crtMask = mix(1.0, crtEdgeX * crtEdgeY, smoothstep(0.0, 0.05, crtTime));
  float crtBeam = smoothstep(0.48, 0.70, crtTime)
    * (1.0 - smoothstep(0.92, 1.0, crtTime));
  float crtBeamY = 1.0 - smoothstep(0.001, 0.006, abs(crtOffset.y));
  vec3 crtLight = vec3(0.62, 0.89, 1.0) * crtBeam * crtBeamY * crtEdgeX;
  float crtEnd = 1.0 - smoothstep(0.94, 1.0, crtTime);
  diffuseColor.rgb = (diffuseColor.rgb * crtMask * (1.0 - crtBeam)
    + crtLight) * crtEnd;
#endif
`
