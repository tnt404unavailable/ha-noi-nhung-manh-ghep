import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCreative, Keyboard, Mousewheel } from 'swiper/modules';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  MapPin,
  Menu,
  Moon,
  PenLine,
  Search,
  Sun,
  Trees,
  Utensils,
  X,
} from 'lucide-react';
import { places } from '../data/places';
import { communityStories, flagshipStory, getLocalEditorialArticles } from '../data/stories';
import { journeys } from '../data/journeys';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';
import ThemeToggle from './ThemeToggle';

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';
const LOGO_IMG = '/logo.svg';
const SLIDE_DURATION_MS = 6800;
const EASE_CINEMA = [0.22, 1, 0.36, 1];

function withBase(path) {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base.slice(0, -1) : base;
  return `${cleanBase}${path.startsWith('/') ? path : `/${path}`}`;
}

function resolveImg(url) {
  if (url && (url.startsWith('http') || url.startsWith('/'))) {
    return assetUrl(url);
  }
  return assetUrl(DEFAULT_FALLBACK_IMG);
}

function formatShortDate(rawDate) {
  if (!rawDate) return 'Hà Nội';
  const normalized = String(rawDate).trim().replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(rawDate);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function normalizeTab(cat = '') {
  const c = String(cat || '').trim().toLowerCase();
  if (!c) return 'Tâm sự Hà Nội';
  if (c.includes('phóng sự')) return 'Phóng sự nổi bật';
  if (c.includes('ăn')) return 'Đi đâu ăn gì';
  if (c.includes('chơi') || c.includes('đi đâu')) return 'Đi đâu chơi gì';
  return 'Tâm sự Hà Nội';
}

function AnimatedMetric({ target, active }) {
  const [val, setVal] = useState(0);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    if (!active || hasPlayedRef.current) return;
    hasPlayedRef.current = true;
    const duration = 900;
    const start = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(eased * target));
      if (t < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active, target]);

  return <span>{val}</span>;
}

const HUD_SECTIONS = [
  { id: 'sec-hero', code: '01', label: 'Mở đầu' },
  { id: 'sec-experience', code: '02', label: 'Trải nghiệm' },
  { id: 'sec-spotlight', code: '03', label: 'Điểm nhấn' },
  { id: 'sec-combo', code: '04', label: 'Combo' },
  { id: 'sec-news', code: '05', label: 'Mới nhất' },
  { id: 'sec-tools', code: '06', label: 'Công cụ' },
  { id: 'sec-imprint', code: '07', label: 'Dấu ấn' },
  { id: 'sec-footer', code: '08', label: 'Chân trang' },
];

const HERO_SLIDES = [
  {
    id: 'slide-1',
    kicker: 'Mỗi điểm ghim, một câu chuyện.',
    title: 'Hà Nội những ngày cuối năm – Một thành phố chậm lại?',
    subtitle:
      'Theo chân một ngày mùa đông từ sáu giờ sáng bên mặt hồ mù sương đến mười giờ đêm bên bếp than hồng nơi góc phố cổ.',
    image: '/images/stock/hoan-kiem-lake.webp',
    primaryCta: { label: 'Đọc phóng sự ngay', href: '/cau-chuyen/ha-noi-nhung-ngay-cuoi-nam' },
    secondaryCta: { label: 'Khám phá Ăn & Chơi', href: '/kham-pha' },
  },
  {
    id: 'slide-2',
    kicker: 'Sống trọn từng nhịp phố.',
    title: 'Từ bát phở Bát Đàn sáng sớm đến hoàng hôn cầu Long Biên',
    subtitle:
      'Mỗi địa điểm đều mang câu chuyện riêng, khung giờ đẹp nhất để ghé thăm và những mảnh ký ức thân thuộc của người Hà Nội.',
    image: '/images/stock/long-bien-dusk.webp',
    primaryCta: { label: 'Khám phá địa điểm', href: '/kham-pha' },
    secondaryCta: {
      label: 'Đi đâu ăn gì',
      href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC',
    },
  },
  {
    id: 'slide-3',
    kicker: 'Gửi gắm góc Hà Nội của bạn.',
    title: 'Hàng quán quen, con ngõ nhỏ và những câu chuyện chưa kể',
    subtitle:
      'Chia sẻ tọa độ và kỷ niệm đáng nhớ của riêng bạn để đội ngũ Hanoi Pins biên tập, xác minh và ghim lên bản đồ cộng đồng.',
    image: '/images/stock/hanoi-tree-street.webp',
    primaryCta: { label: 'Gửi gắm câu chuyện', href: '/dong-gop' },
    secondaryCta: { label: 'Đọc góc cộng đồng', href: '/cau-chuyen' },
  },
];

const DIGITAL_FEATURES = [
  {
    id: 'map',
    label: 'Bản đồ điểm ghim',
    title: 'Định vị từng con ngõ nhỏ',
    desc: 'Tìm kiếm phố, ngõ thật tại Hà Nội qua GoGoDuk API và xem ngay câu chuyện gắn với tọa độ đó ngay trong trang Khám phá.',
    stat: '11+ điểm ghim',
    coords: 'Hoàn Kiếm • Hà Nội',
    image: '/images/stock/hoan-kiem-lake.webp',
    href: '/kham-pha',
  },
  {
    id: 'eat',
    label: 'Đi đâu ăn gì',
    title: 'Hương vị mùa đông phố cổ',
    desc: 'Từ bát phở Bát Đàn nghi ngút khói sáu giờ sáng, tách cà phê trứng ngõ nhỏ đến bát bánh đúc nóng chiều gió bấc.',
    stat: '3+ tọa độ ẩm thực',
    coords: '49 Bát Đàn, Hoàn Kiếm',
    image: '/images/stock/pho-beef.webp',
    href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC',
  },
  {
    id: 'play',
    label: 'Đi đâu chơi gì',
    title: 'Khoảng lặng giữa lòng Thủ đô',
    desc: 'Dạo bộ dưới hàng sấu Phan Đình Phùng, đón hoàng hôn cầu Long Biên hay nán lại phố sách 19/12 cuối tuần.',
    stat: '8+ không gian mở',
    coords: 'Phan Đình Phùng, Ba Đình',
    image: '/images/stock/hanoi-tree-street.webp',
    href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC',
  },
  {
    id: 'stories',
    label: 'Tâm sự Hà Nội',
    title: 'Mỗi người có một Hà Nội riêng',
    desc: 'Đọc những lát cắt chân thật từ sinh viên, kỹ sư và biên tập viên đang sống, yêu và lớn lên cùng thành phố.',
    stat: '5+ bài cộng đồng',
    coords: 'Ngõ Chợ Khâm Thiên',
    image: '/images/stock/sidewalk-dining.webp',
    href: '/cau-chuyen',
  },
  {
    id: 'contribute',
    label: 'Tòa soạn mở',
    title: 'Gửi điểm ghim của riêng bạn',
    desc: 'Không cần tài khoản — chỉ mất 2 phút để ghim tọa độ, tải ảnh và kể lại kỷ niệm đáng nhớ nhất của bạn.',
    stat: 'Duyệt 3 bước',
    coords: 'Tòa soạn mở Hanoi Pins',
    image: '/images/stock/egg-coffee.webp',
    href: '/dong-gop',
  },
];

const SPOTLIGHT_SLIDES = [
  {
    id: 'sp-flagship',
    badge: 'PHÓNG SỰ NỔI BẬT',
    title: flagshipStory.title,
    tagline: 'Bốn nhịp thời gian từ 06:30 đến 21:30',
    image: '/images/stock/long-bien-dusk.webp',
    highlights: [
      {
        heading: '4 chương giàu hình ảnh',
        text: 'Hồ Hoàn Kiếm, Phố Bát Đàn, Phan Đình Phùng, Cầu Long Biên và Ô Quan Chưởng về đêm.',
      },
      {
        heading: 'Bản đồ hành trình trực quan',
        text: 'Định vị từng điểm dừng ngay bên cạnh nội dung bài viết, mở chỉ đường Google Maps tức thì.',
      },
    ],
    primaryHref: `/cau-chuyen/${flagshipStory.id}`,
    primaryLabel: 'Đọc phóng sự',
    secondaryHref: '/cau-chuyen',
    secondaryLabel: 'Các bài viết khác',
  },
  {
    id: 'sp-batdan',
    badge: 'ĐI ĐÂU ĂN GÌ • HOÀN KIẾM',
    title: 'Phở Gia Truyền Bát Đàn & Cà phê Giảng',
    tagline: 'Hai hương vị giữ trọn nếp sống phố cổ',
    image: '/images/stock/egg-coffee.webp',
    highlights: [
      {
        heading: 'Sáu giờ sáng mùa đông',
        text: 'Xếp hàng gọi phở nóng giữa hơi nước mờ ô cửa gỗ, cảm nhận vị gừng nướng và nước dùng trong veo.',
      },
      {
        heading: 'Chiều se lạnh trong ngõ nhỏ',
        text: 'Tách cà phê trứng đặt trong bát nước nóng sau bức tường vôi cũ số 39 Nguyễn Hữu Huân.',
      },
    ],
    primaryHref: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC',
    primaryLabel: 'Khám phá quán ngon',
    secondaryHref: '/kham-pha?place=pho-bat-dan',
    secondaryLabel: 'Xem trên bản đồ',
  },
  {
    id: 'sp-trucbach',
    badge: 'ĐI ĐÂU CHƠI GÌ • BA ĐÌNH',
    title: 'Hoàng hôn Hồ Trúc Bạch & Phố Phan Đình Phùng',
    tagline: 'Liều thuốc chậm lại giữa tuần làm việc bận rộn',
    image: '/images/stock/hanoi-tree-street.webp',
    highlights: [
      {
        heading: 'Nắng hanh dưới tán sấu già',
        text: 'Tuyến phố đi bộ lý tưởng khung giờ 08:00–10:00 và 15:00–16:30 với tường vàng rêu phong.',
      },
      {
        heading: 'Bậc thềm đá ven mặt nước',
        text: 'Ngắm thuyền vịt neo sát bờ và ánh nắng cuối chiều hắt lên hàng liễu dọc đường Thanh Niên.',
      },
    ],
    primaryHref: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC',
    primaryLabel: 'Tìm hiểu thêm',
    secondaryHref: '/kham-pha?place=dao-ngoc-ngu-xa',
    secondaryLabel: 'Định vị ngay',
  },
];

const PERSONA_COMBOS = [
  {
    id: 'sang-som',
    label: 'Sáng sớm Hoài niệm',
    shortLabel: 'Sáng sớm',
    icon: Sun,
    subtitle: 'Dành cho người thích dậy sớm đón sương Hồ Gươm và nhịp phố cổ bình dị',
    duration: journeys[0]?.duration || '3 giờ (06:15 – 09:15)',
    items: [
      {
        tag: '06:15 • Điểm 01',
        title: 'Hồ Hoàn Kiếm – Lý Thái Tổ',
        desc: 'Đi bộ nửa vòng hồ khi mặt nước còn phủ sương sớm.',
        image: '/images/stock/lantern-street.webp',
        href: '/kham-pha?place=ho-hoan-kiem-nhung-ngay-cuoi-nam',
      },
      {
        tag: '07:00 • Điểm 02',
        title: 'Phở Gia Truyền Bát Đàn',
        desc: 'Tự bưng bát phở bò tái chín nóng hổi giữa cái rét ngọt.',
        image: '/images/stock/pho-beef.webp',
        href: '/kham-pha?place=pho-gia-truyen-bat-dan',
      },
      {
        tag: '08:15 • Điểm 03',
        title: 'Ô Quan Chưởng & Hàng Chiếu',
        desc: 'Ngắm gánh hàng hoa sớm lướt qua vòm cổng thành cổ.',
        image: '/images/stock/night-storefronts.webp',
        href: '/kham-pha?place=o-quan-chuong-pho-hang-chieu',
      },
      {
        tag: 'Câu chuyện',
        title: 'Phố đi bộ Hồ Gươm',
        desc: 'Tấm ảnh chung bên dòng chữ "Tôi yêu Hà Nội" cùng bạn bè.',
        image: '/images/stock/the-huc-bridge.webp',
        href: '/cau-chuyen/cs-4',
      },
    ],
  },
  {
    id: 'chieu-muon',
    label: 'Chiều muộn Trốn phố',
    shortLabel: 'Chiều muộn',
    icon: Trees,
    subtitle: 'Dành cho ngày muốn tránh tiếng còi xe, đọc sách và ngắm hoàng hôn ven hồ',
    duration: journeys[1]?.duration || '3.5 giờ (14:00 – 17:30)',
    items: [
      {
        tag: '14:00 • Điểm 01',
        title: 'Bảo tàng Mỹ thuật Việt Nam',
        desc: 'Hành lang gỗ mát lạnh, kiến trúc Đông Dương trầm mặc.',
        image: '/images/stock/the-huc-bridge.webp',
        href: '/kham-pha?place=bao-tang-my-thuat-viet-nam',
      },
      {
        tag: '15:30 • Điểm 02',
        title: 'Phố Phan Đình Phùng',
        desc: 'Tản bộ dọc vỉa hè rộng phủ lá sấu khô trong nắng hanh.',
        image: '/images/stock/hanoi-tree-street.webp',
        href: '/kham-pha?place=pho-phan-dinh-phung',
      },
      {
        tag: '16:45 • Điểm 03',
        title: 'Ngũ Xã & Hồ Trúc Bạch',
        desc: 'Ngồi bậc thềm đá nhìn sang đường Thanh Niên cuối chiều.',
        image: '/images/stock/hoan-kiem-lake.webp',
        href: '/cau-chuyen/cs-2',
      },
      {
        tag: 'Góc yên tĩnh',
        title: 'Cà phê gác xép Trần Quốc Toản',
        desc: 'Ly nâu nóng bên ô cửa gỗ và hai tiếng không ai giục giã.',
        image: '/images/stock/hanoi-black-coffee.webp',
        href: '/cau-chuyen/cs-3',
      },
    ],
  },
  {
    id: 'dem-sinh-vien',
    label: 'Đêm muộn Sinh viên',
    shortLabel: 'Đêm muộn',
    icon: Moon,
    subtitle: 'Dành cho những buổi tối gió lạnh, ăn vặt ấm bụng và chuyện trò không hồi kết',
    duration: journeys[2]?.duration || '3 giờ (15:30 – 23:00)',
    items: [
      {
        tag: '16:00 • Ấm bụng',
        title: 'Bánh đúc nóng Lê Ngọc Hân',
        desc: 'Con ngõ sâu thơm mùi hành phi và bát bánh đúc dẻo quánh.',
        image: '/images/stock/noodle-herbs.webp',
        href: '/kham-pha?place=banh-duc-nong-ngo-8-le-ngoc-han',
      },
      {
        tag: '17:30 • Gác nhỏ',
        title: 'Cà phê Giảng phố cổ',
        desc: 'Nhâm nhi cà phê trứng béo thơm khi phố bắt đầu lên đèn.',
        image: '/images/stock/egg-coffee.webp',
        href: '/kham-pha?place=ca-phe-giang-nguyen-huu-huan',
      },
      {
        tag: '20:00 • Kỷ niệm',
        title: 'Chè nóng ngõ Chợ Khâm Thiên',
        desc: 'Bát chè sắn nóng hổi thơm mùi gừng kéo gần người xa nhà.',
        image: '/images/stock/sidewalk-dining.webp',
        href: '/cau-chuyen/cs-1',
      },
      {
        tag: '02:00 • Đêm khuya',
        title: 'Xiên chiên cổng ĐH Sư phạm',
        desc: 'Vài xiên cá viên nóng hổi, cốc trà tắc lúc nửa đêm.',
        image: '/images/stock/night-storefronts.webp',
        href: '/cau-chuyen/cs-5',
      },
    ],
  },
];

const NEWS_TABS = ['Tất cả', 'Phóng sự nổi bật', 'Tâm sự Hà Nội', 'Đi đâu ăn gì', 'Đi đâu chơi gì'];

const UTILITY_TOOLS = [
  {
    code: '01',
    title: 'Khám phá Hà Nội',
    desc: 'Đi đâu ăn gì & Đi đâu chơi gì',
    href: '/kham-pha',
    Icon: MapPin,
  },
  {
    code: '02',
    title: 'Đi đâu ăn gì',
    desc: 'Phở sáng, cà phê trứng, ăn đêm',
    href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC',
    Icon: Utensils,
  },
  {
    code: '03',
    title: 'Đi đâu chơi gì',
    desc: 'Phố đi bộ, bảo tàng, góc trốn phố',
    href: '/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC',
    Icon: Compass,
  },
  {
    code: '04',
    title: 'Đọc câu chuyện',
    desc: 'Phóng sự & góc nhìn cộng đồng',
    href: '/cau-chuyen',
    Icon: BookOpen,
  },
  {
    code: '05',
    title: 'Gửi gắm câu chuyện',
    desc: 'Đóng góp điểm ghim mới cho Hà Nội',
    href: '/dong-gop',
    Icon: PenLine,
  },
];

const IMPRINT_STATS = [
  { value: places.length, suffix: '+', label: 'Địa điểm có tọa độ thực' },
  { value: communityStories.length, suffix: '+', label: 'Câu chuyện từ bạn đọc' },
  { value: journeys.length, suffix: '', label: 'Hành trình theo tâm trạng' },
  { value: 100, suffix: '%', label: 'Xác minh thủ công 3 bước' },
];

export default function LandingDeck() {
  const swiperRef = useRef(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [deckProgress, setDeckProgress] = useState(0);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('hp:deck-progress', {
        detail: { index: activeSlide, total: HUD_SECTIONS.length },
      })
    );
  }, [activeSlide]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Slide 1: Hero state
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [heroParallax, setHeroParallax] = useState({ x: 0, y: 0 });

  // Slide 2: Experience state
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const tiltRef = useRef(null);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, visible: false });

  // Slide 3: Spotlight slider
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  // Slide 4: Persona combo
  const [personaIdx, setPersonaIdx] = useState(0);

  // Slide 5: News + pagination
  const [newsTab, setNewsTab] = useState('Tất cả');
  const [newsPage, setNewsPage] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [cmsPosts, setCmsPosts] = useState([]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!isCmsConfigured()) return;
    const controller = new AbortController();
    fetchPublishedPosts({ signal: controller.signal })
      .then((list) => {
        if (Array.isArray(list)) setCmsPosts(list);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (heroPaused || activeSlide !== 0) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, SLIDE_DURATION_MS);
    return () => clearInterval(timer);
  }, [heroPaused, activeSlide, heroIdx]);

  const currentHero = HERO_SLIDES[heroIdx];

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('hp:hero-slide', {
        detail: { image: assetUrl(currentHero.image), index: heroIdx },
      })
    );
  }, [heroIdx, currentHero.image]);

  useEffect(() => {
    setNewsPage(0);
  }, [newsTab, isMobileViewport]);

  const mergedNews = useMemo(() => {
    const locals = getLocalEditorialArticles();
    const seen = new Set();
    const out = [];
    for (const item of [
      ...cmsPosts.map((p) => ({
        ...p,
        headline: p.headline || p.placeName,
        sapo: p.sapo || String(p.story || '').slice(0, 140),
        subTag: p.category || 'Tâm sự Hà Nội',
      })),
      ...locals,
    ]) {
      const k = String(item.id || '').toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(item);
    }
    return out;
  }, [cmsPosts]);

  const filteredNews = useMemo(() => {
    if (newsTab === 'Tất cả') return mergedNews.slice(0, 6);
    return mergedNews.filter((a) => normalizeTab(a.category) === newsTab).slice(0, 6);
  }, [mergedNews, newsTab]);

  const newsPerPage = isMobileViewport ? 2 : 3;
  const totalNewsPages = Math.max(1, Math.ceil(filteredNews.length / newsPerPage));
  const visibleNews = filteredNews.slice(
    newsPage * newsPerPage,
    newsPage * newsPerPage + newsPerPage
  );

  const activeFeature = DIGITAL_FEATURES[activeFeatureIdx];
  const activeSpotlight = SPOTLIGHT_SLIDES[spotlightIdx];
  const activePersona = PERSONA_COMBOS[personaIdx];

  const handleSlideTo = useCallback((idx) => {
    swiperRef.current?.slideTo(idx);
  }, []);

  const handleSwiperProgress = useCallback((swiper, progress) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    setDeckProgress(clamped);
    window.dispatchEvent(new CustomEvent('hp:deck-progress', { detail: { progress: clamped } }));
  }, []);

  const handleSwiperSlideChange = useCallback((swiper) => {
    const nextIdx = swiper.activeIndex;
    const prevIdx = swiper.previousIndex ?? 0;
    setActiveSlide(nextIdx);
    const pct = nextIdx / (HUD_SECTIONS.length - 1);
    setDeckProgress(pct);
    window.dispatchEvent(
      new CustomEvent('hp:deck-change', {
        detail: { index: nextIdx, direction: nextIdx >= prevIdx ? 1 : -1, progress: pct },
      })
    );
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    window.location.href = q
      ? withBase(`/cau-chuyen?q=${encodeURIComponent(q)}`)
      : withBase('/kham-pha');
  };

  const handleTiltMove = (e) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 14;
    const rotX = (0.5 - py) * 12;
    el.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.01, 1.01, 1.01)`;
    setGlarePos({ x: px * 100, y: py * 100, visible: true });
  };

  const handleTiltLeave = () => {
    const el = tiltRef.current;
    if (el) el.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    setGlarePos((prev) => ({ ...prev, visible: false }));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="hp-deck-shell">
      {/* Top 2px Golden Progress Hairline */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[75] pointer-events-none bg-white/10"
      >
        <div
          className="h-full w-full bg-gradient-to-r from-[#FFF3B8] via-[#F5C438] to-[#D97706] origin-left transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${Math.max(0.02, deckProgress)})` }}
        />
      </div>

      {/* =================================================================
          HSR-INSPIRED FLUSH ARCHITECTURAL HEADER
          - Zero rounded pills
          - Iconic slanted golden "Gửi gắm câu chuyện" dock flush top-right
         ================================================================= */}
      <header
        className={`fixed top-0 left-0 right-0 z-[60] text-white transition-all duration-300 ${
          activeSlide > 0
            ? 'bg-[#120E05]/86 backdrop-blur-md border-b border-[#F3DF9A]/18'
            : 'bg-gradient-to-b from-[#120E05]/72 to-transparent border-b border-white/8'
        }`}
      >
        <div className="w-full h-14 sm:h-16 flex items-stretch justify-between pl-4 sm:pl-8 pr-0">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleSlideTo(0)}
            data-cursor="HOME"
            aria-label="Hanoi Pins — Về đầu trang"
            style={{ viewTransitionName: 'hp-brand-logo' }}
            className="inline-flex items-center shrink-0 py-1.5 cursor-pointer"
          >
            <img
              src={assetUrl(LOGO_IMG)}
              alt="Hanoi Pins"
              className="hp-brand-logo-img h-8 sm:h-9 w-auto"
            />
          </button>

          {/* Open Borderless Desktop Navigation (HSR Underline Style) */}
          <nav className="hidden md:flex items-stretch gap-8" aria-label="Điều hướng chính">
            <div className="relative flex items-stretch group">
              <button
                type="button"
                className="relative inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 hover:text-[#F5C438] transition-colors cursor-pointer"
              >
                <span>Khám phá</span>
                <svg
                  className="w-3.5 h-3.5 transition-transform duration-200 group-hover:rotate-180"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
              </button>

              {/* Sharp 0px HSR Dropdown */}
              <div className="invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute left-0 top-full w-56 z-50">
                <div className="hsr-glass-plate border-t-2 border-[#F5C438] shadow-2xl py-1.5">
                  <a
                    href={withBase('/kham-pha')}
                    className="block px-4 py-2.5 font-mono-tech text-[11px] font-semibold uppercase tracking-wider text-[#F5C438] hover:bg-white/8"
                  >
                    Tất cả địa điểm ({places.length})
                  </a>
                  <div className="my-1 border-t border-white/10" />
                  <a
                    href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                    className="block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors"
                  >
                    Đi đâu ăn gì
                  </a>
                  <a
                    href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                    className="block px-4 py-2.5 text-sm text-white/90 hover:text-[#F5C438] hover:bg-white/8 transition-colors"
                  >
                    Đi đâu chơi gì
                  </a>

                </div>
              </div>
            </div>

            <a
              href={withBase('/cau-chuyen')}
              className="group relative inline-flex items-center text-sm font-semibold text-white/90 hover:text-[#F5C438] transition-colors"
            >
              <span>Câu chuyện</span>
              <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438] scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
          </nav>

          {/* Right: HSR Iconic Flush Slanted Gold Dock ("Gửi gắm câu chuyện") */}
          <div className="flex items-stretch">
            <div className="self-center mr-2.5 sm:mr-3">
              <ThemeToggle />
            </div>

            <a
              href={withBase('/dong-gop')}
              data-cursor="GỬI"
              style={{ viewTransitionName: 'hp-cta-dock' }}
              className="hsr-header-dock hp-shimmer-btn hidden sm:inline-flex items-center gap-2.5 pl-8 pr-6 sm:pr-8 text-xs font-extrabold uppercase tracking-[0.12em]"
            >
              <span className="w-1.5 h-1.5 bg-[#140F04] rounded-full inline-block" />
              <span>Gửi gắm câu chuyện</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Mở menu"
              className="md:hidden inline-flex items-center justify-center px-4 bg-[#F5C438] text-[#140F04] cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={2.3} />
            </button>
          </div>
        </div>
      </header>

      {/* Sharp Architectural Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] md:hidden"
          >
            <div
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.nav
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: EASE_CINEMA }}
              aria-label="Điều hướng di động"
              className="fixed right-0 top-0 bottom-0 w-72 max-w-[85vw] bg-[#120E05]/96 backdrop-blur-md text-white border-l border-[#F5C438]/30 p-6 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between pb-4 border-b border-white/12">
                  <img
                    src={assetUrl(LOGO_IMG)}
                    alt="Hanoi Pins"
                    className="hp-brand-logo-img h-7 w-auto"
                  />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Đóng menu"
                    className="p-1.5 text-white/80 hover:text-[#F5C438] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="mt-5 space-y-4">
                  <div className="space-y-1">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[#F5C438] mb-2">
                      Chuyên mục
                    </p>
                    <a
                      href={withBase('/kham-pha')}
                      className="block py-1.5 text-sm font-semibold text-white hover:text-[#F5C438]"
                    >
                      Khám phá địa điểm
                    </a>
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                      className="block py-1.5 pl-3 text-sm text-white/75 hover:text-[#F5C438]"
                    >
                      Đi đâu ăn gì
                    </a>
                    <a
                      href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20ch%C6%A1i%20g%C3%AC')}
                      className="block py-1.5 pl-3 text-sm text-white/75 hover:text-[#F5C438]"
                    >
                      Đi đâu chơi gì
                    </a>

                    <a
                      href={withBase('/cau-chuyen')}
                      className="block py-1.5 text-sm font-semibold text-white hover:text-[#F5C438]"
                    >
                      Câu chuyện
                    </a>
                  </div>

                  <div className="border-t border-white/12 pt-4">
                    <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-widest text-[#F5C438] mb-2">
                      Đi nhanh tới trang
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {HUD_SECTIONS.map((sec, idx) => (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => {
                            handleSlideTo(idx);
                            setMobileMenuOpen(false);
                          }}
                          className={`text-left px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            activeSlide === idx
                              ? 'bg-[#F5C438] text-[#140F04] font-bold'
                              : 'bg-white/6 text-white/80 hover:bg-white/12'
                          }`}
                        >
                          {sec.code}. {sec.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-white/12">
                <a
                  href={withBase('/dong-gop')}
                  className="hsr-btn-gold block text-center px-4 py-3 text-xs font-extrabold uppercase tracking-wider"
                >
                  Gửi gắm câu chuyện
                </a>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =================================================================
          HSR BORDERLESS DIAMOND NAVIGATION RAIL (RIGHT EDGE, XL+)
          - No heavy box container! Just pure vertical hairline & diamonds
         ================================================================= */}
      <aside
        aria-label="Điều hướng phần trang"
        className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-[55] flex-col items-center gap-4"
      >
        <span className="font-mono-tech text-[10px] font-bold tracking-widest text-[#F5C438]">
          0{activeSlide + 1}
        </span>

        <div className="relative flex flex-col items-center gap-4 py-2">
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-[#F3DF9A]/25 to-transparent"
          />
          {HUD_SECTIONS.map((sec, idx) => {
            const isAct = idx === activeSlide;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => handleSlideTo(idx)}
                title={`${sec.code} — ${sec.label}`}
                aria-label={`Đi tới ${sec.label}`}
                className="group relative flex items-center justify-center w-5 h-5 cursor-pointer"
              >
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isAct
                      ? 'w-2.5 h-2.5 bg-[#F5C438] shadow-[0_0_12px_#F5C438]'
                      : 'w-1.5 h-1.5 bg-white/40 group-hover:bg-[#F3DF9A] group-hover:scale-125'
                  }`}
                />
                <span className="pointer-events-none absolute right-7 top-1/2 -translate-y-1/2 px-2.5 py-1 bg-[#120E05]/92 border-r-2 border-[#F5C438] text-[10px] font-mono-tech uppercase tracking-wider text-[#FFF3B8] whitespace-nowrap opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">
                  {sec.code} · {sec.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => handleSlideTo(0)}
          aria-label="Lên đầu trang"
          data-cursor="LÊN"
          className={`w-7 h-7 flex items-center justify-center text-[#F3DF9A] hover:text-[#140F04] hover:bg-[#F5C438] border border-[#F3DF9A]/35 transition-all duration-300 cursor-pointer ${
            activeSlide > 0 ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5" strokeWidth={2.5} />
        </button>
      </aside>

      {/* =================================================================
          SWIPER 14 FULL-VIEWPORT VERTICAL FRAMEWORK (100DVH EXACT FIT)
         ================================================================= */}
      <div className="fixed inset-0 z-10 h-[100dvh] w-full overflow-hidden">
        <Swiper
          direction="vertical"
          modules={[Mousewheel, Keyboard, EffectCreative]}
          effect="creative"
          creativeEffect={{
            perspective: false,
            limitProgress: 1,
            prev: {
              shadow: false,
              translate: [0, '-16%', 0],
              scale: 0.95,
              opacity: 0,
            },
            next: {
              shadow: false,
              translate: [0, '100%', 0],
              scale: 1,
              opacity: 1,
            },
          }}
          speed={680}
          slidesPerView={1}
          watchSlidesProgress
          simulateTouch={false}
          preventClicks={false}
          preventClicksPropagation={false}
          touchStartPreventDefault={false}
          noSwiping
          noSwipingSelector="a, button, input, textarea, select, [role='tab'], .swiper-no-swiping"
          threshold={8}
          shortSwipes
          longSwipesRatio={0.16}
          resistanceRatio={0.42}
          mousewheel={{
            forceToAxis: true,
            sensitivity: 1,
            thresholdDelta: 6,
            thresholdTime: 460,
            releaseOnEdges: false,
          }}
          keyboard={{ enabled: true, onlyInViewport: true }}
          onSwiper={(sw) => {
            swiperRef.current = sw;
          }}
          onProgress={handleSwiperProgress}
          onSlideChange={handleSwiperSlideChange}
          className="hp-landing-swiper"
        >
          {/* ===============================================================
              SLIDE 1: HERO (HSR OPEN COMPOSITION + BOTTOM ACTION DOCK)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-hero"
              aria-label="Hero Hanoi Pins"
              onMouseEnter={() => setHeroPaused(true)}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHeroParallax({
                  x: (e.clientX - r.left) / r.width - 0.5,
                  y: (e.clientY - r.top) / r.height - 0.5,
                });
              }}
              onMouseLeave={() => {
                setHeroPaused(false);
                setHeroParallax({ x: 0, y: 0 });
              }}
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-between pt-16 sm:pt-20 pb-[max(12px,env(safe-area-inset-bottom))] sm:pb-6 overflow-hidden"
            >
              <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex-1 min-h-0 flex flex-col justify-center">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
                  {/* Left: Borderless Open Editorial Headline */}
                  <div className="lg:col-span-7 max-w-3xl">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentHero.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -14 }}
                        transition={{ duration: 0.44, ease: EASE_CINEMA }}
                      >
                        <p className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.22em] hp-gradient-text-warm mb-2.5 sm:mb-3">
                          <span className="w-1.5 h-1.5 bg-[#F5C438] rounded-full inline-block" />
                          {currentHero.kicker}
                        </p>

                        <h1 className="font-serif-editorial text-[clamp(1.65rem,5.8vw,3.4rem)] font-extrabold tracking-[-0.035em] leading-[1.09] text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.5)]">
                          {currentHero.title}
                        </h1>

                        <p className="mt-3 sm:mt-4 pl-3.5 border-l-2 border-[#F5C438]/75 text-sm sm:text-base lg:text-lg text-white/85 leading-relaxed max-w-2xl line-clamp-3 sm:line-clamp-none">
                          {currentHero.subtitle}
                        </p>

                        <div className="mt-5 sm:mt-7 flex flex-wrap items-center gap-3">
                          <a
                            href={withBase(currentHero.primaryCta.href)}
                            data-magnetic
                            data-cursor="ĐỌC"
                            className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-2.5 px-5 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em]"
                          >
                            <span>{currentHero.primaryCta.label}</span>
                            <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                          </a>

                          <a
                            href={withBase(currentHero.secondaryCta.href)}
                            data-magnetic
                            data-cursor="MỞ"
                            className="hsr-btn-ghost inline-flex items-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.08em]"
                          >
                            <Compass className="w-4 h-4 text-[#F5C438]" strokeWidth={2} />
                            <span>{currentHero.secondaryCta.label}</span>
                          </a>
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  </div>

                  {/* Right: Clean Chamfered HSR Visual Plate (Zero Box Soup) */}
                  <div className="hidden lg:flex lg:col-span-5 justify-end hp-tilt-stage">
                    <div
                      style={{
                        transform: `perspective(1000px) rotateY(${(heroParallax.x * 14).toFixed(2)}deg) rotateX(${(-heroParallax.y * 12).toFixed(2)}deg) translate3d(${(heroParallax.x * -14).toFixed(1)}px, ${(heroParallax.y * -10).toFixed(1)}px, 0)`,
                        transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="w-full max-w-[380px]"
                    >
                      <div className="hsr-corners hsr-glass-plate p-3.5 shadow-2xl shadow-black/50">
                        <div className="hsr-cut-tr aspect-[16/10] overflow-hidden bg-[#120E05] relative">
                          <AnimatePresence mode="wait">
                            <motion.img
                              key={currentHero.id}
                              src={assetUrl(currentHero.image)}
                              alt={currentHero.title}
                              initial={{ opacity: 0, scale: 1.08 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.5, ease: EASE_CINEMA }}
                              className="w-full h-full object-cover"
                            />
                          </AnimatePresence>
                          <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/70 via-transparent to-transparent" />
                        </div>

                        {/* Open Hairline Stat Strip (No 3 Mini Boxes) */}
                        <div className="mt-3.5 pt-3 border-t border-[#F3DF9A]/20 grid grid-cols-3 divide-x divide-[#F3DF9A]/15 text-center">
                          <div className="px-2">
                            <p className="font-display-num text-lg font-bold text-white leading-none">
                              11+
                            </p>
                            <p className="text-[10px] text-white/65 mt-1 uppercase tracking-wider">
                              Địa điểm
                            </p>
                          </div>
                          <div className="px-2">
                            <p className="font-display-num text-lg font-bold text-white leading-none">
                              5+
                            </p>
                            <p className="text-[10px] text-white/65 mt-1 uppercase tracking-wider">
                              Câu chuyện
                            </p>
                          </div>
                          <div className="px-2">
                            <p className="font-display-num text-lg font-bold text-[#F5C438] leading-none">
                              03
                            </p>
                            <p className="text-[10px] text-white/65 mt-1 uppercase tracking-wider">
                              Hành trình
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom HSR Split Command Dock (Search + "Gửi gắm câu chuyện" Dock) */}
              <div className="max-w-7xl mx-auto w-full px-4 sm:px-8 space-y-2.5 sm:space-y-3 shrink-0">
                {/* Sharp Hairline Progress Indicators + Controls */}
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 flex-1 max-w-xs sm:max-w-sm">
                    {HERO_SLIDES.map((slide, idx) => {
                      const isAct = idx === heroIdx;
                      return (
                        <button
                          key={slide.id}
                          type="button"
                          onClick={() => setHeroIdx(idx)}
                          aria-label={`Chuyển tới slide ${idx + 1}`}
                          className="group flex-1 py-1.5 cursor-pointer text-left"
                        >
                          <div className="h-[2px] w-full bg-white/20 overflow-hidden">
                            {isAct ? (
                              <motion.div
                                key={`${slide.id}-${heroPaused || activeSlide !== 0 ? 'p' : 'r'}`}
                                initial={{ scaleX: 0 }}
                                animate={{ scaleX: 1 }}
                                transition={{
                                  duration:
                                    heroPaused || activeSlide !== 0 ? 0 : SLIDE_DURATION_MS / 1000,
                                  ease: 'linear',
                                }}
                                className="h-full w-full bg-[#F5C438] origin-left"
                              />
                            ) : (
                              <div className="h-full w-0 bg-white/75 group-hover:w-full transition-all duration-300" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIdx((p) => (p - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                      }
                      aria-label="Slide trước"
                      className="w-8 h-8 sm:w-9 sm:h-9 bg-[#120E05]/65 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIdx((p) => (p + 1) % HERO_SLIDES.length)}
                      aria-label="Slide tiếp theo"
                      className="w-8 h-8 sm:w-9 sm:h-9 bg-[#120E05]/65 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/30 text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" strokeWidth={2.2} />
                    </button>
                  </div>
                </div>

                {/* HSR-Style Flush Split Command Dock (Search + Gửi gắm câu chuyện) */}
                <div className="hsr-glass-plate border-t border-[#F5C438]/45 flex flex-col sm:flex-row items-stretch">
                  <form
                    onSubmit={handleSearchSubmit}
                    className="flex-1 flex items-stretch min-w-0"
                  >
                    <div className="relative flex-1 min-w-0 flex items-center">
                      <Search
                        strokeWidth={2}
                        className="w-4 h-4 text-[#F5C438] absolute left-3.5 pointer-events-none"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Nhập phố, ngõ, địa điểm Hà Nội..."
                        className="w-full h-11 sm:h-12 pl-10 pr-3 bg-transparent focus:bg-white/6 focus:outline-none text-xs sm:text-sm text-white placeholder:text-white/55 transition-colors"
                      />
                    </div>

                    <button
                      type="submit"
                      data-cursor="TÌM"
                      className="px-4 sm:px-6 bg-white/8 hover:bg-white/15 border-l border-white/12 text-xs font-bold uppercase tracking-[0.1em] text-[#FFF3B8] inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#F5C438]" strokeWidth={2.2} />
                      <span>Tìm</span>
                    </button>
                  </form>

                  {/* Integrated HSR Story Submission Dock Plate */}
                  <a
                    href={withBase('/dong-gop')}
                      data-cursor="GỬI"
                    className="hsr-header-dock hp-shimmer-btn sm:pl-7 px-5 h-10 sm:h-12 inline-flex items-center justify-center gap-2 text-xs font-extrabold uppercase tracking-[0.11em] shrink-0"
                  >
                    <PenLine className="w-3.5 h-3.5" strokeWidth={2.4} />
                    <span>Gửi gắm câu chuyện</span>
                  </a>
                </div>

                {/* Minimal HSR Diamond Scroll Cue */}
                <div className="flex justify-center pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleSlideTo(1)}
                    data-cursor="CUỘN"
                    aria-label="Cuộn sang trang tiếp theo"
                    className="inline-flex items-center gap-2.5 text-[10px] font-mono-tech uppercase tracking-[0.22em] text-white/65 hover:text-[#F5C438] transition-colors cursor-pointer"
                  >
                    <span className="w-2 h-2 border-r border-b border-[#F5C438] hp-scroll-cue-diamond inline-block" />
                    <span>Cuộn xuống</span>
                  </button>
                </div>
              </div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 2: TRẢI NGHIỆM HANOI PINS (OPEN EDITORIAL + HSR TABS)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-experience"
              className="h-[100dvh] w-full bg-[#120E05]/42 text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-8 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 1 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 items-center"
              >
                {/* Left Column — Open Layout, Zero Pill Soup */}
                <div className="lg:col-span-6 space-y-3.5 sm:space-y-5 min-w-0">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-display-num text-3xl sm:text-5xl lg:text-6xl font-bold hp-gradient-text tracking-tight">
                        {places.length}+
                      </span>
                      <span className="font-serif-editorial text-xl sm:text-3xl font-extrabold text-white">
                        Điểm ghim kể chuyện
                      </span>
                    </div>
                    <motion.div
                      initial={false}
                      animate={{ scaleX: activeSlide === 1 ? 1 : 0 }}
                      transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                      className="hsr-rule mt-2.5"
                    />
                  </div>

                  {/* HSR-Style Open Underline Tabs (Zero Rounded Pills) */}
                  <div className="swiper-no-swiping flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar border-b border-white/14">
                    {DIGITAL_FEATURES.map((feat, idx) => {
                      const isAct = idx === activeFeatureIdx;
                      return (
                        <button
                          key={feat.id}
                          type="button"
                          onClick={() => setActiveFeatureIdx(idx)}
                          data-cursor="CHỌN"
                          className={`relative pb-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                            isAct ? 'text-[#F5C438]' : 'text-white/60 hover:text-white'
                          }`}
                        >
                          {feat.label}
                          {isAct && (
                            <motion.span
                              layoutId="hsr-exp-underline"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Mobile Compact Chamfered Preview */}
                  <div className="lg:hidden hsr-cut-tr relative h-[155px] sm:h-[195px] overflow-hidden bg-[#120E05]">
                    <AnimatePresence mode="wait">
                      <motion.img
                        key={activeFeature.id}
                        src={resolveImg(activeFeature.image)}
                        alt={activeFeature.title}
                        initial={{ opacity: 0, scale: 1.06 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.35 }}
                        className="w-full h-full object-cover"
                      />
                    </AnimatePresence>
                    <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/92 via-[#120E05]/30 to-transparent" />
                    <div className="hp-on-photo absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-mono-tech text-[10px] text-[#F5C438]">
                          {activeFeature.coords}
                        </p>
                        <h3 className="font-serif-editorial text-base font-bold text-white leading-snug">
                          {activeFeature.title}
                        </h3>
                      </div>
                      <span className="font-mono-tech text-[10px] font-bold text-[#140F04] bg-[#F5C438] px-2 py-0.5 shrink-0">
                        {activeFeature.stat}
                      </span>
                    </div>
                  </div>

                  {/* Open Borderless Feature Statement (Single Left Gold Hairline) */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeFeature.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.25 }}
                      className="pl-4 border-l-2 border-[#F5C438] space-y-1.5"
                    >
                      <div className="hidden lg:flex items-center gap-3">
                        <h3 className="font-serif-editorial text-xl font-bold text-white">
                          {activeFeature.title}
                        </h3>
                        <span className="font-mono-tech text-[11px] font-semibold text-[#F5C438] uppercase tracking-wider">
                          / {activeFeature.stat}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm lg:text-base text-white/80 leading-relaxed line-clamp-3">
                        {activeFeature.desc}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  {/* HSR Action Buttons */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-3 pt-1">
                    <a
                      href={withBase(activeFeature.href)}
                      data-magnetic
                      data-cursor="MỞ"
                      className="hsr-btn-gold hp-shimmer-btn inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em]"
                    >
                      <span>Khám phá</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                    </a>
                    <a
                      href={withBase('/dong-gop')}
                      data-magnetic
                      data-cursor="GỬI"
                      className="hsr-btn-ghost inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-bold uppercase tracking-[0.08em]"
                    >
                      <PenLine className="w-4 h-4 text-[#F5C438]" strokeWidth={2} />
                      <span>Gửi ghim</span>
                    </a>
                  </div>
                </div>

                {/* Right Column: Desktop Chamfered 3D Stage */}
                <div className="hidden lg:flex lg:col-span-6 hp-tilt-stage justify-center">
                  <div
                    ref={tiltRef}
                    onMouseMove={handleTiltMove}
                    onMouseLeave={handleTiltLeave}
                    data-cursor="3D"
                    className="hp-tilt-card hsr-corners hsr-glass-plate relative w-full max-w-[500px] p-4 shadow-2xl shadow-black/50"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
                      style={{
                        opacity: glarePos.visible ? 1 : 0,
                        background: `radial-gradient(280px circle at ${glarePos.x}% ${glarePos.y}%, rgba(245,196,56,0.26), transparent 65%)`,
                      }}
                    />

                    <div className="hsr-cut-tr relative aspect-[16/11] overflow-hidden bg-[#120E05]">
                      <AnimatePresence mode="wait">
                        <motion.img
                          key={activeFeature.id}
                          src={resolveImg(activeFeature.image)}
                          alt={activeFeature.title}
                          initial={{ opacity: 0, scale: 1.07 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.4, ease: EASE_CINEMA }}
                          className="w-full h-full object-cover"
                        />
                      </AnimatePresence>
                      <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/92 via-transparent to-transparent" />

                      <div className="hp-on-photo absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                        <div>
                          <p className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#F5C438]">
                            {activeFeature.label}
                          </p>
                          <p className="font-serif-editorial text-xl font-extrabold leading-snug">
                            {activeFeature.title}
                          </p>
                        </div>
                        <a
                          href={withBase(activeFeature.href)}
                          className="hsr-cut-sm w-10 h-10 bg-[#F5C438] hover:bg-[#FFF3B8] text-[#140F04] flex items-center justify-center shrink-0 transition-colors"
                          aria-label={activeFeature.title}
                        >
                          <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                        </a>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs px-0.5">
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#F3DF9A]">
                        <MapPin className="w-3.5 h-3.5 text-[#F5C438]" strokeWidth={2.2} />
                        {activeFeature.coords}
                      </span>
                      <span className="font-mono-tech text-[10px] uppercase tracking-widest text-white/45">
                        0{activeFeatureIdx + 1} / 0{DIGITAL_FEATURES.length}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 3: ĐIỂM NHẤN HÀ NỘI (CHAMFERED SPLIT FRAME, NO INNER BOXES)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-spotlight"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-8 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 2 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center"
              >
                <div className="flex items-end justify-between gap-3 mb-4 sm:mb-6">
                  <div className="min-w-0">
                    <h2 className="font-serif-editorial text-[clamp(1.35rem,4.5vw,2.5rem)] font-extrabold text-white tracking-tight leading-tight">
                      Điểm nhấn Hà Nội không thể bỏ lỡ
                    </h2>
                    <motion.div
                      initial={false}
                      animate={{ scaleX: activeSlide === 2 ? 1 : 0 }}
                      transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                      className="hsr-rule mt-2"
                    />
                  </div>

                  {/* HSR Diamond Dots + Sharp Arrows */}
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:flex items-center gap-2.5 mr-2">
                      {SPOTLIGHT_SLIDES.map((s, idx) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSpotlightIdx(idx)}
                          aria-label={`Điểm nhấn ${idx + 1}`}
                          className="p-1 cursor-pointer"
                        >
                          <span
                            className={`block rounded-full transition-all ${
                              idx === spotlightIdx
                                ? 'w-2.5 h-2.5 bg-[#F5C438] shadow-[0_0_8px_#F5C438]'
                                : 'w-1.5 h-1.5 bg-white/35 hover:bg-white/75'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSpotlightIdx(
                          (prev) => (prev - 1 + SPOTLIGHT_SLIDES.length) % SPOTLIGHT_SLIDES.length
                        )
                      }
                      aria-label="Trước"
                      className="w-8 h-8 sm:w-9 sm:h-9 bg-[#120E05]/60 border border-[#F3DF9A]/30 hover:bg-[#F5C438] hover:text-[#140F04] text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpotlightIdx((prev) => (prev + 1) % SPOTLIGHT_SLIDES.length)}
                      aria-label="Tiếp"
                      className="w-8 h-8 sm:w-9 sm:h-9 bg-[#120E05]/60 border border-[#F3DF9A]/30 hover:bg-[#F5C438] hover:text-[#140F04] text-white flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeSpotlight.id}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.38, ease: EASE_CINEMA }}
                    className="hsr-corners hsr-glass-plate hp-spotlight-card overflow-hidden shadow-2xl shadow-black/50 grid grid-cols-1 lg:grid-cols-12 items-stretch"
                  >
                    <div className="lg:col-span-6 h-[135px] sm:h-[205px] lg:h-auto lg:min-h-[370px] lg:max-h-[58vh] overflow-hidden relative bg-[#120E05]">
                      <img
                        src={resolveImg(activeSpotlight.image)}
                        alt={activeSpotlight.title}
                        className="w-full h-full object-cover hover:scale-[1.05] transition-transform duration-700 ease-out"
                      />
                      <div className="absolute inset-0 bg-gradient-to-tr from-[#120E05]/70 via-transparent to-transparent" />
                      <div className="hp-on-photo-badge absolute top-3 left-0 sm:top-5 bg-[#120E05]/88 border-l-2 border-[#F5C438] px-3 py-1 text-[#F5C438] font-mono-tech text-[10px] sm:text-[11px] font-semibold tracking-wider">
                        {activeSpotlight.badge}
                      </div>
                    </div>

                    <div className="lg:col-span-6 p-4 sm:p-7 lg:p-9 flex flex-col justify-between">
                      <div>
                        <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.16em] hp-gradient-text-warm">
                          {activeSpotlight.tagline}
                        </p>
                        <h3 className="font-serif-editorial text-base sm:text-2xl lg:text-3xl font-extrabold text-white mt-1.5 leading-tight line-clamp-2">
                          {activeSpotlight.title}
                        </h3>

                        {/* Open Hairline Columns — ZERO nested boxes */}
                        <div className="mt-4 sm:mt-6 grid grid-cols-2 gap-4 sm:gap-6">
                          {activeSpotlight.highlights.map((hl, i) => (
                            <div key={i} className="pt-2.5 sm:pt-3 border-t border-[#F3DF9A]/28">
                              <span className="font-mono-tech text-[10px] sm:text-xs font-bold text-[#F5C438]">
                                0{i + 1}
                              </span>
                              <h4 className="font-serif-editorial text-xs sm:text-base font-bold text-white mt-1 leading-snug">
                                {hl.heading}
                              </h4>
                              <p className="mt-1 text-[11px] sm:text-xs lg:text-sm text-white/75 leading-snug line-clamp-2 sm:line-clamp-3">
                                {hl.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="mt-4 sm:mt-6 pt-3.5 sm:pt-5 border-t border-white/12 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                        <a
                          href={withBase(activeSpotlight.primaryHref)}
                          data-magnetic
                          data-cursor="ĐỌC"
                          className="hsr-btn-gold hp-shimmer-btn inline-flex items-center justify-center gap-1.5 px-4 sm:px-6 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em]"
                        >
                          <span>{activeSpotlight.primaryLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.5} />
                        </a>
                        <a
                          href={withBase(activeSpotlight.secondaryHref)}
                          data-cursor="XEM"
                          className="hsr-btn-ghost inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold uppercase tracking-[0.08em]"
                        >
                          <span>{activeSpotlight.secondaryLabel}</span>
                        </a>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 4: COMBO DÀNH CHO BẠN (HSR UNDERLINE TABS + SHARP CARDS)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-combo"
              className="h-[100dvh] w-full bg-[#120E05]/48 text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(12px,env(safe-area-inset-bottom))] sm:pb-6 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 3 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center"
              >
                <div className="text-center max-w-2xl mx-auto">
                  <h2 className="font-serif-editorial text-[clamp(1.35rem,4.5vw,2.6rem)] font-extrabold text-white tracking-tight leading-tight">
                    Chọn nhịp điệu Hà Nội của riêng bạn
                  </h2>
                  <motion.div
                    initial={false}
                    animate={{ scaleX: activeSlide === 3 ? 1 : 0 }}
                    transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                    className="hsr-rule-center mt-2.5"
                  />
                </div>

                {/* Open HSR Tab Bar (No Pill Wrapper) */}
                <div className="mt-4 sm:mt-5 flex justify-center border-b border-white/14">
                  <div
                    role="tablist"
                    aria-label="Chọn phong cách khám phá"
                    className="grid grid-cols-3 sm:inline-flex gap-2 sm:gap-8 w-full sm:w-auto"
                  >
                    {PERSONA_COMBOS.map((combo, idx) => {
                      const Icon = combo.icon;
                      const isAct = idx === personaIdx;
                      return (
                        <button
                          key={combo.id}
                          type="button"
                          role="tab"
                          aria-selected={isAct}
                          onClick={() => setPersonaIdx(idx)}
                          data-cursor="CHỌN"
                          className={`relative pb-2.5 sm:pb-3 text-[11px] sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            isAct ? 'text-[#F5C438]' : 'text-white/60 hover:text-white'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span className="sm:hidden truncate">{combo.shortLabel}</span>
                          <span className="hidden sm:inline">{combo.label}</span>
                          {isAct && (
                            <motion.span
                              layoutId="hsr-persona-bar"
                              transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                              className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePersona.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3, ease: EASE_CINEMA }}
                    className="mt-3.5 sm:mt-5"
                  >
                    <div className="hidden sm:flex items-center justify-between gap-2 mb-3.5 text-xs sm:text-sm text-white/80">
                      <p className="truncate">{activePersona.subtitle}</p>
                      <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[#F5C438] shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {activePersona.duration}
                      </span>
                    </div>

                    {/* 4 Sharp Chamfered Editorial Cards (No Full Box Borders) */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 hp-tilt-stage">
                      {activePersona.items.map((card, i) => (
                        <motion.a
                          key={card.title}
                          href={withBase(card.href)}
                          data-cursor="XEM"
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.045, duration: 0.35, ease: EASE_CINEMA }}
                          className="group hsr-cut-tr hsr-glass-plate hp-spotlight-card overflow-hidden flex flex-col border-b-2 border-transparent hover:border-[#F5C438] transition-colors"
                        >
                          <div className="h-[78px] sm:h-[115px] lg:h-[140px] overflow-hidden bg-[#120E05] relative">
                            <img
                              src={resolveImg(card.image)}
                              alt={card.title}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-500 ease-out"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/80 via-transparent to-transparent" />
                          </div>
                          <div className="p-2.5 sm:p-4 flex-1 flex flex-col justify-between relative z-10">
                            <div>
                              <p className="font-mono-tech text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-[#F5C438] truncate">
                                {card.tag}
                              </p>
                              <h3 className="font-serif-editorial text-xs sm:text-base font-bold text-white mt-0.5 sm:mt-1 leading-snug line-clamp-2 group-hover:text-[#F5C438] transition-colors">
                                {card.title}
                              </h3>
                              <p className="hidden sm:line-clamp-2 mt-1.5 text-xs text-white/70 leading-relaxed">
                                {card.desc}
                              </p>
                            </div>
                            <span className="mt-2 sm:mt-3 inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-white/85 group-hover:text-[#F5C438] transition-colors">
                              Khám phá
                              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                            </span>
                          </div>
                        </motion.a>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>

                {/* Open Bottom Strip with HSR Gold Plate */}
                <div className="mt-3.5 sm:mt-5 pt-3 border-t border-white/14 flex items-center justify-between gap-3">
                  <p className="text-[11px] sm:text-sm text-white/80 line-clamp-1">
                    Chưa thấy góc Hà Nội quen thuộc của riêng bạn?
                  </p>
                  <a
                    href={withBase('/dong-gop')}
                      data-magnetic
                    data-cursor="GỬI"
                    className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 text-[10px] sm:text-xs font-extrabold uppercase tracking-[0.08em] shrink-0"
                  >
                    <span>+Thêm ghim</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 5: HÃY XEM CÓ GÌ MỚI (HSR NEWS FEED AESTHETIC)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-news"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-8 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 4 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8 flex flex-col justify-center"
              >
                <div className="flex items-end justify-between gap-3 mb-3 sm:mb-5">
                  <div>
                    <h2 className="font-serif-editorial text-[clamp(1.4rem,4.5vw,2.5rem)] font-extrabold text-white tracking-tight leading-tight">
                      Hãy xem có gì mới
                    </h2>
                    <motion.div
                      initial={false}
                      animate={{ scaleX: activeSlide === 4 ? 1 : 0 }}
                      transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                      className="hsr-rule mt-2"
                    />
                  </div>

                  {/* HSR .more-btn style */}
                  <a
                    href={withBase('/cau-chuyen')}
                    data-cursor="XEM"
                    className="hsr-btn-ghost inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 sm:py-2 text-xs font-bold uppercase tracking-[0.08em] shrink-0"
                  >
                    <span>Xem thêm</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F5C438]" />
                  </a>
                </div>

                {/* HSR Open Underline Category Tabs */}
                <div className="swiper-no-swiping flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar mb-4 sm:mb-5 border-b border-white/14">
                  {NEWS_TABS.map((tab) => {
                    const active = tab === newsTab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setNewsTab(tab)}
                        data-cursor="LỌC"
                        className={`relative pb-2.5 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                          active ? 'text-[#F5C438]' : 'text-white/60 hover:text-white'
                        }`}
                      >
                        {tab}
                        {active && (
                          <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5C438]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${newsTab}-${newsPage}-${isMobileViewport ? 'm' : 'd'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_CINEMA }}
                    className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-5 hp-tilt-stage"
                  >
                    {visibleNews.map((story) => (
                      <a
                        key={story.id}
                        href={withBase(`/cau-chuyen/${encodeURIComponent(story.id)}`)}
                          data-cursor="ĐỌC"
                        className="group hsr-cut-tr hsr-glass-plate hp-spotlight-card border-b border-[#F3DF9A]/25 hover:border-[#F5C438] overflow-hidden flex flex-row lg:flex-col transition-colors"
                      >
                        <div className="w-[100px] sm:w-[155px] lg:w-full h-[104px] sm:h-[135px] lg:h-[180px] shrink-0 overflow-hidden bg-[#120E05] relative">
                          <img
                            src={resolveImg(story.mediaUrl)}
                            alt={story.headline || story.placeName}
                            loading="lazy"
                            onError={(e) => {
                              if (e.currentTarget.dataset.fallback) return;
                              e.currentTarget.dataset.fallback = 'true';
                              e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                            }}
                            className="w-full h-full object-cover group-hover:scale-[1.06] transition-transform duration-500 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#120E05]/70 via-transparent to-transparent" />
                          <span className="hp-on-photo-badge hidden lg:inline-block absolute bottom-2.5 left-0 bg-[#120E05]/88 border-l-2 border-[#F5C438] px-2.5 py-0.5 text-[#F5C438] font-mono-tech text-[10px] font-semibold">
                            {story.subTag || story.category || 'Tâm sự Hà Nội'}
                          </span>
                        </div>

                        <div className="p-2.5 sm:p-4 lg:p-5 flex-1 min-w-0 flex flex-col justify-between relative z-10">
                          <div>
                            <span className="lg:hidden inline-block font-mono-tech text-[9px] font-semibold uppercase tracking-wider text-[#F5C438] mb-0.5">
                              {story.subTag || story.category || 'Tâm sự Hà Nội'}
                            </span>
                            <h3 className="font-serif-editorial text-xs sm:text-base lg:text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-[#F5C438] transition-colors">
                              {story.headline || story.placeName}
                            </h3>
                            <p className="hidden sm:line-clamp-2 mt-1.5 text-xs lg:text-sm text-white/70 leading-relaxed">
                              {story.sapo}
                            </p>
                          </div>

                          <div className="mt-2 sm:mt-3.5 pt-1.5 sm:pt-2.5 border-t border-white/10 flex items-center justify-between text-[10px] sm:text-xs">
                            <span className="font-mono-tech text-[10px] sm:text-[11px] text-white/60 truncate">
                              {story.author || 'Hanoi Pins'} · {formatShortDate(story.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider text-[#F5C438] shrink-0 ml-2">
                              Đọc
                              <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                            </span>
                          </div>
                        </div>
                      </a>
                    ))}
                  </motion.div>
                </AnimatePresence>

                {totalNewsPages > 1 && (
                  <div className="mt-3.5 sm:mt-5 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setNewsPage((p) => (p - 1 + totalNewsPages) % totalNewsPages)}
                      aria-label="Trang tin trước"
                      className="w-8 h-8 bg-[#120E05]/60 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/30 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-mono-tech text-xs font-bold text-[#F5C438] tracking-widest">
                      0{newsPage + 1} / 0{totalNewsPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNewsPage((p) => (p + 1) % totalNewsPages)}
                      aria-label="Trang tin tiếp theo"
                      className="w-8 h-8 bg-[#120E05]/60 hover:bg-[#F5C438] hover:text-[#140F04] border border-[#F3DF9A]/30 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 6: KHÁM PHÁ & CÔNG CỤ (ARCHITECTURAL HAIRLINE MATRIX)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-tools"
              className="h-[100dvh] w-full bg-[#120E05]/45 text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-8 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 5 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8"
              >
                <div className="text-center max-w-xl mx-auto mb-6 sm:mb-10">
                  <h2 className="font-serif-editorial text-[clamp(1.45rem,4.5vw,2.5rem)] font-extrabold text-white">
                    Khám phá &amp; Công cụ Hanoi Pins
                  </h2>
                  <motion.div
                    initial={false}
                    animate={{ scaleX: activeSlide === 5 ? 1 : 0 }}
                    transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                    className="hsr-rule-center mt-2.5 sm:mt-3.5"
                  />
                </div>

                {/* Unified Sharp Architectural Matrix (5 Balanced Tool Cells) */}
                <div className="hsr-corners hsr-glass-plate grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-[#F3DF9A]/16 max-sm:[&>*:last-child]:col-span-2">
                  {UTILITY_TOOLS.map((tool, i) => {
                    const Icon = tool.Icon;
                    return (
                      <motion.a
                        key={tool.title}
                        href={withBase(tool.href)}
                        data-cursor="MỞ"
                        initial={false}
                        animate={
                          activeSlide === 5 ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }
                        }
                        transition={{
                          delay: activeSlide === 5 ? i * 0.04 : 0,
                          duration: 0.42,
                          ease: EASE_CINEMA,
                        }}
                        className="hp-spotlight-card group bg-[#140F05]/86 hover:bg-[#231A06]/95 p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-6 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <Icon
                            className="w-5 h-5 sm:w-6 sm:h-6 text-[#F5C438] group-hover:scale-110 transition-transform"
                            strokeWidth={1.8}
                          />
                          <span className="font-mono-tech text-[10px] text-white/35 group-hover:text-[#F5C438] transition-colors">
                            {tool.code}
                          </span>
                        </div>

                        <div className="relative z-10">
                          <h3 className="font-serif-editorial text-xs sm:text-sm font-bold text-white group-hover:text-[#F5C438] transition-colors">
                            {tool.title}
                          </h3>
                          <p className="mt-1 text-[10px] sm:text-xs text-white/65 leading-snug line-clamp-2">
                            {tool.desc}
                          </p>
                        </div>

                        <span className="block h-[1px] w-6 bg-[#F5C438]/45 group-hover:w-full group-hover:bg-[#F5C438] transition-all duration-300" />
                      </motion.a>
                    );
                  })}
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 7: DẤU ẤN HANOI PINS (OPEN ARCHITECTURAL GRID)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-imprint"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-center pt-16 sm:pt-20 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-8 overflow-hidden"
            >
              <motion.div
                initial={false}
                animate={activeSlide === 6 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="max-w-7xl mx-auto w-full px-4 sm:px-8"
              >
                <div className="hsr-corners hsr-glass-plate hp-spotlight-card p-5 sm:p-10 lg:p-14 shadow-2xl shadow-black/50">
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
                    <div className="lg:col-span-6 space-y-3 sm:space-y-4">
                      <h2 className="font-serif-editorial text-[clamp(1.35rem,4.5vw,2.6rem)] font-extrabold leading-tight text-white">
                        Dấu ấn Hanoi Pins — lưu giữ từng lát cắt đời thường
                      </h2>
                      <motion.div
                        initial={false}
                        animate={{ scaleX: activeSlide === 6 ? 1 : 0 }}
                        transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                        className="hsr-rule"
                      />
                      <p className="text-xs sm:text-sm lg:text-base text-white/80 leading-relaxed max-w-xl line-clamp-3 sm:line-clamp-none">
                        Mỗi điểm ghim đều được nhóm biên tập kiểm chứng tọa độ thực tế tại Hà Nội,
                        giữ trọn giọng kể mộc mạc để bất kỳ ai cũng có thể tìm lại một góc thân quen
                        của riêng mình.
                      </p>
                      <div className="pt-1 sm:pt-2 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                        <a
                          href={withBase('/dong-gop')}
                          data-magnetic
                          data-cursor="GỬI"
                          className="hsr-btn-gold hp-shimmer-btn inline-flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-[11px] sm:text-sm font-extrabold uppercase tracking-[0.08em]"
                        >
                          <span>Gửi gắm câu chuyện</span>
                        </a>
                        <a
                          href={withBase('/cau-chuyen')}
                          data-cursor="ĐỌC"
                          className="hsr-btn-ghost inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3.5 text-[11px] sm:text-sm font-semibold uppercase tracking-[0.08em]"
                        >
                          <span>Đọc câu chuyện →</span>
                        </a>
                      </div>
                    </div>

                    {/* Open Crosshair Metric Grid */}
                    <div className="lg:col-span-6 grid grid-cols-2 gap-px bg-[#F3DF9A]/18">
                      {IMPRINT_STATS.map((stat) => (
                        <div key={stat.label} className="bg-[#140F05]/85 p-4 sm:p-6">
                          <p className="font-display-num text-2xl sm:text-4xl lg:text-5xl font-bold text-white leading-none">
                            <AnimatedMetric target={stat.value} active={activeSlide === 6} />
                            <span className="hp-gradient-text-warm">{stat.suffix}</span>
                          </p>
                          <p className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs lg:text-sm text-white/75 leading-snug">
                            {stat.label}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </section>
          </SwiperSlide>

          {/* ===============================================================
              SLIDE 8: CHÂN TRANG (HSR ARCHITECTURAL FULL FOOTER)
             =============================================================== */}
          <SwiperSlide>
            <section
              id="sec-footer"
              aria-label="Chân trang Hanoi Pins"
              className="h-[100dvh] w-full bg-transparent text-white flex flex-col justify-between pt-16 sm:pt-20 pb-0 overflow-hidden"
            >
              {/* Top Atmospheric Closing Band */}
              <motion.div
                initial={false}
                animate={activeSlide === 7 ? { opacity: 1, y: 0 } : { opacity: 0.2, y: 22 }}
                transition={{ duration: 0.52, ease: EASE_CINEMA }}
                className="flex-1 min-h-0 flex flex-col justify-center max-w-7xl mx-auto w-full px-4 sm:px-8"
              >
                <div className="max-w-3xl space-y-2.5 sm:space-y-4">
                  <p className="inline-flex items-center gap-2.5 font-mono-tech text-[10px] sm:text-xs uppercase tracking-[0.22em] text-[#F5C438]">
                    <span className="w-1.5 h-1.5 bg-[#F5C438] rounded-full inline-block" />
                    Hành trình vẫn tiếp nối
                  </p>
                  <h2 className="font-serif-editorial text-[clamp(1.45rem,4.6vw,3.1rem)] font-extrabold tracking-[-0.03em] leading-[1.1] text-white">
                    Có một góc Hà Nội nào bạn muốn ghim lại cho người đến sau?
                  </h2>
                  <motion.div
                    initial={false}
                    animate={{ scaleX: activeSlide === 7 ? 1 : 0 }}
                    transition={{ duration: 0.55, delay: 0.1, ease: EASE_CINEMA }}
                    className="hsr-rule"
                  />
                  <div className="pt-1 sm:pt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <a
                      href={withBase('/dong-gop')}
                      data-magnetic
                      data-cursor="GỬI"
                      className="hsr-btn-gold hp-shimmer-btn inline-flex items-center gap-2 px-5 sm:px-7 py-2.5 sm:py-3.5 text-xs sm:text-sm font-extrabold uppercase tracking-[0.08em]"
                    >
                      <PenLine className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={2.4} />
                      <span>Gửi gắm câu chuyện</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleSlideTo(0)}
                      data-cursor="LÊN"
                      className="hsr-btn-ghost inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-[0.08em] cursor-pointer"
                    >
                      <ChevronUp className="w-4 h-4 text-[#F5C438]" strokeWidth={2.4} />
                      <span>Về đầu trang</span>
                    </button>
                  </div>
                </div>
              </motion.div>

              {/* Full Grounded Multi-Column Architectural Footer */}
              <footer className="shrink-0 w-full border-t border-[#F5C438]/40 bg-[#0E0A03]/92 backdrop-blur-md text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 sm:py-9 grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8">
                  {/* Col 1: Brand Identity */}
                  <div className="md:col-span-5 space-y-2">
                    <button
                      type="button"
                      onClick={() => handleSlideTo(0)}
                      aria-label="Hanoi Pins"
                      className="inline-block cursor-pointer"
                    >
                      <img
                        src={assetUrl(LOGO_IMG)}
                        alt="Hanoi Pins"
                        className="hp-brand-logo-img h-9 w-auto"
                      />
                    </button>
                    <p className="font-mono-tech text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F5C438]">
                      Mỗi điểm ghim, một câu chuyện.
                    </p>
                    <p className="text-xs sm:text-sm text-white/70 leading-relaxed max-w-md line-clamp-2 sm:line-clamp-none">
                      Sản phẩm báo chí - kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc
                      nhìn đời thường.
                    </p>
                  </div>

                  {/* Col 2: Navigation Links */}
                  <div className="md:col-span-3">
                    <p className="font-mono-tech text-[10px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#F3DF9A] mb-2 sm:mb-3">
                      Chuyên mục
                    </p>
                    <ul className="grid grid-cols-2 md:grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:text-sm text-white/75">
                      <li>
                        <a
                          href={withBase('/cau-chuyen')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Hà Nội qua từng nhịp thở
                        </a>
                      </li>
                      <li>
                        <a
                          href={withBase('/kham-pha')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Đi đâu ở Hà Nội?
                        </a>
                      </li>
                      <li>
                        <a
                          href={withBase('/kham-pha?cat=%C4%90i%20%C4%91%C3%A2u%20%C4%83n%20g%C3%AC')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Đi đâu ăn gì
                        </a>
                      </li>
                      <li>
                        <a
                          href={withBase('/dong-gop')}
                          className="hover:text-[#F5C438] transition-colors"
                        >
                          Gửi gắm câu chuyện
                        </a>
                      </li>
                    </ul>
                  </div>

                  {/* Col 3: Editorial & MVP Info */}
                  <div className="md:col-span-4">
                    <p className="font-mono-tech text-[10px] sm:text-xs font-semibold uppercase tracking-[0.16em] text-[#F3DF9A] mb-2 sm:mb-3">
                      Tòa soạn mở (MVP)
                    </p>
                    <p className="text-xs sm:text-sm text-white/70 leading-relaxed line-clamp-3 sm:line-clamp-none">
                      Dữ liệu biên tập được lưu tại{' '}
                      <code className="font-mono-tech text-[11px] bg-white/8 text-[#F5C438] px-1.5 py-0.5 border border-[#F3DF9A]/25">
                        src/data/
                      </code>
                      . Đóng góp từ bạn đọc được xác minh thủ công 3 bước trước khi xuất bản.
                    </p>
                  </div>
                </div>

                {/* Bottom Copyright Strip */}
                <div className="border-t border-white/10">
                  <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3 pb-[max(12px,env(safe-area-inset-bottom))] flex flex-wrap items-center justify-between gap-3 text-[11px] sm:text-xs text-white/55">
                    <span>© 2026 Hanoi Pins — Hà Nội Những Mảnh Ghép.</span>
                    <div className="flex items-center gap-4">
                      <a
                        href={withBase('/admin')}
                          className="hover:text-[#F5C438] transition-colors"
                      >
                        Quản trị
                      </a>
                      <button
                        type="button"
                        onClick={() => handleSlideTo(0)}
                        className="inline-flex items-center gap-1 text-[#F5C438] hover:text-white font-semibold transition-colors cursor-pointer"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                        Đầu trang
                      </button>
                    </div>
                  </div>
                </div>
              </footer>
            </section>
          </SwiperSlide>
        </Swiper>
      </div>
          </div>
    </MotionConfig>
  );
}
