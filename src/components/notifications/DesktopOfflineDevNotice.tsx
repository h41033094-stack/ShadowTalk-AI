import { useEffect, useState } from "react";
import { Monitor, WifiOff, X } from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import {
  DESKTOP_OFFLINE_DEV_NOTICE,
  hasSeenDesktopOfflineDevNotice,
  markDesktopOfflineDevNoticeSeen,
} from "@/lib/desktopOfflineDevNotice";

/**
 * One-time notice for every new user (guest or signed-in):
 * desktop app + offline mode are still under development.
 */
export function DesktopOfflineDevNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (hasSeenDesktopOfflineDevNotice()) return;

    const timer = window.setTimeout(() => {
      if (hasSeenDesktopOfflineDevNotice()) return;
      setVisible(true);
      toast.info(DESKTOP_OFFLINE_DEV_NOTICE.title, {
        id: "desktop-offline-dev-notice",
        description: DESKTOP_OFFLINE_DEV_NOTICE.message,
        duration: 16000,
      });
    }, 2200);

    return () => window.clearTimeout(timer);
  }, []);

  const dismiss = () => {
    markDesktopOfflineDevNoticeSeen();
    setVisible(false);
    toast.dismiss("desktop-offline-dev-notice");
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className="fixed top-16 inset-x-0 z-[70] flex justify-center px-3 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div className="pointer-events-auto w-[min(92vw,560px)] rounded-xl border border-amber-500/35 bg-background/95 backdrop-blur-md shadow-xl p-4">
            <div className="flex items-start gap-3">
              <div className="flex -space-x-1.5 shrink-0 mt-0.5">
                <span className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
                  <Monitor className="h-4 w-4 text-amber-500" />
                </span>
                <span className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
                  <WifiOff className="h-4 w-4 text-amber-500" />
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold tracking-tight">
                  {DESKTOP_OFFLINE_DEV_NOTICE.title}
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {DESKTOP_OFFLINE_DEV_NOTICE.message}
                </p>
                <div className="mt-3 flex justify-end">
                  <Button size="sm" variant="secondary" onClick={dismiss} className="h-8 text-xs">
                    Got it
                  </Button>
                </div>
              </div>
              <button
                type="button"
                onClick={dismiss}
                className="rounded-md p-1 text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                aria-label="Dismiss notice"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default DesktopOfflineDevNotice;
