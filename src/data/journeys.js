export const journeys = [
  {
    id: 'sang-mua-dong-pho-co',
    title: 'Một buổi sáng mùa đông không vội ở phố cổ',
    mood: 'Hoài niệm | Sáng sớm',
    duration: '3 giờ (06:15 – 09:15)',
    image: '/images/stock/hanoi-street-vendor.webp',
    summary:
      'Bắt đầu khi thành phố còn phủ sương mỏng, thưởng thức bát phở nóng rồi đi bộ qua những con phố buôn bán cổ nhất Hà Nội.',
    stops: [
      {
        order: 1,
        placeId: 'ho-hoan-kiem-sang-som',
        time: '06:15',
        note: 'Đi bộ nửa vòng hồ từ vườn hoa Lý Thái Tổ, nghe nhịp thở buổi sớm.',
      },
      {
        order: 2,
        placeId: 'pho-bat-dan',
        time: '07:00',
        note: 'Xếp hàng thưởng thức bát phở bò tái chín nóng hổi.',
      },
      {
        order: 3,
        placeId: 'o-quan-chuong',
        time: '08:15',
        note: 'Ngắm gánh hàng hoa sớm đi qua cổng thành cổ và phố Hàng Chiếu.',
      },
    ],
  },
  {
    id: 'buoi-chieu-tron-pho',
    title: 'Buổi chiều trốn phố: Cây xanh, sách cũ và mặt hồ',
    mood: 'Yên tĩnh | Chiều muộn',
    duration: '3.5 giờ (14:00 – 17:30)',
    image: '/images/stock/hanoi-tree-street.webp',
    summary:
      'Lịch trình dành cho những ngày muốn tránh tiếng còi xe, đi dưới hàng cây cổ thụ và kết thúc bằng hoàng hôn bên mặt nước.',
    stops: [
      {
        order: 1,
        placeId: 'bao-tang-my-thuat',
        time: '14:00',
        note: 'Dành một giờ ngắm tranh sơn mài và khoảng sân tĩnh mịch.',
      },
      {
        order: 2,
        placeId: 'pho-phan-dinh-phung',
        time: '15:30',
        note: 'Tản bộ dọc vỉa hè rợp bóng sấu trong nắng hanh cuối chiều.',
      },
      {
        order: 3,
        placeId: 'dao-ngoc-ngu-xa',
        time: '16:45',
        note: 'Ngồi bên bờ hồ Trúc Bạch nhìn mặt nước đổi màu lúc hoàng hôn.',
      },
    ],
  },
  {
    id: 'nhung-goc-am-cuoi-ngay',
    title: 'Chiều muộn ấm bụng & phố sách giữa lòng trung tâm',
    mood: 'Ấm áp | Cuối ngày',
    duration: '3 giờ (15:30 – 18:30)',
    image: '/images/stock/egg-coffee.webp',
    summary:
      'Kết hợp một món ăn vặt mùa đông đặc trưng, ghé phố sách yên ả và khép lại bằng tách cà phê trứng trong ngõ nhỏ.',
    stops: [
      {
        order: 1,
        placeId: 'banh-duc-nong-le-ngoc-han',
        time: '15:30',
        note: 'Ăn bát bánh đúc nóng chan nước mắm ấm trong con ngõ sâu.',
      },
      {
        order: 2,
        placeId: 'pho-sach-19-12',
        time: '16:30',
        note: 'Dạo qua các hiệu sách nhỏ và tìm một cuốn tản văn về Hà Nội.',
      },
      {
        order: 3,
        placeId: 'ca-phe-giang',
        time: '17:30',
        note: 'Ngồi gác nhỏ nhâm nhi cà phê trứng nóng khi phố bắt đầu lên đèn.',
      },
    ],
  },
];
