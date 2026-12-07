export const ONBOARDING_VIDEO_INTERVAL = 5 * 60 * 1000;

// Owned by the TV onboarding scene, so slide updates keep one five-minute clock.
export function createOnboardingVideo(video, { showVideo, clock = globalThis, visibility = document, interval = ONBOARDING_VIDEO_INTERVAL } = {}) {
  let timer, destroyed = false, pending = false, generation = 0;
  const idle = () => {
    generation++;pending = false;video.pause();video.currentTime = 0;showVideo(false);
  };
  const schedule = () => {
    clock.clearTimeout(timer);
    if (!destroyed && !visibility.hidden) timer = clock.setTimeout(play, interval);
  };
  function play() {
    schedule();
    if (destroyed || visibility.hidden || pending || !video.paused) return;
    const attempt = ++generation;pending = true;
    // Muted inline playback does not interrupt the iPad's Curio narration.
    try { Promise.resolve(video.play()).catch(() => { if (!destroyed && attempt === generation) idle(); }); }
    catch { idle(); }
  }
  const playing = () => { if (!destroyed && !visibility.hidden && pending) { pending = false;showVideo(true); } };
  const changed = () => { idle();schedule(); };
  video.addEventListener('playing', playing);
  video.addEventListener('ended', idle);
  video.addEventListener('error', idle);
  visibility.addEventListener('visibilitychange', changed);
  showVideo(false);schedule();
  return { destroy() {
    if (destroyed) return;
    destroyed = true;clock.clearTimeout(timer);idle();
    video.removeEventListener('playing', playing);
    video.removeEventListener('ended', idle);
    video.removeEventListener('error', idle);
    visibility.removeEventListener('visibilitychange', changed);
  } };
}
