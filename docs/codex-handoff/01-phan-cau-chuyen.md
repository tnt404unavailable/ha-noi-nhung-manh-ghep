# 01 — Tài liệu chuyên sâu phần Câu chuyện & Trang đọc bài (`Hanoi Pins`)

> Tài liệu này mô tả chi tiết kiến trúc giao diện, luồng dữ liệu, animations và các file mã nguồn liên quan đến trang đọc bài `/cau-chuyen/:id` và trang bài đinh `/cau-chuyen` của dự án **Hanoi Pins** (*Mỗi điểm ghim, một câu chuyện.*).

---

## 1. Tổng quan các route & file mã nguồn liên quan

| Route / Thành phần | Đường dẫn file | Vai trò |
| :--- | :--- | :--- |
| Route chi tiết bài viết `/cau-chuyen/:id` | `src/pages/StoryDetailPage.jsx` | Tìm bài viết theo `id` từ `usePublishedPosts()`, tự gọi `refresh()` nếu chưa có trong cache, truyền xuống `ArticleView`. |
| Component hiển thị bài viết dùng chung | `src/components/ArticleView.jsx` | Layout báo điện tử 3 cột (chuẩn VnExpress tinh giản), hỗ trợ `previewMode` 1 cột cho `/admin` và `/dong-gop`. |
| Khu vực bình luận độc giả ("Ý kiến") | `src/components/CommentSection.jsx` | Đọc/gửi bình luận theo `postId` qua `cmsApi`, sắp xếp `Mới nhất` / `Cũ nhất`, lưu nickname vào `localStorage`, cooldown 15s. |
| Bản đồ mini trong Sidebar | `src/components/HanoiMap.jsx` | Hiển thị vị trí điểm ghim bằng **Leaflet** (`L.map`), `mode="preview"`, `lazy={true}`, tắt cờ mặc định Leaflet (`setPrefix(false)`). |
| Hiệu ứng xuất hiện khi cuộn 60fps | `src/components/ScrollReveal.jsx` | `IntersectionObserver` + CSS `translate3d(0, 14px, 0)` & `opacity`, chạy 1 lần (`once: true`), tôn trọng `prefers-reduced-motion`. |
| Trang bài đinh Longform `/cau-chuyen` | `src/pages/StoriesPage.jsx` | Hiển thị bài flagship *"Hà Nội những ngày cuối năm – Một thành phố chậm lại?"*, `AudioPlayer` (không autoplay) và góc cộng đồng. |
| Trình phát âm thanh hiện trường | `src/components/AudioPlayer.jsx` | Phát file `.wav` trong `public/audio/` (không tự động phát). |
| Context & Hook bài viết công khai | `src/context/PostsContext.jsx`, `src/hooks/usePublishedPosts.js` | Quản lý danh sách bài có trạng thái `"Đã lên web"` từ Google Apps Script. |
| CSS nền & Typography | `src/index.css`, `index.html` | Font `Be Vietnam Pro` (`400, 500, 600, 700` + `400 italic`) và `Pacifico` (điểm nhấn thương hiệu). |

---

## 2. Kiến trúc Component dùng chung `ArticleView` (`src/components/ArticleView.jsx`)

### 2.1. Props chính
```jsx
<ArticleView
  post={post}                 // Object bài viết đã chuẩn hóa bởi normalizeCmsPost()
  relatedPosts={posts}        // Mảng bài viết công khai để lọc khối "Mảnh ghép khác"
  previewMode={false}         // true khi nhúng trong /admin hoặc /dong-gop
/>
```

### 2.2. Thanh tiến độ đọc (`Reading Progress Bar`)
- Chỉ hiển thị khi `!previewMode`.
- Vị trí: bám sát mép dưới Header cố định (`fixed top-16 left-0 right-0 h-[2px] z-40 pointer-events-none`).
- Thành phần bên trong là thanh màu đỏ son `#BD2333` có `origin-left`.
- Cơ chế cập nhật: lắng nghe sự kiện `scroll` (`{ passive: true }`) và cập nhật trực tiếp `progressBarRef.current.style.transform = scaleX(ratio)` bên trong `window.requestAnimationFrame` — **tuyệt đối không gọi `setState` theo từng pixel cuộn**.

### 2.3. Bố cục lưới 3 cột trên Desktop (`previewMode = false`)
Khung bọc ngoài: `max-w-[1140px] mx-auto px-4 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-[48px_minmax(0,680px)_300px] gap-8 lg:gap-10 justify-center items-start`.

1. **Cột trái — Thanh tiện ích bám dọc (`Sticky Left Rail`, `w-12`, ẩn trên mobile `hidden lg:flex sticky top-24`):**
   - Nút **Quay lại** (`/cau-chuyen`).
   - Nút **Sao chép liên kết** (kèm toast *"Đã sao chép liên kết"*).
   - Nút **Cuộn tới phần Ý kiến** (kèm badge số lượng `liveCommentCount` nếu `> 0`, cuộn mượt tới `#article-comments`).
   - Bộ nút **Chỉnh cỡ chữ** (`A-` / `A+`): chuyển đổi giữa 3 mức `16px`, `18px` (mặc định), `20px` và lưu vào `localStorage` (`hn_article_font_size_v1`).

2. **Cột giữa — Nội dung bài viết chính (`max ~680px`):**
   - **Thanh Meta đầu bài:** Trái là Breadcrumb `Hà Nội trong mắt tôi › [Phân loại]` (màu `#BD2333`, bấm để sang `/kham-pha?cat=...`); phải là ngày giờ định dạng tiếng Việt chuẩn báo chí (`Thứ ..., dd/mm/yyyy, hh:mm (GMT+7)`).
   - **Tiêu đề (`<h1>`):** Dùng `.font-article-serif` (`Be Vietnam Pro` bold `700`), `text-[26px] sm:text-[32px] leading-[1.3] text-[#222222]`.
   - **Lời dẫn (Sapo):** `text-[18px] leading-[1.6]`, mở đầu bằng tên quận/phường trích từ `post.address` (hoặc mặc định `HÀ NỘI`) in đậm + ` — ` + `sapo`.
   - **Ảnh minh họa & Hộp chú thích:** Bọc trong `<ScrollReveal>` (khi `!previewMode`), ảnh tỷ lệ `aspect-[16/10]` (`loading="lazy" decoding="async"`), có fallback về `/images/stock/hanoi-old-quarter.jpg` nếu lỗi ảnh; ngay dưới là `<figcaption>` nền `#F7F7F5` hiển thị tên địa điểm, địa chỉ và `Ảnh: [author]`.
   - **Thân bài (`renderStoryBlocks`):** Hỗ trợ Markdown nhẹ:
     - `## ...` → `<h2>`
     - `### ...` → `<h3>`
     - `> ...` → `<blockquote>` (viền trái `3px solid #BD2333`, nền `#F7F7F5`, chữ nghiêng; bọc `<ScrollReveal>` khi `!previewMode`)
     - `**đậm**`, `*nghiêng*`
   - **Chữ ký tác giả (Byline):** Căn phải, in đậm (`text-right font-bold text-[16px] mt-6`).
   - **Thanh chân bài & Tags:** Nút Quay lại, Sao chép liên kết, `A-`/`A+` (hiển thị đầy đủ trên mobile) và danh sách `Tags:` (`category`, `placeName`, `districtPrefix`).
   - **Khu vực Ý kiến (`CommentSection`):**
     - Khi `previewMode = true`: chỉ hiển thị dòng ghi chú mảnh *"Khu vực bình luận độc giả sẽ hiển thị sau khi bài được xuất bản."*
     - Khi `previewMode = false`: render `<CommentSection postId={post.id} onCountChange={setLiveCommentCount} />`.

3. **Cột phải — Sidebar biên tập bám dọc (`w-[300px]`, `lg:sticky lg:top-24`, ẩn khi `previewMode = true`):**
   - **Thẻ Địa điểm & Bản đồ mini:** Bọc `<ScrollReveal>`, hiển thị `placeName`, `address`, `<HanoiMap places={[]} searchPin={mapPin} mode="preview" lazy={true} heightClass="h-[200px]" />` và nút *"Chỉ đường trên Google Maps"*.
   - **Khối "Mảnh ghép khác":** Bọc `<ScrollReveal delay={60}>`, ưu tiên tối đa 5 bài cùng chuyên mục từ `relatedPosts`, ảnh thumbnail `aspect-[3/2]` (`loading="lazy" decoding="async"`), tiêu đề `line-clamp-3` và số bình luận nếu `> 0`.
   - **Hộp kêu gọi cộng tác:** Nền `#F7F7F5`, mời bạn đọc gửi điểm ghim cho **Hanoi Pins** dẫn tới `/dong-gop`.

### 2.4. Chế độ `previewMode = true`
- Rút gọn khung ngoài về 1 cột giữa `max-w-[680px] mx-auto px-5 py-6`, ẩn Left Rail và Right Sidebar để vừa khít khung chia đôi của `/admin` và khung xem trước của `/dong-gop`.
- Nếu bài có tọa độ hợp lệ (`lat`, `lng`), bản đồ mini Leaflet vẫn được render gọn ngay cuối bài bên trong cột giữa.

---

## 3. Khu vực Bình luận (`src/components/CommentSection.jsx`)

- **Tải dữ liệu:** `fetchComments(postId)` gọi `GET ${VITE_SHEETS_WEBHOOK_URL}?type=comments&postId=...` (cache `sessionStorage` 30 giây).
- **Gửi bình luận:** `submitComment({ postId, nickname, content })` gọi `POST` (`Content-Type: text/plain;charset=utf-8`) với `{ action: 'add_comment', postId, nickname, content }`.
- **Ràng buộc & UX:**
  - `nickname`: 2–40 ký tự, tự động lưu vào `localStorage` (`hn_reader_nickname_v1`).
  - `content`: 2–600 ký tự, có bộ đếm ký tự.
  - Cooldown 15 giây sau mỗi lần gửi thành công; chèn bình luận mới ngay lên đầu danh sách với `AnimatePresence` + `motion.li`.
  - Hỗ trợ tab sắp xếp **"Mới nhất"** / **"Cũ nhất"** (gạch chân đỏ son `#BD2333`).
