# Hanoi Pins — Hà Nội Những Mảnh Ghép

> *Mỗi điểm ghim, một câu chuyện.* — Sản phẩm báo chí kể chuyện đa phương tiện, bản đồ tương tác và cẩm nang khám phá Hà Nội từ góc nhìn đời thường.

## Tổng quan dự án

- **Nền tảng:** Astro (SSG/SSR) kết hợp React islands, Tailwind CSS, Framer Motion, Swiper và Leaflet.
- **Tuyến chính:**
  - `/` — Landing deck toàn màn hình (`LandingDeck.jsx`).
  - `/kham-pha` — Khám phá điểm ăn & điểm chơi (`ExploreDeck.jsx`), mở khung bài viết đầy đủ (`VcbArticleDetail.jsx`).
  - `/cau-chuyen` & `/cau-chuyen/[id]` — Tạp chí phóng sự & bài viết chi tiết theo bố cục kiểu Vietcombank (`StoriesDeck.jsx`, `VcbArticleDetail.jsx`).
  - `/dong-gop` — Gửi điểm ghim cộng đồng, định vị bản đồ & xem trước bài (`ContributeDeck.jsx`).
  - `/admin` — Trang quản trị.
- **Nhận diện thương hiệu:** Hệ màu Vàng kim (`#F5C438` / `#EABA3E`) kết hợp Trắng mờ (Light) và Obsidian (Dark), đồng bộ qua `localStorage` (`hp_ui_theme`).
- **Tài nguyên vector gốc:** `favicon.svg` và `logo.svg` tại thư mục gốc (đồng bộ vào `public/`).

## Lệnh phát triển & build

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Nhật ký trao đổi & cập nhật (Tóm tắt)

1. **Hệ thống giao diện Dual-Mode (Sáng/Tối) & bố cục bài viết**
   - Tích hợp `ThemeToggle` và đồng bộ `data-ui-theme` qua `BaseLayout.astro`, `AstroEffectsLayer.astro` và `src/index.css`.
   - Triển khai `VcbArticleDetail.jsx` (breadcrumb, chỉnh cỡ chữ `100%` / `120%` / `150%`, chia sẻ nhanh, tin liên quan) và gỡ bảng thông tin ở cuối bài.
   - Đưa bản đồ Leaflet vào cột phải trên cùng ở desktop (`lg:col-span-4 lg:sticky lg:top-20`) và xuống cuối bài trên mobile.
   - Tinh chỉnh lớp phủ bán trong suốt cho theme sáng để giữ hiệu ứng nền ảnh xuyên thấu và tránh ép chữ đen trên vùng nền mở.
2. **Sửa luồng xem chi tiết mục Khám phá**
   - Chuyển thao tác mở địa điểm trong `ExploreDeck.jsx` sang `VcbArticleDetail` kèm đồng bộ `?place=<slug>` và mở khóa cuộn trang, thay cho modal ảnh cũ.
3. **Logo & Favicon SVG**
   - Chuyển vector từ hai ảnh PNG sang `favicon.svg` (`viewBox="0 0 707.09 707.09"`, `fill="#eaba3e"`) và `logo.svg` (`viewBox="0 0 768.6 210.6"`, `fill="#eaba3e"`), cập nhật trên header, drawer, footer và favicon.
4. **Cloudinary & trạng thái build / git**
   - Đã thử đẩy 20 ảnh `.jpg` từ `public/images/` và `public/images/stock/` lên widget upload của cloud `pvyjz6nm` qua `browser-use`, nhưng lưới Media Library vẫn dừng ở `64` assets và một số route/CDN bị chặn truy cập nên chưa chuyển toàn bộ link ảnh sang Cloudinary (vẫn giữ ảnh cục bộ để đảm bảo build).
   - `npm run build` sinh 12 trang tĩnh thành công (`0` lỗi); bước `git commit` cuối cùng vẫn để ngỏ chờ xác nhận.
