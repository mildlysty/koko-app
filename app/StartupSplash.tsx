
"use client";

import { useEffect, useState } from "react";

export default function StartupSplash() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hideSplash = () => {
      setVisible(false);
    };

    if (document.readyState === "complete") {
      const timer = window.setTimeout(hideSplash, 400);
      return () => window.clearTimeout(timer);
    }

    window.addEventListener("load", hideSplash, { once: true });

    return () => {
      window.removeEventListener("load", hideSplash);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="koko-startup">
      <img src="/logo.png" alt="KOKO" />
    </div>
  );
}
