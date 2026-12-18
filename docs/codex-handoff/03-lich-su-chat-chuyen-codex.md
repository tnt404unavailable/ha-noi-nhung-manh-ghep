# 03 — Tóm tắt lịch sử kỹ thuật & Hồ sơ bàn giao sang Codex (`Hanoi Pins`)

> Tài liệu này tổng hợp các quyết định kiến trúc, quy tắc giao diện bắt buộc, cấu trúc thư mục, biến môi trường và trạng thái hiện tại của dự án **Hanoi Pins** (*Mỗi điểm ghim, một câu chuyện.*) để Codex tiếp tục phát triển chính xác mà không làm hỏng những phần đã ổn định.

---

## 1. Quá trình chuyển đổi Tech Stack & Quyết định kỹ thuật

1. **Thiết kế & Typography:**
   - Khởi đầu từ phong cách tạp chí, sau đó chuẩn hóa theo **Editorial Minimalism** (lấy cảm hứng từ Michelin Guide cho Trang chủ/Khám phá và bố cục báo điện tử VnExpress 3 cột cho trang đọc bài `/cau-chuyen/:id`).
   - Đã loại bỏ hoàn toàn các font serif (`Playfair Display`, `Lora`) theo yêu cầu người dùng; hiện chỉ giữ **2 font Google Fonts** trong `index.html`:
     - **`Be Vietnam Pro`** (`400`, `400 italic`, `500`, `600`, `700`): dùng cho toàn bộ UI, thân bài và tiêu đề (`h1, h2, h3` dùng bold `700`).
     - **`Pacifico`** (`400`): dùng làm điểm nhấn trang trí (`.font-accent-script`) cho tên thương hiệu `Hanoi Pins` ở Header/Footer/Hero và dòng nhấn *"Hà Nội riêng của bạn"*.

2. **Bản đồ số (MapLibre GL → Leaflet) + GoGoDuk API:**
   - Ban đầu dùng `maplibre-gl` + OpenFreeMap, nhưng khi build production lên **Cloudflare Pages**, WebGL/OpenGL bị lỗi trắng bản đồ ở một số trình duyệt/thiết bị.
   - Đã thay thế hoàn toàn `maplibre-gl` bằng **Leaflet (`leaflet`)** chạy thuần HTML/Raster với tile `https://tile.openstreetmap.org/{z}/{x}/{y}.png`, phủ filter CSS xám trắng đồng bộ giao diện và tắt cờ mặc định Leaflet bằng `map.attributionControl.setPrefix(false)`.
   - **Giữ nguyên 100% GoGoDuk API** (`src/services/gogoduk.js`) cho tính năng tìm kiếm địa chỉ Hà Nội và định vị tọa độ trên `/ban-do`, `/dong-gop`, `/admin`.

3. **Backend không cần server riêng (Google Apps Script + Google Sheets + Cloudinary + Gemini):**
   - Toàn bộ bài đóng góp, xuất bản CMS, bình luận độc giả và nhật ký admin chạy qua 1 Google Apps Script Web App (`VITE_SHEETS_WEBHOOK_URL`).
   - Ảnh gửi từ `/dong-gop` hỗ trợ upload **Cloudinary Unsigned** (`f_auto,q_auto`) hoặc nhập URL trực tiếp (tự chuẩn hóa link Google Drive).
   - Tính năng gợi ý lộ trình AI gọi Gemini API ẩn phía sau Apps Script (`action: 'suggest_itinerary'`), có cache 6 tiếng phía server + cache `sessionStorage` phía client và danh sách model dự phòng.

4. **Header động, Hero tràn viền & Animation 60fps:**
   - `src/components/Layout.jsx`: Header `fixed top-0` có 3 trạng thái (`transparent` ở đỉnh Trang chủ `scrollY < 40`, `dark` `#141414` khi qua vùng `data-nav-theme="dark"`, `light` `#FFFFFF` khi qua vùng sáng và cố định trên mọi trang con có `pt-16`). Theo dõi cuộn bằng `{ passive: true }` + `requestAnimationFrame` + `useRef` để không re-render thừa.
   - `src/pages/HomePage.jsx`: Hero tràn viền `min-h-[92vh] md:min-h-screen rounded-none pt-0`, ảnh nền dùng `loading="eager" fetchPriority="high" decoding="sync"`.
   - `src/components/ScrollReveal.jsx`: Hiệu ứng xuất hiện khi cuộn dùng `IntersectionObserver` thuần + CSS `translate3d(0, 14px, 0)` & `opacity` (`400ms`, `once: true`, max delay `240ms`), tôn trọng `prefers-reduced-motion`.

5. **Đổi tên thương hiệu sang `Hanoi Pins`:**
   - Đã đổi đồng bộ tên thương hiệu sang **Hanoi Pins** / **HANOI PINS** và khẩu hiệu **"Mỗi điểm ghim, một câu chuyện."** trên `index.html`, Header, Hero, Footer, `/dong-gop`, `/ban-do`, `/admin`, `ArticleView` và `ItineraryResultPanel`.

---

## 2. Bộ quy tắc cứng (Strict Rules — Codex BẮT BUỘC tuân thủ)

- **Bảng màu nghiêm ngặt:** Nền chính `#FFFFFF`, nền phụ `#F7F7F5`, viền mảnh `#E6E6E3`, chữ chính `#1D1D1B` / `#1A1A1A` / `#222222`, chữ phụ `#666660` / `#757575`, màu nhấn duy nhất đỏ son `#BD2333`. Tuyệt đối không dùng emoji trong UI, không dùng gradient sặc sỡ hay đổ bóng dày (`shadow-lg`).
- **Không bo cong Header & Hero:** Header và Hero phải giữ góc vuông sắc nét (`rounded-none`). Tuyệt đối không biến Header thành dạng viên thuốc nổi (`rounded-full` / `rounded-2xl`).
- **Không tự ý sửa UI ngoài phạm vi yêu cầu:** Giữ nguyên bố cục, font chữ, kích thước và cấu trúc của các phần đã hoàn thiện trừ khi người dùng yêu cầu sửa trực tiếp.
- **Hiệu năng 60fps:** Chỉ animate `transform` và `opacity`; không animate `width`, `height`, `top`, `left`, `margin`, `padding`, `filter: blur`, `box-shadow`; không dùng `backdrop-blur` nặng đè lên bản đồ/ảnh lớn; không gắn `will-change: transform` tràn lan; luôn tôn trọng `prefers-reduced-motion`.
- **Bảo toàn Backend & Dữ liệu:** Không đổi tên action Apps Script, cấu trúc cột Sheet, mã `MG-xxx` hoặc tên biến môi trường `VITE_*`.
- **Bảo mật:** Không commit `.env` lên Git; không ghi API key hay mã PIN quản trị vào mã nguồn hoặc file `.md`.

---

## 3. Cấu trúc thư mục & Lệnh chạy / Build

```text
ha-noi-nhung-manh-ghep/
├── index.html                  # Khai báo Google Fonts (Be Vietnam Pro, Pacifico) & meta SEO
├── public/
│   ├── _redirects              # Cấu hình SPA fallback cho Cloudflare Pages (/* /index.html 200)
│   ├── audio/                  # File âm thanh hiện trường (.wav)
│   └── images/stock/           # Ảnh stock Hà Nội nội bộ
├── src/
│   ├── App.jsx                 # Router + MotionConfig + PostsProvider
│   ├── index.css               # Biến màu CSS, font Be Vietnam Pro & Pacifico, CSS Leaflet
│   ├── components/             # ArticleView, CommentSection, HanoiMap, Layout, ScrollReveal, ...
│   ├── context/                # PostsContext.jsx
│   ├── data/                   # Dữ liệu mẫu tĩnh (places.js, stories.js, journeys.js)
│   ├── hooks/                  # usePublishedPosts.js
│   ├── lib/                    # assetUrl.js, motion.js
│   ├── pages/                  # HomePage, StoriesPage, StoryDetailPage, ExplorePage, MapPage, ContributePage, AdminPage
│   └── services/               # cmsApi.js, gogoduk.js, sheets.js
└── docs/codex-handoff/         # 3 file tài liệu bàn giao cho Codex
```

### Lệnh thao tác
```bash
npm install        # Cài dependencies (Node >= 20)
npm run dev        # Chạy dev server (Vite)
npm run build      # Build production ra thư mục dist/
npm run preview    # Chạy thử bản production từ dist/
```

### Danh sách tên biến môi trường cần thiết (`.env` local & Cloudflare Pages)
> Chỉ liệt kê tên biến; giá trị thật được cấu hình riêng trong `.env` local (gitignored) và Cloudflare Pages Environment Variables:
- `NODE_VERSION` (khuyến nghị `20` trên Cloudflare Pages)
- `VITE_SHEETS_WEBHOOK_URL` (URL `/exec` của Google Apps Script Web App)
- `VITE_GOOGLE_SHEET_URL` (URL Google Sheet gốc để nhúng trong tab Admin)
- `VITE_GOGODUK_API_KEY` (API key GoGoDuk tìm kiếm địa chỉ Hà Nội)
- `VITE_CLOUDINARY_CLOUD_NAME` *(tùy chọn, dùng nếu bật upload ảnh Cloudinary trên `/dong-gop`)*
- `VITE_CLOUDINARY_UPLOAD_PRESET` *(tùy chọn, tên preset Unsigned trên Cloudinary)*

---

## 4. Trạng thái hiện tại & Lưu ý khi tiếp tục phát triển

- **Đã hoàn thành & kiểm thử:**
  - Giao diện tất cả các trang (`/`, `/cau-chuyen`, `/cau-chuyen/:id`, `/kham-pha`, `/ban-do`, `/dong-gop`, `/admin`) build sạch với Vite 7 (`npm run build`).
  - Header 3 trạng thái, Hero tràn viền với `decoding="sync"`, `ScrollReveal` 60fps trên Trang chủ & `/kham-pha`, và bản đồ Leaflet + GoGoDuk hoạt động với 0 lỗi Console trên `vite preview`.
  - Đã đổi thương hiệu đồng bộ sang **Hanoi Pins**.
- **Lưu ý / Rủi ro dễ gặp:**
  - Khi Apps Script hiện tại chưa có dòng nào ở trạng thái `"Đã lên web"`, `/cau-chuyen/MG-001` sẽ hiển thị trạng thái *"Không tìm thấy bài viết"*. Cần có ít nhất 1 bài `"Đã lên web"` trong Google Sheet (duyệt qua `/admin`) để kiểm thử giao diện đọc bài thực tế và thanh tiến độ đọc trên `/cau-chuyen/:id`.
  - `HanoiMap.jsx` dùng Leaflet với thứ tự `[lat, lng]` (khác với `[lng, lat]` của Mapbox/MapLibre/OpenLayers) — cẩn thận không đảo ngược kinh độ/vĩ độ khi sửa bản đồ.
  - Trên Cloudflare Pages (Linux), tên file import phân biệt chữ hoa/thường nghiêm ngặt.
- **Đầu việc gợi ý tiếp theo cho Codex:**
  1. Đăng nhập `/admin`, duyệt xuất bản 1–2 bài mẫu sang `"Đã lên web"` rồi kiểm tra trực tiếp `/cau-chuyen/:id` (bao gồm thanh tiến độ đọc `2px` và `CommentSection`).
  2. Kiểm tra lại `public/_redirects` trên Cloudflare Pages nếu có chỉnh sửa cấu hình routing hoặc `wrangler.jsonc`.
  3. Tối ưu tách chunk (`manualChunks` trong `vite.config.js`) nếu muốn giảm cảnh báo bundle `> 500 kB` khi build.
