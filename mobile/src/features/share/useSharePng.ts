import { randomUUID } from "expo-crypto";
import { File, Paths } from "expo-file-system";
import { useEffect, useRef, useState } from "react";

// Both entry points use the same native sheet. Lock before any read or render.
let sharing = false;

export function useSharePng() {
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function sharePng(render: () => Promise<string>) {
    if (sharing) return;
    sharing = true;
    setFailed(false);
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- A missing native share module is a recoverable button error.
      const Sharing = require("expo-sharing") as typeof import("expo-sharing");
      if (!(await Sharing.isAvailableAsync())) {
        setFailed(true);
        return;
      }
      if (!mounted.current) return;
      const png = await render();
      if (!mounted.current) return;
      const file = new File(Paths.cache, `shaxda-${randomUUID()}.png`);
      try {
        await file.write(png, { encoding: "base64" });
        if (mounted.current)
          await Sharing.shareAsync(file.uri, {
            mimeType: "image/png",
            UTI: "public.png",
          });
      } finally {
        if (file.exists) file.delete();
      }
    } catch {
      setFailed(true);
    } finally {
      sharing = false;
    }
  }
  return { sharePng, failed };
}
