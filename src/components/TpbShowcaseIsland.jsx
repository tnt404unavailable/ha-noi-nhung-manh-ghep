import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Moon,
  PenLine,
  Sun,
  Trees,
} from 'lucide-react';
import { places } from '../data/places';
import { flagshipStory, getLocalEditorialArticles } from '../data/stories';
import { journeys } from '../data/journeys';
import { fetchPublishedPosts, isCmsConfigured } from '../services/cmsApi';
import { assetUrl } from '../lib/assetUrl';

const DEFAULT_FALLBACK_IMG = '/images/stock/hanoi-old-quarter.webp';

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

/* React-safe SplitWords component so GSAP animates .hp-word-inner without touching innerHTML */
function SplitWords({ text }) {
  const words = String(text || '').trim().split(/\s+/);
  return (
    <>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="hp-word-mask">
          <span className="hp-word-inner">{word}</span>
          {idx < words.length - 1 ? '\u00A0' : ''}
        </span>
      ))}
    </>
  );
}

const DIGITAL_FEATURES = [
  {
    id: 'map',
    label: 'Bản đồ số',
    title: 'Định vị từng con ngõ nhỏ',
    desc: 'Tìm kiếm phố, ngõ thật tại Hà Nội qua GoGoDuk API và xem ngay câu chuyện gắn với tọa độ đó.',
    stat: '11+ điểm ghim',
    coords: '21.0285° N, 105.8542° E',
    image: '/images/stock/hoan-kiem-lake.webp',
    href: '/kham-pha#ban-do-so',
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
    coords: 'Google Sheets CMS',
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
    secondaryHref: '/kham-pha?place=pho-bat-dan&map=1#ban-do-so',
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
    secondaryHref: '/kham-pha?place=dao-ngoc-ngu-xa&map=1#ban-do-so',
    secondaryLabel: 'Định vị ngay',
  },
];

const PERSONA_COMBOS = [
  {
    id: 'sang-som',
    label: 'Sáng sớm Hoài niệm',
    icon: Sun,
    subtitle: 'Dành cho người thích dậy sớm đón sương Hồ Gươm và nhịp phố cổ bình dị',
    duration: journeys[0]?.duration || '3 giờ (06:15 – 09:15)',
    items: [
      {
        tag: '06:15 • Điểm dừng 01',
        title: 'Hồ Hoàn Kiếm – Vườn hoa Lý Thái Tổ',
        desc: 'Đi bộ nửa vòng hồ khi mặt nước còn phủ sương và phố chưa lên đèn giao thông.',
        image: '/images/stock/lantern-street.webp',
        href: '/kham-pha?place=ho-hoan-kiem-nhung-ngay-cuoi-nam',
      },
      {
        tag: '07:00 • Điểm dừng 02',
        title: 'Phở Gia Truyền Bát Đàn',
        desc: 'Tự bưng bát phở bò tái chín nóng hổi giữa cái rét ngọt đầu ngày.',
        image: '/images/stock/pho-beef.webp',
        href: '/kham-pha?place=pho-gia-truyen-bat-dan',
      },
      {
        tag: '08:15 • Điểm dừng 03',
        title: 'Ô Quan Chưởng & Phố Hàng Chiếu',
        desc: 'Ngắm gánh hàng hoa sớm lướt qua vòm cổng thành duy nhất còn sót lại.',
        image: '/images/stock/night-storefronts.webp',
        href: '/kham-pha?place=o-quan-chuong-pho-hang-chieu',
      },
      {
        tag: 'Câu chuyện kèm theo',
        title: 'Phố đi bộ Hồ Gươm qua mắt Bảo Trâm',
        desc: 'Tấm ảnh chung bên dòng chữ "Tôi yêu Hà Nội" và những người bạn ba miền.',
        image: '/images/stock/the-huc-bridge.webp',
        href: '/cau-chuyen/cs-4',
      },
    ],
  },
  {
    id: 'chieu-muon',
    label: 'Chiều muộn Trốn phố',
    icon: Trees,
    subtitle: 'Dành cho ngày muốn tránh tiếng còi xe, đọc sách và ngắm hoàng hôn ven hồ',
    duration: journeys[1]?.duration || '3.5 giờ (14:00 – 17:30)',
    items: [
      {
        tag: '14:00 • Điểm dừng 01',
        title: 'Bảo tàng Mỹ thuật Việt Nam',
        desc: 'Hành lang gỗ mát lạnh, kiến trúc Đông Dương và những bức sơn mài trầm mặc.',
        image: '/images/stock/the-huc-bridge.webp',
        href: '/kham-pha?place=bao-tang-my-thuat-viet-nam',
      },
      {
        tag: '15:30 • Điểm dừng 02',
        title: 'Phố Phan Đình Phùng',
        desc: 'Tản bộ dọc vỉa hè rộng phủ lá sấu khô trong nắng hanh cuối chiều.',
        image: '/images/stock/hanoi-tree-street.webp',
        href: '/kham-pha?place=pho-phan-dinh-phung',
      },
      {
        tag: '16:45 • Điểm dừng 03',
        title: 'Bán đảo Ngũ Xã & Hồ Trúc Bạch',
        desc: 'Ngồi bậc thềm đá nhìn sang đường Thanh Niên khi mặt nước đổi màu.',
        image: '/images/stock/hoan-kiem-lake.webp',
        href: '/cau-chuyen/cs-2',
      },
      {
        tag: 'Góc yên tĩnh',
        title: 'Quán cà phê gác xép Trần Quốc Toản',
        desc: 'Ly nâu nóng bên ô cửa gỗ và hai tiếng đồng hồ không ai giục giã.',
        image: '/images/stock/hanoi-black-coffee.webp',
        href: '/cau-chuyen/cs-3',
      },
    ],
  },
  {
    id: 'dem-sinh-vien',
    label: 'Đêm muộn Sinh viên',
    icon: Moon,
    subtitle: 'Dành cho những buổi tối gió lạnh, ăn vặt ấm bụng và chuyện trò không hồi kết',
    duration: journeys[2]?.duration || '3 giờ (15:30 – 23:00)',
    items: [
      {
        tag: '16:00 • Ấm bụng',
        title: 'Bánh đúc nóng Ngõ 8 Lê Ngọc Hân',
        desc: 'Con ngõ sâu thơm mùi hành phi và bát bánh đúc dẻo quánh sưởi ấm đôi tay.',
        image: '/images/stock/noodle-herbs.webp',
        href: '/kham-pha?place=banh-duc-nong-ngo-8-le-ngoc-han',
      },
      {
        tag: '17:30 • Gác nhỏ',
        title: 'Cà phê Giảng (Ngõ Nguyễn Hữu Huân)',
        desc: 'Nhâm nhi cà phê trứng béo thơm khi ngoài kia phố cổ bắt đầu lên đèn.',
        image: '/images/stock/egg-coffee.webp',
        href: '/kham-pha?place=ca-phe-giang-nguyen-huu-huan',
      },
      {
        tag: '20:00 • Kỷ niệm',
        title: 'Quán chè nóng ngõ Chợ Khâm Thiên',
        desc: 'Bát chè sắn nóng hổi thơm mùi gừng kéo gần hai tâm hồn xa nhà.',
        image: '/images/stock/sidewalk-dining.webp',
        href: '/cau-chuyen/cs-1',
      },
      {
        tag: '02:00 • Đêm không ngủ',
        title: 'Hàng xiên chiên cổng trường Sư phạm',
        desc: 'Vài xiên cá viên nóng hổi, cốc trà tắc và tiếng cười rì rầm lúc nửa đêm.',
        image: '/images/stock/night-storefronts.webp',
        href: '/cau-chuyen/cs-5',
      },
    ],
  },
];

const NEWS_TABS = ['Tất cả', 'Phóng sự nổi bật', 'Tâm sự Hà Nội', 'Đi đâu ăn gì', 'Đi đâu chơi gì'];

export default function TpbShowcaseIsland() {
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const tiltRef = useRef(null);
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, visible: false });

  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [personaIdx, setPersonaIdx] = useState(0);

  const [newsTab, setNewsTab] = useState('Tất cả');
  const [cmsPosts, setCmsPosts] = useState([]);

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

  const activeFeature = DIGITAL_FEATURES[activeFeatureIdx];
  const activeSpotlight = SPOTLIGHT_SLIDES[spotlightIdx];
  const activePersona = PERSONA_COMBOS[personaIdx];

  const handleTiltMove = (e) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * 18;
    const rotX = (0.5 - py) * 15;
    el.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;
    setGlarePos({ x: px * 100, y: py * 100, visible: true });
  };

  const handleTiltLeave = () => {
    const el = tiltRef.current;
    if (el) {
      el.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
    setGlarePos((prev) => ({ ...prev, visible: false }));
  };

  return (
    <div className="w-full text-white">
      {/* BLOCK 2: TRẢI NGHIỆM HANOI PINS */}
      <section
        id="sec-experience"
        data-scroll-section
        className="relative min-h-[100svh] flex flex-col justify-center py-20 sm:py-24 bg-[#1B1404]/56 border-b border-[#FDE047]/15 overflow-hidden"
      >
        <div
          data-section-stage
          className="relative max-w-7xl mx-auto w-full px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
        >
          <div data-slide-left data-parallax-y="-18" className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display-num text-5xl sm:text-6xl font-bold hp-gradient-text tracking-tight">
                  {places.length}+
                </span>
                <span
                  data-word-group
                  className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white"
                >
                  <SplitWords text="Điểm ghim kể chuyện" />
                </span>
              </div>
              <div data-line-grow className="hp-gold-rule mt-3" />
              <p className="mt-3 text-sm sm:text-base font-bold uppercase tracking-[0.18em] hp-gradient-text-warm">
                Sống trọn nhịp Hà Nội
              </p>
            </div>

            <p className="text-sm sm:text-base text-white/80 leading-relaxed max-w-xl">
              Kết hợp bản đồ số tương tác, phóng sự đa phương tiện và tòa soạn mở từ cộng đồng —
              giúp bạn chạm vào những lát cắt chân thật nhất của Thủ đô chỉ trong vài cú chạm.
            </p>

            <div data-stagger-group="pills" className="flex flex-wrap gap-2.5 pt-1">
              {DIGITAL_FEATURES.map((feat, idx) => {
                const isActive = idx === activeFeatureIdx;
                return (
                  <div key={feat.id} data-stagger-item>
                    <button
                      type="button"
                      onClick={() => setActiveFeatureIdx(idx)}
                      data-cursor="CHỌN"
                      className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#F5B800] text-[#1A1405] border-[#FEF08A] shadow-lg shadow-[#F5B800]/30'
                          : 'bg-white/10 backdrop-blur-md text-white/90 border-white/20 hover:border-[#FDE047] hover:bg-white/18'
                      }`}
                    >
                      {feat.label}
                    </button>
                  </div>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeFeature.id}
                initial={{ opacity: 0, y: 12, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.985 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl bg-[#1C1505]/72 backdrop-blur-md border border-[#FDE047]/22 p-5 shadow-xl space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-editorial text-lg font-bold text-white">
                    {activeFeature.title}
                  </h3>
                  <span className="font-mono-tech text-[11px] font-semibold text-[#FDE047] bg-[#F5B800]/20 border border-[#FDE047]/35 px-2.5 py-0.5 rounded-full shrink-0">
                    {activeFeature.stat}
                  </span>
                </div>
                <p className="text-sm text-white/80 leading-relaxed">{activeFeature.desc}</p>
              </motion.div>
            </AnimatePresence>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={withBase(activeFeature.href)}
                data-magnetic
                data-cursor="MỞ"
                className="hp-shimmer-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-colors shadow-xl shadow-[#F5B800]/25"
              >
                Khám phá ngay
                <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
              </a>
              <a
                href={withBase('/dong-gop')}
                data-magnetic
                data-cursor="GỬI"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/12 hover:bg-[#F5B800]/25 backdrop-blur-md border border-[#FDE047]/30 hover:border-[#FDE047] text-white text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors"
              >
                <PenLine className="w-4 h-4 text-[#FDE047]" strokeWidth={2} />
                Gửi điểm ghim
              </a>
            </div>
          </div>

          <div
            data-slide-right
            data-parallax-y="22"
            className="lg:col-span-6 hp-tilt-stage flex justify-center"
          >
            <div
              ref={tiltRef}
              onMouseMove={handleTiltMove}
              onMouseLeave={handleTiltLeave}
              data-cursor="3D"
              className="hp-tilt-card hp-beam-card hp-scanline relative w-full max-w-[530px] rounded-3xl bg-[#1C1505]/76 backdrop-blur-md p-4 sm:p-5 shadow-2xl shadow-black/45 border border-[#FDE047]/25"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl z-20 transition-opacity duration-300"
                style={{
                  opacity: glarePos.visible ? 1 : 0,
                  background: `radial-gradient(300px circle at ${glarePos.x}% ${glarePos.y}%, rgba(250,204,21,0.32), transparent 65%)`,
                }}
              />

              <div
                data-clip-reveal
                className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-[#140F03] border border-[#FDE047]/20"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeFeature.id}
                    data-clip-img
                    src={resolveImg(activeFeature.image)}
                    alt={activeFeature.title}
                    initial={{ opacity: 0, scale: 1.08 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full h-full object-cover"
                  />
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-[#140F03]/90 via-transparent to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                  <div>
                    <p className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FDE047]">
                      {activeFeature.label}
                    </p>
                    <p className="font-serif-editorial text-xl font-extrabold leading-snug">
                      {activeFeature.title}
                    </p>
                  </div>
                  <a
                    href={withBase(activeFeature.href)}
                    className="w-11 h-11 rounded-full bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] flex items-center justify-center shrink-0 shadow-lg shadow-[#F5B800]/40 transition-transform hover:scale-110"
                    aria-label={activeFeature.title}
                  >
                    <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                  </a>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-white/90 px-1">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[#FDE047]">
                  <MapPin className="w-3.5 h-3.5 text-[#F5B800]" strokeWidth={2.2} />
                  {activeFeature.coords}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BLOCK 3: ĐIỂM NHẤN HÀ NỘI */}
      <section
        id="sec-spotlight"
        data-scroll-section
        className="min-h-[100svh] flex flex-col justify-center py-20 sm:py-24 bg-transparent overflow-hidden"
      >
        <div data-section-stage className="max-w-7xl mx-auto w-full px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2
                data-word-group
                className="font-serif-editorial text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight"
              >
                <SplitWords text="Điểm nhấn Hà Nội không thể bỏ lỡ" />
              </h2>
              <div data-line-grow className="hp-gold-rule mt-3" />
            </div>

            <div className="flex items-center gap-2">
              {SPOTLIGHT_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSpotlightIdx(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === spotlightIdx
                      ? 'w-9 bg-gradient-to-r from-[#F59E0B] to-[#FEF08A]'
                      : 'w-2.5 bg-white/30 hover:bg-white/60'
                  }`}
                  aria-label={`Điểm nhấn ${idx + 1}`}
                />
              ))}
              <button
                type="button"
                onClick={() =>
                  setSpotlightIdx(
                    (prev) => (prev - 1 + SPOTLIGHT_SLIDES.length) % SPOTLIGHT_SLIDES.length
                  )
                }
                aria-label="Trước"
                data-magnetic
                className="ml-2 w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-[#FDE047]/30 hover:bg-[#F5B800] hover:text-[#1A1405] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSpotlightIdx((prev) => (prev + 1) % SPOTLIGHT_SLIDES.length)}
                aria-label="Tiếp"
                data-magnetic
                className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-[#FDE047]/30 hover:bg-[#F5B800] hover:text-[#1A1405] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div data-clip-reveal>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSpotlight.id}
                initial={{ opacity: 0, x: 28, scale: 0.985 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -28, scale: 0.985 }}
                transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
                className="hp-beam-card hp-spotlight-card rounded-3xl border border-[#FDE047]/25 bg-[#1C1505]/74 backdrop-blur-md overflow-hidden shadow-2xl shadow-black/45 grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-6 aspect-[16/11] lg:aspect-auto lg:min-h-[440px] overflow-hidden relative bg-[#140F03]">
                  <img
                    data-clip-img
                    src={resolveImg(activeSpotlight.image)}
                    alt={activeSpotlight.title}
                    className="w-full h-full object-cover hover:scale-[1.06] transition-transform duration-700 ease-out"
                  />
                  <div className="absolute inset-0 bg-gradient-to-tr from-[#140F03]/65 via-transparent to-transparent" />
                  <div className="absolute top-5 left-5 px-3.5 py-1.5 rounded-full bg-[#1C1505]/88 backdrop-blur-md border border-[#FDE047]/40 text-[#FDE047] font-mono-tech text-[11px] font-semibold shadow-lg">
                    {activeSpotlight.badge}
                  </div>
                </div>

                <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.16em] hp-gradient-text-warm">
                      {activeSpotlight.tagline}
                    </p>
                    <h3 className="font-serif-editorial text-2xl sm:text-3xl font-extrabold text-white mt-2 leading-tight">
                      {activeSpotlight.title}
                    </h3>

                    <div data-stagger-group="pillars" className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {activeSpotlight.highlights.map((hl, i) => (
                        <div key={i} data-stagger-item>
                          <div
                            data-tilt
                            className="h-full rounded-2xl bg-white/8 backdrop-blur-md border border-[#FDE047]/18 hover:border-[#FDE047]/55 p-5"
                          >
                            <span className="inline-flex w-8 h-8 rounded-lg bg-[#F5B800]/22 border border-[#FDE047]/40 text-[#FDE047] font-mono-tech text-xs font-bold items-center justify-center mb-3">
                              0{i + 1}
                            </span>
                            <h4 className="font-serif-editorial text-base font-bold text-white">
                              {hl.heading}
                            </h4>
                            <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-relaxed">
                              {hl.text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-3">
                    <a
                      href={withBase(activeSpotlight.primaryHref)}
                      data-magnetic
                      data-cursor="ĐỌC"
                      className="hp-shimmer-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] text-xs sm:text-sm font-extrabold uppercase tracking-wider transition-colors shadow-lg shadow-[#F5B800]/30"
                    >
                      {activeSpotlight.primaryLabel}
                      <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
                    </a>
                    <a
                      href={withBase(activeSpotlight.secondaryHref)}
                      data-cursor="XEM"
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl bg-white/10 hover:bg-[#F5B800]/20 border border-[#FDE047]/25 text-white text-xs sm:text-sm font-semibold transition-colors"
                    >
                      {activeSpotlight.secondaryLabel}
                    </a>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* BLOCK 4: COMBO DÀNH CHO BẠN */}
      <section
        id="sec-combo"
        data-scroll-section
        className="relative min-h-[100svh] flex flex-col justify-center py-20 sm:py-24 bg-[#1F1705]/62 border-y border-[#FDE047]/15 overflow-hidden"
      >
        <div data-section-stage className="relative max-w-7xl mx-auto w-full px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2
              data-word-group
              className="font-serif-editorial text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight"
            >
              <SplitWords text="Chọn nhịp điệu Hà Nội của riêng bạn" />
            </h2>
            <div data-line-grow className="hp-gold-rule-center mt-4" />
            <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
              Thỏa sức dạo bước theo tâm trạng với bộ hành trình và điểm ghim được nhóm biên tập
              tuyển chọn riêng.
            </p>
          </div>

          <div className="mt-8 flex justify-center">
            <div
              role="tablist"
              aria-label="Chọn phong cách khám phá"
              className="inline-flex flex-wrap justify-center gap-1.5 p-1.5 rounded-2xl bg-[#140F03]/78 backdrop-blur-xl border border-[#FDE047]/25 shadow-xl"
            >
              {PERSONA_COMBOS.map((combo, idx) => {
                const Icon = combo.icon;
                const isActive = idx === personaIdx;
                return (
                  <button
                    key={combo.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setPersonaIdx(idx)}
                    data-cursor="CHỌN"
                    className={`relative px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      isActive ? 'text-[#1A1405]' : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="tpb-persona-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#F5B800] to-[#FEF08A] shadow-lg"
                      />
                    )}
                    <Icon className="w-4 h-4 relative z-10" strokeWidth={2.2} />
                    <span className="relative z-10">{combo.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div data-stagger-group="bento" className="mt-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePersona.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs sm:text-sm text-white/85">
                  <p>{activePersona.subtitle}</p>
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-[#FDE047]/25 font-mono-tech text-xs text-[#FDE047] shrink-0">
                    <Clock className="w-3.5 h-3.5 text-[#F5B800]" />
                    {activePersona.duration}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 hp-tilt-stage">
                  {activePersona.items.map((card, i) => (
                    <div key={card.title} data-stagger-item>
                      <motion.a
                        href={withBase(card.href)}
                        data-tilt
                        data-cursor="XEM"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.055, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                        className="group h-full hp-spotlight-card hp-spotlight-card-dark rounded-2xl bg-[#1A1304]/76 hover:bg-[#261C06]/88 backdrop-blur-md border border-[#FDE047]/20 hover:border-[#FDE047]/60 overflow-hidden flex flex-col shadow-xl shadow-black/35"
                      >
                        <div className="aspect-[16/10] overflow-hidden bg-[#120D02] relative">
                          <img
                            src={resolveImg(card.image)}
                            alt={card.title}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-600 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1304]/75 via-transparent to-transparent" />
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between relative z-10">
                          <div>
                            <p className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#FDE047]">
                              {card.tag}
                            </p>
                            <h3 className="font-serif-editorial text-lg font-bold text-white mt-1.5 leading-snug group-hover:text-[#FDE047] transition-colors">
                              {card.title}
                            </h3>
                            <p className="mt-2 text-xs sm:text-sm text-white/75 leading-relaxed line-clamp-2">
                              {card.desc}
                            </p>
                          </div>
                          <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-white group-hover:text-[#FDE047] transition-colors">
                            Khám phá điểm ghim
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform" />
                          </span>
                        </div>
                      </motion.a>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div
            data-reveal
            className="mt-8 rounded-2xl bg-white/10 backdrop-blur-xl border border-[#FDE047]/25 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <p className="text-sm text-white/90 text-center sm:text-left">
              Chưa thấy góc Hà Nội quen thuộc của riêng bạn trong các gợi ý trên?
            </p>
            <a
              href={withBase('/dong-gop')}
              data-magnetic
              data-cursor="GỬI"
              className="hp-shimmer-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5B800] hover:bg-[#FFCC29] text-[#1A1405] text-xs font-extrabold uppercase tracking-wider transition-colors shrink-0 shadow-lg shadow-[#F5B800]/30"
            >
              +Thêm ghim cho Hà Nội của bạn
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* BLOCK 5: HÃY XEM CÓ GÌ MỚI */}
      <section
        id="sec-news"
        data-scroll-section
        className="min-h-[100svh] flex flex-col justify-center py-20 sm:py-24 bg-transparent overflow-hidden"
      >
        <div data-section-stage className="max-w-7xl mx-auto w-full px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <h2
                data-word-group
                className="font-serif-editorial text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-white tracking-tight"
              >
                <SplitWords text="Hãy xem có gì mới" />
              </h2>
              <div data-line-grow className="hp-gold-rule mt-3" />
            </div>

            <a
              href={withBase('/cau-chuyen')}
              data-cursor="XEM"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-[#F5B800]/20 backdrop-blur-md border border-[#FDE047]/25 text-sm font-semibold text-white transition-colors shrink-0"
            >
              Xem toàn bộ câu chuyện
              <ArrowRight className="w-4 h-4 text-[#FDE047]" strokeWidth={2.2} />
            </a>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-7 border-b border-[#FDE047]/15">
            {NEWS_TABS.map((tab) => {
              const active = tab === newsTab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setNewsTab(tab)}
                  data-cursor="LỌC"
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#F5B800] text-[#1A1405] border-[#FEF08A] shadow-lg'
                      : 'bg-[#1C1505]/65 backdrop-blur-md text-white/85 border-white/15 hover:border-[#FDE047] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div data-stagger-group="news">
            <AnimatePresence mode="wait">
              <motion.div
                key={newsTab}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 hp-tilt-stage"
              >
                {filteredNews.map((story) => (
                  <div key={story.id} data-stagger-item>
                    <a
                      href={withBase(`/cau-chuyen/${encodeURIComponent(story.id)}`)}
                      data-tilt
                      data-cursor="ĐỌC"
                      className="group h-full hp-spotlight-card rounded-2xl border border-[#FDE047]/22 bg-[#1C1505]/74 hover:bg-[#261C06]/86 backdrop-blur-md overflow-hidden shadow-xl shadow-black/35 hover:border-[#FDE047]/60 flex flex-col"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-[#120D02] relative">
                        <img
                          src={resolveImg(story.mediaUrl)}
                          alt={story.headline || story.placeName}
                          loading="lazy"
                          onError={(e) => {
                            if (e.currentTarget.dataset.fallback) return;
                            e.currentTarget.dataset.fallback = 'true';
                            e.currentTarget.src = assetUrl(DEFAULT_FALLBACK_IMG);
                          }}
                          className="w-full h-full object-cover group-hover:scale-[1.08] transition-transform duration-600 ease-out"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1C1505]/75 via-transparent to-transparent" />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1C1505]/88 backdrop-blur-md border border-[#FDE047]/30 text-[#FDE047] font-mono-tech text-[10px] font-semibold">
                          {story.subTag || story.category || 'Tâm sự Hà Nội'}
                        </span>
                      </div>

                      <div className="p-6 flex-1 flex flex-col justify-between relative z-10">
                        <div>
                          <h3 className="font-serif-editorial text-lg font-bold text-white leading-snug line-clamp-2 group-hover:text-[#FDE047] transition-colors">
                            {story.headline || story.placeName}
                          </h3>
                          <p className="mt-2.5 text-sm text-white/75 leading-relaxed line-clamp-2">
                            {story.sapo}
                          </p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-white/12 flex items-center justify-between text-xs">
                          <span className="font-mono-tech text-[11px] text-white/65 truncate">
                            {story.author || 'Hanoi Pins'} • {formatShortDate(story.createdAt)}
                          </span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#FDE047] shrink-0 ml-2">
                            Chi tiết
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                          </span>
                        </div>
                      </div>
                    </a>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    </div>
  );
}
