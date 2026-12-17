export const flagshipStory = {
  id: 'ha-noi-nhung-ngay-cuoi-nam',
  title: 'Hà Nội những ngày cuối năm – Một thành phố chậm lại?',
  subtitle:
    'Theo chân một ngày mùa đông từ sáu giờ sáng bên mặt hồ mù sương đến mười giờ đêm bên bếp than hồng góc phố.',
  author: 'Nhóm biên tập Hà Nội Mảnh Ghép',
  publishedAt: '17 Tháng 12, 2026',
  readTime: '7 phút đọc',
  coverImage: '/images/stock/hoan-kiem-lake.jpg',
  audioTracks: [
    {
      id: 'morning-street',
      title: 'Phố sáng mùa đông quanh Hồ Gươm & Bát Đàn',
      context: 'Ghi âm 06:30 | Tiếng chuông xe đạp, bước chân và hơi gió đầu ngày',
      duration: '0:12',
      src: '/audio/tieng-pho-sang-som.wav',
    },
    {
      id: 'winter-afternoon',
      title: 'Tiếng rao đêm & gió sông Hồng cuối chiều',
      context: 'Ghi âm 17:15 | Âm thanh hiện trường cầu Long Biên & phố cổ',
      duration: '0:12',
      src: '/audio/chieu-dong-long-bien.wav',
    },
  ],
  videoClip: {
    title: 'Nhịp thở phố phường những ngày giáp Tết',
    caption:
      'Khung hình ghi lại sự chuyển dịch ánh sáng từ chiều muộn đến khi phố lên đèn ở khu vực Hoàn Kiếm – Long Biên.',
    poster: '/images/stock/long-bien-dusk.jpg',
    duration: '00:45',
  },
  slices: [
    {
      id: 'slice-1',
      label: 'Buổi sáng mùa đông',
      title: 'Gánh hàng hoa và hơi nước từ nồi phở sáu giờ sáng',
      image: '/images/stock/hanoi-street-vendor.jpg',
      caption: 'Nhịp mưu sinh lặng lẽ bắt đầu trước khi phố bật đèn giao thông.',
    },
    {
      id: 'slice-2',
      label: 'Hàng cây',
      title: 'Nắng hanh rớt qua tán sấu già trên phố Phan Đình Phùng',
      image: '/images/stock/hanoi-tree-street.jpg',
      caption: 'Khoảng lặng giữa giờ trưa khi lá khô rơi đầy vỉa hè.',
    },
    {
      id: 'slice-3',
      label: 'Phố đêm',
      title: 'Ánh đèn vàng trên cầu Long Biên và ngõ nhỏ phố cổ',
      image: '/images/stock/long-bien-night.jpg',
      caption: 'Thành phố thu nhỏ lại bên bếp than hồng và tách trà nóng.',
    },
  ],
  chapters: [
    {
      id: 'chuong-1',
      time: '06:30',
      label: 'Nhịp 01 | Sáng sớm',
      title: 'Sương mỏng trên mặt hồ và hàng phở đầu ngày',
      placeName: 'Hồ Hoàn Kiếm & Phố Bát Đàn',
      coords: [21.031, 105.849],
      image: '/images/stock/pho-beef.jpg',
      imageCaption: 'Bát phở nghi ngút khói lúc sáu giờ rưỡi sáng trên phố Bát Đàn.',
      paragraphs: [
        'Cuối năm, Hà Nội thức dậy chậm hơn thường lệ khoảng nửa tiếng. Lớp sương mỏng từ mặt Hồ Gươm tràn nhẹ lên vỉa hè Đinh Tiên Hoàng, làm mờ đi những biển hiệu rực rỡ.',
        'Rẽ vào phố Bát Đàn, hàng phở đã đỏ lửa từ tờ mờ sáng. Trong cái lạnh 14 độ, chẳng ai vội vàng lướt điện thoại; mọi người đứng sát bên nhau hơn, hít hà mùi hồi quế và chờ hơi ấm lan từ lòng bàn tay.',
      ],
    },
    {
      id: 'chuong-2',
      time: '14:00',
      label: 'Nhịp 02 | Đầu giờ chiều',
      title: 'Nắng hanh rớt qua tán sấu Phan Đình Phùng',
      placeName: 'Phố Phan Đình Phùng, Ba Đình',
      coords: [21.0405, 105.8398],
      image: '/images/stock/hanoi-tree-street.jpg',
      imageCaption: 'Ánh nắng mùa đông đổ dài trên vỉa hè phủ lá sấu khô.',
      paragraphs: [
        'Nếu sáng sớm là lúc thành phố co mình trong lớp áo ấm, thì đầu giờ chiều là khoảnh khắc hiếm hoi nắng hanh ghé qua. Không gắt gỏng như mùa hạ, nắng tháng Chạp chỉ đủ làm vàng ươm những mảng tường vôi cũ.',
        'Dưới tán sấu già, những bước chân dạo bộ dường như cũng nhỏ tiếng lại. Người Hà Nội gọi đó là thứ thời tiết “chỉ muốn đi bộ không cần đích đến”.',
      ],
    },
    {
      id: 'chuong-3',
      time: '17:15',
      label: 'Nhịp 03 | Chiều xuống',
      title: 'Khoảng lặng màu hổ phách trên cầu Long Biên',
      placeName: 'Cầu Long Biên, Sông Hồng',
      coords: [21.0439, 105.8594],
      image: '/images/stock/long-bien-dusk.jpg',
      imageCaption: 'Dòng xe thong thả qua cầu khi mặt trời lặn dần phía Tây.',
      paragraphs: [
        'Năm giờ chiều, bầu trời phía sông Hồng chuyển sang màu hổ phách pha xám. Những gánh hàng rau từ bãi giữa lặng lẽ đẩy xe lên dốc cầu, hòa vào dòng người tan ca trở về phía bên kia sông.',
        'Giữa tiếng sắt thép rung nhẹ mỗi khi có chuyến tàu đi qua, người ta chợt nhận ra thành phố không hề đứng yên — nó chỉ đang chuyển sang một nhịp thở trầm và sâu hơn.',
      ],
    },
    {
      id: 'chuong-4',
      time: '21:30',
      label: 'Nhịp 04 | Đêm muộn',
      title: 'Bếp than hồng góc phố và câu chuyện chưa kể',
      placeName: 'Ô Quan Chưởng & Phố Hàng Chiếu',
      coords: [21.0365, 105.8515],
      image: '/images/stock/night-storefronts.jpg',
      imageCaption: 'Ánh đèn vàng và góc phố cổ tĩnh mịch lúc đêm xuống.',
      paragraphs: [
        'Khi nhiều cửa hàng mặt phố đã kéo cửa cuốn, Hà Nội về đêm lộ ra một lớp áo khác: những bếp than nướng ngô đỏ rực ở góc ngã tư, vài chiếc ghế nhựa thấp bên ấm trà nóng.',
        'Ở đó, những mảnh ghép đời thường nhất của thành phố được kể lại bằng giọng nói nhỏ nhẹ — để rồi sáng mai, một ngày cuối năm nữa lại bắt đầu.',
      ],
    },
  ],
};

export const communityStories = [
  {
    id: 'cs-1',
    placeName: 'Quán chè nóng ngõ Chợ Khâm Thiên',
    location: 'Đống Đa',
    date: '15 Th12, 2026',
    readTime: '3 phút',
    author: 'Minh Anh (Sinh viên năm 3)',
    tag: 'Quán ăn sinh viên',
    image: '/images/stock/sidewalk-dining.jpg',
    excerpt:
      'Ngày đầu tiên xa nhà ra Hà Nội học, cơn mưa phùn tháng Mười Hai khiến mình lạc đường. Bát chè sắn nóng hôm ấy là lý do mình thấy thành phố bớt lạ.',
    fullStory:
      'Hồi mới lên nhập học, mình sợ nhất là những buổi chiều mưa phùn vừa lạnh vừa tối sớm. Hôm đó đi bộ từ bến xe buýt vào ngõ Chợ Khâm Thiên tìm phòng trọ, hai tay tê cóng, mình tạt đại vào một hàng chè nhỏ đặt ngay hiên nhà cũ. Bà chủ quán thấy mình lóng ngóng liền múc thêm cho thìa nước gừng nóng mà không tính tiền. Từ đó đến giờ là năm thứ ba, cứ hôm nào trời trở gió, mình lại rủ bạn cùng phòng ra ngồi đúng chiếc ghế nhựa xanh góc ngõ ấy.',
    reason: 'Giữ trọn cảm giác ấm áp và sự tử tế bình dị dành cho người mới đến Hà Nội.',
  },
  {
    id: 'cs-2',
    placeName: 'Bậc thềm đá bên hồ Trúc Bạch',
    location: 'Ba Đình',
    date: '13 Th12, 2026',
    readTime: '4 phút',
    author: 'Hoàng Nam (Kỹ sư phần mềm)',
    tag: 'Góc ngắm hoàng hôn',
    image: '/images/stock/hoan-kiem-lake.jpg',
    excerpt:
      'Mỗi lần công việc quá tải, mình chỉ cần chạy xe ra đoạn bậc thềm nhìn sang phía đường Thanh Niên lúc năm giờ chiều để thấy mặt nước đổi màu.',
    fullStory:
      'Mình sống ở Hà Nội đã bảy năm nhưng vẫn giữ thói quen cuối tuần tự thưởng một buổi chiều ngồi ở góc hồ Trúc Bạch, đoạn ít hàng quán. Không cần gọi đồ uống cầu kỳ, chỉ ngồi nhìn những chiếc thuyền vịt neo sát bờ và ánh nắng cuối ngày hắt lên hàng liễu. Cảm giác thành phố rộng lớn bỗng thu gọn lại vừa bằng một hơi thở sâu.',
    reason: 'Một khoảng trống miễn phí và yên bình ngay giữa trung tâm thành phố.',
  },
  {
    id: 'cs-3',
    placeName: 'Quán cà phê gác xép Trần Quốc Toản',
    location: 'Hoàn Kiếm',
    date: '11 Th12, 2026',
    readTime: '4 phút',
    author: 'Thu Hà (Biên tập viên tự do)',
    tag: 'Quán cà phê quen',
    image: '/images/stock/hanoi-black-coffee.jpg',
    excerpt:
      'Quán không bật nhạc lớn, chỉ có tiếng máy xay cà phê và tiếng lá bàng khô rơi lên mái tôn. Mình đã viết gần hết cuốn sổ tay ở chiếc bàn sát cửa sổ.',
    fullStory:
      'Cầu thang dẫn lên gác xép hơi dốc và hẹp, nên quán hiếm khi đông khách vãng lai. Mình thích nhất là ngồi vào buổi sáng thứ Tư, khi bác chủ quán mở hé cánh cửa gỗ cho gió lạnh lùa vào vừa đủ. Một ly nâu nóng và hai tiếng đồng hồ không ai làm phiền — đó là “Hà Nội riêng” của mình suốt bốn mùa.',
    reason: 'Không gian giữ được sự tĩnh lặng hiếm hoi giữa những con phố ngày càng ồn ào.',
  },
];
