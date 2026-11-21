import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { WifiOff } from 'lucide-react';

export default function OfflineBanner() {
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return (
    <AnimatePresence>
      {!online && (
        <motion.div role="status" initial={{ y: -40 }} animate={{ y: 0 }} exit={{ y: -40 }} className="fixed inset-x-0 top-0 z-[80] flex items-center justify-center gap-2 bg-tomato px-4 py-2 text-sm font-semibold text-off">
          <WifiOff size={16} /> You are offline. Changes will not be saved until you reconnect.
        </motion.div>
      )}
    </AnimatePresence>
  );
}
