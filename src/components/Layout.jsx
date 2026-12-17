import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, X } from 'lucide-react';
import { PLACE_CATEGORIES } from '../data/places';
import { drawerVariants, dropdownVariants, dropdownItemVariants } from '../lib/motion';

const EXPLORE_SUBMENU = PLACE_CATEGORIES.filter((c) => c !== 'Tất cả').map((cat) => ({
  label: cat,
  to: `/kham-pha?cat=${encodeURIComponent(cat)}`,
}));

export default function Layout({ children }) {
  const { pathname, hash } = useLocation();
  const [exploreOpen, setExploreOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  const activeNav = (() => {
    if (pathname === '/kham-pha' && hash === '#hanh-trinh') return 'journeys';
    if (pathname.startsWith('/kham-pha')) return 'explore';
    if (pathname.startsWith('/cau-chuyen')) return 'stories';
    if (pathname.startsWith('/ban-do')) return 'map';
    return null;
  })();

  // Close dropdown on outside click or Escape key
  useEffect(() => {
    if (!exploreOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setExploreOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setExploreOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [exploreOpen]);

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1D1D1B]">
      {/* Michelin Minimalist Sticky Header (1px bottom hairline) */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E6E6E3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Left: Clean Editorial Text Logo */}
          <Link
            to="/"
            className="font-serif-editorial font-semibold text-base sm:text-lg tracking-[0.06em] text-[#1D1D1B] uppercase shrink-0 active:scale-[0.98] transition-transform"
          >
            HÀ NỘI MẢNH GHÉP
          </Link>

          {/* Center: 4 Navigation Items with sliding #BD2333 underline */}
          <nav className="hidden md:flex items-center gap-7 h-full" aria-label="Điều hướng chính">
            {/* Khám phá Dropdown */}
            <div ref={dropdownRef} className="relative h-full flex items-center">
              <button
                type="button"
                onClick={() => setExploreOpen((prev) => !prev)}
                aria-expanded={exploreOpen}
                className={`relative h-full inline-flex items-center gap-1 text-sm font-medium transition-colors active:scale-[0.98] cursor-pointer ${
                  activeNav === 'explore'
                    ? 'text-[#BD2333]'
                    : 'text-[#1D1D1B] hover:text-[#BD2333]'
                }`}
              >
                <span>Khám phá</span>
                <ChevronDown
                  strokeWidth={1.5}
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    exploreOpen ? 'rotate-180' : ''
                  }`}
                />
                {activeNav === 'explore' && (
                  <motion.span
                    layoutId="menu-underline"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#BD2333]"
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  />
                )}
              </button>

              <AnimatePresence>
                {exploreOpen && (
                  <motion.div
                    variants={dropdownVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    style={{ transformOrigin: 'top left' }}
                    className="absolute left-0 top-full mt-px w-48 bg-white border border-[#E6E6E3] py-1.5 z-50 overflow-hidden shadow-sm"
                  >
                    <motion.div variants={dropdownItemVariants}>
                      <Link
                        to="/kham-pha"
                        onClick={() => setExploreOpen(false)}
                        className="block px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#666660] hover:text-[#BD2333] hover:bg-[#F7F7F5]"
                      >
                        Tất cả địa điểm
                      </Link>
                    </motion.div>
                    <div className="my-1 border-t border-[#E6E6E3]" />
                    {EXPLORE_SUBMENU.map((sub) => (
                      <motion.div key={sub.to} variants={dropdownItemVariants}>
                        <Link
                          to={sub.to}
                          onClick={() => setExploreOpen(false)}
                          className="block px-4 py-2 text-sm text-[#1D1D1B] hover:text-[#BD2333] hover:bg-[#F7F7F5] transition-colors"
                        >
                          {sub.label}
                        </Link>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              to="/cau-chuyen"
              className={`relative h-full inline-flex items-center text-sm font-medium transition-colors active:scale-[0.98] ${
                activeNav === 'stories'
                  ? 'text-[#BD2333]'
                  : 'text-[#1D1D1B] hover:text-[#BD2333]'
              }`}
            >
              Câu chuyện
              {activeNav === 'stories' && (
                <motion.span
                  layoutId="menu-underline"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#BD2333]"
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </Link>

            <Link
              to="/kham-pha#hanh-trinh"
              className={`relative h-full inline-flex items-center text-sm font-medium transition-colors active:scale-[0.98] ${
                activeNav === 'journeys'
                  ? 'text-[#BD2333]'
                  : 'text-[#1D1D1B] hover:text-[#BD2333]'
              }`}
            >
              Hành trình
              {activeNav === 'journeys' && (
                <motion.span
                  layoutId="menu-underline"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#BD2333]"
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </Link>

            <Link
              to="/ban-do"
              className={`relative h-full inline-flex items-center text-sm font-medium transition-colors active:scale-[0.98] ${
                activeNav === 'map'
                  ? 'text-[#BD2333]'
                  : 'text-[#1D1D1B] hover:text-[#BD2333]'
              }`}
            >
              Bản đồ
              {activeNav === 'map' && (
                <motion.span
                  layoutId="menu-underline"
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#BD2333]"
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                />
              )}
            </Link>
          </nav>

          {/* Right: Refined Crimson Button + Mobile Menu Trigger */}
          <div className="flex items-center gap-3">
            <Link
              to="/dong-gop"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded border border-[#BD2333] text-[#BD2333] hover:bg-[#BD2333] hover:text-white active:scale-[0.98] text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              Gửi mảnh ghép
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 rounded border border-[#E6E6E3] text-[#1D1D1B] hover:bg-[#F7F7F5]"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Minimalist Drawer Sliding From Right */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/35"
            />
            <motion.nav
              variants={drawerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              aria-label="Điều hướng di động"
              className="relative z-10 w-72 max-w-[85vw] h-full bg-white border-l border-[#E6E6E3] p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-[#E6E6E3]">
                  <span className="font-serif-editorial font-semibold text-sm tracking-[0.05em] uppercase">
                    HÀ NỘI MẢNH GHÉP
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded border border-[#E6E6E3] text-[#1D1D1B]"
                    aria-label="Đóng menu"
                  >
                    <X className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>

                <div className="mt-6 space-y-5">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666660] mb-2">
                      Khám phá
                    </p>
                    <div className="space-y-1">
                      <Link
                        to="/kham-pha"
                        onClick={() => setMobileOpen(false)}
                        className="block py-1.5 text-sm font-medium text-[#1D1D1B] hover:text-[#BD2333]"
                      >
                        Tất cả địa điểm
                      </Link>
                      {EXPLORE_SUBMENU.map((sub) => (
                        <Link
                          key={sub.to}
                          to={sub.to}
                          onClick={() => setMobileOpen(false)}
                          className="block py-1.5 pl-3 text-sm text-[#666660] hover:text-[#BD2333]"
                        >
                          {sub.label}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#E6E6E3] pt-4 space-y-2">
                    <Link
                      to="/cau-chuyen"
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sm font-medium text-[#1D1D1B] hover:text-[#BD2333]"
                    >
                      Câu chuyện
                    </Link>
                    <Link
                      to="/kham-pha#hanh-trinh"
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sm font-medium text-[#1D1D1B] hover:text-[#BD2333]"
                    >
                      Hành trình
                    </Link>
                    <Link
                      to="/ban-do"
                      onClick={() => setMobileOpen(false)}
                      className="block py-1.5 text-sm font-medium text-[#1D1D1B] hover:text-[#BD2333]"
                    >
                      Bản đồ
                    </Link>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#E6E6E3]">
                <Link
                  to="/dong-gop"
                  onClick={() => setMobileOpen(false)}
                  className="block text-center px-4 py-2.5 rounded bg-[#BD2333] text-white text-xs font-semibold uppercase tracking-wider"
                >
                  Gửi mảnh ghép
                </Link>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>

      <main className="flex-1">{children}</main>

      {/* Minimalist Editorial Footer */}
      <footer className="border-t border-[#E6E6E3] bg-[#F7F7F5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <p className="font-serif-editorial font-semibold text-base tracking-[0.05em] uppercase text-[#1D1D1B]">
              HÀ NỘI MẢNH GHÉP
            </p>
            <p className="font-accent-script text-base text-[#BD2333] mt-2">
              Một thành phố, hàng triệu câu chuyện
            </p>
            <p className="mt-2 text-sm text-[#666660] leading-relaxed">
              Ấn phẩm báo chí – kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc nhìn
              đời thường.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D1D1B]">
              Chuyên mục
            </p>
            <ul className="mt-3 space-y-2 text-sm text-[#666660]">
              <li>
                <Link to="/cau-chuyen" className="hover:text-[#BD2333] transition-colors">
                  Hà Nội qua từng nhịp thở
                </Link>
              </li>
              <li>
                <Link to="/kham-pha" className="hover:text-[#BD2333] transition-colors">
                  Đi đâu ở Hà Nội?
                </Link>
              </li>
              <li>
                <Link to="/kham-pha#hanh-trinh" className="hover:text-[#BD2333] transition-colors">
                  Những hành trình nhỏ
                </Link>
              </li>
              <li>
                <Link to="/ban-do" className="hover:text-[#BD2333] transition-colors">
                  Bản đồ số Hà Nội
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1D1D1B]">
              Phiên bản thử nghiệm (MVP)
            </p>
            <p className="mt-3 text-sm text-[#666660] leading-relaxed">
              Dữ liệu biên tập được lưu tại{' '}
              <code className="text-xs bg-white px-1.5 py-0.5 rounded border border-[#E6E6E3]">
                src/data/
              </code>
              . Đóng góp từ bạn đọc được xác minh thủ công 3 bước trước khi xuất bản.
            </p>
          </div>
        </div>
        <div className="border-t border-[#E6E6E3] py-4 px-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#666660]">
          <span>© 2026 Hà Nội – Những mảnh ghép chưa kể.</span>
          <Link to="/admin" className="hover:text-[#1D1D1B] transition-colors">
            Quản trị
          </Link>
        </div>
      </footer>
    </div>
  );
}
