# 02 — Tài liệu chuyên sâu phần Bài mảnh ghép / Điểm ghim, Bản đồ & CMS (`Hanoi Pins`)

> Tài liệu này mô tả cấu trúc dữ liệu bài viết (điểm ghim), ánh xạ với Google Sheets / Apps Script, luồng gửi bài `/dong-gop`, trang quản trị `/admin`, bản đồ `/ban-do` và tính năng gợi ý lộ trình Gemini AI của dự án **Hanoi Pins**.

---

## 1. Cấu trúc dữ liệu một bài viết (Điểm ghim / Mảnh ghép)

Mọi bản ghi từ Google Sheets khi đi qua `normalizeCmsPost(raw)` trong `src/services/cmsApi.js` được chuẩn hóa về dạng:

```js
{
  id: string,           // Mã tiếp nhận, ví dụ "MG-001"
  headline: string,     // Tiêu đề bài đăng (nếu rỗng tự fallback sang placeName)
  sapo: string,         // Đoạn dẫn ngắn (1–3 câu)
  placeName: string,    // Tên địa điểm
  address: string,      // Địa chỉ tại Hà Nội
  category: string,     // 1 trong 5 nhóm: "Ăn gì" | "Đi đâu" | "Chơi gì" | "Trốn phố" | "Góc Hà Nội"
  lat: number | null,   // Vĩ độ (latitude), ví dụ 21.0285
  lng: number | null,   // Kinh độ (longitude), ví dụ 105.8542
  story: string,        // Nội dung câu chuyện (hỗ trợ Markdown nhẹ: ##, ###, >, **, *)
  mediaUrl: string,     // Link ảnh (tự chuẩn hóa Google Drive sang lh3.googleusercontent.com/d/ID)
  author: string,       // Bút danh người đóng góp
  status: string,       // "Chờ duyệt" | "Đã xác minh" | "Đã lên web" | "Từ chối"
  editorNote: string,   // Ghi chú nội bộ của biên tập viên
  commentCount: number, // Số lượng bình luận đang hiển thị
  createdAt: string,    // Thời gian tiếp nhận
  updatedAt: string,    // Thời gian cập nhật gần nhất
}
```

### Ánh xạ Google Sheets (3 sheet trong bảng tính)
1. **Sheet `Đóng góp từ Web`:** Lưu toàn bộ bài gửi từ `/dong-gop` và trạng thái biên tập (`id`, `headline`, `sapo`, `placeName`, `address`, `category`, `lat`, `lng`, `story`, `mediaUrl`, `author`, `status`, `editorNote`, `createdAt`, `updatedAt`).
2. **Sheet `Bình luận`:** Lưu bình luận độc giả (`id`, `postId`, `nickname`, `content`, `status`: `"Hiển thị"` / `"Đã ẩn"`, `createdAt`).
3. **Sheet `Nhật ký Admin`:** Lưu lịch sử thao tác quản trị (`id`, `timestamp`, `actor`, `action`, `targetId`, `summary`, `details`).

> **Lưu ý quan trọng:** Tuyệt đối giữ nguyên tên cột Sheet, prefix mã `MG-xxx`, tên action trong `Code.gs` và giá trị 5 nhóm `category` để không làm gãy dữ liệu đang chạy.

---

## 2. Danh sách Endpoints & Actions (`src/services/cmsApi.js` & `src/services/sheets.js`)

Tất cả request đều gửi tới URL lưu trong `import.meta.env.VITE_SHEETS_WEBHOOK_URL` (bắt buộc kết thúc bằng `/exec`).

### 2.1. `GET` Requests (không gắn custom header để tránh CORS preflight)
- `fetchPublishedPosts({ forceRefresh })`:
  - `GET ${webhookUrl}` (thêm `&_t=${Date.now()}` khi `forceRefresh = true`).
  - Trả về `{ ok: true, items: [...] }` gồm các bài có trạng thái `"Đã lên web"`. Cache `sessionStorage` 60 giây (`hn_cms_published_v1`).
- `fetchComments(postId, { forceRefresh })`:
  - `GET ${webhookUrl}?type=comments&postId=${encodeURIComponent(postId)}`.
  - Trả về `{ ok: true, items: [...] }` gồm các bình luận đang `"Hiển thị"`. Cache `sessionStorage` 30 giây.

### 2.2. `POST` Requests (`Content-Type: text/plain;charset=utf-8`, `redirect: 'follow'`)
- **`submit` (`src/services/sheets.js` → `submitContributionToSheet`):**
  - Payload: `{ placeName, address, category, lat, lng, story, mediaUrl, author, consent }` (hoặc kèm `action: 'submit'` tùy phiên bản `Code.gs` hiện dùng — hiện `sheets.js` gửi trực tiếp JSON 9 trường trên).
  - Trả về `{ ok: true, id: "MG-xxx" }`.
- **`add_comment` (`submitComment`):** `{ action: 'add_comment', postId, nickname, content }`.
- **`list_admin` (`fetchAdminData`):** `{ action: 'list_admin', adminKey }` → trả về `{ ok: true, items, comments, logs }`.
- **`update_post` (`updateAdminPost`):** `{ action: 'update_post', adminKey, ...payload }` → cập nhật nội dung và đổi `status` (`"Đã xác minh"`, `"Đã lên web"`, `"Từ chối"`), tự xóa cache bài viết công khai.
- **`delete_post` (`deleteAdminPost`):** `{ action: 'delete_post', adminKey, id, reason }` → xóa bài và ghi nhật ký.
- **`moderate_comment` (`moderateAdminComment`):** `{ action: 'moderate_comment', adminKey, commentId, mode }` (`mode`: `'toggle'` hoặc `'delete'`).
- **`suggest_itinerary` (`suggestItinerary`):** `{ action: 'suggest_itinerary', query }` → gọi Gemini API phía Apps Script (có cache 6 tiếng phía server + `sessionStorage` phía client, danh sách model dự phòng khi quá tải).

---

## 3. Luồng hoạt động của từng phân hệ

### 3.1. Trang Đóng góp (`/dong-gop` — `src/pages/ContributePage.jsx`)
- **Biểu mẫu:** Tên địa điểm, phân loại (5 nhóm), địa chỉ + nút **Định vị địa chỉ** (gọi `geocodeFirstHanoiMatch` từ `src/services/gogoduk.js`), bản đồ mini **Leaflet** (`HanoiMap` cho phép click/kéo ghim để tinh chỉnh `lat`, `lng`), câu chuyện cá nhân, link ảnh/video (hỗ trợ upload ảnh trực tiếp lên **Cloudinary Unsigned** nếu đã cấu hình `VITE_CLOUDINARY_CLOUD_NAME` & `VITE_CLOUDINARY_UPLOAD_PRESET`, kèm biến đổi tối ưu `f_auto,q_auto` trên URL trả về — nếu chưa cấu hình vẫn nhập URL trực tiếp), bút danh và checkbox đồng ý bản quyền.
- **Xem trước bài báo:** Tích hợp nút xem trước ngay bằng `<ArticleView post={...} previewMode={true} />` trước khi bấm gửi.

### 3.2. Trang Quản trị (`/admin` — `src/pages/AdminPage.jsx`)
- **Xác thực:** Màn hình nhập mã PIN quản trị, xác thực trực tiếp qua `fetchAdminData(adminKey)` tới Apps Script (lưu tạm PIN trong `sessionStorage`, không hardcode PIN trong repo). Hỗ trợ mở thẳng một bài qua URL `/admin?id=MG-002`.
- **4 Tab điều hướng mượt (`layoutId="admin-view-tab"`):**
  1. **Bảng duyệt & Giả lập UI:** Bảng dữ liệu có lọc trạng thái, bấm dòng mở khung Split View (trái: Form biên tập + định vị lại GoGoDuk; phải: Live Preview bằng `<ArticleView previewMode={true} />` và `<EditorialPostCard isPreview={true} />`). Có các nút: **Lưu nháp / Xác minh** (`Đã xác minh`), **Đăng bài lên web** (`Đã lên web`), **Gỡ bài** (`Từ chối`), **Xóa bài** (có modal nhập lý do). Sau khi thao tác tự xóa cache và gọi `refreshPublishedPosts()` để website công khai cập nhật tức thì.
  2. **Nhật ký bài (Log):** Timeline/bảng lịch sử từ sheet `Nhật ký Admin`, lọc theo loại hành động & từ khóa.
  3. **Bình luận độc giả:** Danh sách bình luận kèm nút **Ẩn / Hiện** (`toggle`) và **Xóa** (`delete`).
  4. **Trang tính Google Sheets:** Nhúng trực tiếp bảng tính qua `<iframe>` (tự chuyển `/edit...` → `/edit?rm=minimal` từ `VITE_GOOGLE_SHEET_URL`, tự reload key khi Admin vừa sửa bài).
- **Auto-sync:** Tự đồng bộ lại khi cửa sổ trình duyệt quay lại focus/visible và hiển thị thời gian cập nhật gần nhất.

### 3.3. Trang Bản đồ (`/ban-do` — `src/pages/MapPage.jsx` & `src/components/HanoiMap.jsx`)
- **Engine hiển thị hiện tại:** **Leaflet (`leaflet`)** chạy thuần HTML/Raster trên tile OpenStreetMap (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`), áp bộ lọc CSS `.hanoi-editorial-map .leaflet-tile-pane { filter: grayscale(82%) brightness(1.04) contrast(0.95); }` và gọi `map.attributionControl.setPrefix(false)` để bỏ logo/cờ mặc định của Leaflet.
- **Lưu ý thứ tự tọa độ:** Leaflet dùng thứ tự **`[lat, lng]`** (tâm Hồ Hoàn Kiếm `[21.0285, 105.8542]`). Khi lấy `lat, lng` từ GoGoDuk hoặc Google Sheets, luôn truyền `[Number(lat), Number(lng)]`.
- **Ghim tùy biến:** Toàn bộ ghim dùng `L.divIcon` (chấm tròn màu theo 5 phân loại, ghim tìm kiếm, ghim đánh số lộ trình Gemini) — không dùng ảnh icon PNG mặc định của Leaflet để tránh vỡ đường dẫn khi build Vite.
- **Tìm kiếm địa chỉ (`src/services/gogoduk.js`):** Sử dụng GoGoDuk API (`VITE_GOGODUK_API_KEY`), tự bổ sung ngữ cảnh `"Hà Nội"`, cache kết quả trong `sessionStorage`, chỉ gọi khi người dùng chọn gợi ý hoặc nhấn Tìm/Enter, sau đó gọi `map.flyTo([lat, lng], 16)` và gợi ý các điểm ghim gần nhất.

### 3.4. Gợi ý lộ trình AI (`src/components/ItineraryResultPanel.jsx`)
- Gắn trên Hero Trang chủ (`src/pages/HomePage.jsx`) và mục Hành trình của `/kham-pha` (`src/pages/ExplorePage.jsx`).
- Khi người dùng nhập nhu cầu và nhấn **Tạo lộ trình** (hoặc chọn gợi ý nhanh), gọi `suggestItinerary(query)` qua Apps Script.
- Hiển thị khung lộ trình kèm danh sách chặng (`<ScrollReveal>`), gắn nhãn **"Có bài trên Hanoi Pins"** (kèm link `/cau-chuyen/:postId`) nếu `fromSite: true`, hoặc **"Gợi ý mở rộng"** (kèm nút Google Maps), và bản đồ mini Leaflet vẽ đường nối nét đứt `L.polyline(..., { color: '#BD2333', weight: 2, dashArray: '6, 6' })`.
