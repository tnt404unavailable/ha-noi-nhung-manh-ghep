<div align="center">

  <a href="https://hanoipins.io.vn">
    <img src="public/images/og-banner.jpg" alt="Hanoi Pins — Mỗi điểm ghim, một câu chuyện." width="100%" />
  </a>

  <h1>Hanoi Pins</h1>
  <p><strong><em>“Mỗi điểm ghim, một câu chuyện.”</em></strong></p>
  <p>
    Sản phẩm báo chí kể chuyện đa phương tiện, bản đồ tương tác &amp; cẩm nang khám phá Hà Nội từ góc nhìn đời thường.
  </p>

  <p>
    <a href="https://hanoipins.io.vn"><img src="https://img.shields.io/badge/Live_Desktop-hanoipins.io.vn-F5C438?style=for-the-badge&labelColor=120E05" alt="Live Desktop" /></a>
    <a href="https://m.hanoipins.io.vn"><img src="https://img.shields.io/badge/Live_Mobile-m.hanoipins.io.vn-E5A400?style=for-the-badge&labelColor=120E05" alt="Live Mobile" /></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Astro-7.5-BC52EE?style=flat-square&logo=astro&logoColor=white" alt="Astro 7" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=120E05" alt="React 19" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4.0-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Cloudflare-Workers_%7C_D1_%7C_R2-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare" />
    <img src="https://img.shields.io/badge/Leaflet-1.9-199900?style=flat-square&logo=leaflet&logoColor=white" alt="Leaflet" />
    <img src="https://img.shields.io/badge/Gemini_AI-Auto_Review-4285F4?style=flat-square&logo=googlegemini&logoColor=white" alt="Gemini AI" />
  </p>

</div>

---

## ✨ Điểm nổi bật

- **Dual-Mode Sáng / Tối (`hp_ui_theme`)** — Tông màu nhận diện **Obsidian `#120E05` & Vàng Hà Nội `#F5C438`**, font tiếng Việt thống nhất **Be Vietnam Pro**.
- **2 phiên bản tối ưu riêng biệt:**
  - **Desktop (`hanoipins.io.vn`)** — Giao diện tạp chí tương tác toàn màn hình với hiệu ứng chuyển cảnh mượt mà.
  - **Mobile siêu nhẹ (`m.hanoipins.io.vn`)** — Thuần Astro + CSS tối giản (HTML trang chủ chỉ ~19 KB), tự động nhận diện và chuyển hướng thiết bị điện thoại.
- **Khám phá 40+ địa điểm Hà Nội (`/kham-pha`)** — Giao diện **Spotlight** với thanh chọn ảnh tròn **xoay vòng vô hạn**, tự động chuyển cảnh trên PC (`Tự chạy / Đã dừng`), **Thư viện theo nhóm** có tìm kiếm và nút đổi **Ảnh / Bản đồ Leaflet**.
- **Câu chuyện & đọc bài đa phương tiện (`/cau-chuyen`)** — Hỗ trợ chỉnh cỡ chữ, khu vực bình luận bạn đọc, ảnh đại diện tượng trưng cho bài có video ngoài danh sách và trình phát `<video>` hỗ trợ HTTP `Range` (`206`) bên trong bài.
- **Tòa soạn mở & CMS serverless (`/dong-gop` & `/admin`)** — Bạn đọc tải ảnh (≤ 10 MB) hoặc video (≤ 50 MB) trực tiếp lên **Cloudflare R2**, định vị tọa độ bằng **GoGoDuk**, lưu trữ trên **Cloudflare D1**, có **Gemini AI** chấm duyệt tự động nền mỗi 10 phút.

---

## 🗺️ Kiến trúc hệ thống

```mermaid
flowchart LR
    U["Người dùng<br/>(Desktop / Mobile)"] --> CF["Cloudflare Workers<br/>(worker/index.js)"]
    CF -->|hanoipins.io.vn| D["Astro Static Assets<br/>(./dist)"]
    CF -->|m.hanoipins.io.vn| M["Astro Lite Mobile<br/>(/m/*)"]
    CF -->|/api/posts, /api/comments| D1[("Cloudflare D1<br/>(SQLite)")]
    CF -->|/api/upload, /api/media| R2[("Cloudflare R2<br/>(Ảnh & Video)")]
    CF -->|Cron */10 * * * *| AI["Google Gemini API<br/>(Chấm duyệt nền)"]
    U -->|Định vị địa chỉ| GD["GoGoDuk API"]
    U -->|Bản đồ 2D| OSM["Leaflet + OpenStreetMap"]
```

---

## 🧭 Các tuyến chính

| Đường dẫn | Bản Mobile | Mô tả |
| :--- | :--- | :--- |
| `/` | `/m/` | Trang chủ Hanoi Pins, bài nổi bật & điểm ghim mới |
| `/kham-pha` | `/m/kham-pha` | Spotlight 40+ địa điểm (**Đi đâu ăn gì** / **Đi đâu chơi gì**), loop vô hạn, Thư viện nhóm & Bản đồ |
| `/cau-chuyen` | `/m/cau-chuyen` | Phóng sự nổi bật & danh sách câu chuyện cộng đồng |
| `/cau-chuyen/[id]` | — | Trang đọc bài chi tiết, trình phát video & bình luận bạn đọc |
| `/dong-gop` | `/m/dong-gop` | Biểu mẫu gửi điểm ghim, upload ảnh/video lên R2 |
| `/admin` | — | Quản trị bài viết, bình luận, nhật ký hoạt động & kích hoạt AI chấm bài |

---

## 🛠️ Công nghệ sử dụng

| Tầng | Công nghệ |
| :--- | :--- |
| **Frontend** | Astro 7, React 19, Tailwind CSS v4, Vite 8 |
| **UI & Animation** | Framer Motion 15, GSAP, Swiper 14, Lenis, Lucide React |
| **Bản đồ & Định vị** | Leaflet 1.9 + OpenStreetMap, GoGoDuk API |
| **Backend (Serverless)** | Cloudflare Workers (`worker/index.js`), Cron Triggers |
| **Cơ sở dữ liệu & Lưu trữ** | Cloudflare D1 (SQLite), Cloudflare R2 (Object Storage) |
| **AI & Tự động hóa** | Google Gemini API (auto-review bài gửi & gợi ý lộ trình) |
| **Deploy & Domain** | GitHub CI/CD → Cloudflare Workers, Tên miền P.A Việt Nam (`hanoipins.io.vn`) |

---

## 📁 Cấu trúc thư mục

```text
ha-noi-nhung-manh-ghep/
├── public/
│   ├── images/              # Ảnh địa điểm WebP đã tối ưu & og-banner.jpg
│   ├── favicon.svg          # Favicon vector thương hiệu
│   └── logo.svg             # Logo vector Hanoi Pins
├── src/
│   ├── components/          # React islands & Astro components (ExploreDeck, StoriesDeck, HanoiMap...)
│   ├── data/                # Dữ liệu tĩnh 40 địa điểm & bài viết gốc
│   ├── layouts/             # BaseLayout.astro (Desktop) & MobileLayout.astro (Lite)
│   ├── lib/                 # Tiện ích URL tài nguyên & nhận diện media/video
│   ├── pages/               # Các trang chính & thư mục /m/ cho bản di động
│   ├── services/            # Kết nối API CMS, upload R2, GoGoDuk
│   └── styles/              # mobile.css riêng cho bản Lite
├── worker/
│   ├── index.js             # Cloudflare Worker (API, R2 Range stream, D1, routing m.)
│   └── schema.sql           # Lược đồ SQLite (posts, comments, admin_logs)
├── astro.config.mjs
├── wrangler.jsonc           # Cấu hình bindings ASSETS, DB, MEDIA_BUCKET & Cron
└── package.json
```

---

## 🚀 Cài đặt & chạy cục bộ

Yêu cầu: **Node.js `>= 22`** (đã khai báo sẵn trong `.node-version` và `.nvmrc`).

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường phát triển
npm run dev

# 3. Build production & xem trước
npm run build
npm run preview
```

### Biến môi trường & Cloudflare Secrets

Không lưu khóa bí mật vào mã nguồn. Khi triển khai lên Cloudflare Workers, cấu hình tại **Settings → Variables and Secrets (Runtime)**:

| Tên biến | Mục đích |
| :--- | :--- |
| `ADMIN_PIN` | Mã PIN đăng nhập trang quản trị `/admin` |
| `GEMINI_API_KEY` | Khóa API Google Gemini cho chấm duyệt nền & gợi ý lộ trình |
| `VITE_GOGODUK_API_KEY` | *(Build env)* Khóa API tìm kiếm & định vị địa chỉ GoGoDuk |

---

<div align="center">
  <sub>© 2026 <strong>Hanoi Pins</strong> — Một thành phố, hàng triệu câu chuyện.</sub>
</div>
