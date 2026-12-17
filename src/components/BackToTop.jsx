import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { EDITORIAL_EASE } from '../lib/motion';

export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={scrollToTop}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
          whileTap={{ scale: 0.94 }}
          className="fixed bottom-6 right-5 z-40 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#111827] hover:bg-[#F59E0B] text-white text-xs font-semibold shadow-lg transition-colors cursor-pointer"
          aria-label="Lên đầu trang"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Lên đầu trang</span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
