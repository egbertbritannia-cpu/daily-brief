import type { BriefingStoreState } from '../types/briefing.ts';
import { formatVietnameseDate, getDateKey } from '../utils/briefingLogic.ts';

export const SUGGESTED_TOPICS: Array<{
  name: string;
  keywords: string;
  priority: 'high' | 'medium' | 'watch';
}> = [
  {
    name: 'Bán dẫn & Chuỗi cung ứng',
    keywords: 'TSMC, Nvidia, đóng gói chip, nhà máy bán dẫn Việt Nam',
    priority: 'high',
  },
  {
    name: 'Bất động sản & Hạ tầng',
    keywords: 'luật đất đai, cao tốc, metro, nguồn cung nhà ở',
    priority: 'medium',
  },
  {
    name: 'An ninh mạng & Quyền riêng tư',
    keywords: 'bảo mật dữ liệu, lỗ hổng zero-day, an toàn thông tin',
    priority: 'medium',
  },
  {
    name: 'Khởi nghiệp & Quỹ đầu tư',
    keywords: 'gọi vốn, AI startup, thương vụ M&A Đông Nam Á',
    priority: 'watch',
  },
  {
    name: 'Y tế số & Sức khỏe bền vững',
    keywords: 'y học chính xác, tuổi thọ, ứng dụng AI trong chẩn đoán',
    priority: 'watch',
  },
];

export function createInitialSeedState(now: Date = new Date()): BriefingStoreState {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const twoDaysAgo = new Date(now);
  twoDaysAgo.setDate(now.getDate() - 2);

  const todayKey = getDateKey(now);
  const todayDisplay = formatVietnameseDate(now);
  const yesterdayKey = getDateKey(yesterday);
  const yesterdayDisplay = formatVietnameseDate(yesterday);
  const twoDaysAgoKey = getDateKey(twoDaysAgo);
  const twoDaysAgoDisplay = formatVietnameseDate(twoDaysAgo);

  const topics = [
    {
      id: 'topic-ai',
      name: 'Trí tuệ nhân tạo & Công nghệ',
      keywords: 'mô hình AI, tác tử tự động, hạ tầng điện toán, công nghệ mới',
      priority: 'high' as const,
      active: true,
      createdAt: twoDaysAgo.toISOString(),
    },
    {
      id: 'topic-macro',
      name: 'Kinh tế & Vĩ mô Việt Nam',
      keywords: 'lãi suất, tỷ giá, vốn FDI, xuất khẩu, chính sách tài khóa',
      priority: 'high' as const,
      active: true,
      createdAt: twoDaysAgo.toISOString(),
    },
    {
      id: 'topic-market',
      name: 'Thị trường Tài chính & Chứng khoán',
      keywords: 'VN-Index, dòng vốn ngoại, trái phiếu, ngân hàng trung ương',
      priority: 'medium' as const,
      active: true,
      createdAt: twoDaysAgo.toISOString(),
    },
    {
      id: 'topic-energy',
      name: 'Năng lượng sạch & Chuyển dịch xanh',
      keywords: 'điện mặt trời, lưu trữ pin, tín chỉ carbon, xe điện',
      priority: 'watch' as const,
      active: true,
      createdAt: twoDaysAgo.toISOString(),
    },
  ];

  const todayBriefing = {
    id: `briefing-${todayKey}-seed`,
    editionNumber: 142,
    dateKey: todayKey,
    dateDisplay: todayDisplay,
    generatedAt: new Date(now.getTime() - 45 * 60 * 1000).toISOString(),
    generationMode: 'sample' as const,
    readMinutes: 4,
    title: 'Làn sóng tối ưu hạ tầng AI, nhịp phục hồi xuất khẩu và chuyển dịch năng lượng khu vực',
    subtitle:
      'Báo cáo mẫu khởi tạo — nhấn “Tổng hợp ngay” để hệ thống quét tin thời sự trực tuyến mới nhất cho riêng bạn.',
    executiveOverview: [
      'Các doanh nghiệp công nghệ chuyển trọng tâm từ chạy đua kích thước mô hình sang tối ưu chi phí suy luận và tác tử thực thi trực tiếp trong quy trình công việc.',
      'Kinh tế trong nước ghi nhận đơn hàng xuất khẩu nhóm điện tử và thiết bị công nghiệp phục hồi ổn định, tạo dư địa giữ mặt bằng lãi suất điều hành hợp lý.',
      'Dòng vốn vào hạ tầng lưu trữ năng lượng và lưới điện thông minh tăng tốc nhằm đáp ứng đồng thời nhu cầu sản xuất xanh và trung tâm dữ liệu.',
    ],
    leadStory: {
      id: 'story-lead-today',
      topicId: 'topic-ai',
      topicName: 'Trí tuệ nhân tạo & Công nghệ',
      headline: 'Doanh nghiệp bước vào giai đoạn triển khai tác tử AI chuyên biệt theo từng nghiệp vụ',
      summary:
        'Thay vì thử nghiệm công cụ trò chuyện rời rạc, các nhóm kỹ thuật và vận hành đang kết nối mô hình suy luận trực tiếp với kho tài liệu nội bộ để tự động lập báo cáo, kiểm tra tuân thủ và giám sát vận hành theo lịch cố định.',
      whyItMatters:
        'Lợi thế cạnh tranh không còn nằm ở việc sở hữu mô hình lớn nhất, mà ở chất lượng dữ liệu cá nhân hóa và khả năng rút ngắn chu kỳ ra quyết định hằng ngày.',
      keyMetric: 'Giảm 40% thời gian tổng hợp thông tin thủ công',
      sourceName: 'Báo cáo Xu hướng Công nghệ',
      sourceUrl: 'https://www.reuters.com/technology/',
      publishedLabel: 'Sáng nay',
    },
    items: [
      {
        id: 'story-macro-1',
        topicId: 'topic-macro',
        topicName: 'Kinh tế & Vĩ mô Việt Nam',
        headline: 'Vốn FDI chất lượng cao tiếp tục ưu tiên chuỗi cung ứng điện tử và cơ khí chính xác',
        summary:
          'Các dự án mở rộng công suất tại miền Bắc và khu vực Đông Nam Bộ tập trung vào linh kiện giá trị gia tăng cao, kèm cam kết nâng tỷ lệ nội địa hóa nhà cung cấp cấp hai.',
        whyItMatters:
          'Tạo lực đỡ bền vững cho cán cân thương mại và thúc đẩy nhu cầu nâng cấp hạ tầng logistics, khu công nghiệp xanh.',
        keyMetric: '+8,4% giải ngân so với cùng kỳ',
        sourceName: 'Tổng hợp Kinh tế Vĩ mô',
        sourceUrl: 'https://vnexpress.net/kinh-doanh',
        publishedLabel: '3 giờ trước',
      },
      {
        id: 'story-market-1',
        topicId: 'topic-market',
        topicName: 'Thị trường Tài chính & Chứng khoán',
        headline: 'Dòng tiền tổ chức phân hóa mạnh về nhóm doanh nghiệp có dòng tiền tự do ổn định',
        summary:
          'Trong bối cảnh mặt bằng định giá toàn cầu chịu ảnh hưởng từ kỳ vọng lãi suất quốc tế, nhà đầu tư ưu tiên các doanh nghiệp đầu ngành có tỷ lệ nợ vay thấp và triển vọng tăng trưởng lợi nhuận rõ ràng.',
        whyItMatters:
          'Biên độ dao động ngắn hạn có thể kéo dài, đòi hỏi kỷ luật chọn lọc theo nền tảng cơ bản thay vì chạy theo biến động phiên.',
        keyMetric: 'P/E thị trường quanh vùng 12,8 lần',
        sourceName: 'Bản tin Thị trường',
        sourceUrl: 'https://www.bloomberg.com/markets',
        publishedLabel: '4 giờ trước',
      },
      {
        id: 'story-energy-1',
        topicId: 'topic-energy',
        topicName: 'Năng lượng sạch & Chuyển dịch xanh',
        headline: 'Hệ thống pin lưu trữ quy mô công nghiệp trở thành mảnh ghép cốt lõi cho điện tái tạo',
        summary:
          'Chi phí pin lưu trữ giảm sâu trong hai năm qua giúp các khu công nghiệp kết hợp điện mặt trời mái nhà với cơ chế mua bán điện trực tiếp hiệu quả hơn về mặt tài chính.',
        whyItMatters:
          'Giúp doanh nghiệp xuất khẩu đáp ứng tiêu chuẩn phát thải carbon của châu Âu mà vẫn kiểm soát được chi phí điện giờ cao điểm.',
        keyMetric: '-22% chi phí lưu trữ kWh trong 12 tháng',
        sourceName: 'Chuyên trang Năng lượng',
        sourceUrl: 'https://www.iea.org/news',
        publishedLabel: '5 giờ trước',
      },
      {
        id: 'story-ai-2',
        topicId: 'topic-ai',
        topicName: 'Trí tuệ nhân tạo & Công nghệ',
        headline: 'Tiêu chuẩn trích dẫn nguồn minh bạch trở thành yêu cầu mặc định cho công cụ tóm tắt tin',
        summary:
          'Người đọc chuyên nghiệp ngày càng yêu cầu mọi bản tóm tắt tự động phải gắn kèm liên kết nguồn gốc và tách bạch giữa dữ kiện đã kiểm chứng với phần nhận định tác động.',
        whyItMatters:
          'Đảm bảo độ tin cậy khi dùng báo cáo rút gọn để ra quyết định đầu tư hoặc công việc hằng ngày.',
        sourceName: 'Phân tích Truyền thông Số',
        sourceUrl: 'https://www.ft.com/technology',
        publishedLabel: '6 giờ trước',
      },
    ],
    watchSignals: [
      {
        label: 'Trọng tâm tuần này',
        value: 'Chu kỳ lãi suất & lạm phát lõi',
        note: 'Theo dõi biên bản họp điều hành của các ngân hàng trung ương lớn.',
      },
      {
        label: 'Chỉ báo công nghệ',
        value: 'Chi phí suy luận AI',
        note: 'Tiếp tục xu hướng giảm mạnh, mở rộng ứng dụng cá nhân hóa.',
      },
      {
        label: 'Nhịp đầu tư nội địa',
        value: 'Giải ngân đầu tư công',
        note: 'Tăng tốc vào các dự án hạ tầng kết nối vùng và cảng biển.',
      },
    ],
    sources: [
      {
        id: 'src-1',
        title: 'Reuters — Technology & AI Infrastructure',
        url: 'https://www.reuters.com/technology/',
        domain: 'reuters.com',
      },
      {
        id: 'src-2',
        title: 'VnExpress — Kinh doanh & Đầu tư',
        url: 'https://vnexpress.net/kinh-doanh',
        domain: 'vnexpress.net',
      },
      {
        id: 'src-3',
        title: 'Bloomberg Markets Overview',
        url: 'https://www.bloomberg.com/markets',
        domain: 'bloomberg.com',
      },
      {
        id: 'src-4',
        title: 'International Energy Agency (IEA) Briefs',
        url: 'https://www.iea.org/news',
        domain: 'iea.org',
      },
    ],
    topicsCovered: topics.map((t) => t.name),
  };

  const yesterdayBriefing = {
    id: `briefing-${yesterdayKey}-seed`,
    editionNumber: 141,
    dateKey: yesterdayKey,
    dateDisplay: yesterdayDisplay,
    generatedAt: yesterday.toISOString(),
    generationMode: 'auto' as const,
    readMinutes: 3,
    title: 'Định hình lại chuỗi cung ứng bán dẫn châu Á và áp lực tỷ giá cuối quý',
    subtitle: 'Bản tổng hợp tự động lúc 07:00 sáng',
    executiveOverview: [
      'Nhiều tập đoàn thiết kế chip đẩy mạnh đa dạng hóa khâu kiểm thử và đóng gói sang Đông Nam Á.',
      'Thanh khoản hệ thống ngân hàng duy trì ổn định, hỗ trợ nhu cầu vốn lưu động mùa cao điểm.',
    ],
    leadStory: {
      id: 'story-lead-yesterday',
      topicId: 'topic-ai',
      topicName: 'Trí tuệ nhân tạo & Công nghệ',
      headline: 'Các hãng phần cứng tối ưu bộ xử lý tiêu thụ điện thấp cho thiết bị biên',
      summary:
        'Thế hệ vi xử lý mới cho phép chạy các mô hình tóm tắt và dịch thuật trực tiếp trên máy tính cá nhân mà không cần gửi toàn bộ dữ liệu lên đám mây.',
      whyItMatters:
        'Nâng cao đáng kể tính riêng tư cho người dùng cá nhân và giảm độ trễ xử lý hằng ngày.',
      keyMetric: 'Tăng 1,8 lần hiệu suất/watt',
      sourceName: 'Reuters Technology',
      sourceUrl: 'https://www.reuters.com/technology/',
      publishedLabel: yesterdayDisplay,
    },
    items: [
      {
        id: 'story-macro-y1',
        topicId: 'topic-macro',
        topicName: 'Kinh tế & Vĩ mô Việt Nam',
        headline: 'Xuất khẩu nông sản chế biến sâu ghi nhận biên lợi nhuận cải thiện',
        summary:
          'Nhóm hàng có chứng nhận truy xuất nguồn gốc và bao bì xanh giữ vững thị phần tại EU và Nhật Bản.',
        whyItMatters:
          'Giảm sự phụ thuộc vào xuất khẩu thô và ổn định nguồn thu ngoại tệ.',
        sourceName: 'VnExpress Kinh doanh',
        sourceUrl: 'https://vnexpress.net/kinh-doanh',
        publishedLabel: yesterdayDisplay,
      },
    ],
    watchSignals: [
      {
        label: 'Thương mại quốc tế',
        value: 'Cước vận tải biển ổn định',
        note: 'Giảm áp lực chi phí cho doanh nghiệp xuất nhập khẩu.',
      },
    ],
    sources: [
      {
        id: 'src-y1',
        title: 'Reuters Technology',
        url: 'https://www.reuters.com/technology/',
        domain: 'reuters.com',
      },
      {
        id: 'src-y2',
        title: 'VnExpress Kinh doanh',
        url: 'https://vnexpress.net/kinh-doanh',
        domain: 'vnexpress.net',
      },
    ],
    topicsCovered: ['Trí tuệ nhân tạo & Công nghệ', 'Kinh tế & Vĩ mô Việt Nam'],
  };

  const twoDaysAgoBriefing = {
    id: `briefing-${twoDaysAgoKey}-seed`,
    editionNumber: 140,
    dateKey: twoDaysAgoKey,
    dateDisplay: twoDaysAgoDisplay,
    generatedAt: twoDaysAgo.toISOString(),
    generationMode: 'auto' as const,
    readMinutes: 3,
    title: 'Chính sách dữ liệu mở và xu hướng đầu tư hạ tầng năng lượng lưới',
    subtitle: 'Bản tổng hợp tự động lúc 07:00 sáng',
    executiveOverview: [
      'Khung pháp lý dữ liệu số mới tạo hành lang rõ ràng hơn cho doanh nghiệp công nghệ tài chính.',
      'Đầu tư nâng cấp lưới truyền tải điện trở thành ưu tiên hàng đầu tại nhiều nền kinh tế mới nổi.',
    ],
    leadStory: {
      id: 'story-lead-2days',
      topicId: 'topic-energy',
      topicName: 'Năng lượng sạch & Chuyển dịch xanh',
      headline: 'Đầu tư lưới điện thông minh tăng nhanh hơn tốc độ bổ sung nguồn phát mới',
      summary:
        'Các nhà điều hành lưới điện tập trung vào phần mềm dự báo phụ tải và trạm biến áp số hóa nhằm giảm tổn thất truyền tải.',
      whyItMatters:
        'Giải quyết nút thắt lớn nhất khiến nhiều dự án điện gió và mặt trời trước đây phải cắt giảm công suất.',
      sourceName: 'IEA Energy Review',
      sourceUrl: 'https://www.iea.org/news',
      publishedLabel: twoDaysAgoDisplay,
    },
    items: [
      {
        id: 'story-market-2d',
        topicId: 'topic-market',
        topicName: 'Thị trường Tài chính & Chứng khoán',
        headline: 'Khối lượng phát hành trái phiếu xanh doanh nghiệp tăng trở lại',
        summary:
          'Các đợt phát hành tập trung vào dự án hạ tầng nước sạch và chuyển đổi nhà máy tiết kiệm năng lượng.',
        whyItMatters:
          'Mở rộng kênh huy động vốn trung và dài hạn với chi phí cạnh tranh.',
        sourceName: 'Bloomberg Markets',
        sourceUrl: 'https://www.bloomberg.com/markets',
        publishedLabel: twoDaysAgoDisplay,
      },
    ],
    watchSignals: [
      {
        label: 'Tín dụng xanh',
        value: 'Tăng trưởng dương',
        note: 'Tỷ trọng trong tổng dư nợ tiếp tục mở rộng.',
      },
    ],
    sources: [
      {
        id: 'src-2d1',
        title: 'IEA Energy Review',
        url: 'https://www.iea.org/news',
        domain: 'iea.org',
      },
    ],
    topicsCovered: ['Năng lượng sạch & Chuyển dịch xanh', 'Thị trường Tài chính & Chứng khoán'],
  };

  return {
    topics,
    settings: {
      autoRunEnabled: true,
      autoRunTime: '07:00',
      autoRunOnOpen: false,
      timezone: 'Asia/Ho_Chi_Minh',
      length: 'standard',
      tone: 'executive',
      languageStyle: 'vi',
      readerName: 'Tôi',
    },
    briefings: [todayBriefing, yesterdayBriefing, twoDaysAgoBriefing],
    bookmarks: [],
    lastAutoRunDate: null,
  };
}
