
"use client";

import { useEffect, useState } from "react";

export default function StartupSplash() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    let pageLoaded = document.readyState === "complete";
    let minimumTimePassed = false;
    let fadeTimer: ReturnType<typeof setTimeout> | undefined;

    const finishLoading = () => {
      if (!pageLoaded || !minimumTimePassed) return;

      setExiting(true);

      fadeTimer = setTimeout(() => {
        setVisible(false);
      }, 650);
    };

    const handlePageLoad = () => {
      pageLoaded = true;
      finishLoading();
    };

    window.addEventListener("load", handlePageLoad);

    const minimumTimer = setTimeout(() => {
      minimumTimePassed = true;
      finishLoading();
    }, 1800);

    if (pageLoaded) {
      finishLoading();
    }

    return () => {
      window.removeEventListener("load", handlePageLoad);
      clearTimeout(minimumTimer);

      if (fadeTimer) {
        clearTimeout(fadeTimer);
      }
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`koko-splash ${exiting ? "koko-exit" : ""}`}>
      <img
        src="/koko-splash.png"
        alt="KOKO"
        className="koko-splash-image"
      />
    </div>
  );
}
