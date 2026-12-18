import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Layout from './components/Layout';
import { PostsProvider } from './context/PostsContext';
import HomePage from './pages/HomePage';
import StoriesPage from './pages/StoriesPage';
import StoryDetailPage from './pages/StoryDetailPage';
import ExplorePage from './pages/ExplorePage';
import MapPage from './pages/MapPage';
import ContributePage from './pages/ContributePage';
import AdminPage from './pages/AdminPage';
import { pageTransition, EDITORIAL_EASE } from './lib/motion';

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        variants={pageTransition}
        initial="initial"
        animate="animate"
        exit="exit"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/cau-chuyen" element={<StoriesPage />} />
          <Route path="/cau-chuyen/:id" element={<StoryDetailPage />} />
          <Route path="/kham-pha" element={<ExplorePage />} />
          <Route path="/ban-do" element={<MapPage />} />
          <Route path="/dong-gop" element={<ContributePage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
    >
      <PostsProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <ScrollToTop />
          <Layout>
            <AnimatedRoutes />
          </Layout>
        </BrowserRouter>
      </PostsProvider>
    </MotionConfig>
  );
}
