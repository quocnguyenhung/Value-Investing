import type { AcademyModule, CourseLevel } from '@/types/academy';

export const COURSE_LEVEL_META: Record<CourseLevel, { label: string; badgeClass: string }> = {
  'co-ban': {
    label: 'Cơ bản',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  'trung-cap': {
    label: 'Trung cấp',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  'nang-cao': {
    label: 'Nâng cao',
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
};

export const ACADEMY_MODULES: AcademyModule[] = [
  // =========================================================================
  // HỌC PHẦN 1: TÀI CHÍNH CÁ NHÂN CHO KỸ SƯ MỚI RA TRƯỜNG
  // =========================================================================
  {
    id: 'm1-engineer-pf',
    order: 1,
    level: 'co-ban',
    shortTitle: 'Tài chính Kỹ sư',
    title: 'Tài chính cá nhân & Cỗ máy tăng thu nhập cho Kỹ sư mới ra trường',
    mentor: 'Bệ phóng Thực chiến',
    bookRef: 'The Psychology of Money (Morgan Housel) + Tâm lý hành vi',
    accentClass: 'text-emerald-600 dark:text-emerald-400',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    iconName: 'wallet',
    summary:
      'Trước khi tìm cổ phiếu X2, bạn cần tự tạo "bệ đỡ ban đầu" và dòng tiền thặng dư đều đặn. Cách kỹ sư tối đa hóa thu nhập, né bẫy lối sống và kích hoạt lãi kép sớm.',
    lessons: [
      {
        id: 'm1-l1',
        title: 'Chiến lược 3 đòn bẩy tăng thu nhập cho Kỹ sư 0–5 năm kinh nghiệm',
        subtitle: 'Tại sao 1% tăng kỹ năng + đàm phán lương hiệu quả hơn cả năm soi bảng điện.',
        readMinutes: 7,
        keyTakeaways: [
          'Ở 5 năm đầu sự nghiệp, tài sản lớn nhất KHÔNG phải danh mục chứng khoán mà là năng lực kiếm tiền (Human Capital).',
          'Đòn bẩy thực sự = Kỹ năng lõi khan hiếm × Tác động kinh doanh × Tiếng Anh / Thị trường toàn cầu.',
          'Mỗi đồng lương tăng thêm nhưng giữ nguyên mức sống sẽ bơm 100% thẳng vào cỗ máy lãi kép.',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'Nếu bạn mới ra trường có vốn 50 triệu VNĐ, dù bạn giỏi ngang Warren Buffett và lãi 20%/năm thì cả năm bạn cũng chỉ kiếm được 10 triệu — chưa bằng 1 tháng lương sau một lần nâng trình độ đúng cách. Vì vậy giai đoạn 0–5 năm đi làm là giai đoạn **đẩy mạnh mẫu số thu nhập** song song với học đầu tư trên số vốn nhỏ (để đóng "học phí rẻ" trước khi quản lý tiền tỷ).',
          },
          {
            type: 'table',
            caption: 'Ba tầng đòn bẩy thu nhập của kỹ sư (so sánh hiệu quả thực tế)',
            headers: ['Tầng', 'Trọng tâm', 'Tác động thu nhập', 'Ghi chú thực chiến'],
            rows: [
              [
                'Tầng 1: Kỹ năng lõi (0–2 năm)',
                'Sâu về nền tảng (Data, System, AI, Backend, Embedded, Sản xuất...) + giải quyết vấn đề thật',
                '1× → 1,8×',
                'Tránh học dàn trải công cụ thời thượng mà yếu tư duy gốc và giao tiếp kỹ thuật.',
              ],
              [
                'Tầng 2: Ngôn ngữ & Đòn bẩy công ty (2–4 năm)',
                'Tiếng Anh làm việc trực tiếp + chuyển sang công ty sản phẩm/FDI/remote trả theo giá trị đầu ra',
                '1,8× → 3,5×',
                'Cùng một dòng code, bán cho doanh thu USD cao hơn nhiều lần bán theo giờ công nội địa.',
              ],
              [
                'Tầng 3: Sở hữu & Tích lũy (3–7 năm)',
                'Side-product, tư vấn, ESOP, và chuyển dòng tiền thặng dư sang cổ phần DN có con hào',
                '3,5× → Tự do lựa chọn',
                'Chuyển từ bán thời gian lấy tiền sang sở hữu tài sản sinh tiền không phụ thuộc giờ làm.',
              ],
            ],
          },
          {
            type: 'callout',
            tone: 'trick',
            title: 'Thủ thuật đàm phán lương & "lợi thế không công bằng" của kỹ sư',
            text: '1) Luôn ghi lại "Sổ chiến tích" (Brag Document): mỗi dự án giúp tiết kiệm bao nhiêu giờ công, giảm bao nhiêu chi phí server, hay tăng bao nhiêu doanh thu — nói chuyện bằng CON SỐ chứ không nói "em chăm lắm". 2) Nhảy việc đúng nhịp 2–3 năm/lần khi đã học cạn môi trường cũ, luôn có offer khác trước khi thương lượng. 3) Tận dụng kiến thức nghề để đầu tư (Scuttlebutt kiểu Fisher): kỹ sư hiểu chuỗi cung ứng, phần mềm, bán dẫn, năng lượng, logistics tốt hơn nhiều môi giới chỉ đọc tin tức.',
          },
          {
            type: 'bullets',
            title: 'Lộ trình "thu hoạch kép" trong 5 năm đầu',
            items: [
              'Năm 1: Xây Quỹ khẩn cấp 6 tháng chi phí sinh hoạt (gửi tiết kiệm kỳ hạn linh hoạt) + đọc BCTC cơ bản trên chính nền tảng này.',
              'Năm 2–3: Đẩy tỷ lệ tiết kiệm lên 40%–55% thu nhập nhờ ở gọn, chưa mua xe sang/nợ tiêu dùng; DCA hàng tháng vào cổ phiếu/ETF chất lượng.',
              'Năm 4–5: Thu nhập tăng gấp 2–3× trong khi chi phí sống chỉ tăng 20%–30% — đây là "kỷ nguyên gom vốn vàng" trước tuổi 30.',
            ],
          },
        ],
        actions: [
          { kind: 'valuation', symbol: 'FPT', label: 'Thử định giá FPT (ngành kỹ sư hiểu rõ)' },
          { kind: 'screener', label: 'Mở Bộ lọc 13 chỉ số Con hào' },
        ],
        quiz: {
          question:
            'Với kỹ sư mới ra trường có vốn đầu tư 60 triệu VNĐ, quyết định nào thường tạo chênh lệch tài sản lớn nhất trong 3 năm tới?',
          options: [
            'Lướt sóng T+ để cố đạt 50%/năm trên 60 triệu',
            'Tăng thu nhập từ 15 → 30 tr/tháng, giữ chi phí ổn định và DCA đều vào tài sản tốt',
            'Vay margin 1:1 mua cổ phiếu đầu cơ để nhanh nhân đôi vốn',
          ],
          correctIndex: 1,
          explanation:
            'Tăng thu nhập + giữ tỷ lệ tiết kiệm cao tạo ra hàng trăm triệu vốn gốc mới mỗi năm (không có rủi ro cháy tài khoản), đồng thời rèn kỷ luật đầu tư trên vốn nhỏ trước khi số vốn vào giai đoạn lãi kép lớn.',
        },
      },
      {
        id: 'm1-l2',
        title: 'Phân bổ dòng tiền, Quỹ khẩn cấp & Máy tính Lãi kép của Kỹ sư',
        subtitle: 'Tự chế tạo "tấm lưới an toàn" và nhìn tận mắt điểm uốn kỳ diệu của lãi kép.',
        readMinutes: 8,
        keyTakeaways: [
          'Quỹ khẩn cấp 6–12 tháng = tấm lưới an toàn giúp bạn KHÔNG bao giờ buộc phải bán cổ phiếu đúng đáy khi mất việc hay ốm đau.',
          'Thủ thuật "Trả cho mình trước": ngày nhận lương tự động chuyển khoản tiết kiệm trước, tiêu phần còn lại.',
          'Lãi kép đi chậm ở 7–10 năm đầu nhưng dựng đứng ở năm 15–30 — hiểu đồ thị giúp bạn không bỏ cuộc sớm.',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'Người giàu thường có gia đình hoặc tài sản lớn làm bệ đỡ nên không hoảng loạn khi thị trường sập 40%. Kỹ sư mới ra trường **tự chế tạo đúng bệ đỡ đó** bằng 3 lớp tường lửa trước khi nghĩ tới làm giàu:',
          },
          {
            type: 'table',
            caption: 'Công thức phân bổ thu nhập tối ưu cho kỹ sư độc thân (giai đoạn gom vốn)',
            headers: ['Ngăn tiền', 'Tỷ lệ gợi ý', 'Nơi để tiền', 'Mục đích chiến lược'],
            rows: [
              [
                'Chi phí sống thiết yếu',
                '35% – 45%',
                'Tài khoản chi tiêu',
                'Thuê nhà hợp lý, ăn uống đủ chất (đừng tiết kiệm vào sức khỏe!), di chuyển gọn.',
              ],
              [
                'Tấm lưới an toàn (Quỹ khẩn cấp)',
                'Xây đủ 6–12 tháng trước',
                'Tiền gửi kỳ hạn 1–3T chia nhỏ',
                'Chặn hoàn toàn nguy cơ trở thành "người buộc phải bán" (forced seller) khi biến cố xảy ra.',
              ],
              [
                'Cỗ máy Tài sản (Đầu tư dài hạn)',
                '40% – 55%',
                'Cổ phiếu giá trị / ETF VN30/VN100',
                'Kích hoạt lãi kép sớm; chỉ dùng tiền rảnh 5–10 năm không động đến.',
              ],
              [
                'Học tập & Nâng cấp bản thân',
                '5% – 10%',
                'Sách, khóa học, ngoại ngữ, sức khỏe',
                'Khoản đầu tư có ROI cao nhất tuổi 22–30 (thường > 100%/năm!).',
              ],
            ],
          },
          {
            type: 'callout',
            tone: 'trick',
            title: '5 thủ thuật tài chính cá nhân thông minh tại Việt Nam',
            text: '• **Quy tắc "trả cho mình trước" ngày nhận lương:** Tự động trích tiền sang tài khoản đầu tư ngay mùng 1–5; đừng tiêu xong cuối tháng mới tiết kiệm.\n• **Quy tắc 48 giờ & quy đổi ra "giờ lao động":** Món đồ 6 triệu khi lương 100k/giờ nghĩa là bạn đổi 60 giờ đời mình — hỏi lại sau 48h xem có còn muốn không.\n• **Chống "lạm phát lối sống" (Lifestyle Creep):** Mỗi lần tăng lương +10 triệu, chỉ cho phép tăng chi tiêu tối đa 2–3 triệu, còn 7–8 triệu đổ thẳng vào đầu tư.\n• **Thẻ tín dụng chỉ để hoàn tiền & lịch sử đẹp:** Bật trích nợ tự động 100% dư nợ; lãi thẻ 25–35%/năm là "lãi kép ngược" giết chết mọi lợi nhuận chứng khoán.\n• **Tối ưu thuế & bảo hiểm cơ bản:** Đăng ký đầy đủ người phụ thuộc (nếu có), kiểm tra đóng BHXH đúng quy định, và ưu tiên bảo hiểm y tế/sức khỏe thuần túy thay vì hợp đồng đầu tư phí ẩn cao.',
          },
          {
            type: 'lab',
            labId: 'engineer_compound',
            title: 'Mô phỏng Tài chính Cá nhân & Điểm uốn Lãi kép Kỹ sư',
            subtitle:
              'Kéo các thanh trượt theo đúng lương và mục tiêu của bạn để thấy năm nào "tiền tự đẻ ra tiền" vượt qua tiền bạn tiết kiệm từ lương!',
          },
        ],
        quiz: {
          question: 'Vì sao Buffett nói hơn 95% tài sản của ông bùng nổ sau tuổi 65?',
          options: [
            'Vì ông chỉ mới bắt đầu đầu tư từ năm 60 tuổi',
            'Vì hàm mũ lãi kép có giai đoạn phẳng dài ở đầu và dựng đứng ở cuối nếu không bị đứt gãy giữa chừng',
            'Vì sau tuổi 65 ông bắt đầu dùng margin tối đa',
          ],
          correctIndex: 1,
          explanation:
            'Với tốc độ kép 15–20%/năm, 10 năm đầu vốn nhân lên ~4–6×, nhưng 20 năm sau vốn nhân 16–38×, và 40 năm nhân hàng trăm lần. Điều kiện duy nhất là không cháy tài khoản làm đứt chuỗi.',
        },
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 2: 5 CƠ CHẾ LÀM GIÀU THỰC SỰ & LỘT VỎ BUFFETT
  // =========================================================================
  {
    id: 'm2-buffett-mechanics',
    order: 2,
    level: 'co-ban',
    shortTitle: 'Bản chất Buffett',
    title: '5 Cơ chế làm giàu thực sự & Sự thật phía sau châm ngôn Warren Buffett',
    mentor: 'Warren Buffett & Giải phẫu Cấu trúc',
    bookRef: 'Berkshire Hathaway Letters + Buffett’s Alpha (AQR)',
    accentClass: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
    iconName: 'crown',
    summary:
      'Đọc xuyên qua lớp ngôn từ giản dị kiểu "ông nội miền Trung Tây" để thấy đúng 5 quy luật lạnh lùng của chủ nghĩa tư bản — và 3 vũ khí cấu trúc sách vở hiếm khi kể.',
    lessons: [
      {
        id: 'm2-l1',
        title: 'Giải mã 4 lời khuyên nổi tiếng của Buffett cạnh cơ chế thực sự',
        subtitle:
          'Buffett không bảo bạn tự dựng thế độc quyền — ông chỉ cho người thường cách mua cổ phần ngồi chung thuyền với những cỗ máy đó.',
        readMinutes: 8,
        keyTakeaways: [
          '"Con hào kinh tế" chính là thế độc quyền / trạm thu phí hợp pháp để né cạnh tranh tự do.',
          '"Giữ mãi mãi" là chiến thuật lãi kép né thuế (hoãn thuế lãi vốn = khoản vay 0% lãi suất).',
          '"Tham lam khi người khác sợ hãi" là săn người buộc phải bán (forced sellers) bằng tiền mặt sẵn có.',
          '"Nguyên tắc 1: Đừng mất tiền" là tự tạo tấm lưới bất đối xứng: sai mất ít, đúng ăn rất dày.',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'Nếu nghe qua, lời khuyên của Warren Buffett cực kỳ hiền lành. Nhưng khi đặt cạnh 5 cơ chế vận hành cốt lõi của tư bản (Độc quyền • Lưới an toàn • Trạm thu phí • Lãi kép né thuế • Mua tài sản bị ép bán), sự trùng khớp gần như tuyệt đối:',
          },
          {
            type: 'pair_grid',
            title: 'Bóc lớp vỏ ngôn từ: Châm ngôn công khai vs. Cơ chế lạnh lùng đằng sau',
            items: [
              {
                leftLabel: 'Lời khuyên công khai #1',
                leftText: '"Tìm doanh nghiệp có con hào kinh tế (Economic Moat)"',
                rightLabel: 'Cơ chế thực sự (Độc quyền & Trạm thu phí)',
                rightText:
                  'Buffett rất ghét cạnh tranh tự do vì nó giết biên lợi nhuận. Doanh nghiệp hoàn hảo giống "cây cầu thu phí độc nhất dẫn vào thành phố" — không cần đổi mới nhiều, chỉ cần ngồi thu tiền và tăng giá theo lạm phát.',
              },
              {
                leftLabel: 'Lời khuyên công khai #2',
                leftText: '"Thời gian nắm giữ yêu thích là mãi mãi"',
                rightLabel: 'Cơ chế thực sự (Lãi kép né thuế)',
                rightText:
                  'Berkshire gần như không chia cổ tức để tránh đánh thuế hai lần. Khoản thuế lãi vốn chưa thực hiện thực chất là "khoản vay không lãi suất từ chính phủ" tiếp tục đẻ ra lãi kép hàng chục năm.',
              },
              {
                leftLabel: 'Lời khuyên công khai #3',
                leftText: '"Tham lam khi người khác sợ hãi"',
                rightLabel: 'Cơ chế thực sự (Mua thứ người khác buộc phải bán)',
                rightText:
                  'Buffett ôm núi tiền mặt khổng lồ không phải vì nhát gan, mà để chờ thanh khoản đóng băng khi những người dùng đòn bẩy bị ép bán tháo tài sản tốt với giá rẻ mạt.',
              },
              {
                leftLabel: 'Lời khuyên công khai #4',
                leftText: '"Nguyên tắc 1: Đừng mất tiền" & Biên an toàn',
                rightLabel: 'Cơ chế thực sự (Tự tạo tấm lưới an toàn)',
                rightText:
                  'Người không sinh ra có bệ đỡ phải tự tạo sự bất đối xứng bằng cách chỉ mua dưới giá trị thực và luôn giữ thanh khoản: sai thì mất ít, đúng thì ăn rất dày.',
              },
            ],
          },
          {
            type: 'callout',
            tone: 'quote',
            title: 'Jeff Bezos hỏi Buffett: "Sao đơn giản vậy mà chẳng ai bắt chước?"',
            text: '"Vì chẳng ai muốn giàu chậm cả."',
            author: 'Warren Buffett',
          },
        ],
        actions: [{ kind: 'screener', label: 'Đi tìm "cây cầu thu phí" trong Bộ lọc Con hào' }],
      },
      {
        id: 'm2-l2',
        title: 'Hai tầng rào cản: Tâm lý bầy đàn & 3 vũ khí cấu trúc ít sách nào nói',
        subtitle:
          'Hiểu rõ rào cản nào bạn vượt được (tâm lý) và rào cản nào không thể sao chép máy móc (cấu trúc tỷ phú).',
        readMinutes: 9,
        keyTakeaways: [
          'Tầng 1 (Tâm lý): Chờ 20–30 năm đi ngược dopamine & bản năng bầy đàn — nhưng bạn hoàn toàn rèn được.',
          'Tầng 2 (Cấu trúc): Insurance Float (1,6–1,7×, lãi 0%, không call margin), kèo riêng 2008 và bệ phóng ban đầu.',
          'Kết luận thực tế: Không sao chép được quy mô tỷ phú, nhưng vẫn vượt xa 90% đám đông bằng công cụ hợp pháp.',
        ],
        blocks: [
          {
            type: 'heading',
            text: '1. Rào cản tâm lý (thứ bạn có thể tự chiến thắng)',
          },
          {
            type: 'paragraph',
            text: 'Sống dưới mức thu nhập, chịu nhàm chán 15–25 năm để lãi kép vào đoạn dốc đứng, và giữ cái đầu lạnh mua vào đúng lúc tin tức đen tối nhất là điều đi ngược hoàn toàn sinh học dopamine lẫn tâm lý bầy đàn. Đó cũng là lý do **chỉ cần giữ kỷ luật đều đặn, bạn đã tự động loại 90% đối thủ cạnh tranh trên thị trường**.',
          },
          {
            type: 'heading',
            text: '2. Rào cản cấu trúc (sự thật sách vở về Buffett hiếm nhấn mạnh)',
          },
          {
            type: 'bullets',
            items: [
              '**Đòn bẩy "Float" từ bảo hiểm:** Nghiên cứu nổi tiếng *Buffett’s Alpha* (quỹ AQR) chứng minh lợi nhuận siêu việt của Berkshire đến từ việc dùng *insurance float* — tiền phí bảo hiểm thu trước, bồi thường sau nhiều năm. Nó giống khoản vay đòn bẩy **1,6× – 1,7× lãi suất ~0%** (thậm chí âm!) và lợi hại nhất là **KHÔNG BAO GIỜ bị call margin** khi thị trường sập.',
              '**Đặc quyền "kèo riêng" trong khủng hoảng:** Năm 2008, người thường mua Goldman Sachs hay GE trên sàn vẫn đối mặt nguy cơ mất trắng. Còn Buffett vào phòng kín ký mua cổ phiếu ưu đãi cổ tức **10%/năm kèm chứng quyền giá hời**, rồi hưởng lợi trực tiếp từ gói giải cứu của chính phủ Mỹ.',
              '**Bệ phóng ban đầu:** Cha ông là nghị sĩ Quốc hội Mỹ kiêm chủ công ty môi giới chứng khoán. Trí tuệ và kỷ luật của Buffett là thật, nhưng bệ phóng đó cho ông tấm lưới an toàn học đầu tư từ năm 11 tuổi và kết nối gõ cửa gặp trực tiếp lãnh đạo GEICO năm 20 tuổi.',
            ],
          },
          {
            type: 'lab',
            labId: 'buffett_truth',
            title: 'Mô phỏng trực quan: Giàu chậm vs. Đứt gãy & Sức mạnh của Float vs. Margin',
            subtitle:
              'Tự tay chuyển đổi giữa 2 thí nghiệm để thấy tại sao nhà đầu tư cá nhân tuyệt đối KHÔNG nên bắt chước đòn bẩy kiểu Buffett bằng margin!',
          },
          {
            type: 'callout',
            tone: 'insight',
            title: 'Hành động khôn ngoan nhất cho người thường (kỹ sư VN)',
            text: 'Triết lý của Buffett là phiên bản **nhân đạo và hợp pháp nhất** để nương theo quy luật tư bản. Bạn không có Float bảo hiểm — nhưng bạn có **thu nhập kỹ sư ổn định không bị call margin** (gần giống dòng tiền mặt đều!), không bị áp lực so sánh quý như quỹ lớn, và có quyền đứng ngoài chờ giá rẻ.',
          },
        ],
        quiz: {
          question:
            'Điểm khác biệt nguy hiểm nhất giữa Insurance Float của Berkshire và tài khoản Margin của nhà đầu tư cá nhân là gì?',
          options: [
            'Float có lãi suất cao hơn margin',
            'Margin có lãi suất cao VÀ bị ép bán (call margin) đúng lúc thị trường sập sâu nhất',
            'Cả hai đều giống hệt nhau về rủi ro',
          ],
          correctIndex: 1,
          explanation:
            'Chính vì Float lãi suất ~0% và KHÔNG bị call margin, Buffett sống sót và gom hàng trong khủng hoảng. Người thường dùng margin bắt chước Buffett sẽ bị ép bán đúng đáy (trở thành mồi cho người cầm tiền mặt).',
        },
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 3: NGUYÊN LÝ KẾ TOÁN CƠ BẢN & BCTC VIỆT NAM (TT99/2025)
  // =========================================================================
  {
    id: 'm3-accounting',
    order: 3,
    level: 'co-ban',
    shortTitle: 'Đọc BCTC & TT99',
    title: 'Nguyên lý Kế toán cơ bản & Đọc BCTC Việt Nam (Thông tư 99/2025)',
    mentor: 'Ngôn ngữ Kinh doanh',
    bookRef: 'Financial Statement Analysis + Chuẩn TT99/2025 & TT200',
    accentClass: 'text-sky-600 dark:text-sky-400',
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
    iconName: 'file_text',
    summary:
      'Kế toán là ngôn ngữ của kinh doanh. Hiểu mối liên hệ giữa 3 báo cáo, những mã số TT99/2025 đổi mới từ 2026 và cách bắt thóp "lãi trên giấy" ở Việt Nam.',
    lessons: [
      {
        id: 'm3-l1',
        title: 'Sơ đồ 3 Báo cáo Tài chính & Cách tiền thật chảy qua doanh nghiệp',
        subtitle: 'Tưởng tượng doanh nghiệp như một chiếc xe: THTC là ảnh chụp, KQKD là tốc độ, LCTT là bình xăng thật.',
        readMinutes: 8,
        keyTakeaways: [
          'Tài sản (Mã 270) luôn bằng Nợ phải trả (Mã 300) + Vốn chủ sở hữu (Mã 400).',
          'KQKD tính theo nguyên tắc dồn tích (có thể ghi nhận lãi dù chưa thu được tiền mặt!).',
          'LCTT nói sự thật về tiền mặt; đặc biệt chuẩn VAS tách lãi tiền gửi (Mã 27/32700) khỏi CFO!',
        ],
        blocks: [
          {
            type: 'lab',
            labId: 'accounting_flow',
            title: 'Bản đồ tương tác 3 Báo cáo Tài chính & Mã số TT99/2025',
            subtitle:
              'Bấm vào từng báo cáo hoặc khoản mục trọng yếu để xem ý nghĩa đời thực, mã số mới (2026) và dấu hiệu cảnh báo đỏ.',
          },
          {
            type: 'table',
            caption: '3 mã số quan trọng dịch chuyển từ 01/01/2026 (Thông tư 99/2025/TT-BTC vs TT200)',
            headers: ['Chỉ tiêu', 'Mã cũ (TT200 ≤ 2025)', 'Mã mới (TT99 ≥ 2026)', 'Lưu ý khi đọc BCTC'],
            rows: [
              ['Vay ngắn hạn', 'Mã 320', 'Mã 321', 'Nằm trên Báo cáo Tình hình Tài chính (tên mới của CĐKT).'],
              ['Vay dài hạn', 'Mã 338', 'Mã 339', 'Cộng 321 + 339 để ra tổng nợ vay chịu lãi.'],
              ['Chi phí đi vay / lãi vay', 'Mã 23 (KQKD)', 'Mã 24 (KQKD)', 'Dùng tính EBIT = LNTT (50) + Chi phí đi vay (24).'],
              ['Dự phòng HTM ngắn hạn', 'Gộp chung', 'Mã 11457 (số âm)', 'Cần trừ vào HTM để lấy tiền gửi ròng thực tế.'],
            ],
          },
          {
            type: 'callout',
            tone: 'warning',
            title: 'Vì sao Lợi nhuận (KQKD) ≠ Tiền thật (CFO)?',
            text: 'Khi công ty bán 100 tỷ hàng chịu (khách chưa trả tiền), KQKD vẫn ghi **Doanh thu 100 tỷ & Lãi 20 tỷ** ngay lập tức! Nhưng tiền mặt trong két = **0 đồng** — phần chưa thu nằm trong **Phải thu khách hàng (Mã 131)**. Luôn kiểm tra `CFO / LNST ≥ 1,0` qua 3–5 năm để chắc chắn tiền thật chảy về két!',
          },
        ],
        actions: [
          { kind: 'ticker', symbol: 'BMP', label: 'Mở BCTC BMP (mẫu DN tiền mặt sạch)' },
          { kind: 'ticker', symbol: 'MWG', label: 'Mở BCTC MWG (xem khoản 123 & 32700)' },
        ],
      },
      {
        id: 'm3-l2',
        title: '5 chiêu "xào nấu" BCTC thường gặp ở Việt Nam & Cách bắt thóp nhanh',
        subtitle: 'Đọc ngược từ Cờ đỏ trước khi tin vào câu chuyện tăng trưởng đẹp như mơ của ban lãnh đạo.',
        readMinutes: 7,
        keyTakeaways: [
          'Phải thu & Tồn kho tăng nhanh gấp 1,5–2× Doanh thu liên tiếp → nghi ngờ ghi nhận doanh thu ảo hoặc hàng ế.',
          'Lợi nhuận thoát lỗ nhờ "Lợi nhuận khác" (Mã 40) hoặc lãi bán công ty con (Mã 21) không bền vững.',
          'Vay dài hạn/ngắn hạn cao nhưng vẫn ôm nhiều "phải thu khác" hoặc "ủy thác đầu tư" → rủi ro rút ruột.',
        ],
        blocks: [
          {
            type: 'table',
            caption: 'Bảng kiểm "phát hiện mùi" trên BCTC doanh nghiệp niêm yết VN',
            headers: ['Thủ thuật', 'Dấu hiệu trên BCTC', 'Cách kiểm chứng nhanh'],
            rows: [
              [
                '1. Bán chịu ép doanh số',
                'Mã 131 (Phải thu KH) phình nhanh hơn Doanh thu (Mã 10), CFO yếu',
                'Xem chỉ tiêu #2 và #8 (`CFO / LNST < 0,7–0,8`) trên `/screener`.',
              ],
              [
                '2. Giấu chi phí vào Tồn kho / XDCB',
                'Hàng tồn kho (140) hoặc XDCB dở dang (242) treo nhiều năm không biến thành doanh thu',
                'Soi vòng quay tồn kho giảm đều & đọc thuyết minh XDCB dở dang.',
              ],
              [
                '3. "Lãi một lần" ngụy trang thành lõi',
                'LNST tăng mạnh nhưng nhờ Mã 40 (bán đất/thanh lý) hoặc Mã 21 (bán cổ phần)',
                'Bật lọc **Loại lợi nhuận bất thường (Mã 40)** trên trang `/valuation`.',
              ],
              [
                '4. Tăng trưởng bằng M&A đắt đỏ',
                'Goodwill (Mã 269) > 30% VCSH, tăng mạnh sau các thương vụ mua lại',
                'Kiểm tra xem ROIC sau M&A có tăng không hay đang tụt dốc.',
              ],
              [
                '5. Rút ruột qua "Phải thu khác / Hợp tác"',
                'Vay nợ ngân hàng trả lãi 9–11% nhưng cho bên liên quan vay / đặt cọc mua dự án',
                'Đọc thuyết minh giao dịch với bên liên quan & cổ tức tiền mặt thực trả (Mã 36).',
              ],
            ],
          },
          {
            type: 'callout',
            tone: 'trick',
            title: 'Câu hỏi vàng kiểm tra tiền thật trong 10 giây',
            text: '"Nếu công ty lãi hàng nghìn tỷ suốt 5 năm qua, vậy **tiền đi đâu hết?**" — Chỉ có 3 chỗ lành mạnh: (1) Nằm trong Tiền + tiền gửi (110 + 123), (2) Trả hết nợ vay (321 + 339), hoặc (3) Chia cổ tức tiền mặt thật (Mã 36 LCTT). Nếu cả 3 đều trống rỗng mà Phải thu/Tài sản khác phình to → **CHẠY NGAY!**',
          },
        ],
        actions: [{ kind: 'screener', label: 'Quét doanh nghiệp không có Cờ đỏ trên /screener' }],
        quiz: {
          question:
            'Một công ty báo LNST tăng 40%/năm suốt 3 năm nhưng CFO cộng dồn chỉ bằng 0,3 lần LNST và Phải thu khách hàng tăng gấp đôi tốc độ Doanh thu. Điều gì có khả năng xảy ra nhất?',
          options: [
            'Công ty đang có con hào kinh tế cực mạnh',
            'Lợi nhuận chủ yếu nằm trên giấy (bán chịu ép doanh số, khó thu tiền thật)',
            'Chắc chắn công ty sắp chia cổ tức tiền mặt rất cao',
          ],
          correctIndex: 1,
          explanation:
            'Khi lợi nhuận không chuyển thành tiền mặt (CFO/LNST < 0,7) mà Phải thu khách hàng phình to, doanh nghiệp rất có thể đang nới lỏng bán chịu hoặc ghi nhận doanh thu ảo.',
        },
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 4: ĐẦU TƯ GIÁ TRỊ & PHƯƠNG PHÁP WARREN BUFFETT
  // =========================================================================
  {
    id: 'm4-buffett-value',
    order: 4,
    level: 'trung-cap',
    shortTitle: 'Buffett & Con hào',
    title: 'Đầu tư Giá trị thực chiến & Bộ máy chọn cổ phiếu kiểu Warren Buffett',
    mentor: 'Warren Buffett & Benjamin Graham',
    bookRef: 'The Intelligent Investor + Buffett’s Essays',
    accentClass: 'text-blue-600 dark:text-blue-400',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
    iconName: 'gem',
    summary:
      'Gắn trực tiếp 13 chỉ số Con hào (/screener) và 8 phương pháp định giá (/valuation) vào tư duy tiến hóa của Buffett từ "Điếu xì gà" sang "Doanh nghiệp tuyệt vời giá hợp lý".',
    lessons: [
      {
        id: 'm4-l1',
        title: 'Sự tiến hóa: Từ "Điếu xì gà" Graham đến "See’s Candies" & Apple của Buffett',
        subtitle: 'Tại sao mua cổ phiếu tuyệt vời ở giá hợp lý thắng xa cổ phiếu tồi ở giá rẻ mạt?',
        readMinutes: 7,
        keyTakeaways: [
          'Graham (Cigar Butt): mua tài sản rẻ hơn 2/3 NCAV, ăn "một hơi miễn phí" rồi bán — khó nhân quy mô.',
          'Buffett + Munger (Quality Compounder): tìm DN có ROIC > 15–20%, ít cần tái đầu tư máy móc (RONTA cao), nắm giữ dài hạn.',
          'Công thức quyết định: Con hào kinh tế (/screener) + Định giá hợp lý & Biên an toàn (/valuation).',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'Ban đầu Buffett là học trò thuần túy của Benjamin Graham: săn những công ty xấu nhưng giá rẻ hơn cả tiền mặt + tồn kho trừ sạch nợ (`NCAV`). Sau khi gặp Charlie Munger và mua **See’s Candies** (1972) với giá 25 triệu USD (gấp 3× giá trị sổ sách lúc đó!), Buffett nhận ra một chân lý thay đổi toàn bộ cuộc đời mình:',
          },
          {
            type: 'callout',
            tone: 'quote',
            title: 'Châm ngôn chuyển mình của Buffett',
            text: '"Mua một công ty tuyệt vời với giá hợp lý tốt hơn rất nhiều so với mua một công ty tầm thường với giá tuyệt vời."',
            author: 'Warren Buffett (học từ Charlie Munger)',
          },
          {
            type: 'lab',
            labId: 'buffett_capital_lab',
            title: 'So sánh trực quan: Cỗ máy ngốn vốn vs. Cỗ máy in tiền nhẹ vốn (10 năm)',
            subtitle:
              'Tại sao Buffett mê See’s Candies & Apple (CapEx thấp, RONTA cao) và rất thận trọng với hãng hàng không / nhà máy phải thay máy liên tục?',
          },
          {
            type: 'bullets',
            title: '5 nguồn gốc tạo nên Con hào kinh tế (Economic Moat) bền vững',
            items: [
              '**Tài sản vô hình / Thương hiệu & Quyền định giá:** Khách vẫn mua dù tăng giá 5–10% (VD: sữa, dược phẩm đầu ngành, kẹo See’s, iPhone).',
              '**Chi phí chuyển đổi cao (Switching Cost):** Đổi nhà cung cấp quá tốn kém và rủi ro (VD: phần mềm ngân hàng, hệ thống ERP, linh kiện cốt lõi).',
              '**Hiệu ứng mạng lưới (Network Effect):** Càng nhiều người dùng, sản phẩm càng có giá trị (VD: sàn giao dịch, mạng xã hội, nền tảng thanh toán).',
              '**Lợi thế chi phí thấp:** Quy mô lớn hoặc vị trí độc tôn giúp bán rẻ hơn đối thủ mà biên vẫn cao (VD: nhà máy thép/nhựa quy mô số 1).',
              '**Quy mô hiệu quả / Độc quyền tự nhiên:** Thị trường chỉ đủ chỗ cho 1–2 người chơi (VD: cấp nước địa phương, cảng biển, sân bay).',
            ],
          },
        ],
        actions: [
          { kind: 'screener', label: 'Lọc nhóm "Siêu phẩm Buffett" trên /screener' },
          { kind: 'valuation', symbol: 'BMP', label: 'Định giá BMP (con hào nhựa xây dựng)' },
        ],
      },
      {
        id: 'm4-l2',
        title: 'Owner Earnings, Quy tắc 1 Đô la & Cách thực hành 1–1 trên web này',
        subtitle: 'Nối lý thuyết sách giáo khoa thẳng vào 3 bước thao tác thật trên VN BCTC.',
        readMinutes: 7,
        keyTakeaways: [
          'Owner Earnings loại bỏ sự bóp méo khi công ty đang dồn CapEx xây nhà máy mở rộng.',
          'Quy tắc 1 đô la kiểm tra năng lực phân bổ vốn của ban lãnh đạo qua 5–10 năm.',
          'Không bao giờ mua 1 cổ phiếu chỉ vì P/E thấp — phải kiểm tra chu kỳ và Reverse DCF.',
        ],
        blocks: [
          {
            type: 'formula',
            label: 'Lợi nhuận chủ sở hữu (Owner Earnings — Buffett 1986)',
            expression: 'Owner Earnings = LNST + Khấu hao (Mã 02) − Maintenance CapEx − ΔVốn lưu động',
            note: 'Thực chiến trên BCTC VN: lấy CFO (Mã 20) − Khấu hao (Mã 02) làm mức xấp xỉ bảo thủ khi doanh nghiệp đang mở rộng mạnh (ví dụ BWE, HPG, FPT).',
          },
          {
            type: 'formula',
            label: 'Quy tắc 1 đô la (The One-Dollar Premise)',
            expression: 'Tỷ số tạo giá trị = (Vốn hóa năm cuối − Vốn hóa năm đầu) / Tổng lợi nhuận giữ lại',
            note: 'Nếu tỷ số < 1,0 trong 5–10 năm → ban lãnh đạo giữ tiền cổ đông đi đầu tư kém hiệu quả hơn là trả cổ tức cho cổ đông tự gửi ngân hàng!',
          },
          {
            type: 'table',
            caption: 'Quy trình 3 bước "Vừa lọc vừa học" ngay trên ứng dụng VN BCTC',
            headers: ['Bước', 'Trang sử dụng', 'Câu hỏi cốt lõi cần trả lời'],
            rows: [
              ['Bước 1: Sàng Con hào', '/screener (preset "Đạt chuẩn Con Hào")', 'Doanh nghiệp có ROIC > 15%, Biên gộp bền, CFO ≥ LNST, Nợ thấp qua 7–10 năm không?'],
              ['Bước 2: Soi BCTC gốc', '/ticker/<MÃ>', 'Lợi nhuận đến từ lõi hay bán tài sản? Tồn kho/Phải thu/Người mua trả trước (312) có sạch không?'],
              ['Bước 3: Định giá & Reverse DCF', '/valuation/<MÃ>', 'Giá hiện tại đòi tăng trưởng bao nhiêu %/năm? Lợi nhuận kỳ vọng có ≥ 12%/năm và đủ biên an toàn không?'],
            ],
          },
        ],
        actions: [
          { kind: 'valuation', symbol: 'DGC', label: 'Soi P/B–ROE & EV/EBIT của DGC' },
          { kind: 'valuation', symbol: 'BWE', label: 'So sánh Owner Earnings vs FCF của BWE' },
          { kind: 'valuation', symbol: 'VCB', label: 'Xem P/B gắn ROE cho Ngân hàng VCB' },
        ],
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 5: TRÍ KHÔN CHARLIE MUNGER
  // =========================================================================
  {
    id: 'm5-munger',
    order: 5,
    level: 'trung-cap',
    shortTitle: 'Trí khôn Munger',
    title: 'Charlie Munger: Nghịch đảo, Mô hình tư duy đa ngành & 10 thiên kiến chết người',
    mentor: 'Charlie Munger',
    bookRef: 'Poor Charlie’s Almanack',
    accentClass: 'text-indigo-600 dark:text-indigo-400',
    badgeClass: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    iconName: 'brain',
    summary:
      'Người bạn đồng hành biến Buffett từ thợ săn giá rẻ thành huyền thoại. Cách dùng "Nghịch đảo" (Inversion) và tránh những cái bẫy ngu ngốc mà bộ não tự giăng ra.',
    lessons: [
      {
        id: 'm5-l1',
        title: 'Nghịch đảo (Inversion) & Mạng lưới mô hình tư duy đa ngành',
        subtitle: '"Chỉ cho tôi biết chỗ tôi sẽ chết, để tôi không bao giờ đặt chân tới đó."',
        readMinutes: 7,
        keyTakeaways: [
          'Đừng cố tỏ ra thiên tài — chỉ cần liên tục tránh những lỗi ngu ngốc đã được biết trước.',
          'Mạng lưới mô hình tư duy (Latticework): kết hợp Toán, Tâm lý, Sinh học tiến hóa, Vật lý, Kinh tế.',
          'Hiệu ứng Lollapalooza: khi nhiều động lực/thiên kiến cùng đẩy 1 hướng → tạo bong bóng hoặc sụp đổ cực đoan.',
        ],
        blocks: [
          {
            type: 'callout',
            tone: 'quote',
            title: 'Nguyên tắc sống của Charlie Munger',
            text: '"Thật đáng kinh ngạc những lợi thế dài hạn mà những người như chúng tôi đạt được nhờ chỉ cố gắng **liên tục không làm điều ngu ngốc**, thay vì cố tỏ ra cực kỳ thông minh."',
            author: 'Charlie Munger',
          },
          {
            type: 'table',
            caption: 'Hỏi xuôi vs. Nghịch đảo kiểu Munger trong đầu tư chứng khoán VN',
            headers: ['Câu hỏi xuôi (mơ hồ)', 'Câu hỏi nghịch đảo kiểu Munger (sắc lẹm)'],
            rows: [
              ['Làm sao để lãi 30%/năm?', 'Điều gì chắc chắn làm tôi CHÁY tài khoản? → Margin cao, all-in 1 mã penny, tin đồn hội nhóm, công ty rút ruột.'],
              ['Cổ phiếu này có tăng không?', 'Kịch bản nào khiến công ty này phá sản hoặc mất 50% giá trị? → Nợ trái phiếu, đứt gãy khách hàng lớn, mất lợi thế giá.'],
              ['Tôi mua giá này có hời không?', 'Nếu 3 năm nữa thị trường xấu và tăng trưởng chậm lại một nửa, tôi có lỗ nặng không?'],
            ],
          },
          {
            type: 'bullets',
            title: '5 mô hình tư duy nền tảng cho kỹ sư đầu tư',
            items: [
              '**Toán học:** Lãi kép, Xác suất & Giá trị kỳ vọng (Expected Value), Hồi quy về trung bình (biên lợi nhuận cực cao rồi sẽ hút đối thủ).',
              '**Kinh tế vi mô:** Lợi thế quy mô, Chi phí cơ hội (so cổ phiếu A với cổ phiếu tốt nhất mình đang có + gửi ngân hàng!), Độ co giãn giá.',
              '**Sinh học tiến hóa:** Ngách sinh thái (Niche) — tại sao một DN nhỏ thống trị 1 thị trường ngách lại bền hơn DN lớn đánh nhau trực diện.',
              '**Vật lý & Kỹ thuật (quá quen với kỹ sư!):** Biên dự phòng an toàn (cầu chịu 10 tấn thiết kế chịu 30 tấn!), Điểm tới hạn (Tipping point), Phản hồi âm/dương.',
              '**Tâm lý học:** Con người bị chi phối mạnh bởi *cơ chế khuyến khích (Incentives)* — "Đừng hỏi thợ cắt tóc xem bạn có cần cắt tóc không!".',
            ],
          },
        ],
      },
      {
        id: 'm5-l2',
        title: 'Bảng kiểm Pre-Mortem & 10 thiên kiến tâm lý trước khi bấm nút MUA',
        subtitle: 'Bộ lọc tự kiểm tra bắt buộc để chống FOMO, thiên kiến xác nhận và hiệu ứng bầy đàn.',
        readMinutes: 6,
        keyTakeaways: [
          'Kẻ thù lớn nhất của nhà đầu tư không phải VN-Index mà chính là bộ não đầy thiên kiến của chính mình.',
          'Luôn viết ra "3 lý do tôi có thể SAI" trước khi giải ngân bất kỳ cổ phiếu nào.',
        ],
        blocks: [
          {
            type: 'lab',
            labId: 'munger_premortem',
            title: 'Phòng thí nghiệm Pre-Mortem: Kiểm tra 10 thiên kiến tâm lý Munger',
            subtitle:
              'Tích vào các mục đúng với mã cổ phiếu bạn đang định mua để đo mức độ tỉnh táo trước khi xuống tiền!',
          },
          {
            type: 'callout',
            tone: 'tip',
            title: 'Quy tắc Incentives của Munger khi đọc báo cáo phân tích',
            text: 'Luôn hỏi: **"Người khuyên tôi mua mã này được trả tiền bằng cách nào?"** Môi giới có phí khi bạn quay vòng lệnh (lãi/lỗ không đổi). Công ty cần bán cổ phiếu phát hành thêm luôn vẽ tương lai màu hồng. Người có lợi ích gắn trực tiếp vào cổ tức & giá trị dài hạn mới là người nên nghe.',
          },
        ],
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 6: PHILIP FISHER
  // =========================================================================
  {
    id: 'm6-fisher',
    order: 6,
    level: 'trung-cap',
    shortTitle: 'Philip Fisher',
    title: 'Philip Fisher: Điều tra thực địa (Scuttlebutt) & Tăng trưởng chất lượng cao',
    mentor: 'Philip Fisher',
    bookRef: 'Common Stocks and Uncommon Profits (1958)',
    accentClass: 'text-teal-600 dark:text-teal-400',
    badgeClass: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30',
    iconName: 'binoculars',
    summary:
      'Nếu Graham dạy tìm giá rẻ, Fisher dạy tìm **doanh nghiệp tăng trưởng phi thường** để giữ nhiều năm — thứ biến Buffett thành "85% Graham, 15% Fisher" (và sau này hơn thế nhiều).',
    lessons: [
      {
        id: 'm6-l1',
        title: 'Phương pháp Scuttlebutt: Vũ khí thực địa cực mạnh cho kỹ sư ở Việt Nam',
        subtitle: 'Đừng chỉ ngồi nhìn file PDF — đi hỏi khách hàng, đối thủ, nhà cung cấp và chính người dùng sản phẩm.',
        readMinutes: 7,
        keyTakeaways: [
          'Scuttlebutt là thu thập thông tin đa chiều từ chuỗi giá trị thực thay vì chỉ nghe ban lãnh đạo nói.',
          'Một kỹ sư làm việc trong ngành có lợi thế đi trước giới tài chính nhiều quý khi nhận ra sản phẩm nào thực sự tốt.',
          'Kết hợp số liệu định lượng (/screener) + kiểm chứng định tính (Fisher) = bộ lọc cực mạnh.',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'BCTC chỉ kể lại **quá khứ**. Còn phương pháp **Scuttlebutt** của Fisher giúp bạn nhìn thấy **tương lai 3–5 năm tới** trước khi nó kịp hiện lên con số doanh thu và lợi nhuận:',
          },
          {
            type: 'bullets',
            title: 'Cách làm Scuttlebutt miễn phí & hợp pháp ngay tại Việt Nam',
            items: [
              '**Đi trải nghiệm như khách hàng thật:** Muốn mua cổ phiếu bán lẻ (MWG/FRT/PNJ)? Vào 3 cửa hàng xem thái độ nhân viên, lượng khách giờ cao điểm, tồn kho kệ hàng và so giá với đối thủ!',
              '**Đọc đánh giá thật & hỏi người trong ngành:** Tìm kỹ sư/nhân viên cũ trên LinkedIn, diễn đàn nghề nghiệp, hội nhóm đại lý (vật liệu xây dựng, ống nhựa, sơn, phân bón, dược...).',
              '**Soi đối thủ cạnh tranh:** Hỏi đối thủ: *"Bạn ngại công ty nào nhất trong ngành và tại sao?"* — người mà mọi đối thủ đều kiêng nể thường là doanh nghiệp có con hào thật.',
              '**Nghe lại ghi chép ĐHCĐ / Thư cổ đông 3–5 năm trước:** Ban lãnh đạo nói năm 2022 có làm đúng vào năm 2025 không, hay năm nào cũng thất hứa và đổ lỗi cho vĩ mô?',
            ],
          },
          {
            type: 'table',
            caption: 'Rút gọn 15 tiêu chí Fisher thành 6 câu hỏi kiểm tra nhanh',
            headers: ['Nhóm Fisher', 'Câu hỏi cốt lõi'],
            rows: [
              ['1. Dư địa thị trường', 'Sản phẩm/dịch vụ có đủ dư địa tăng doanh thu liên tục trong ít nhất 5–10 năm tới không?'],
              ['2. R&D & Đổi mới', 'Ban lãnh đạo có tiếp tục phát triển sản phẩm mới khi sản phẩm cũ chưa bão hòa không?'],
              ['3. Sức mạnh bán hàng & biên LN', 'Đội ngũ phân phối có vượt trội? Biên gộp có đủ dày để bảo vệ khỏi đối thủ không?'],
              ['4. Chi phí & Vận hành', 'Công ty có liên tục kiểm soát tốt chi phí (SG&A/Lợi nhuận gộp thấp dần) không?'],
              ['5. Văn hóa & Nhân sự', 'Môi trường có giữ chân nhân tài giỏi, chiều sâu đội ngũ lãnh đạo (không phụ thuộc 1 người)?'],
              ['6. Chính trực (QUAN TRỌNG NHẤT)', 'Ban lãnh đạo có thẳng thắn kể cả khi mọi thứ xấu đi (hay chỉ khoe tin tốt, giấu lỗ)?'],
            ],
          },
          {
            type: 'callout',
            tone: 'insight',
            title: 'Khi nào BÁN cổ phiếu? (Chỉ 3 lý do duy nhất của Fisher)',
            text: '1) Bạn nhận ra **mình đã đánh giá sai** ngay từ đầu (luận điểm đầu tư bị gãy).\n2) Doanh nghiệp **không còn giữ được các tiêu chí chất lượng** (mất con hào, lãnh đạo tha hóa).\n3) Có một cơ hội khác **vượt trội rõ rệt hơn nhiều** (xét cả chi phí cơ hội và thuế).\n*Lưu ý:* "Giá đã tăng nhiều rồi" hay "sợ thị trường chỉnh nhẹ" KHÔNG phải là lý do bán một doanh nghiệp phi thường!',
          },
        ],
        actions: [
          { kind: 'valuation', symbol: 'FPT', label: 'Soi FPT bằng góc nhìn tăng trưởng dài hạn' },
          { kind: 'valuation', symbol: 'VNM', label: 'Kiểm tra dư địa tăng trưởng VNM' },
        ],
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 7: KINH TẾ VĨ MÔ RAY DALIO
  // =========================================================================
  {
    id: 'm7-dalio-macro',
    order: 7,
    level: 'nang-cao',
    shortTitle: 'Vĩ mô Ray Dalio',
    title: 'Cỗ máy Kinh tế Vĩ mô Ray Dalio: Tín dụng, Lãi suất & Chu kỳ Nợ',
    mentor: 'Ray Dalio',
    bookRef: 'How the Economic Machine Works & Principles for Dealing with Changing World Order',
    accentClass: 'text-orange-600 dark:text-orange-400',
    badgeClass: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
    iconName: 'globe',
    summary:
      'Vĩ mô trông phức tạp nhưng thực chất vận hành như một cỗ máy đơn giản gồm 3 lực. Hiểu lãi suất, lạm phát, tỷ giá và chu kỳ tín dụng để biết "mùa kinh tế" hiện tại là gì.',
    lessons: [
      {
        id: 'm7-l1',
        title: '3 lực chi phối mọi nền kinh tế & Chu kỳ nợ ngắn – dài hạn',
        subtitle: 'Chi tiêu của người này chính là thu nhập của người kia — và tín dụng chính là chất khuếch đại chu kỳ.',
        readMinutes: 9,
        keyTakeaways: [
          'Cỗ máy kinh tế = (1) Tăng trưởng năng suất dài hạn + (2) Chu kỳ nợ ngắn hạn (5–8 năm) + (3) Chu kỳ nợ dài hạn (75–100 năm).',
          'Nền kinh tế Việt Nam rất nhạy với **tăng trưởng tín dụng, lãi suất huy động/cho vay và tỷ giá USD/VND**.',
          'Kéo thanh trượt dưới đây để thấy tài sản nào tỏa sáng ở từng pha chu kỳ!',
        ],
        blocks: [
          {
            type: 'paragraph',
            text: 'Ray Dalio giải thích toàn bộ kinh tế vĩ mô bằng một phương trình cực kỳ dễ nhớ: **Giao dịch đơn giản = Tiền + Tín dụng**. Khi ngân hàng bơm tín dụng dễ dàng, chi tiêu tăng → thu nhập tăng → giá tài sản (đất, cổ phiếu) tăng → tài sản thế chấp nở ra → lại vay thêm được nhiều hơn. Nhưng vì tín dụng thực chất là **"mượn sức mua của tương lai"**, đến một lúc gánh trả nợ vượt tốc độ tăng thu nhập, chu kỳ buộc phải đảo chiều.',
          },
          {
            type: 'lab',
            labId: 'dalio_cycle',
            title: 'Mô phỏng Cỗ máy Kinh tế & Chu kỳ Nợ Ray Dalio (Interactive)',
            subtitle:
              'Kéo thanh vị trí trên chu kỳ để xem hành động của NHTW (Fed / NHNN), biến động lạm phát, tín dụng và nhóm tài sản hưởng lợi nhất!',
          },
          {
            type: 'table',
            caption: '4 mùa "All Weather" của Ray Dalio — liên hệ trực tiếp thị trường Việt Nam',
            headers: ['Mùa kinh tế', 'Dấu hiệu vĩ mô VN', 'Tài sản thường hưởng lợi', 'Nhóm cổ phiếu chú ý'],
            rows: [
              [
                'Tăng trưởng ↑, Lạm phát ↓',
                'GDP phục hồi, tín dụng ấm lên, lãi suất thấp ổn định',
                'Cổ phiếu tăng trưởng & sản xuất',
                'Công nghệ, Bán lẻ, Thép, Ngân hàng, KCN',
              ],
              [
                'Tăng trưởng ↑, Lạm phát ↑',
                'Nhu cầu nóng, giá hàng hóa/đầu vào tăng nhanh',
                'Hàng hóa, Vàng, BĐS có dòng tiền thật',
                'Dầu khí, Phân bón/Hóa chất, Doanh nghiệp có quyền định giá',
              ],
              [
                'Tăng trưởng ↓, Lạm phát ↑ (Stagflation)',
                'Lãi suất bị ép tăng cao để giữ tỷ giá USD/VND & chống lạm phát',
                'Tiền mặt / Tiền gửi ngắn hạn, Vàng',
                'Doanh nghiệp Net Cash, Điện/Nước thiết yếu trả cổ tức đều',
              ],
              [
                'Tăng trưởng ↓, Lạm phát ↓ (Giảm phát / Suy thoái)',
                'Cầu yếu, nợ xấu tăng, NHTW bắt đầu hạ lãi suất giải cứu',
                'Trái phiếu dài hạn, Tiền mặt chờ săn đáy',
                'Săn dần cổ phiếu con hào giá rẻ khi tín dụng bắt đầu nới trở lại',
              ],
            ],
          },
          {
            type: 'callout',
            tone: 'warning',
            title: '3 chỉ báo vĩ mô Việt Nam đáng theo dõi nhất (đừng ngập trong tin nhiễu)',
            text: '1) **Lãi suất huy động 12 tháng** của nhóm Big 4 (VCB/BID/CTG/AGR): thước đo chi phí cơ hội của cả VN-Index (lãi suất vọt lên 8–9% thì P/E thị trường nén mạnh; hạ xuống 4,5–5,5% thì dòng tiền chảy về tài sản rủi ro).\n2) **Tỷ giá USD/VND & DXY:** khi USD mạnh quá, NHNN khó hạ lãi suất sâu.\n3) **Tăng trưởng tín dụng & mặt bằng lợi nhuận toàn thị trường:** giúp định vị pha chu kỳ mà không cần đoán mò tin ngày.',
          },
        ],
        actions: [
          { kind: 'valuation', symbol: 'HPG', label: 'Soi HPG (rất nhạy chu kỳ lãi suất/tín dụng)' },
          { kind: 'valuation', symbol: 'BWE', label: 'Soi BWE (nhóm phòng thủ điện/nước)' },
        ],
        quiz: {
          question:
            'Theo Ray Dalio, điều gì tạo ra "Giảm đòn bẩy đẹp" (Beautiful Deleveraging) sau một cuộc khủng hoảng nợ lớn?',
          options: [
            'Chỉ tăng lãi suất thật cao để thị trường tự sập hết',
            'Chỉ in tiền không kiểm soát bất chấp siêu lạm phát',
            'Cân bằng giữa cắt giảm nợ/chi tiêu (giảm phát) với nới lỏng tiền tệ/in tiền có kiểm soát (lạm phát) để tăng trưởng danh nghĩa > lãi suất',
          ],
          correctIndex: 2,
          explanation:
            'Một "Beautiful Deleveraging" cân đối cả 4 đòn bẩy (thắt lưng buộc bụng, tái cơ cấu nợ, phân phối lại, và in tiền vừa phải) để tỷ lệ Nợ/Thu nhập giảm dần mà nền kinh tế không sụp đổ thành suy thoái sâu.',
        },
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 8: HOWARD MARKS — ĐIỀU QUAN TRỌNG NHẤT (TRỌNG TÂM!)
  // =========================================================================
  {
    id: 'm8-howard-marks',
    order: 8,
    level: 'nang-cao',
    shortTitle: 'Howard Marks ★',
    title: 'Howard Marks: Điều Quan Trọng Nhất — Tư duy Bậc 2, Rủi ro & Con lắc Tâm lý',
    mentor: 'Howard Marks ★ (Trọng tâm)',
    bookRef: 'The Most Important Thing & Mastering the Market Cycle',
    accentClass: 'text-rose-600 dark:text-rose-400',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    iconName: 'gauge',
    summary:
      'Học phần cốt lõi nhất để sống sót và thắng lớn dài hạn: Tư duy bậc 2, định nghĩa lại rủi ro (không phải biến động!), định vị con lắc thị trường và tạo lợi thế bất đối xứng.',
    lessons: [
      {
        id: 'm8-l1',
        title: 'Tư duy Bậc 2 (Second-Level Thinking) — Cách duy nhất để đánh bại thị trường',
        subtitle: 'Nếu bạn nghĩ giống mọi người khác, bạn sẽ chỉ nhận được kết quả trung bình (thậm chí thấp hơn sau phí).',
        readMinutes: 8,
        keyTakeaways: [
          'Đầu tư thắng lợi không đến từ mua đồ TỐT — mà đến từ mua đồ TỐT Ở MỨC GIÁ RẺ HƠN sự đồng thuận.',
          'Tư duy bậc 1 hỏi: "Công ty này có tốt không?" • Tư duy bậc 2 hỏi: "Giá hiện tại đã phản ánh bao nhiêu kỳ vọng tốt rồi?"',
          'Đây chính là lý do trang /valuation có công cụ Reverse DCF!',
        ],
        blocks: [
          {
            type: 'callout',
            tone: 'quote',
            title: 'Câu nói đắt giá nhất của Howard Marks',
            text: '"Không có tài sản nào quá tốt đến mức không thể trở nên **đắt đỏ nguy hiểm**, và rất ít tài sản nào quá tệ đến mức không thể trở nên **rẻ đáng mua**."',
            author: 'Howard Marks (Oaktree Capital)',
          },
          {
            type: 'table',
            caption: 'Đối chiếu trực tiếp: Tư duy Bậc 1 (Đám đông) vs. Tư duy Bậc 2 (Chiến thắng)',
            headers: ['Tình huống', 'Tư duy Bậc 1 (đơn giản, dễ sai)', 'Tư duy Bậc 2 (sâu, nghịch đảo kỳ vọng)'],
            rows: [
              [
                'Doanh nghiệp đầu ngành báo lãi kỷ lục',
                '"Công ty này quá tốt, cứ mua thôi!"',
                '"Công ty rất tốt, nhưng ai cũng biết điều đó nên giá đã phản ánh tăng 25%/N suốt 10 năm. Kỳ vọng này có quá căng không?"',
              ],
              [
                'Ngành chu kỳ (thép/hóa chất) ở đáy lỗ',
                '"Lãi sụt 70%, P/E 35× đắt quá — tránh xa!"',
                '"Thị trường đang hoảng loạn kéo dài đáy chu kỳ mãi mãi; P/B chỉ 0,9× và công ty đầu ngành không nợ nặng. Khi chu kỳ hồi, lợi nhuận bật rất mạnh."',
              ],
              [
                'Tin tức vĩ mô rất xấu (lãi suất cao, báo chí bi quan)',
                '"Sập tiếp đấy, bán hết đi đứng ngoài!"',
                '"Rủi ro xấu đã được phản ánh bao nhiêu vào giá? Có ai đang bị ép bán tháo (forced selling) dưới giá trị thực không?"',
              ],
              [
                'Thị trường tăng mạnh 2 năm, ai cũng khoe lãi',
                '"Xu hướng quá đẹp, nâng margin để gỡ lại!"',
                '"Mọi người đều lạc quan và không còn ai đòi hỏi biên an toàn. Đây là lúc RỦI RO đạt đỉnh dù bề ngoài trông rất an toàn!"',
              ],
            ],
          },
          {
            type: 'callout',
            tone: 'insight',
            title: 'Mối liên hệ mật thiết giữa Rủi ro và Niềm tin của đám đông',
            text: 'Howard Marks chỉ ra nghịch lý lớn nhất của tài chính: **Rủi ro lớn nhất xuất hiện khi mọi người tin rằng "chẳng có rủi ro gì cả"** (giá bị đẩy lên tận mây, chẳng còn biên an toàn). Ngược lại, **khoảnh khắc an toàn nhất thường nằm ở nơi cả xã hội đều thấy kinh hãi** (giá sụp xuống dưới cả tài sản thật).',
          },
        ],
        actions: [{ kind: 'valuation', symbol: 'MWG', label: 'Thử Tư duy Bậc 2 bằng Reverse DCF trên MWG' }],
      },
      {
        id: 'm8-l2',
        title: 'Con lắc Tâm lý, Định vị Chu kỳ & Định nghĩa lại Rủi ro (Mất vốn vĩnh viễn)',
        subtitle: 'Chúng ta không dự đoán được tương lai — nhưng ta LUÔN biết mình đang đứng ở đâu trên chu kỳ!',
        readMinutes: 9,
        keyTakeaways: [
          'Rủi ro thực sự KHÔNG phải biến động giá (Beta/Độ lệch chuẩn) mà là **khả năng mất vốn vĩnh viễn**.',
          'Con lắc tâm lý hiếm khi đứng yên ở giữa; nó liên tục quét từ Tham lam tột độ sang Sợ hãi tột độ.',
          'Lợi thế bất đối xứng (Asymmetry): thắng nhiều hơn thị trường trong năm tốt, nhưng MẤT ÍT HƠN rất nhiều trong năm xấu.',
        ],
        blocks: [
          {
            type: 'lab',
            labId: 'marks_pendulum',
            title: 'Mô phỏng Con lắc Tâm lý & Định vị Chu kỳ Howard Marks',
            subtitle:
              'Kéo con lắc qua trái (Sợ hãi tột độ) hoặc phải (Tham lam tột độ) để xem đặc điểm thị trường, dấu hiệu VN-Index và tỷ trọng Tấn công / Phòng thủ gợi ý!',
          },
          {
            type: 'bullets',
            title: '4 điều "quan trọng nhất" của Marks áp dụng ngay cho danh mục cá nhân',
            items: [
              '**Kiểm soát rủi ro ≠ Né tránh rủi ro:** Nhà đầu tư giỏi nhất không phải người kiếm cao nhất trong năm thị trường điên, mà là người giữ được tiền khi thị trường sập — để tiếp tục mua vào khi giá rẻ.',
              '**Cẩn trọng với "Bẫy ngoại suy":** Con người hay tưởng điều vừa xảy ra 2 năm qua sẽ lặp lại mãi mãi. P/E rẻ nhất ở đỉnh chu kỳ và đắt nhất ở đáy chu kỳ là minh chứng sống.',
              '**Không dự đoán (You can’t predict), nhưng LUÔN chuẩn bị (You can prepare):** Đừng tốn sức đoán tuần sau VN-Index lên 1.400 hay về 1.100; hãy hỏi *"Ở vùng định giá này mình nên Tấn công 80% hay Phòng thủ giữ 40% tiền mặt?"*.',
              '**Sự khiêm tốn & Vai trò của may mắn:** Đôi khi quyết định đúng vẫn thua (vì biến cố ngẫu nhiên), và quyết định liều vẫn thắng (trong uptrend). Đánh giá bản thân qua **quy trình**, không chỉ qua kết quả ngắn hạn!',
            ],
          },
        ],
        quiz: {
          question: 'Theo Howard Marks, định nghĩa ĐÚNG NHẤT về rủi ro trong đầu tư dài hạn là gì?',
          options: [
            'Mức độ biến động giá (lên/xuống hàng ngày hoặc chỉ số Beta)',
            'Khả năng bị mất vốn vĩnh viễn (permanent loss of capital) khi tương lai xấu đi',
            'Việc cổ phiếu tăng chậm hơn VN-Index trong 1 quý',
          ],
          correctIndex: 1,
          explanation:
            'Một cổ phiếu tuyệt vời giảm tạm 25% do tâm lý chung nhưng dòng tiền kinh doanh vẫn khỏe không phải rủi ro thực sự — đó là cơ hội mua thêm. Rủi ro thật là mua tài sản kém hoặc mua quá đắt khiến tiền không bao giờ quay về.',
        },
      },
    ],
  },

  // =========================================================================
  // HỌC PHẦN 9: SETH KLARMAN — MARGIN OF SAFETY (BIÊN AN TOÀN)
  // =========================================================================
  {
    id: 'm9-klarman-mos',
    order: 9,
    level: 'nang-cao',
    shortTitle: 'Seth Klarman (MoS)',
    title: 'Seth Klarman: Biên An Toàn (Margin of Safety) & Săn Người Buộc Phải Bán',
    mentor: 'Seth Klarman',
    bookRef: 'Margin of Safety (1991 — cuốn sách đầu tư hiếm nhất thế giới)',
    accentClass: 'text-purple-600 dark:text-purple-400',
    badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
    iconName: 'shield',
    summary:
      'Mảnh ghép khóa chặt toàn bộ hệ thống: tại sao Biên an toàn là điều không thể thương lượng, toán học tàn nhẫn của thua lỗ, và lợi thế tuyệt đối của nhà đầu tư cá nhân.',
    lessons: [
      {
        id: 'm9-l1',
        title: 'Biên An Toàn (Margin of Safety) & Toán học tàn nhẫn của thua lỗ',
        subtitle: 'Mọi mô hình DCF đều có sai số — Biên an toàn là thứ bảo vệ bạn khỏi sai số của chính mình và sự xui xẻo.',
        readMinutes: 8,
        keyTakeaways: [
          'Mất 50% cần phải lãi +100% mới hòa vốn; mất 80% cần +400%! Không mất nặng là bí mật số 1 của lãi kép.',
          'Định giá chỉ là một KHOẢNG ước tính (không bao giờ chính xác tuyệt đối đến từng đồng).',
          'Áp dụng Biên an toàn 20–30% với DN con hào rộng, và 40–50% với DN chu kỳ / BĐS / nợ cao.',
        ],
        blocks: [
          {
            type: 'callout',
            tone: 'quote',
            title: 'Định nghĩa của Seth Klarman',
            text: '"Biên an toàn đạt được khi chứng khoán được mua ở mức giá **chiết khấu đáng kể dưới giá trị nội tại**. Mục đích là tạo ra một tấm đệm cho sai sót con người, vận rủi, hoặc sự biến động khôn lường của kinh tế."',
            author: 'Seth Klarman (Baupost Group)',
          },
          {
            type: 'lab',
            labId: 'klarman_mos',
            title: 'Trực quan hóa: Toán học khôi phục thua lỗ & Đệm Biên an toàn',
            subtitle:
              'Kéo thanh trượt mức sụt giảm & biên an toàn để thấy tại sao "mua chiết khấu 35–40%" lại tạo ra tỷ lệ lời/lỗ cực kỳ bất đối xứng!',
          },
          {
            type: 'table',
            caption: 'Khung Biên an toàn khuyến nghị (đã tích hợp sẵn ở thanh trượt /valuation)',
            headers: ['Nhóm doanh nghiệp', 'Độ chắc chắn giá trị thực', 'Biên an toàn gợi ý', 'Ví dụ VN'],
            rows: [
              ['Con hào rộng, tiền mặt sạch, dòng tiền ổn', 'Cao', '20% – 30%', 'BMP, FPT, DVP, VNM'],
              ['Tài chính chất lượng cao (ROE cao, NPL thấp)', 'Khá cao', '25% – 30%', 'VCB, ACB, TCB, MBB'],
              ['Sản xuất chu kỳ nặng vốn (thép, hóa chất)', 'Trung bình', '35% – 45%', 'HPG, DGC'],
              ['BĐS, KCN, dự án dài hạn phụ thuộc pháp lý', 'Thấp / Phức tạp', '40% – 50% (kèm CK tiến độ RNAV)', 'VHM, KDH, NLG, KBC'],
              ['Cổ phiếu "Điếu xì gà" Graham (dưới NCAV)', 'Tài sản thanh khoản', '≥ 33% (giá ≤ 2/3 NCAV)', 'Lọc NCAV trên /valuation'],
            ],
          },
        ],
        actions: [{ kind: 'valuation', symbol: 'HPG', label: 'Thử kéo thanh trượt Biên an toàn trên HPG' }],
      },
      {
        id: 'm9-l2',
        title: 'Lợi nhuận Tuyệt đối vs. Tương đối & Nghệ thuật săn "Forced Sellers"',
        subtitle: 'Sức mạnh lớn nhất mà một kỹ sư đầu tư cá nhân sở hữu mà các quỹ tỷ USD phải thèm muốn!',
        readMinutes: 7,
        keyTakeaways: [
          'Quỹ lớn bị ép chạy theo *Relative Return* (đua với VN-Index mỗi quý) — bạn được tự do hướng tới *Absolute Return* (không mất tiền thật).',
          'Tiền mặt không phải "rác" khi thị trường đắt: nó là **quyền chọn mua vô thời hạn** vào cơ hội rẻ mạt kế tiếp.',
          'Nơi giàu Biên an toàn nhất là nơi có **người buộc phải bán** (forced sellers) không vì lý do cơ bản.',
        ],
        blocks: [
          {
            type: 'bullets',
            title: '3 đặc quyền của nhà đầu tư cá nhân so với Quỹ lớn (theo Klarman)',
            items: [
              '**Không bị ép giải ngân:** Khi thị trường quá đắt, bạn hoàn toàn có quyền giữ 40–60% tiền gửi lấy 5,5%/năm chờ cơ hội. Giám đốc quỹ cầm nhiều tiền mặt sẽ bị khách hàng rút vốn!',
              '**Không bị ràng buộc bởi vốn hóa:** Quỹ tỷ USD không thể mua các công ty tốt vốn hóa 500–2.000 tỷ (nơi ít phân tích nhất, hay bị định giá sai nhất — như `DVP`, `BMP` thuở trước). Bạn thì mua thoải mái!',
              '**Khung thời gian vô hạn:** Không ai chấm điểm danh mục bạn cuối mỗi quý cả. Bạn có quyền chịu tạm đi ngang 1–2 năm để hái quả ngọt 5–10 năm.',
            ],
          },
          {
            type: 'table',
            caption: '4 tình huống "Forced Selling" kinh điển tại TTCK Việt Nam (nguồn mồi ngon giá rẻ)',
            headers: ['Tình huống', 'Ai buộc phải bán?', 'Việc cần làm của bạn'],
            rows: [
              ['Call Margin dây chuyền', 'Nhà đầu tư dùng đòn bẩy bị công ty CK bán giải chấp MP', 'Kiểm tra danh sách con hào chuẩn bị sẵn → giải ngân từng phần khi thị trường hoảng loạn.'],
              ['Loại khỏi rổ ETF / VN30', 'Quỹ chỉ số thụ động buộc bán bất kể giá rẻ', 'Kiểm tra cơ bản DN xem có xấu đi thật không hay chỉ là lực bán kỹ thuật.'],
              ['Quỹ mở bị rút vốn mạnh', 'Nhà đầu tư cá nhân rút quỹ đúng đáy', 'Soi các mã blue-chip tốt bị xả thẳng tay không vì tin xấu nội tại.'],
              ['Lợi nhuận 1–2 quý sụt giảm tạm thời', 'Tổ chức/cá nhân sợ hãi cắt lỗ theo kết quả quý', 'Dùng BCTC dài hạn + Reverse DCF kiểm tra xem con hào có còn nguyên vẹn không.'],
            ],
          },
          {
            type: 'callout',
            tone: 'insight',
            title: 'Chốt toàn khóa: Bộ công cụ hợp nhất của bạn',
            text: '**1) Kỹ sư tối ưu thu nhập & Quỹ khẩn cấp** (tạo dòng tiền không bị call margin) → **2) Lọc Con hào bằng 13 chỉ số TT99/TT200** (`/screener`) → **3) Soi BCTC gốc & bắt thóp gian lận** (`/ticker`) → **4) Hỏi kiểu Fisher & Nghịch đảo kiểu Munger** → **5) Định vị mùa vĩ mô Dalio & Con lắc tâm lý Howard Marks** → **6) Chỉ giải ngân khi có Biên an toàn Seth Klarman & Reverse DCF hợp lý** (`/valuation`). Chúc bạn xây dựng thành công cỗ máy tự do tài chính bền vững!',
          },
        ],
        actions: [
          { kind: 'screener', label: 'Bắt đầu lọc cổ phiếu Con hào ngay' },
          { kind: 'valuation', symbol: 'DGC', label: 'Mở Bàn định giá & Quét toàn thị trường' },
        ],
        quiz: {
          question:
            'Vì sao Seth Klarman coi tiền mặt (khi thị trường quá đắt) là một lợi thế chiến lược chứ không phải "tài sản chết"?',
          options: [
            'Vì lãi gửi ngân hàng luôn thắng chứng khoán trong 30 năm',
            'Vì tiền mặt vừa chống mất vốn lúc thị trường sập, vừa đóng vai trò "quyền chọn" để gom tài sản tốt khi người khác buộc phải bán tháo',
            'Vì Klarman không bao giờ dám mua cổ phiếu',
          ],
          correctIndex: 1,
          explanation:
            'Klarman gọi tiền mặt dư thừa là nguồn cung thanh khoản tối thượng: khi cơ hội thực sự xuất hiện kèm Biên an toàn lớn, chỉ người có tiền mặt sẵn mới mua được tài sản giá hời.',
        },
      },
    ],
  },
];

export const TOTAL_LESSONS = ACADEMY_MODULES.reduce((sum, m) => sum + m.lessons.length, 0);
