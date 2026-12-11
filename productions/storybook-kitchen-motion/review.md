# R1 / anatomy and cel study
Status in-review. Numerical geometry check executed against the exact JavaScript functions written into rig.js for 450 timestamps (30 fps, 15 seconds). Results:

```json
{
  "frames": 450,
  "maxBoneError": 8.526512829121202e-14,
  "minProjectedElbowBelowShoulder": 79.05805919790157,
  "minElbowFlex": 10.576045542787824,
  "maxElbowFlex": 98.98966609030693,
  "maxHeldKnifeAnchorError": 0,
  "finite": true
}
```
The held knife shares the solved wrist anchor. The projected elbow remains below the shoulder; bone lengths are preserved. These checks do not prove convincing acting, fingertip contact, occlusion, blade-to-board alignment, or silhouette aesthetics. The model uses a fixed medium shot with 3D arms, drawn tapered contours and explicit hand poses; front, quarter, profile and back head drawings exist, but full-body turnaround and bespoke frame-by-frame drawings are not complete. This is a hybrid procedural study, not traditional frame-by-frame animation. Real browser playback, representative frame inspection, build/lint and actual MP4 export remain pending. Review 0.5, 1.6, 3.8, 4.2, 5.7, 7.2, 8.7, 11.3, 12.5, 14.5 and backward seek. No new Actions. Original R2 film unchanged.
