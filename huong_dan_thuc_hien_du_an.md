# Hướng dẫn thực hiện dự án — Hanoi Pins (Bản cập nhật mới nhất)

Tài liệu này là prompt và đặc tả đầy đủ để **Google Antigravity** (hoặc Codex) cập nhật, làm mới toàn bộ hệ thống nhận diện (Font chữ, Bảng màu), cấu trúc điều hướng rút gọn và toàn bộ nội dung chữ (UI Copy, Bài Longform, 5 bài cộng đồng, 11 địa điểm mẫu) cho website **Hanoi Pins**.

## Tóm tắt 5 thay đổi cốt lõi

- **Hệ thống nhận diện mới (Font & Màu):** Đổi font chính sang `Bricolage Grotesque` và font điểm nhấn trang trí sang `Praise`; cập nhật màu đường kẻ mảnh sang xanh rêu đậm `#004b3F` và màu nhấn đỏ sang `#D23F3D`.
- **Tinh gọn Điều hướng & Chuyên mục:** Rút menu chính trên Header còn `Khám phá | Câu chuyện`, nút CTA thành `Gửi gắm câu chuyện`, dropdown Khám phá và bộ lọc địa điểm còn `Đi đâu ăn gì | Đi đâu chơi gì`, và dropdown trang `/dong-gop` thành `Đi đâu ăn gì? / Đi đâu chơi gì? / Tâm sự Hà Nội`.
- **Tối giản Trang chủ:** Giữ thanh tìm kiếm Hero tập trung vào tìm `Địa điểm`, đổi nhãn "Bài viết đinh" thành `Bài viết nổi bật`, bỏ mục "Những Hành Trình Nhỏ" trên Trang chủ, đổi "Hà Nội Trong Mắt Tôi" thành `Hà Nội trong tôi`, và cập nhật dải CTA cuối trang thành `+Thêm ghim cho Hà Nội của bạn`.
- **Cập nhật toàn bộ bài Longform & Địa điểm mẫu:** Áp dụng nguyên văn bản biên tập lại của 4 nhịp bài `/cau-chuyen`, mô tả Audio/Video, và văn phong mới của Khu tập thể Kim Liên & Hồ Hoàn Kiếm.
- **Mở rộng Góc cộng đồng lên 5 bài:** Thay 3 bài mẫu cũ bằng bản viết lại mới (có chiều sâu và ngôi kể tự nhiên hơn) và bổ sung thêm **Bài 4 (Phố đi bộ Hồ Gươm — Bảo Trâm)** cùng **Bài 5 (Hàng xiên chiên mở đêm trước cổng trường Sư phạm — Thanh Hương)**.

---

## Yêu cầu thực thi cho Antigravity

Hãy cập nhật và làm mới toàn bộ giao diện nhận diện (Font chữ, Bảng màu), cấu trúc điều hướng rút gọn và toàn bộ nội dung chữ (Copy, Bài Longform, 5 bài cộng đồng, 11 địa điểm mẫu) cho phiên bản mới nhất của website **Hanoi Pins** dựa trên bộ hồ sơ biên tập chính thức dưới đây.

### QUY TẮC KỸ THUẬT BẮT BUỘC (KHÔNG ĐƯỢC PHÁ VỠ)

1. **Giữ nguyên 100% hạ tầng & tính năng đang chạy:**
   - Giữ nguyên bản đồ **OpenLayers** (không cờ), **GoGoDuk API** (định vị/tìm địa chỉ), **Cloudinary** (upload ảnh), **Google Sheets CMS / Apps Script** (`cmsApi.js`, mã PIN, bình luận, nhật ký).
   - Giữ nguyên bố cục đọc bài chuẩn báo điện tử 3 cột (kiểu VnExpress), thanh Header đổi màu động khi cuộn, Hero Trang chủ tràn viền, **góc vuông sắc nét (`rounded-none`)** và hệ thống animation cuộn 60fps (`ScrollReveal`).
   - **KHÔNG đổi 4 chuỗi khóa trạng thái Google Sheet:** `Chờ duyệt`, `Đã xác minh`, `Đã lên web`, `Từ chối`.
   - Các route cũ (`/ban-do`, `/kham-pha`, `/cau-chuyen`, `/cau-chuyen/:id`, `/dong-gop`, `/admin`) vẫn phải hoạt động bình thường (kể cả khi một số link đã được tinh gọn khỏi Header).
2. **Dọn sạch tên cũ & mã màu cũ:** Không còn sót chữ `"Hà Nội Mảnh Ghép"`, `"Hà Nội – Những mảnh ghép chưa kể"`, `"Hà Nội Trong Mắt Tôi"`, `"Mảnh ghép khác"`, font `"Pacifico"` hay màu cũ `#BD2333`.

---

### PHẦN 1: CẬP NHẬT HỆ THỐNG THIẾT KẾ (FONT & MÀU SẮC)

1. **Google Fonts (`index.html` & CSS):**
   - Nạp 2 font Google Fonts hỗ trợ đầy đủ tiếng Việt:
     - **`Bricolage Grotesque`** (weights: `400`, `400 italic`, `500`, `600`, `700`) — áp dụng làm font chính cho toàn bộ `html`, UI, menu, nút bấm, logo `Hanoi Pins`, tiêu đề Hero H1 `Hanoi Pins`, `h1`, `h2`, `h3`, `.font-serif-editorial`, `.font-article-serif`, và thân bài viết.
     - **`Praise`** (weight: `400`) — áp dụng cho class `.font-accent-script` (các dòng nhấn trang trí như `"Hà Nội của bạn"` ở dải CTA).
   - Gỡ bỏ `Pacifico` và `Be Vietnam Pro` nếu không còn dùng.

2. **Bảng màu thiết kế (`src/index.css` & toàn bộ component):**
   - `--bg-main`: `#FFFFFF` (Nền chính)
   - `--bg-subtle`: `#F7F7F5` (Nền phụ ấm: Footer, hộp chú thích ảnh, dải CTA, hộp cộng tác)
   - `--border-hairline`: `#004b3F` (Đường kẻ mảnh xanh rêu đậm cho viền 1px của Header, thẻ, input, đường phân cách — lưu ý dùng độ đậm/opacity tinh tế nếu cần để vẫn giữ nét mảnh sang trọng, không bị thô)
   - `--ink-primary`: `#1D1D1B` (Chữ chính)
   - `--ink-muted`: `#666660` (Chữ phụ)
   - `--accent-crimson`: `#D23F3D` (Màu nhấn Đỏ mới — thay thế toàn bộ `#BD2333` ở nút CTA, gạch chân active, breadcrumb chuyên mục, thanh tiến độ đọc, ghim bản đồ)
   - Chữ đọc bài (`Article Ink`): `#222222`
   - Chữ chú thích (`Caption Ink`): `#4F4F4F`
   - Chữ siêu dữ liệu (`Meta Ink`): `#757575`

---

### PHẦN 2: CẬP NHẬT METADATA, HEADER, FOOTER & COPY CÁC TRANG

#### 1. `index.html`
- `<title>`: `HANOI PINS | Mỗi điểm ghim, một câu chuyện.`
- `<meta name="description">`: `Hanoi Pins – Mỗi điểm ghim, một câu chuyện. Sản phẩm đa phương tiện và bản đồ khám phá Hà Nội từ góc nhìn đời thường.`

#### 2. Header & Footer (`Layout.jsx`)
- **Logo (Header, Mobile Drawer, Footer):** `Hanoi Pins` (font `Bricolage Grotesque`).
- **Menu chính Desktop (rút gọn còn 2 mục):** `Khám phá` | `Câu chuyện`
- **Dropdown dưới mục `Khám phá`:** `Đi đâu ăn gì` | `Đi đâu chơi gì` (bấm vào dẫn sang `/kham-pha` và tự kích hoạt đúng bộ lọc tương ứng).
- **Nút CTA bên phải Header:** `Gửi gắm câu chuyện` (dẫn tới `/dong-gop`).
- **Footer:**
  - Cột 1: Tên `Hanoi Pins` / Slogan `Mỗi điểm ghim, một câu chuyện.` / Mô tả: `Sản phẩm báo chí - kể chuyện đa phương tiện và cẩm nang khám phá Hà Nội từ góc nhìn đời thường.`
  - Cột 2 (`Chuyên mục`): `Hà Nội qua từng nhịp thở` (`/cau-chuyen`) | `Đi đâu ở Hà Nội?` (`/kham-pha`)
  - Cột 3 (`Phiên bản thử nghiệm (MVP)`): `Dữ liệu biên tập được lưu tại src/data/. Đóng góp từ bạn đọc được xác minh thủ công 3 bước trước khi xuất bản.`
  - Dòng bản quyền: `© 2026 Hanoi Pins.` | `Quản trị` (`/admin`)

#### 3. Trang chủ (`HomePage.jsx`)
- **Hero Banner (tràn viền, góc vuông):**
  - Dòng phụ viết hoa giãn cách trên Hero: `Mỗi điểm ghim, một câu chuyện.`
  - Tiêu đề chính H1 (`Bricolage Grotesque` trên nền ảnh Hồ): `Hanoi Pins`
  - Khối tìm kiếm: giữ gọn tập trung vào tìm **`Địa điểm`** (Placeholder: `Nhập tên phố, ngõ, địa điểm tại Hà Nội`, nút: `Tìm`, bấm vào chuyển sang `/ban-do` và định vị qua GoGoDuk).
  - Ghi chú ảnh góc dưới phải: `© Ảnh minh họa`
- **Khối 1 (Bài viết nổi bật):**
  - Nhãn: `Bài viết nổi bật`
  - Tiêu đề H2: `Hà Nội Qua Từng Nhịp Thở` | Link phải: `Đọc toàn bộ →`
  - Meta & Nút: `Phóng sự đa phương tiện` | `Mở bài Scrollytelling →` (bỏ dòng `7 phút đọc`).
  - Sapo lấy từ `flagshipStory` mới bên dưới.
- **Khối 2 (Tuyển chọn địa điểm):**
  - Nhãn: `Tuyển chọn địa điểm` | Tiêu đề H2: `Đi Đâu Ở Hà Nội?`
  - Bộ lọc nhóm: `Tất cả` | `Đi đâu ăn gì` | `Đi đâu chơi gì`
  - Nút cuối khối: `Xem toàn bộ 11 địa điểm →` (dẫn tới `/kham-pha`).
- *(Ẩn/bỏ khối "Những Hành Trình Nhỏ" khỏi Trang chủ theo cấu trúc mới — vẫn giữ file `journeys.js` trong repo để dự phòng nếu cần dùng sau).*
- **Khối 3 (Góc cộng đồng):**
  - Nhãn: `Góc cộng đồng` | Tiêu đề H2: `Hà Nội trong tôi` | Link phải: `Đọc tất cả →`
  - Ưu tiên hiển thị bài trạng thái `Đã lên web` từ Google Sheet trước, sau đó hiển thị 5 bài cộng đồng mẫu mới.
- **Dải CTA cuối trang (trước Footer):**
  - Dòng nhấn trang trí (font `Praise`): `Hà Nội của bạn`
  - Tiêu đề H2: `Bạn muốn chia sẻ những câu chuyện gắn liền với Hà Nội?`
  - Mô tả: `Chia sẻ địa điểm yêu thích và câu chuyện của cá nhân của bạn.`
  - Nút CTA: `+Thêm ghim cho Hà Nội của bạn` (dẫn tới `/dong-gop`).

#### 4. Trang Khám phá (`ExplorePage.jsx`)
- Nhãn: `Tuyển chọn địa điểm` | Tiêu đề H1: `Đi đâu ở Hà Nội?`
- Mô tả: `Mỗi địa điểm đều mang một câu chuyện của riêng nó, đều có khung giờ đẹp nhất để ghé thăm và đều có lý do để in sâu trong ký ức nhiều người.`
- Bộ lọc đồng bộ: `Tất cả` | `Đi đâu ăn gì` | `Đi đâu chơi gì`.
- Liên kết trên thẻ địa điểm: `Đọc câu chuyện →` | `Bản đồ`.

#### 5. Trang Đọc câu chuyện (`ArticleView.jsx`, `StoryDetailPage.jsx`, `CommentSection.jsx`)
- Breadcrumb: `Hà Nội trong tôi › [Phân loại]` (phân loại tô màu `#D23F3D`).
- Sidebar phải – Tiêu đề bài liên quan: `Những câu chuyện khác` (thay cho `Mảnh ghép khác`).
- Sidebar phải – Kêu gọi cộng tác: `Bạn cũng có một điểm ghim cho Hanoi Pins?` / `Hãy gửi câu chuyện và địa điểm quen thuộc của riêng bạn để tòa soạn biên tập và lan tỏa.` / `Gửi câu chuyện ngay →`.
- Giữ nguyên thanh công cụ trái, thanh tiến độ đọc (`#D23F3D`), hộp bản đồ mini và khu vực `Ý kiến`.

#### 6. Trang Đóng góp (`ContributePage.jsx`) & Quản trị (`AdminPage.jsx`)
- Trong `ContributePage.jsx`:
  - Trường 3 (Nhóm chuyên mục dropdown): đổi danh sách chọn thành 3 nhóm mới: `Đi đâu ăn gì?`, `Đi đâu chơi gì?`, `Tâm sự Hà Nội`.
  - Trường 6 (Bút danh): đổi placeholder thành `Ví dụ: Ngọc Mai (Sinh viên năm 2)`.
  - Đổi các chữ `"mảnh ghép"` trên giao diện nút/thông báo sang `"câu chuyện"` hoặc `"điểm ghim"` cho đồng bộ thương hiệu `Hanoi Pins`.
- Trong `AdminPage.jsx`:
  - Đồng bộ dropdown chọn chuyên mục thêm 3 nhóm mới (`Đi đâu ăn gì?`, `Đi đâu chơi gì?`, `Tâm sự Hà Nội`) nhưng vẫn hiển thị an toàn nếu bài cũ trong Google Sheet có nhãn cũ.

---

### PHẦN 3: CẬP NHẬT NGUYÊN VĂN NỘI DUNG BÀI LONGFORM (`/cau-chuyen` — `src/data/stories.js` & `StoriesPage.jsx`)

Cập nhật chính xác các nội dung đã biên tập lại sau đây:

- **Nhãn trên tiêu đề:** `Hà Nội qua từng nhịp thở | Longform`
- **Tiêu đề (H1):** `Hà Nội những ngày cuối năm – Một thành phố chậm lại?`
- **Lời dẫn (Sapo):** `Hành trình vi vu một ngày mùa đông Hà Nội từ sáu giờ sáng bên mặt hồ mù sương đến mười giờ đêm bên bếp than hồng nơi góc phố.`
- **Audio Track 1 – Mô tả:** `Ghi âm 06:30 | Tiếng còi xe, tiếng hàng quán buôn bán tấp nập, tiếng gió mùa thổi`
- **Audio Track 2:** giữ nguyên (`Tiếng rao đêm & gió sông Hồng cuối chiều` / `Ghi âm 17:15 | Âm thanh hiện trường cầu Long Biên & phố cổ`).

- **Nhịp 01 | Sáng sớm | Hồ Hoàn Kiếm & Phố Bát Đàn:**
  - Tiêu đề (H2): `Sương mỏng trên mặt hồ và hàng phở đầu ngày`
  - Đoạn 1: `Sáng mùa đông, mặt hồ Gươm phủ mờ những làn sương trắng. Sương giăng kín trên tán cây, sà xuống mặt đất và làm mờ cả những biển hiệu rực rỡ sắc màu.`
  - Đoạn 2: `Chúng tôi đi bộ một vòng Hồ Gươm rồi rẽ vào phố Bát Đàn theo tiếng réo gọi của dạ dày. Những hàng phở sớm đã sáng đèn, khói thơm bay nghi ngút. Tiếng bát đũa, tiếng trò chuyện của thực khách hòa vào không khí buổi sáng. Giữa cái lạnh mùa đông, được ngồi bên một bát phở nóng, húp thìa nước dùng đậm đà cũng đủ khiến người ta thấy ấm lòng.`
  - Chú thích ảnh: `Bát phở nghi ngút khói lúc sáu giờ rưỡi sáng trên phố Bát Đàn.`

- **Nhịp 02 | Đầu giờ chiều | Phố Phan Đình Phùng, Ba Đình:**
  - Tiêu đề (H2): `Nắng hanh rớt qua tán lá trên đường Phan Đình Phùng`
  - Đoạn 1: `Đến đầu giờ chiều, trời bắt đầu có nắng. Ánh nắng mùa đông không quá gắt, chỉ nhẹ nhàng chiếu xuống những hàng cây và dãy nhà cũ một màu ấm áp dịu dàng. Vượt qua buổi sáng se lạnh, con phố như trở nên sáng sủa và dễ chịu hơn.`
  - Đoạn 2: `Dưới tán sấu già, những bước chân dạo bộ dường như cũng nhỏ tiếng lại. Có cặp cha mẹ đưa con đi chơi, có đôi tình nhân thẹn thùng buổi đầu hẹn hò, có những cô bác ra công viên tập thể dục. Mỗi người mang theo một câu chuyện riêng, góp lại thành những khoảnh khắc bình dị, làm nên nét thân thuộc của Hà Nội trong một chiều đông.`
  - Chú thích ảnh: `Ánh nắng mùa đông đổ dài trên vỉa hè phủ lá sấu khô.`

- **Nhịp 03 | Chiều xuống | Cầu Long Biên, Sông Hồng:**
  - Tiêu đề (H2): `Khoảng lặng trên cầu Long Biên`
  - Đoạn 1: `Mùa đông, Hà Nội cũng chìm vào trời đêm sớm hơn. Bầu trời đã dần tối từ lúc bốn, năm giờ chiều. Đứng trên cầu nhìn ra xa, nền trời dần chuyển sang màu hổ phách pha xám. Những gánh hàng rau từ bãi giữa lặng lẽ đẩy xe lên dốc cầu, hòa vào dòng người tan ca trở về phía bên kia sông.`
  - Đoạn 2: `Mỗi khi có chuyến tàu chạy qua, những thanh sắt dưới chân lại rung lên, kéo theo âm thanh trầm đục vang vọng giữa khoảng không. Dòng người vẫn nối nhau qua lại, chẳng ai dừng chân quá lâu. Hà Nội giờ tan tầm vẫn đông đúc và vội vã, nhưng khi đứng trên cây cầu này, ngắm nhìn dòng sông và ánh chiều đang dần tắt, dường như mọi thứ cũng trở nên chậm rãi hơn đôi chút.`
  - Chú thích ảnh: `Dòng xe hối hả qua cầu khi mặt trời lặn dần.`

- **Nhịp 04 | Đêm muộn | Ô Quan Chưởng & Phố Hàng Chiếu:**
  - Tiêu đề (H2): `Chuyện chưa kể bên bếp than hồng.`
  - Đoạn 1: `Khi những cửa hàng ven phố lần lượt khép cửa, Hà Nội cũng dần khoác lên mình dáng vẻ khác của màn đêm. Ở những góc ngã tư, vài bếp than vẫn đỏ lửa, những bắp ngô nướng tỏa khói nghi ngút trong cái lạnh cuối năm. Bên cạnh là mấy chiếc ghế nhựa thấp, một ấm trà nóng và đôi ba câu chuyện chưa có hồi kết. Ánh lửa bập bùng hắt lên những gương mặt đã nhuốm màu thời gian, khiến góc phố nhỏ bỗng trở nên ấm áp lạ thường.`
  - Đoạn 2: `Đêm Hà Nội có lẽ chẳng cần điều gì quá đặc biệt để khiến người ta nhớ mãi. Đôi khi, chỉ là mùi ngô nướng thơm lừng trong gió lạnh, tiếng người trò chuyện bên vỉa hè hay ánh đèn vàng hắt xuống con phố đã thưa người. Những điều bình dị ấy cứ âm thầm ở lại, góp nhặt thành ký ức về một Hà Nội thân quen. Rồi đêm sẽ qua, phố lại sáng đèn vào buổi sớm mai, và thành phố tiếp tục những ngày cuối năm với nhịp sống vốn có của mình.`
  - Chú thích ảnh: `Ánh đèn vàng bao phủ con phố tĩnh mịch khi đêm xuống.`

- **Video ngắn:**
  - Tiêu đề: `Phố phường ngày giáp Tết.`
  - Mô tả: `Hà Nội chuyển mình từ ánh chiều tà ấm áp đến những ánh đèn rực rỡ trong trời đêm.`

---

### PHẦN 4: CẬP NHẬT GÓC CỘNG ĐỒNG "HÀ NỘI TRONG TÔI" — ĐẦY ĐỦ 5 BÀI (`src/data/stories.js`)

- **Tiêu đề & Mô tả khối `#cong-dong`:**
  - Nhãn: `Góc chia sẻ cộng đồng` | Tiêu đề: `Hà Nội Trong Tôi`
  - Mô tả: `Mỗi người đều cất giữ một Hà Nội của riêng mình - đó là quán chè nhỏ nơi đầu ngõ, là bậc thềm ven hồ hay một góc phố thân quen vẫn thường ghé qua mỗi chiều tan tầm.`

#### Bài 1 — Quán chè nóng ngõ Chợ Khâm Thiên
- **Meta:** `Quán ăn sinh viên | Đống Đa | 3 phút | Minh Anh (Sinh viên năm 3)`
- **Trích đoạn:** `Sau buổi hẹn hò đầu tiên ở một quán đồ Tây, anh chở mình về rồi đột nhiên mình đòi ăn chè. Bát chè sắn nóng giữa tháng 12 ấy đã kéo chúng mình lại gần nhau hơn, cũng làm mình yêu Hà Nội hơn.`
- **Nội dung đầy đủ (giữ đủ 3 đoạn xuống dòng rõ ràng):**

> Mùa đông đầu tiên ở Hà Nội, mình vẫn chưa quen với những buổi chiều mưa phùn, lạnh buốt và tối rất nhanh. Cũng trong mùa đông ấy, mình gặp anh – một người đến từ tỉnh khác, cũng mang theo những bỡ ngỡ của ngày đầu xa nhà. Có lẽ Hà Nội chính là Nguyệt lão se duyên cho chúng mình cũng nên.
>
> Mình còn nhớ buổi hẹn hò đầu tiên, anh đưa mình đến một nhà hàng đồ Tây. Vì giá cả khá cao so với túi tiền sinh viên, mình vừa ngại vừa xót tiền anh nên chẳng dám ăn nhiều. Sau đó, hai đứa đi dạo và trò chuyện mãi đến khi bụng mình đã đói meo. Đi ngang qua chợ Khâm Thiên, thấy hàng chè còn mở, mình liền rủ anh ghé vào. Bà chủ niềm nở, nồi chè nghi ngút khói, bát chè sắn nóng hổi thơm mùi gừng. Giữa cái lạnh tháng Mười Hai, hai đứa ngồi cạnh nhau, kể những câu chuyện chẳng đầu chẳng cuối. Những ngại ngùng ban đầu dường như tan biến cả, chỉ còn lại tiếng cười rất đỗi tự nhiên.
>
> Ba năm trôi qua, chúng mình vẫn thỉnh thoảng trở lại quán chè năm ấy. Bát chè sắn có lẽ chẳng phải điều gì đặc biệt, nhưng lại cất giữ một kỷ niệm thật đẹp của tình đầu. Mình cũng yêu Hà Nội hơn từ những điều giản dị như thế – bởi ở thành phố này, mình không chỉ tìm thấy một người thương, mà còn tìm thấy cảm giác thân thuộc trong những ngày xa nhà.

- **Lý do giới thiệu:** `Hà Nội không chỉ là nơi bắt đầu cho ước mơ, cho mưu sinh, mà còn là nơi bắt đầu cho tình yêu.`

#### Bài 2 — Bậc thềm đá bên hồ Trúc Bạch
- **Meta:** `Góc ngắm hoàng hôn | Ba Đình | 4 phút | Hoàng Nam (Kỹ sư phần mềm)`
- **Trích đoạn:** `Mỗi lần công việc quá tải, mình lại chạy xe ra đoạn bậc thềm nhìn sang phía đường Thanh Niên lúc năm giờ chiều, ngồi đó ngắm hết hoàng hôn, để cho gió lộng mặt hồ thổi bay hết những điều đang đè nén trong đầu.`
- **Nội dung đầy đủ (3 đoạn):**

> Hà Nội đã chứng kiến 7 năm cuộc đời tôi, từ lúc còn là thằng sinh viên năm nhất chập chững lên Thủ đô đến giờ là thằng kỹ sư ngày ngày cắm cọc trên ghế gõ code. Bảy năm ấy có những ngày vui đến mức chỉ muốn kéo dài mãi, cũng có những lúc công việc, cuộc sống dồn dập khiến tôi chẳng biết phải bắt đầu tháo gỡ từ đâu.
>
> Những ngày bộn bề quá, tôi thường tự thưởng cho mình một buổi chiều ở góc hồ Trúc Bạch, đoạn ít hàng quán. Chẳng cần đồ uống gì cầu kỳ, chỉ cần mua cốc trà đá rồi ngồi nhìn những chiếc thuyền vịt neo sát bờ, ngắm ánh nắng cuối ngày hắt lên hàng liễu và để gió hồ khẽ lùa qua. Có những lúc mệt quá, buồn quá mà chẳng thiết tha gì nữa, tôi cứ ngồi lặng yên như thế, để cho não bộ trống rỗng. Giữa thành phố rộng lớn và náo nhiệt, góc hồ quen thuộc ấy dường như thu cả thế giới lại vừa bằng một hơi thở sâu.
>
> Chốn nhỏ bên hồ đó đã thành một chốn neo cho tâm hồn già cỗi của tôi, thành một góc Hà Nội mà tôi giữ riêng cho mình.

- **Lý do giới thiệu:** `Một khoảng trống miễn phí và yên bình ngay giữa trung tâm thành phố.`

#### Bài 3 — Quán cà phê gác xép Trần Quốc Toản
- **Meta:** `Quán cà phê quen | Hoàn Kiếm | 4 phút | Thu Hà (Biên tập viên tự do)`
- **Trích đoạn:** `Quán khá yên tĩnh, không bị ảnh hưởng nhiều bởi tiếng xe ngoài đường, mọi người đến đây cũng đều có ý thức giữ trật tự. Tôi thường chọn một chỗ ngồi quen thuộc, gọi đồ uống rồi bắt đầu làm việc. Có hôm ngồi từ đầu giờ chiều đến tận tối, tôi hoàn thành được kha khá bản thảo. Dần dần, nơi này trở thành địa điểm quen thuộc mỗi khi tôi cần tìm một chỗ yên tĩnh để tập trung.`
- **Nội dung đầy đủ:**

> Cầu thang dẫn lên gác xép hơi dốc và hẹp, vì thế quán ít khi đông khách vãng lai. Tôi thích cái vẻ vắng vẻ ấy, nhất là vào những buổi sáng thứ Tư. Khi ấy, bác chủ quán thường mở hé cánh cửa gỗ, để một chút gió lạnh len qua khe cửa, mang theo cả âm thanh phố xá bên ngoài. Tôi chọn chiếc bàn quen thuộc, gọi một ly nâu nóng rồi thong thả ngồi nhâm nhi. Hơi cà phê ấm quyện trong mùi gỗ cũ, bên ngoài nắng sớm khẽ chạm lên những ô cửa. Có hôm tôi mang theo sách, có hôm lại mở máy tính làm việc, cũng có khi chẳng làm gì, chỉ ngồi nhìn người qua lại dưới phố. Hai tiếng đồng hồ trôi qua thật nhẹ nhàng, không ai giục giã, cũng chẳng có điều gì phải vội. Quán nhỏ ấy cứ thế trở thành một phần quen thuộc của Hà Nội trong tôi, là nơi tôi tìm đến để tận hưởng chút bình yên của riêng mình.

- **Lý do giới thiệu:** `Không gian giữ được sự tĩnh lặng hiếm hoi giữa những con phố ngày càng ồn ào.`

#### Bài 4 (THÊM MỚI) — Phố đi bộ Hồ Gươm
- **Meta:** `Điểm check-in | Phố đi bộ Hồ Gươm | 3 phút | Bảo Trâm (Sinh viên năm 2)`
- **Tọa độ gợi ý:** `21.0285, 105.8542` (Phố đi bộ Hồ Gươm, Hoàn Kiếm)
- **Trích đoạn:** `Mỗi lần cùng bạn bè dạo chơi trên con phố này, mình lại thấy Hà Nội đáng yêu hơn một chút.`
- **Nội dung đầy đủ (2 đoạn):**

> Mỗi lần không biết đi đâu, bọn mình lại rủ nhau ra phố đi bộ Hồ Gươm. Chẳng cần kế hoạch gì, chỉ đơn giản là đi một vòng quanh hồ, ngắm dòng người tấp nập và nhìn bầu trời chuyển dần từ trong xanh, ngập nắng sang sắc hoàng hôn nhạt màu. Những ngày cuối tuần, Hồ Gươm lúc nào cũng đông nghịt người. Có người từ khắp mọi miền đất nước, có cả những vị khách nước ngoài tìm đến để tham quan và lưu lại vài tấm ảnh ở địa điểm nổi tiếng của Thủ đô. Giữa dòng người ấy, mình bắt gặp những nàng thơ trong tà áo xinh xắn, những nhóm bạn ríu rít tạo dáng bên hồ.
>
> Hôm ấy, bọn mình cũng có một tấm ảnh chung bên dòng chữ “Tôi yêu Hà Nội”, được một cô khách du lịch chụp giúp. Tấm ảnh rất đẹp, không chỉ bởi khung cảnh Hồ Gươm mà còn vì nụ cười rạng rỡ của cả nhóm. Nhìn dòng người nối nhau dạo bước, mình chợt nhận ra Hà Nội là nơi gặp gỡ của biết bao vùng miền, văn hóa và những câu chuyện khác nhau. Nhờ có thành phố này, mình mới gặp được những người bạn dễ thương đến từ ba miền đất nước, cùng nhau trải qua những ngày tháng sinh viên và có thêm thật nhiều kỷ niệm đẹp. Từng có lúc mình sợ hãi, chẳng muốn đến Hà Nội, vậy mà sau một thời gian gắn bó, mình lại thấy thành phố này đáng yêu theo một cách rất riêng. Có lẽ, tình yêu Hà Nội cũng bắt đầu từ những cuộc gặp gỡ và khoảnh khắc giản dị như thế.

- **Lý do giới thiệu:** `Một địa điểm check-in quen thuộc, lưu giữ những khoảnh khắc vui vẻ bên bạn bè và là nơi bắt nguồn tình yêu Hà Nội.`

#### Bài 5 (THÊM MỚI) — Hàng xiên chiên mở đêm trước cổng trường Sư phạm
- **Meta:** `Ẩm thực đường phố | Khu vực cổng trường đại học | 3 phút | Thanh Hương (Sinh viên)`
- **Tọa độ gợi ý:** `21.0378, 105.7834` (Cổng Trường ĐH Sư phạm Hà Nội, 136 Xuân Thủy, Cầu Giấy)
- **Trích đoạn:** `Cao lương mĩ vị cũng không khiến mình hạnh phúc bằng lúc ngồi nhâm nhi xiên chiên cùng bạn bè, rì rầm trò chuyện lúc 2 giờ đêm.`
- **Nội dung đầy đủ (3 đoạn):**

> Những đêm khó ngủ, mình thường rủ bạn chạy xe dạo quanh phố phường, rồi ghé vào hàng xiên chiên của hai cô chú ở cổng Trường Đại học Sư phạm. Quán chẳng có biển hiệu nổi bật, chỉ là một chiếc xe đẩy với những khay cá viên, xúc xích, nem chua và vài chiếc bàn ghế nhựa thấp được xếp gọn bên lề đường. Cô chú lúc nào cũng tất bật bên chảo dầu nóng, những xiên đồ ăn vừa chiên xong vẫn còn nghi ngút khói.
>
> Những tối cuối thu sang đông, khi gió bắt đầu se lạnh, bọn mình lại mỗi đứa chọn vài xiên yêu thích, gọi thêm cốc trà tắc rồi ngồi ríu rít chuyện trò. Chuyện học hành, thi cử, chuyện bạn bè, đôi khi chẳng có chủ đề gì cụ thể mà vẫn cười mãi không thôi. Đêm muộn, phố phường cũng thưa xe hơn, không còn cảnh chen chúc hay tiếng còi inh ỏi. Ngồi bên hàng xiên nhỏ, cảm nhận làn gió lạnh khẽ chạm vào da, mình thấy Hà Nội lúc này thật khác với vẻ vội vã ban ngày.
>
> Có lẽ những xiên đồ ăn bình dân ấy chẳng có gì đặc biệt, nhưng lại trở thành một phần ký ức mà mình sẽ nhớ mãi về thời sinh viên. Và cũng từ những đêm như thế, mình nhận ra Hà Nội không bao giờ thực sự ngủ. Khi nhiều người đã trở về nhà nghỉ ngơi, vẫn có những cô chú lặng lẽ bên hàng quán, tiếp tục mưu sinh dưới ánh đèn đường. Một Hà Nội về đêm yên ắng, có chút se lạnh, có những cuộc gặp gỡ thân quen và cả những nhịp đời vẫn âm thầm tiếp diễn.

- **Lý do giới thiệu:** `Một góc ăn vặt bình dân gắn với đời sống sinh viên, nơi lưu giữ những cuộc trò chuyện và kỷ niệm đặc biệt với Hà Nội.`

---

### PHẦN 5: CẬP NHẬT KHO 11 ĐỊA ĐIỂM MẪU (`src/data/places.js`)

1. **Phân nhóm lại toàn bộ 11 địa điểm mẫu sang 2 chuyên mục lọc mới** để khớp với bộ lọc `Đi đâu ăn gì` và `Đi đâu chơi gì`:
   - **`Đi đâu ăn gì`** (3 địa điểm): Phở Gia Truyền Bát Đàn, Cà phê Giảng (Ngõ Nguyễn Hữu Huân), Bánh đúc nóng Ngõ 8 Lê Ngọc Hân.
   - **`Đi đâu chơi gì`** (8 địa điểm): Cầu Long Biên & Bãi giữa Sông Hồng, Phố Phan Đình Phùng, Phố Sách Hà Nội 19/12, Bảo tàng Mỹ thuật Việt Nam, Bán đảo Ngũ Xã & Hồ Trúc Bạch, Khu tập thể Kim Liên, Ô Quan Chưởng & Phố Hàng Chiếu, Hồ Hoàn Kiếm – Vườn hoa Lý Thái Tổ.
2. **Cập nhật nguyên văn 2 địa điểm đã được biên tập lại:**
   - **Địa điểm 9 — Khu tập thể Kim Liên (`shortStory`):** `Giữa những khoảng sân rợp bóng xà cừ, cầu thang lộ thiên dẫn lên các căn hộ nhỏ với giàn hoa giấy và những dây phơi quần áo đung đưa trong gió. Nắng len qua kẽ lá, phủ xuống sân một vẻ bình yên rất Hà Nội xưa.`
   - **Địa điểm 11 — Hồ Hoàn Kiếm – Vườn hoa Lý Thái Tổ:**
     - `shortStory`: `Trước khi phố phường bắt đầu đông đúc, mặt hồ đã rộn ràng tiếng bước chân người chạy bộ, tiếng quạt thái cực quyền và thoảng mùi hương những bồn hoa quanh hồ.`
     - `fullNote`: `Hồ Gươm vốn là điểm đến quen thuộc của du khách, nhưng vào sáu giờ sáng mùa đông, nơi đây lại mang một dáng vẻ rất khác: bình dị, yên ả và gần gũi với nhịp sống thường ngày của người Hà Nội.`
   - Các địa điểm còn lại giữ nguyên nội dung hiện có.

---

### PHẦN 6: KIỂM TRA & BÁO CÁO

1. Quét toàn bộ thư mục `src/` và `index.html` để chắc chắn không còn sót tên cũ, font cũ hay mã màu `#BD2333`.
2. Chạy `npm run build` và mở `npm run preview` bằng `/browser` kiểm tra kỹ cả Desktop & Mobile:
   - Font `Bricolage Grotesque` & `Praise` hiển thị đúng dấu tiếng Việt.
   - Màu nhấn `#D23F3D` và đường kẻ mảnh `#004b3F` hài hòa, thanh thoát, không bị thô.
   - Header chỉ còn `Khám phá` (`Đi đâu ăn gì`, `Đi đâu chơi gì`), `Câu chuyện` và nút `Gửi gắm câu chuyện`.
   - Trang `/cau-chuyen` hiển thị đủ nội dung Longform mới và đầy đủ 5 bài cộng đồng (kể cả Bài 4 & Bài 5 mới thêm) với các đoạn xuống dòng rõ ràng.
   - Bản đồ OpenLayers, GoGoDuk và Google Sheet CMS không lỗi Console.

> **Ghi chú tài nguyên ảnh:** Với Bài 4 (Phố đi bộ Hồ Gươm) và Bài 5 (Hàng xiên chiên cổng trường Sư phạm) mới thêm, có thể tạm gắn ảnh Hồ Gươm / phố đêm có sẵn trong dự án rồi thay bằng ảnh chụp thật của nhóm hoặc link Cloudinary sau khi hoàn thiện.
