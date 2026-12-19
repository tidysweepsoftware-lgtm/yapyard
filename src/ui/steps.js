// The sizes a picture can be sent in, with the most upload each may use and the least it needs to look right, in bits per second.
export const STEPS = [
  { h: 1440, fps: 60, max: 14e6, min: 5.5e6 }, { h: 1440, fps: 30, max: 9e6, min: 3.5e6 },
  { h: 1080, fps: 60, max: 8e6, min: 3e6 }, { h: 1080, fps: 30, max: 5e6, min: 2e6 },
  { h: 720, fps: 60, max: 4.5e6, min: 1.6e6 }, { h: 720, fps: 30, max: 3e6, min: 1e6 },
  { h: 480, fps: 30, max: 1.4e6, min: 4.5e5 }, { h: 360, fps: 30, max: 7e5, min: 2e5 }, { h: 270, fps: 15, max: 3e5, min: 0 }];
/** From the chosen quality downwards. Sharing at 60 stays at 60 until 720p. */
export function steps(h, fps) { const i = STEPS.findIndex((s) => s.h === h && s.fps === fps); return STEPS.slice(i).filter((s) => s.fps === fps || (s.fps < fps && s.h <= 720)); }
/** The best step that fits a line of this speed. */
export const step = (list, room) => { const i = list.findIndex((s) => room >= s.min * 1.15); return i < 0 ? list.length - 1 : i; };
export const CAM = [[180, 2e5], [270, 3.5e5], [360, 6e5], [540, 1.1e6], [720, 1.9e6], [1080, 3.5e6], [1440, 6e6]].map(([h, max]) => ({ h, max, fps: 30 }));
/** Cameras are sent as large as the viewer shows them, not larger. */
export const camStep = (px) => CAM.find((c) => c.h >= px * 0.9) ?? CAM.at(-1);
export const mbps = (h, fps) => Math.round(STEPS.find((s) => s.h === h && s.fps === fps).max / 1e6);
