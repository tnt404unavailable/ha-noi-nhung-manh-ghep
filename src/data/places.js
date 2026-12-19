export const PLACE_CATEGORIES = [
  'Tất cả',
  'Đi đâu ăn gì',
  'Đi đâu chơi gì',
];

export const CONTRIBUTE_CATEGORIES = [
  'Đi đâu ăn gì?',
  'Đi đâu chơi gì?',
  'Tâm sự Hà Nội',
];

export const CATEGORY_META = {
  'Đi đâu ăn gì': { color: '#D23F3D' },
  'Đi đâu ăn gì?': { color: '#D23F3D' },
  'Đi đâu chơi gì': { color: '#1D1D1B' },
  'Đi đâu chơi gì?': { color: '#1D1D1B' },
  'Tâm sự Hà Nội': { color: '#004b3F' },
  // Legacy fallback keys for existing Google Sheet rows
  'Ăn gì': { color: '#D23F3D' },
  'Đi đâu': { color: '#1D1D1B' },
  'Chơi gì': { color: '#4B5563' },
  'Trốn phố': { color: '#374151' },
  'Góc Hà Nội': { color: '#8C1D28' },
};

export const places = [
  {
    id: 'pho-bat-dan',
    slug: 'pho-gia-truyen-bat-dan',
    name: 'Phở Gia Truyền Bát Đàn',
    category: 'Đi đâu ăn gì',
    district: 'Hoàn Kiếm',
    address: '49 Bát Đàn, Cửa Đông, Hoàn Kiếm, Hà Nội',
    spaceOrPrice: '50.000đ – 70.000đ',
    coords: [21.0332, 105.8458],
    date: '16 Th12, 2026',
    readTime: '3 phút đọc',
    bestTime: '06:00 – 08:30 sáng mùa đông',
    image: '/images/stock/pho-beef.jpg',
    shortStory:
      'Sáu giờ sáng mùa đông, hơi nước từ nồi nước dùng bốc lên mờ cả ô cửa gỗ. Người đứng xếp hàng không ai nói to; chỉ có tiếng thìa chạm bát sứ và nhịp thở ấm giữa cái rét ngọt đầu ngày.',
    fullNote:
      'Quán giữ nếp tự phục vụ từ hàng chục năm nay: xếp hàng gọi món, tự bưng bát phở nóng qua khoảng sân hẹp rồi ngồi ghép bàn với người lạ. Với nhiều người Hà Nội, vị gừng nướng và nước dùng trong veo ở đây là dấu hiệu rõ nhất báo mùa đông đã về.',
    featured: true,
  },
  {
    id: 'ca-phe-giang',
    slug: 'ca-phe-giang-nguyen-huu-huan',
    name: 'Cà phê Giảng (Ngõ Nguyễn Hữu Huân)',
    category: 'Đi đâu ăn gì',
    district: 'Hoàn Kiếm',
    address: '39 Nguyễn Hữu Huân, Lý Thái Tổ, Hoàn Kiếm, Hà Nội',
    spaceOrPrice: '35.000đ – 55.000đ',
    coords: [21.0335, 105.8535],
    date: '15 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '14:00 – 17:00 chiều se lạnh',
    image: '/images/stock/egg-coffee.jpg',
    shortStory:
      'Đi qua con ngõ nhỏ chỉ vừa hai người tránh nhau, căn gác cũ mở ra với mùi cà phê rang và kem trứng đánh bông. Tách cà phê đặt trong bát nước nóng giúp giữ trọn độ sánh suốt cả buổi chuyện trò.',
    fullNote:
      'Không có biển hiệu hào nhoáng ngoài mặt phố, Giảng nằm lọt thỏm sau bức tường vôi cũ. Ngồi trên chiếc ghế gỗ thấp nghe tiếng trò chuyện rì rầm từ tầng dưới vọng lên, người ta dễ quên mất ngoài kia phố đang giờ tan tầm.',
    featured: false,
  },
  {
    id: 'banh-duc-nong-le-ngoc-han',
    slug: 'banh-duc-nong-ngo-8-le-ngoc-han',
    name: 'Bánh đúc nóng Ngõ 8 Lê Ngọc Hân',
    category: 'Đi đâu ăn gì',
    district: 'Hai Bà Trưng',
    address: 'Ngõ 8 Lê Ngọc Hân, Phạm Đình Hổ, Hai Bà Trưng, Hà Nội',
    spaceOrPrice: '25.000đ – 40.000đ',
    coords: [21.0168, 105.8549],
    date: '14 Th12, 2026',
    readTime: '3 phút đọc',
    bestTime: '15:30 – 18:30',
    image: '/images/stock/noodle-herbs.jpg',
    shortStory:
      'Con ngõ sâu hun hút nhưng cứ chiều xuống lại ấm sực mùi hành phi và nước mắm chua ngọt. Một bát bánh đúc nóng dẻo quánh đủ sưởi ấm đôi bàn tay vừa đi qua gió bấc.',
    fullNote:
      'Quán nhỏ nép bên tường tập thể cũ, bàn ghế nhựa thấp xếp dọc lối đi. Nhiều thế hệ học sinh quanh khu Lò Đúc – Trần Xuân Soạn vẫn quay lại đây mỗi độ cuối năm như một thói quen khó bỏ.',
    featured: false,
  },
  {
    id: 'cau-long-bien',
    slug: 'cau-long-bien-va-bai-giua',
    name: 'Cầu Long Biên & Bãi giữa Sông Hồng',
    category: 'Đi đâu chơi gì',
    district: 'Long Biên / Hoàn Kiếm',
    address: 'Cầu Long Biên, Phúc Xá, Ba Đình / Ngọc Lâm, Long Biên, Hà Nội',
    spaceOrPrice: 'Không gian mở | Miễn phí',
    coords: [21.0439, 105.8594],
    date: '13 Th12, 2026',
    readTime: '5 phút đọc',
    bestTime: '16:30 – 17:45 hoàng hôn',
    image: '/images/stock/long-bien-dusk.jpg',
    shortStory:
      'Đứng trên hành lang sắt gỉ sét nhìn xuống bãi chuối xanh thẫm bên dưới, tiếng tàu hỏa rung nhẹ qua dầm cầu khiến thời gian như chậm lại nửa nhịp.',
    fullNote:
      'Chiều cuối năm, sương sông Hồng bảng lảng phủ lên những nhịp cầu hơn trăm tuổi. Đây là nơi dễ thấy nhất sự giao thoa giữa Hà Nội cũ kỹ và nhịp mưu sinh bền bỉ của những chuyến xe thồ qua sông.',
    featured: true,
  },
  {
    id: 'pho-phan-dinh-phung',
    slug: 'pho-phan-dinh-phung',
    name: 'Phố Phan Đình Phùng',
    category: 'Đi đâu chơi gì',
    district: 'Ba Đình',
    address: 'Đường Phan Đình Phùng, Quán Thánh, Ba Đình, Hà Nội',
    spaceOrPrice: 'Tuyến phố đi bộ | Miễn phí',
    coords: [21.0405, 105.8398],
    date: '12 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '08:00 – 10:00 hoặc 15:00 – 16:30',
    image: '/images/stock/hanoi-tree-street.jpg',
    shortStory:
      'Hai hàng sấu cổ thụ đan tán trên vỉa hè rộng thênh thang, nắng hanh mùa đông rớt qua kẽ lá xuống bức tường vàng rêu phong của những căn biệt thự cũ.',
    fullNote:
      'Dù nổi tiếng với những xe hoa theo mùa, đoạn phố đẹp nhất lại là lúc vắng người vào sáng sớm ngày thường: chỉ còn tiếng chổi tre xào xạc quét lá sấu khô và bước chân người đi bộ dưới tán cây.',
    featured: true,
  },
  {
    id: 'pho-sach-19-12',
    slug: 'pho-sach-ha-noi-19-12',
    name: 'Phố Sách Hà Nội 19/12',
    category: 'Đi đâu chơi gì',
    district: 'Hoàn Kiếm',
    address: 'Phố 19/12, Trần Hưng Đạo, Hoàn Kiếm, Hà Nội',
    spaceOrPrice: 'Không gian đọc | Miễn phí',
    coords: [21.0246, 105.8481],
    date: '11 Th12, 2026',
    readTime: '3 phút đọc',
    bestTime: '09:30 – 17:00',
    image: '/images/stock/flower-bicycle.jpg',
    shortStory:
      'Chỉ cách ngã tư Lý Thường Kiệt vài bước chân nhưng con phố nhỏ lại tách hẳn khỏi tiếng còi xe. Mùi giấy mới quyện với hương cà phê rang tạo thành một khoảng lặng hiếm hoi giữa quận trung tâm.',
    fullNote:
      'Cuối tuần cuối năm thường có các buổi trò chuyện tác giả, trưng bày ảnh tư liệu và góc đọc sách ngoài trời dưới những tán cây xanh.',
    featured: false,
  },
  {
    id: 'bao-tang-my-thuat',
    slug: 'bao-tang-my-thuat-viet-nam',
    name: 'Bảo tàng Mỹ thuật Việt Nam',
    category: 'Đi đâu chơi gì',
    district: 'Ba Đình',
    address: '66 Nguyễn Thái Học, Điện Biên, Ba Đình, Hà Nội',
    spaceOrPrice: 'Triển lãm | 40.000đ',
    coords: [21.0306, 105.8371],
    date: '10 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '09:00 – 11:30 hoặc 14:00 – 16:30',
    image: '/images/stock/the-huc-bridge.jpg',
    shortStory:
      'Bước qua cánh cổng sắt là hành lang gỗ mát lạnh và những bức sơn mài trầm mặc. Ánh sáng tự nhiên xuyên qua khung cửa sổ cao khiến từng mảng màu cổ như biết thở.',
    fullNote:
      'Tòa nhà kiến trúc Đông Dương này không chỉ lưu giữ tác phẩm của các danh họa mà bản thân cầu thang gỗ và sân trong cũng là một lát cắt lịch sử êm đềm giữa lòng Ba Đình.',
    featured: false,
  },
  {
    id: 'dao-ngoc-ngu-xa',
    slug: 'dao-ngoc-ngu-xa-ho-truc-bach',
    name: 'Bán đảo Ngũ Xã & Hồ Trúc Bạch',
    category: 'Đi đâu chơi gì',
    district: 'Ba Đình',
    address: 'Phố Ngũ Xã, Trúc Bạch, Ba Đình, Hà Nội',
    spaceOrPrice: 'Không gian ven hồ | Yên tĩnh',
    coords: [21.0459, 105.8407],
    date: '09 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '16:00 – 18:30',
    image: '/images/stock/hoan-kiem-lake.jpg',
    shortStory:
      'Chỉ cần rẽ qua cây cầu nhỏ bắc ngang mặt hồ, nhịp sống bỗng chậm hẳn lại. Những ban công nhiều cây xanh soi bóng xuống mặt nước phẳng lặng như gương chiều đông.',
    fullNote:
      'Bên cạnh phố ẩm thực phở cuốn, những con ngõ ven hồ phía sau Ngũ Xã lại cực kỳ yên tĩnh với vài tiệm trà nhỏ và ghế đá nhìn thẳng ra đường Thanh Niên.',
    featured: false,
  },
  {
    id: 'khu-tap-the-kim-lien',
    slug: 'khu-tap-the-kim-lien',
    name: 'Khu tập thể Kim Liên',
    category: 'Đi đâu chơi gì',
    district: 'Đống Đa',
    address: 'Phố Lương Định Của – Hoàng Tích Trí, Kim Liên, Đống Đa, Hà Nội',
    spaceOrPrice: 'Khu dân cư cũ | Chậm rãi',
    coords: [21.0079, 105.8352],
    date: '08 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '14:30 – 17:00',
    image: '/images/stock/hanoi-old-quarter.jpg',
    shortStory:
      'Giữa những khoảng sân rợp bóng xà cừ, cầu thang lộ thiên dẫn lên các căn hộ nhỏ với giàn hoa giấy và những dây phơi quần áo đung đưa trong gió. Nắng len qua kẽ lá, phủ xuống sân một vẻ bình yên rất Hà Nội xưa.',
    fullNote:
      'Đi bộ qua các dãy nhà B4, B7, bạn dễ bắt gặp quán nước chè đầu hồi, tiệm sửa đồng hồ cũ và tiếng trẻ con chơi cầu lông mỗi buổi tan học.',
    featured: false,
  },
  {
    id: 'o-quan-chuong',
    slug: 'o-quan-chuong-pho-hang-chieu',
    name: 'Ô Quan Chưởng & Phố Hàng Chiếu',
    category: 'Đi đâu chơi gì',
    district: 'Hoàn Kiếm',
    address: 'Ngã tư Hàng Chiếu – Thanh Hà, Đồng Xuân, Hoàn Kiếm, Hà Nội',
    spaceOrPrice: 'Di tích phố cổ | Miễn phí',
    coords: [21.0365, 105.8515],
    date: '07 Th12, 2026',
    readTime: '5 phút đọc',
    bestTime: '06:30 – 08:00 hoặc 20:00 – 22:00',
    image: '/images/stock/night-storefronts.jpg',
    shortStory:
      'Cánh cổng thành duy nhất còn sót lại đứng lặng lẽ nhìn dòng xe máy lướt qua mỗi sáng. Đêm xuống, ánh đèn vàng hắt lên vòm gạch cổ khiến góc phố như một sân khấu ký ức.',
    fullNote:
      'Buổi sáng sớm quanh Ô Quan Chưởng nhộn nhịp gánh hàng hoa, hàng xôi từ bãi sông lên; đến tối muộn lại trả về vẻ tĩnh mịch hiếm thấy ngay cửa ngõ khu phố cổ.',
    featured: true,
  },
  {
    id: 'ho-hoan-kiem-sang-som',
    slug: 'ho-hoan-kiem-nhung-ngay-cuoi-nam',
    name: 'Hồ Hoàn Kiếm – Vườn hoa Lý Thái Tổ',
    category: 'Đi đâu chơi gì',
    district: 'Hoàn Kiếm',
    address: 'Đinh Tiên Hoàng, Tràng Tiền, Hoàn Kiếm, Hà Nội',
    spaceOrPrice: 'Không gian công cộng | Sáng sớm',
    coords: [21.0287, 105.8523],
    date: '06 Th12, 2026',
    readTime: '4 phút đọc',
    bestTime: '05:45 – 07:15 sáng',
    image: '/images/stock/lantern-street.jpg',
    shortStory:
      'Trước khi phố phường bắt đầu đông đúc, mặt hồ đã rộn ràng tiếng bước chân người chạy bộ, tiếng quạt thái cực quyền và thoảng mùi hương những bồn hoa quanh hồ.',
    fullNote:
      'Hồ Gươm vốn là điểm đến quen thuộc của du khách, nhưng vào sáu giờ sáng mùa đông, nơi đây lại mang một dáng vẻ rất khác: bình dị, yên ả và gần gũi với nhịp sống thường ngày của người Hà Nội.',
    featured: false,
  },
];

const EAT_CATEGORIES = new Set(['Đi đâu ăn gì', 'Đi đâu ăn gì?', 'Ăn gì']);
const PLAY_CATEGORIES = new Set([
  'Đi đâu chơi gì',
  'Đi đâu chơi gì?',
  'Tâm sự Hà Nội',
  'Đi đâu',
  'Chơi gì',
  'Trốn phố',
  'Góc Hà Nội',
]);

export function normalizeFilterCategory(cat = '') {
  if (cat === 'Tất cả') return 'Tất cả';
  if (EAT_CATEGORIES.has(cat)) return 'Đi đâu ăn gì';
  if (PLAY_CATEGORIES.has(cat)) return 'Đi đâu chơi gì';
  return null;
}

export function matchesCategoryFilter(itemCategory, filterCategory) {
  if (!filterCategory || filterCategory === 'Tất cả') return true;
  if (itemCategory === filterCategory) return true;
  if (filterCategory === 'Đi đâu ăn gì') return EAT_CATEGORIES.has(itemCategory);
  if (filterCategory === 'Đi đâu chơi gì') return PLAY_CATEGORIES.has(itemCategory);
  return false;
}
