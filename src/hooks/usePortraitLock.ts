import { useEffect, useState } from "react";

function isMobileViewport() {
  return window.matchMedia(
    "(max-width: 900px), (pointer: coarse), (orientation: landscape) and (max-height: 500px)",
  ).matches;
}

function isLandscape() {
  return window.matchMedia("(orientation: landscape)").matches;
}

function currentlyBlocked() {
  return isMobileViewport() && isLandscape();
}

export function usePortraitLock() {
  const [blocked, setBlocked] = useState(currentlyBlocked);

  useEffect(() => {
    const update = () => {
      setBlocked(currentlyBlocked());
    };

    const lock = async () => {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: string) => Promise<void>;
      };
      try {
        await orientation.lock?.("portrait");
      } catch {
        // iOS Safari and some browsers reject orientation lock.
      }
      update();
    };

    void lock();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    screen.orientation?.addEventListener("change", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      screen.orientation?.removeEventListener("change", update);
    };
  }, []);

  return blocked;
}
