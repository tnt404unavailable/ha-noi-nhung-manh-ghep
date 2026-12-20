import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import Layout from './components/Layout';
import { PostsProvider } from './context/PostsContext';
import HomePage from './views/HomePage';
import StoriesPage from './views/StoriesPage';
import StoryDetailPage from './views/StoryDetailPage';
import ExplorePage from './views/ExplorePage';
import ContributePage from './views/ContributePage';
import AdminPage from './views/AdminPage';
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

function RedirectToAstroStories() {
  useEffect(() => {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    window.location.replace(`${base}/cau-chuyen${window.location.search}${window.location.hash}`);
  }, []);
  return null;
}

function RedirectToAstroExplore() {
  useEffect(() => {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    window.location.replace(`${base}/kham-pha${window.location.search}${window.location.hash}`);
  }, []);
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
          <Route path="/cau-chuyen" element={<RedirectToAstroStories />} />
          <Route path="/cau-chuyen/" element={<RedirectToAstroStories />} />
          <Route path="/cau-chuyen/:id" element={<StoryDetailPage />} />
          <Route path="/cau-chuyen/:id/" element={<StoryDetailPage />} />
          <Route path="/kham-pha" element={<RedirectToAstroExplore />} />
          <Route path="/kham-pha/" element={<RedirectToAstroExplore />} />
          <Route path="/dong-gop" element={<ContributePage />} />
          <Route path="/dong-gop/" element={<ContributePage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/" element={<AdminPage />} />
          <Route path="*" element={<StoriesPage />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl === '/' ? '/' : baseUrl.replace(/\/+$/, '');

  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
    >
      <PostsProvider>
        <BrowserRouter basename={normalizedBase}>
          <ScrollToTop />
          <Layout>
            <AnimatedRoutes />
          </Layout>
        </BrowserRouter>
      </PostsProvider>
    </MotionConfig>
  );
}
