import type { AcademyModule } from '@/types/academy';

/**
 * Học phần 9 - Biên soạn trực tiếp từ nguyên tác:
 * Seth A. Klarman, "Margin of Safety: Risk-Averse Value Investing Strategies
 * for the Thoughtful Investor" (HarperBusiness, 1991) - đủ 3 Phần, 14 Chương.
 */
export const KLARMAN_MARGIN_OF_SAFETY_MODULE: AcademyModule = {
  id: 'm9-klarman-mos',
  order: 9,
  level: 'nang-cao',
  shortTitle: 'Seth Klarman (MoS)',
  title: 'Seth Klarman: Margin of Safety (Trọn bộ 3 Phần • 14 Chương nguyên tác 1991)',
  mentor: 'Seth A. Klarman (Baupost Group)',
  bookRef: 'Margin of Safety - Risk-Averse Value Investing Strategies (1991, 249 trang)',
  accentClass: 'text-purple-600 dark:text-purple-400',
  badgeClass: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
  iconName: 'shield',
  summary:
    'Biên soạn đầy đủ từ nguyên tác hiếm nhất giới đầu tư: nơi đa số nhà đầu tư sẩy chân (Ch.1-4), triết lý Biên an toàn & định giá (Ch.5-8), và quy trình săn tình huống đặc biệt + quản trị danh mục (Ch.9-14).',
  lessons: [
    // =========================================================================
    // BÀI 9.1 - CHƯƠNG 1 & 2: ĐẦU CƠ, CÁ MÒI GIAO DỊCH & CỖ MÁY PHỐ WALL
    // =========================================================================
    {
      id: 'm9-l1',
      title: 'Phần I (Ch.1-2): "Cá mòi giao dịch", Ngài Thị Trường & Bản chất Phố Wall',
      subtitle:
        'Phân biệt dứt khoát Đầu tư vs. Đầu cơ, Tài sản sinh tiền vs. Đồ sưu tầm, và vì sao lợi ích công ty chứng khoán/IB thường đi ngược lợi ích bạn.',
      readMinutes: 11,
      keyTakeaways: [
        'Tài sản **đầu tư** tạo ra dòng tiền (*cash flow*) cho chủ sở hữu; tài sản **đầu cơ / sưu tầm** chỉ sống nhờ tìm người mua sau trả giá cao hơn (*greater-fool game*).',
        'Phố Wall sống bằng **phí trả trước** (*up-front fees*) nên luôn thiên về lạc quan (*bullish bias*), chuộng phát hành mới/IPO và sản phẩm phức tạp hơn lợi ích dài hạn của bạn.',
        'Đừng để bảng điện dắt mũi: *Ngài Thị Trường* tồn tại để **tạo cơ hội**, không phải để chỉ đường hay làm thầy phán giá trị.',
      ],
      blocks: [
        {
          type: 'callout',
          tone: 'quote',
          title: 'Lời nhắc kinh điển mở đầu Chương 1',
          text: '"Có hai thời điểm trong đời một người đàn ông không nên đầu cơ: khi anh ta không đủ tiền chịu lỗ, và khi anh ta có thừa tiền."',
          author: 'Mark Twain (Klarman trích ở tr. 3)',
        },
        {
          type: 'heading',
          text: '1. Ba cách kiếm tiền của Nhà đầu tư thật vs. Kẻ đầu cơ',
        },
        {
          type: 'paragraph',
          text: 'Klarman định nghĩa sắc lạnh: với **nhà đầu tư**, cổ phiếu là *một phần quyền sở hữu doanh nghiệp*, trái phiếu là *khoản cho vay*. Lợi nhuận đầu tư cổ phiếu chỉ đến từ **3 nguồn hợp lý**: (1) Dòng tiền tự do (FCF) doanh nghiệp tạo ra (về lâu dài phản ánh vào giá hoặc chia cổ tức), (2) Sự tăng lên của bội số thị trường sẵn lòng trả, hoặc (3) Thu hẹp khoảng cách giữa thị giá và giá trị nội tại. Ngược lại, **kẻ đầu cơ** chỉ đoán *người khác sắp làm gì tiếp theo* - phân tích kỹ thuật nhìn biểu đồ quá khứ cũng bị Klarman xếp thẳng vào đầu cơ vì tương lai không do đường giá cũ quyết định.',
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Ẩn dụ "Cá mòi để ăn" vs. "Cá mòi để giao dịch" (Trading Sardines, tr. 5-7)',
          text: 'Khi cá mòi biến mất khỏi vùng biển Monterey (California), dân buôn đẩy giá hộp cá mòi lên trời. Một người bỏ tiền lớn mở hộp ăn thử, bị ngộ độc rồi mắng người bán. Tay buôn cười: *"Anh không hiểu rồi - đây không phải cá mòi để ăn, đây là cá mòi để giao dịch!"*\n\nKlarman đưa 3 minh chứng thực tế ngoài đời: **12 công ty ổ đĩa Winchester (1983)** bị thổi vốn hóa từ thực tế xa vời lên **$5,4 tỷ** rồi sập còn **$1,5 tỷ** cuối năm 1984; **Quỹ đóng Spain Fund (9/1989)** bị đầu cơ Nhật Bản đẩy giá lên **hơn 2× NAV** dù mua trực tiếp rổ CP Tây Ban Nha rẻ bằng một nửa, rồi nhanh chóng rơi lại về NAV; và **Trái phiếu Kho bạc Mỹ 30 năm** có thời gian nắm giữ trung bình chỉ **20 ngày**!',
        },
        {
          type: 'pair_grid',
          title: 'Phân biệt bản chất: PepsiCo (Đầu tư) vs. Picasso (Sưu tầm / Đầu cơ) - tr. 8-9',
          items: [
            {
              leftLabel: 'Tài sản Đầu tư (Cổ phiếu tốt, đất cho thuê, rừng gỗ)',
              leftText: 'Luôn tạo ra dòng tiền thật cho chủ sở hữu theo thời gian (kể cả rừng cây mới trồng sau này vẫn thu hoạch). Giá trị có "mỏ neo" kinh tế.',
              rightLabel: 'Đồ Sưu tầm / Đầu cơ (Tranh, đồ cổ, hàng "hot" không dòng tiền)',
              rightText: 'Dòng tiền = 0. Chỉ có tiền khi bán lại cho người sau (lý luận tròn: *người ta mua vì thấy người khác vừa mua*). Ngoại lệ duy nhất Klarman nhắc đến là vàng (lưu giữ sức mua qua lịch sử).',
            },
          ],
        },
        {
          type: 'heading',
          text: '2. Ngài Thị Trường (*Mr. Market*) & 2 lý do giá cổ phiếu biến động',
        },
        {
          type: 'paragraph',
          text: 'Giá chứng khoán nhảy lên/xuống hàng ngày chỉ vì **2 nguyên nhân** (tr. 11-13): (1) Thay đổi thực tại kinh doanh (*hoặc nhận thức của đám đông về thực tại* - ví dụ nhóm biotech tăng 2-3× đầu năm 1991 mà cơ bản chẳng đổi gì), và (2) Mất cân đối cung-cầu ngắn hạn (bán tháo cuối năm, tin đồn, quỹ xả hàng). Klarman trích **Louis Lowenstein**: *đừng bao giờ nhầm "thành công phản chiếu trên bảng điện" với "thành công thật sự của doanh nghiệp"*. Giá tăng sau khi bạn mua dễ khiến bạn tự phụ bỏ qua cơ bản xấu đi; giá giảm dễ khiến bạn hoảng sợ bán đúng lúc món hời trở nên hời hơn!',
        },
        {
          type: 'heading',
          text: '3. "Lợn săn lợi suất" (*Yield Pigs*) & Ảo giác công thức làm giàu nhanh (tr. 14-18)',
        },
        {
          type: 'bullets',
          items: [
            '**Ảo giác lợi suất cao (Yield Pigs):** Khi lãi suất Mỹ hạ từ 2 chữ số về 1 chữ số thập niên 1980, đám đông khát lợi suất cao đến mức lao vào trái phiếu rác. Phố Wall còn trộn **tiền gốc hoàn trả** vào "lợi suất báo cáo" ở quỹ **Ginnie Mae** hay quỹ **Option-Income (bán covered call)** - chẳng khác nào *"chủ nhà không mua bảo hiểm, tiết kiệm được phí nhỏ trước mắt nhưng gánh trọn rủi ro cháy nhà"*.',
            '**Lao vào cổ phiếu khi lãi suất thấp:** Nhiều người thấy gửi tiết kiệm lãi thấp liền đổ tiền sang cổ phiếu - quên mất lãi suất thấp *đã được phản ánh* vào giá cổ phiếu cao chót vót, nên thường mua đúng đỉnh!',
            '**Bẫy tìm "Công thức Chén Thánh":** Mua cơ học theo *P/E thấp* giống lái xe nhìn gương chiếu hậu (vì giá giảm trước khi lợi nhuận sập). Phản xạ *con chó Pavlov* (cứ giảm là bắt đáy như sau 1987/1989) sớm muộn sẽ gặp cú sập thật sự.',
          ],
        },
        {
          type: 'heading',
          text: '4. Chương 2: Vì sao cấu trúc Phố Wall luôn chống lại bạn? (tr. 19-34)',
        },
        {
          type: 'table',
          caption: '4 xung đột lợi ích cố hữu của ngành môi giới / ngân hàng đầu tư (và bài học tại VN)',
          headers: ['Cơ chế Phố Wall', 'Ví dụ gốc trong sách Klarman', 'Bản sao tại TTCK Việt Nam'],
          rows: [
            [
              'Phí trả trước (*Up-front fees*)',
              'Môi giới thu hoa hồng trên **mỗi giao dịch** bất kể khách lãi hay lỗ (*churning*). Làm IB thu phí 2-8% đợt phát hành.',
              'Room tư vấn khuyến nghị lướt T+ liên tục để tăng phí giao dịch & dư nợ margin.',
            ],
            [
              'Thiên kiến lạc quan (*Bullish Bias*)',
              'Khuyến nghị MUA áp đảo BÁN (ai có tiền cũng mua được, chỉ ai đang cầm mới bán). **Marvin Roffman** (Janney) bị sa thải năm 1990 vì viết báo cáo chê khách hàng lớn của công ty.',
              'Báo cáo phân tích CTCK hiếm khi ra khuyến nghị BÁN với DN khách hàng lớn hoặc sắp phát hành thêm.',
            ],
            [
              'Chuộng phát hành mới / IPO hơn giao dịch thứ cấp',
              'Bên bán & IB kiểm soát **thông tin, thời điểm, giá và phân bổ**. Quỹ đóng mới IPO ở $10, mất ngay 8% phí còn $9,20 rồi tụt dưới NAV.',
              'Đợt IPO/phát hành tăng vốn ồ ạt đúng lúc thị trường hưng phấn đỉnh chu kỳ.',
            ],
            [
              'Đổi mới tài chính & Mốt thời trang (*Fads*)',
              '**IOs/POs** (tách lãi & gốc thế chấp: *dễ tách nhưng khó gắn lại*), **Home Shopping Network** (lỗ vận hành nhưng vốn hóa **$4,2 tỷ** đầu 1987, 1 năm sau **sập >90%**). *"Gán bội số Coca-Cola cho búp bê Cabbage Patch."*',
              'Các "game" phát hành, trái phiếu doanh nghiệp lãi 13-15% kèm tài sản bảo đảm khó thanh khoản.',
            ],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Quy định thị trường cũng thiên lệch chiều tăng (tr. 27-28)',
          text: 'Luật siết bán khống (*short-selling*) và cầu dao ngắt mạch (*circuit breakers* NYSE chỉ dừng giao dịch khi giảm 250/150 điểm, không dừng khi tăng điên!) khiến thị trường **dễ phình bong bóng và khó tự sửa chữa** hơn nhiều so với điều chỉnh chiều giảm.',
        },
      ],
      actions: [
        { kind: 'screener', label: 'Lọc DN có dòng tiền thật (bỏ bẫy "cá mòi")' },
        { kind: 'valuation', symbol: 'MWG', label: 'Kiểm chứng FCF thật vs giá thị trường' },
      ],
      quiz: {
        question: 'Theo Klarman, vì sao mua IPO / quỹ đóng mới phát hành thường bất lợi cho nhà đầu tư cá nhân?',
        options: [
          'Vì công ty mới lên sàn luôn có biên an toàn lớn nhất',
          'Vì bên phát hành và đơn vị bảo lãnh nắm thông tin vượt trội, chọn thời điểm bán giá cao và thu phí trả trước ngay lập tức (2%-8%)',
          'Vì cổ phiếu IPO không được phép giao dịch trên sàn',
        ],
        correctIndex: 1,
        explanation:
          'Ở mọi đợt phát hành mới, bên bán và IB kiểm soát thời điểm, mức giá và có động cơ thu phí cao. Klarman kể các quỹ đóng IPO ở $10 mất ngay $0,80 phí và thường rớt xuống dưới NAV chỉ sau vài tháng.',
      },
    },

    // =========================================================================
    // BÀI 9.2 - CHƯƠNG 3 & 4: QUỸ TỔ CHỨC, BẪY CHỈ SỐ & TRÁI PHIẾU RÁC / EBITDA
    // =========================================================================
    {
      id: 'm9-l2',
      title: 'Phần I (Ch.3-4): Cuộc đua Quỹ Tổ chức, Quỹ Chỉ số & Lật tẩy Ảo giác EBITDA',
      subtitle:
        'Vì sao các "con voi" tổ chức tự trói tay mình (để lại món hời cho bạn!), bài học sụp đổ Trái phiếu rác 1980s và lỗi chí mạng khi dùng EBITDA làm dòng tiền.',
      readMinutes: 11,
      keyTakeaways: [
        'Quỹ tổ chức chạy theo *hiệu suất tương đối ngắn hạn* (*relative-performance derby*), sợ mất khách hơn sợ làm khách mất tiền → tạo ra **rất nhiều món hời bị bỏ rơi** ở nhóm vốn hóa vừa & nhỏ.',
        '**Nghịch lý Quỹ chỉ số (Index Funds):** Càng nhiều người mua index vô điều kiện, càng ít người định giá cơ bản → thị trường càng kém hiệu quả.',
        '**Lật tẩy EBITDA (Exhibit 1):** Lợi nhuận là tỷ suất *TRÊN* vốn; **khấu hao chỉ là thu hồi VỐN gốc**. Hai công ty cùng EBITDA $20M nhưng công ty sản xuất phải tái đầu tư hết khấu hao → FCF = $0!',
      ],
      blocks: [
        {
          type: 'heading',
          text: '1. Chương 3: Vì sao "Nhà đầu tư tổ chức" thường làm khách hàng thua thiệt? (tr. 35-46)',
        },
        {
          type: 'paragraph',
          text: 'Từ 1950 đến 1990, tỷ trọng sở hữu tổ chức tại Mỹ tăng từ **8% → 45%** (~3/4 thanh khoản sàn). Nhưng đa số quản lý quỹ sống bằng **% tổng tài sản quản lý (AUM)**, không phải bằng kết quả tuyệt đối. Quy mô càng lớn, phí càng béo nhưng lợi suất càng khó (cạn ý tưởng tốt!). Họ dính phải 5 căn bệnh cấu trúc:',
        },
        {
          type: 'bullets',
          items: [
            '**Cuộc đua tương đối ngắn hạn (*Relative-Performance Derby*):** Bị xếp hạng hàng ngày/hàng quý (có nơi tính hiệu suất *theo giờ!*). Nghĩ khác đám đông và sai tạm thời = mất việc, nên **thà trung bình cùng bầy còn hơn liều mình đúng một mình**.',
            '**Không "ăn chính món mình nấu" & *"Tremble Factor"* (tr. 40):** Klarman trích nhà kinh tế Paul Rosenstein-Rodan: thời La Mã, khi tháo giàn giáo mái vòm đá, **kỹ sư thiết kế phải đứng ngay bên dưới** - nếu sập, anh ta chết đầu tiên! Rất ít quản lý quỹ bỏ tiền túi đầu tư chung với khách.',
            '**Ràng buộc quy mô ($1 tỷ, tr. 43):** Một quỹ **$1 tỷ** chia 20 mã ($50M/mã), tối đa sở hữu 5% công ty ⇒ chỉ mua nổi DN vốn hóa **≥ $1 tỷ** (chỉ 559 công ty năm 1991!) - **tự động loại bỏ hàng nghìn DN tốt quy mô nhỏ**.',
            '**Bắt buộc giải ngân 100% (*Fully Invested*):** Không dám giữ tiền mặt khi thị trường đắt vì sợ hụt nhịp tăng của chỉ số → buộc mua cổ phiếu kém chất lượng chỉ để "lấp đầy".',
            '**Phân ngăn cứng & *Window Dressing*:** Quỹ cổ phiếu bị cấm mua trái phiếu phá sản giá hời; cuối quý bán tháo mã đang lỗ sâu, mua đuổi mã vừa tăng để "làm đẹp" danh mục báo cáo khách.',
          ],
        },
        {
          type: 'heading',
          text: '2. Từ bỏ phân tích cơ bản: Portfolio Insurance, TAA & Quỹ chỉ số (tr. 46-53)',
        },
        {
          type: 'table',
          caption: '3 trào lưu "bỏ qua cơ bản doanh nghiệp" Klarman mổ xẻ',
          headers: ['Trào lưu', 'Cơ chế & Giả định sai', 'Hậu quả thực tế trong sách'],
          rows: [
            [
              'Portfolio Insurance (1987)',
              'Cứ thị trường giảm 3% thì máy tự động bán hợp đồng tương lai chỉ số để "khóa lỗ tối đa 3%".',
              'Không lường trước mở cửa nhảy gap & vòng xoáy bán tháo dây chuyền: **Thứ Hai Đen Tối 19/10/1987** tương lai giảm sâu hơn cơ sở 10%, góp phần kéo sập **−23% trong 1 ngày!**',
            ],
            [
              'Tactical Asset Allocation (1989)',
              'Máy tính tự đảo giữa cổ phiếu và trái phiếu theo tín hiệu định lượng.',
              'Ngày **24/10/1989**, máy của **Renaissance** ra lệnh mua **$1 tỷ** trước 4h chiều ⇒ **11/20 mã tăng mạnh nhất NYSE** hôm đó là hàng máy mua (tự đẩy giá mình!).',
            ],
            [
              'Index Funds (Quỹ chỉ số)',
              'Mua toàn bộ rổ chỉ số mà chẳng cần đọc BCTC; dựa trên Giả thuyết Thị trường Hiệu quả (EMH).',
              '**Tự hủy hoại:** Càng nhiều người index, càng ít người nghiên cứu → giá càng sai. Khi **Blockbuster** vào S&P 500 (1991), vốn hóa tăng **+$155M (+9,1%) trong 1 ngày** chỉ vì quỹ bị buộc mua!',
            ],
          ],
        },
        {
          type: 'heading',
          text: '3. Chương 4: Bong bóng Trái phiếu rác thập niên 1980 (tr. 55-71)',
        },
        {
          type: 'paragraph',
          text: '**Michael Milken** xây cả đế chế **$200 tỷ** dựa trên nghiên cứu của *W. Braddock Hickman* về **"Fallen Angels"** (trái phiếu công ty tốt bị hạ hạng, giao dịch *dưới mệnh giá* ⇒ có Biên an toàn và upside lớn). Sai lầm chết người là Milken ngoại suy kết quả đó sang **trái phiếu rác mới phát hành ở mệnh giá** (*par = 100*) - upside bị chặn bởi điều khoản mua lại, downside mất trắng!',
        },
        {
          type: 'bullets',
          title: '3 "thủ thuật" che giấu rủi ro vỡ nợ trong sách (liên hệ trực tiếp trái phiếu DN tại VN)',
          items: [
            '**Mánh tính tỷ lệ vỡ nợ (Default Rate):** Tử số (vỡ nợ năm nay, luôn có độ trễ) chia cho mẫu số (tổng trái phiếu đang lưu hành phình to cực nhanh mỗi năm!) + vay dư **25-50% tiền mặt** để tự trả lãi những năm đầu ⇒ tỷ lệ vỡ nợ giả thấp!',
            '**Zero-Coupon / PIK (không trả lãi tiền mặt):** Hoãn ngày phán xét vào tương lai - giống máy thở giữ bệnh nhân sắp chết trông vẫn "khỏe". Buffett châm biếm: *"Nếu các nước nợ xấu thập niên 70 chỉ phát hành nợ zero-coupon, họ sẽ có hồ sơ trả nợ không tì vết!"*',
            '**Điều khoản chỉnh lãi suất (*Interest Rate Reset*):** "Thuốc an thần tài chính" hứa nâng lãi suất để giữ trái phiếu về mệnh giá - **chỉ hiệu quả với công ty khỏe (khi đó khỏi cần!)**, còn với DN yếu như **Western Union** (nâng từ 16% → 19,25% vẫn rơi từ 80 về 40) hay **RJR Nabisco** ($5 tỷ PIK), tăng lãi chỉ đẩy DN sập nhanh hơn!',
          ],
        },
        {
          type: 'heading',
          text: '4. Lật tẩy EBITDA - Bài học đắt giá nhất Chương 4 (Exhibit 1, tr. 74-76)',
        },
        {
          type: 'table',
          caption: 'Exhibit 1 (nguyên bản tr. 75): Hai công ty X và Y - Cùng EBITDA $20 triệu, giá trị khác nhau một trời một vực!',
          headers: ['Chỉ tiêu (triệu USD)', 'Công ty Dịch vụ X', 'Công ty Sản xuất Y'],
          rows: [
            ['Doanh thu', '$100', '$100'],
            ['Chi phí tiền mặt', '$80', '$80'],
            ['Khấu hao (Depreciation & Amortization)', '**$0**', '**$20**'],
            ['**EBIT (Lợi nhuận hoạt động)**', '**$20**', '**$0**'],
            ['**EBITDA**', '$20', '$20'],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Vì sao Klarman gọi EBITDA là "con số vô nghĩa" khi dùng một mình?',
          text: 'Trong ví dụ trên, dùng `EV/EBITDA` sẽ định giá X và Y **bằng nhau**! Nhưng thực tế: **Lợi nhuận là tỷ suất *TRÊN* vốn (*return ON capital*), còn khấu hao là thu hồi *VỐN gốc* (*return OF capital*)**. Công ty Y buộc phải chi trọn $20M khấu hao đó để thay máy móc cũ (FCF = $0); nếu vay nợ rồi lấy EBITDA đi trả lãi, Y sẽ **phá sản** khi máy móc mòn hết! *(Ngoại lệ duy nhất Klarman nêu: khấu hao lợi thế thương mại `Goodwill amortization` là bút toán phi tiền mặt không cần tái đầu tư).*',
        },
        {
          type: 'callout',
          tone: 'trick',
          title: 'Kết nối thẳng vào trang /valuation của web này',
          text: 'Đây chính là lý do **EV/EBIT (và FCF / Owner Earnings)** được đặt làm chuẩn kiểm chứng ưu tiên hơn **EV/EBITDA** trên trang `/valuation`. Khi soi DN sản xuất nặng vốn như `HPG` hay `BWE`, bạn luôn phải so sánh **Khấu hao (Mã 02)** với **CapEx (Mã 21)**!',
        },
      ],
      actions: [
        { kind: 'valuation', symbol: 'HPG', label: 'So sánh EV/EBIT vs EV/EBITDA trên HPG' },
        { kind: 'valuation', symbol: 'BWE', label: 'Soi Khấu hao vs CapEx trên BWE' },
      ],
      quiz: {
        question:
          'Trong Exhibit 1 của Seth Klarman (Công ty Dịch vụ X khấu hao $0 vs. Công ty Sản xuất Y khấu hao $20M, cùng EBITDA $20M), nhận định nào ĐÚNG?',
        options: [
          'X và Y có giá trị ngang nhau vì cùng tạo ra $20M EBITDA',
          'Y tốt hơn vì khấu hao nhiều được trừ thuế',
          'X giá trị vượt trội vì $20M là dòng tiền tự do thật, còn Y phải tái đầu tư trọn $20M khấu hao để thay máy móc nên FCF ≈ $0',
        ],
        correctIndex: 2,
        explanation:
          'Khấu hao máy móc là chi phí thật dài hạn (thu hồi vốn gốc để tái đầu tư), không phải tiền dư thừa để chia cổ đông hay trả lãi vay.',
      },
    },

    // =========================================================================
    // BÀI 9.3 - CHƯƠNG 5 & 6: TRÁNH THUA LỖ, BIÊN AN TOÀN & 3 CASE STUDY KINH ĐIỂN
    // =========================================================================
    {
      id: 'm9-l3',
      title: 'Phần II (Ch.5-6): Tránh thua lỗ, Chờ cú ném & Bản chất Biên An Toàn',
      subtitle:
        'Bảng lãi kép gốc của Klarman, "tài sản hữu hình vs. vô hình", 3 thương vụ kinh điển (Erie Lackawanna, PSNH, Texaco) và cảnh giác "Value Pretenders".',
      readMinutes: 11,
      keyTakeaways: [
        'Đừng đặt mục tiêu *"tôi muốn lãi 15%/năm"* - bạn không thể cày tăng ca để ép thị trường trả 15%. Hãy **nhắm vào kiểm soát rủi ro** (*target risk, not return*).',
        'Toán học tr. 83: **`16%/năm đều trong 10 năm`** **THẮNG** **`20%/năm × 9 năm rồi −15% năm thứ 10`**!',
        'Mục đích của Biên an toàn: *phòng sai sót của chính bạn, vận rủi, và bất định tương lai* - đặc biệt tỏa sáng khi thị trường giảm mạnh (*torpedo stocks* sập thảm!).',
      ],
      blocks: [
        {
          type: 'heading',
          text: '1. Chương 5: Mục tiêu số 1 - Tránh thua lỗ & Bảng lãi kép gốc (tr. 81-86)',
        },
        {
          type: 'paragraph',
          text: 'Không giống thợ đào mương làm thêm giờ sẽ thêm tiền, nhà đầu tư không thể "nghĩ chăm hơn" để ép ra lợi suất 15%/năm. Đặt mục tiêu lợi suất cứng chỉ đẩy bạn về phía tập trung vào *upside* và chấp nhận rủi ro quá lớn. **Chiến lược đúng:** neo vào lãi suất phi rủi ro (trái phiếu kho bạc / tiền gửi 12T) và chỉ mua tài sản rủi ro khi lợi suất *bù đắp thừa thãi* rủi ro.',
        },
        {
          type: 'table',
          caption: 'Table 1 nguyên bản (tr. 83): Giá trị $1.000 đầu tư theo lãi suất kép qua 5-30 năm',
          headers: ['Lợi suất/năm', '5 năm', '10 năm', '20 năm', '30 năm'],
          rows: [
            ['6%', '$1.338', '$1.791', '$3.207', '$5.743'],
            ['8%', '$1.469', '$2.159', '$4.661', '$10.063'],
            ['10%', '$1.611', '$2.594', '$6.727', '$17.449'],
            ['12%', '$1.762', '$3.106', '$9.646', '$29.960'],
            ['16%', '$2.100', '**$4.411**', '$19.461', '$85.850'],
            ['20%', '$2.488', '$6.192', '$38.338', '$237.376'],
          ],
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Sự kỳ diệu của tính ổn định (tr. 83)',
          text: 'Người lãi đều **16%/năm trong 10 năm** biến $1.000 thành **$4.411**. Còn người "ngôi sao" lãi **20%/năm suốt 9 năm** (thắng áp đảo 9/10 năm, rất hợp giữ khách quỹ!) rồi **lỗ −15% ở năm 10** cũng chỉ còn `1.000 × 1,2^9 × 0,85 =` **$4.386** - **THUA** người kiên định!',
        },
        {
          type: 'lab',
          labId: 'klarman_mos',
          title: 'Trực quan hóa: Toán học khôi phục thua lỗ & Đệm Biên an toàn',
          subtitle:
            'Kéo thanh trượt mức lỗ và % chiết khấu Biên an toàn để tự thấy sự bất đối xứng lời/lỗ mà Klarman gọi là nền tảng của đầu tư giá trị!',
        },
        {
          type: 'heading',
          text: '2. Chương 6: Chờ cú ném "Sweet Spot" & Bức tường Biên An Toàn (tr. 87-96)',
        },
        {
          type: 'bullets',
          items: [
            '**Ẩn dụ bóng chày Buffett (tr. 88-89):** Không ai hô *"strike"*. Bạn được quyền để trôi qua hàng trăm cơ hội tầm thường và chỉ vung gậy ở vùng *sweet spot*. *"Cổ phiếu rẻ nhất trong một thị trường quá đắt vẫn có thể đang quá đắt!"*',
            '**Giá trị doanh nghiệp KHÔNG cố định (tr. 90-92):** Chu kỳ tín dụng, lạm phát và giảm phát làm giá trị DN co giãn liên tục. Khi giảm phát: (1) Định giá bảo thủ theo hướng thanh lý xấu nhất, (2) Đòi mức chiết khấu lớn hơn thường lệ, và (3) Ưu tiên **chất xúc tác (catalyst)** sớm trả tiền thật về tay cổ đông.',
            '**Quan điểm thận trọng của Klarman về Tài sản hữu hình vs. Vô hình (tr. 93-94):** Khác với Buffett say mê công thức *Coca-Cola / Dr Pepper*, Klarman thận trọng hơn: nếu thị hiếu người tiêu dùng đổi khác, tài sản vô hình bay hơi nhanh; trong khi **tài sản hữu hình** (tồn kho, tiền mặt, mặt bằng bán lẻ) vẫn có giá trị chuyển đổi thay thế làm tấm đệm.',
          ],
        },
        {
          type: 'table',
          caption: '3 thương vụ "Biên an toàn thực chiến" trích nguyên từ Chương 6 (tr. 94-96)',
          headers: ['Thương vụ', 'Vì sao rẻ phi lý?', 'Kết quả thực tế'],
          rows: [
            [
              '**Erie Lackawanna (1987)**',
              'Có **$140/cp tiền mặt** + vụ kiện hoàn thuế IRS lớn đang chờ thắng - mà cổ phiếu bán giá **$110/cp** (rủi ro mất vốn gần như 0!).',
              'Thắng kiện thuế! Đến 1991 đã chia thanh lý **$179/cp** (riêng 1988 trả $115 - thu hồi đủ vốn) và cổ phiếu vẫn còn giá ~$8!',
            ],
            [
              '**PSNH 18% Second-Mortgage (1989)**',
              'Đang phá sản hình thức nên quỹ né, nhưng vẫn trả đều lãi 18% và được tài sản điện lực bảo đảm gấp nhiều lần. Chỉ bất định *thời điểm* trả gốc.',
              'Tái cấp vốn trả đủ gốc tháng 11/1989 → **lãi 18%/năm với rủi ro cực thấp**.',
            ],
            [
              '**Texaco 11,875% (11/1987)**',
              'Nộp đơn Chapter 11 do vụ kiện Pennzoil $10 tỷ, nhiều quỹ bị cấm giữ nên xả xuống giá **90** (đã kèm ~18 tháng lãi dồn tích!), dù tài sản dư sức phủ toàn bộ nợ.',
              'Đạt IRR **44,1%** (1 năm), **25,4%** (2 năm) hoặc **19,5%** (3 năm) tùy tiến độ phá sản.',
            ],
          ],
        },
        {
          type: 'heading',
          text: '3. Cổ phiếu "Ngư lôi" (*Torpedo Stocks*), EMH & "Value Pretenders" (tr. 96-103)',
        },
        {
          type: 'paragraph',
          text: 'Khi thị trường giảm mới lộ rõ *"ai đang bơi khỏa thân"*. Các mã dẫn đầu nóng với kỳ vọng cực cao trở thành **cổ phiếu ngư lôi (*torpedo stocks*)** - ví dụ **Compaq Computer** ở **$72** (6/3/1991), chỉ cần 1 quý lợi nhuận giảm là lao dốc thẳng về **$36** (14/5/1991). Ngược lại, **Telefonos de Mexico** bị đám đông ghẻ lạnh ở **$0,10** (đầu 1987, EPS dự phóng $0,15, BV $0,75) đã bật lên **>$3,25** (1991) chủ yếu nhờ *bội số P/E thay đổi* khi tâm lý đảo chiều!\n\nKlarman cũng bác bỏ *Giả thuyết Thị trường Hiệu quả* dạng trung bình và mạnh (dẫn chứng bài *"The Superinvestors of Graham-and-Doddsville"* của Buffett), đồng thời cảnh báo **"Value Pretenders"** (những kẻ giả mạo đầu tư giá trị): dùng định giá thổi phồng trong thị trường tăng để tự nhận là "giá trị", rồi sập nặng khi định giá quay về thực tế năm 1990.',
        },
      ],
      actions: [
        { kind: 'valuation', symbol: 'DVP', label: 'Soi DN tiền mặt dày kiểu Erie Lackawanna (DVP)' },
        { kind: 'valuation', symbol: 'VNX', label: 'Xem ví dụ EV ≤ 0 (tiền mặt > vốn hóa) trên VNX' },
      ],
      quiz: {
        question:
          'Tại sao Seth Klarman lại ví các cổ phiếu tăng nóng kỳ vọng quá cao là "cổ phiếu ngư lôi" (torpedo stocks)?',
        options: [
          'Vì chúng tăng nhanh như ngư lôi không bao giờ dừng',
          'Vì không còn biên an toàn: chỉ cần kết quả kinh doanh hụt nhẹ dưới kỳ vọng cực đoan là giá lao dốc thảm khốc (như Compaq $72 → $36)',
          'Vì chỉ có ngành quốc phòng mới có cổ phiếu này',
        ],
        correctIndex: 1,
        explanation:
          'Ở mức giá phản ánh tương lai hoàn hảo, mọi bất ngờ xấu đều gây hiệu ứng kép (lợi nhuận giảm + bội số P/E nén mạnh cùng lúc), nhấn chìm tài khoản.',
      },
    },

    // =========================================================================
    // BÀI 9.4 - CHƯƠNG 7 & 8: 3 TRỤ CỘT & NGHỆ THUẬT ĐỊNH GIÁ + CASE ESCO
    // =========================================================================
    {
      id: 'm9-l4',
      title: 'Phần II (Ch.7-8): 3 Trụ cột Triết lý & Nghệ thuật Định giá (Case Esco)',
      subtitle:
        'Bottom-up vs. Top-down, đập tan chỉ số Beta, 3 phương pháp định giá gốc, Tính phản xạ (Reflexivity) của Soros và bài tập Esco Electronics.',
      readMinutes: 12,
      keyTakeaways: [
        '3 trụ cột của Klarman: **(1) Chọn mã Bottom-up**, **(2) Mục tiêu lợi suất tuyệt đối (*Absolute Return*)**, và **(3) Nhìn rủi ro độc lập với lợi nhuận (bác bỏ Beta!)**.',
        'Định giá là nghệ thuật ước lượng **Khoảng giá trị (*Range of Value*)** - cố tính chính xác đến từng đồng chỉ tạo ra *"sự sai lệch một cách chính xác"* (*precisely inaccurate*).',
        '3 công cụ định giá cốt lõi của Klarman: **NPV/DCF**, **Private-Market Value**, và **Liquidation / Breakup Value (NNWC)** - luôn chọn bảo thủ khi chúng lệch nhau!',
      ],
      blocks: [
        {
          type: 'heading',
          text: '1. Chương 7: Ba trụ cột của Đầu tư Giá trị (tr. 105-116)',
        },
        {
          type: 'pair_grid',
          title: 'Bottom-Up (Klarman) vs. Top-Down (Phổ thông) - tr. 105-108',
          items: [
            {
              leftLabel: 'Top-Down (Dự đoán từ trên xuống)',
              leftText: 'Phải đoán ĐÚNG 4-5 khâu liên tiếp (vĩ mô → lãi suất → ngành → mã → vào sớm trước người khác!). Sai 1 khâu là đứt, lại khó biết lúc nào mình sai để sửa.',
              rightLabel: 'Bottom-Up (Tìm món hời từng mã)',
              rightText: '"Mua món hời và chờ đợi." Tiền mặt đơn giản là phần dư khi chưa tìm thấy món hời. Rất dễ biết lúc nào sai (giá trị DN sụt, lãnh đạo hỏng, hoặc giá đã chạm giá trị).',
            },
          ],
        },
        {
          type: 'bullets',
          title: 'Tại sao Klarman gọi chỉ số Beta là "lố bịch" (For Beta or Worse, tr. 112-115)?',
          items: [
            '**Beta đo biến động quá khứ, KHÔNG đo rủi ro mất vốn:** Nó đánh đồng `IBM` ở giá **$50** rủi ro ngang `IBM` ở giá **$100**!',
            '**Rủi ro và lợi nhuận KHÔNG luôn đồng biến:** Trong thị trường kém hiệu quả, hoàn toàn tồn tại kèo **rủi ro thấp - lợi suất cao** (mã ít ai để ý, bị ép bán) và kèo **rủi ro cao - lợi suất thấp** (hàng nóng bong bóng). *"Tự rủi ro không đẻ ra lợi nhuận; chỉ CÓ MỨC GIÁ mới tạo ra lợi nhuận thêm."*',
            '**Biến động tạm thời chỉ hại 2 đối tượng:** (1) Người *buộc phải bán gấp* (*bí quyết: bán khi muốn, không phải khi buộc*), và (2) DN đang khó khăn cần huy động vốn ngay (*Reflexivity*). Với người cầm tiền mặt, giá giảm tạm thời còn **làm tăng** lợi suất dài hạn!',
          ],
        },
        {
          type: 'heading',
          text: '2. Chương 8: 3 Phương pháp định giá & Ảo giác "Excel chính xác" (tr. 118-135)',
        },
        {
          type: 'paragraph',
          text: '*"Rác vào, rác ra" (Garbage in, garbage out)* - bảng tính Excel cho ra IRR đến 4 số lẻ tạo **cảm giác chắc chắn giả tạo**. Khi các ngân hàng Phố Wall đấu giá *Bloomingdale’s*, *Sea World* hay *Hilton* (1989), định giá cao nhất luôn gấp **2×** định giá thấp nhất dù họ nắm đầy đủ dữ liệu nội bộ! Do đó, chỉ cần xác định **khoảng giá trị** đủ để biết *"rẻ hơn hẳn thị giá"* hay không.',
        },
        {
          type: 'table',
          caption: '3 phương pháp định giá chính + 1 phụ theo Klarman (tr. 121-135)',
          headers: ['Phương pháp', 'Bản chất & Cách dùng', 'Cạm bẫy cần tránh'],
          rows: [
            [
              '**1. NPV / DCF** *(Going-concern)*',
              'Chiết khấu toàn bộ dòng tiền tương lai. Do tương lai bất định, phải **giả định bảo thủ**, dùng **Ma trận độ nhạy** và chọn `r` phù hợp rủi ro (không nhét bừa 10% cho mọi mã!).',
              'Phụ thuộc mạnh vào `g` & `r`. Lưu ý Klarman **chê DDM** cho đa số cổ phiếu thường vì cổ tức chỉ là phần nhỏ dòng tiền và đòi dự phóng nhiều thập kỷ!',
            ],
            [
              '**2. Private-Market Value** *(Giá giao dịch tư nhân)*',
              'Tham chiếu bội số những nhà kinh doanh sành sỏi thực sự trả để mua trọn DN tương tự.',
              'Bẫy lý luận tròn khi M&A bùng nổ bằng **nợ rẻ vô tội vạ** hoặc **dùng cổ phiếu bong bóng làm tiền tệ**. *Quy tắc Klarman:* chỉ dùng làm 1 đầu vào tham khảo.',
            ],
            [
              '**3. Liquidation / Breakup Value** *(Thanh lý / Tách bán)*',
              'Định giá **tài sản hữu hình** (tiền = 100%, phải thu/HTK phải chiết khấu tùy tốc độ lỗi thời và *fire sale* vs *orderly liquidation*). Công thức nhanh: **Net-Net Working Capital (NNWC)**.',
              'Lỗ vận hành liên tục sẽ bào mòn NNWC; coi chừng nợ tiềm ẩn ngoài bảng. (Thanh lý là *"sợi dây kéo thị trường về thực tại"*).',
            ],
            [
              '*4. Stock Market Value* *(Phụ)*',
              'Định giá công ty con/quỹ đóng theo giá giao dịch các mã tương đương trên sàn.',
              'Lý luận tròn nếu áp cho cả ngành (không thể nói "ngành báo đáng 8× vì đang giao dịch ở 8×").',
            ],
          ],
        },
        {
          type: 'callout',
          tone: 'warning',
          title: 'Tính phản xạ - Theory of Reflexivity (George Soros, tr. 136-137)',
          text: 'Phân tích cơ bản xem *giá trị phản ánh vào giá cổ phiếu ra sao*, nhưng **Tính phản xạ** là chiều ngược lại: *đôi khi giá cổ phiếu lại tự làm thay đổi giá trị thật!* Ví dụ: ngân hàng thiếu vốn nếu thị giá cao (Citicorp 1991) sẽ phát hành tăng vốn dễ dàng và khỏe mạnh thật; ngược lại nếu thị giá sập thảm, DN nợ cao không tái cấp vốn được (Mortgage & Realty Trust 1990) và phá sản thật - **lời tiên tri tự ứng nghiệm!**',
        },
        {
          type: 'heading',
          text: '3. Bài tập định giá trọn vẹn: Esco Electronics (spinoff 10/1990, tr. 137-142)',
        },
        {
          type: 'table',
          caption: 'Soi Esco ở thị giá **$3** (được tách ra từ Emerson Electric, 1 cổ phiếu Esco cho 20 cổ phiếu mẹ)',
          headers: ['Góc nhìn định giá', 'Con số thực tế trong sách', 'Nhận xét của Klarman'],
          rows: [
            ['Bảng CĐKT', 'DT ~$500M, nợ chỉ **$45M** vs VCSH **~$500M**, **BV hữu hình $25/cp**, **NNWC $15/cp**', 'Đang giao dịch ở **12% BV hữu hình** - tăng 400% vẫn dưới 1/2 BV!'],
            ['NPV / DCF bảo thủ', 'Khấu hao goodwill phi tiền mặt $0,45/cp/N; từ 1996 hết phí bảo lãnh Emerson +$0,45/cp/N. Ở `r=12-15%`: **$4,70-$5,87** (đứng yên) hoặc **$10,83-$14,76** (tăng nhẹ)', 'Ngay cả kịch bản bi quan nhất vẫn cao xa giá $3!'],
            ['Private-Market Value', 'Hazeltine (một mảnh nhỏ của Esco) Emerson mới mua năm 1986 giá $190M (**~$15/cp Esco**)', 'Thị trường đang bỏ quên hoàn toàn giá trị tài sản cũ.'],
            ['Tín hiệu & Kết quả', 'Chủ tịch HĐQT **tự bỏ tiền túi mua trên sàn**; tranh chấp hợp đồng hòa giải thuận lợi', 'Đầu năm 1991 giá vọt từ **$3 → >$8/cp**! *"Không cần biết chính xác $6 hay $10 - chỉ cần biết chắc đắt hơn hẳn $3!"*'],
          ],
        },
        {
          type: 'bullets',
          title: '3 thước đo phổ thông cần cảnh giác cao độ (tr. 143-145)',
          items: [
            '**EPS & Tăng trưởng EPS:** Dễ bị làm đẹp (*massaged*), bị méo bởi khấu hao goodwill và lãi 1 lần - chỉ là điểm khởi đầu, không phải đích đến.',
            '**Book Value (Giá trị sổ sách):** Phản ánh giá gốc lịch sử (đất mua 15 năm trước quá thấp; nhà máy thép lỗi thời lại ghi quá cao!).',
            '**Dividend Yield (Tỷ suất cổ tức):** Klarman gọi là *"di vật lỗi thời"* nếu nhìn đơn lẻ! Rất nhiều DN suy yếu giữ cổ tức cao giả tạo để chống giá sập - thực chất là **hoàn trả vốn gốc (tự thanh lý DN)** chứ không phải lợi nhuận!',
          ],
        },
      ],
      actions: [
        { kind: 'valuation', symbol: 'VHM', label: 'Định giá lại tài sản lịch sử bằng RNAV (VHM)' },
        { kind: 'valuation', symbol: 'FPT', label: 'Xem Ma trận độ nhạy DCF & Reverse DCF (FPT)' },
      ],
      quiz: {
        question:
          'Trong bài học về *Esco Electronics* (giá $3, BV hữu hình $25, NNWC $15, NPV bảo thủ $4,70-$14,76), bài học định giá lớn nhất của Klarman là gì?',
        options: [
          'Phải chạy Excel đến khi tìm được đúng 2 số lẻ (ví dụ $8,43) mới được mua',
          'Không cần chính xác tuyệt đối giá trị là $6 hay $10 - chỉ cần chắc chắn nó đáng giá hơn rất nhiều so với thị giá $3',
          'Chỉ nên mua cổ phiếu có cổ tức tiền mặt cao trên 10%/năm',
        ],
        correctIndex: 1,
        explanation:
          'Khi biên an toàn đủ dày (giá thị trường phản ánh tận cùng thảm họa), bạn không cần độ chính xác giả tạo - gần như mọi kịch bản hợp lý đều cho kết quả sinh lời tốt.',
      },
    },

    // =========================================================================
    // BÀI 9.5 - CHƯƠNG 9, 10, 11 & 12: TÌM CƠ HỘI, CATALYST, SPINOFF & PHÁ SẢN
    // =========================================================================
    {
      id: 'm9-l5',
      title: 'Phần III (Ch.9-12): Tìm mồi ở đâu? Catalyst, Spinoff, Rights & Phá sản',
      subtitle:
        'Nguyên tắc 80/20 khi nghiên cứu, Insider Buying, sức mạnh của Chất xúc tác và 6 "mỏ vàng" tình huống đặc biệt từ nguyên tác Klarman.',
      readMinutes: 12,
      keyTakeaways: [
        'Luôn hỏi ngược khi thấy món rẻ: **"Căn nhà $300k rao $150k - có vấn đề gì ẩn bên trong?"** Khi tìm được lý do phi kinh tế (quỹ bị ép bán, spinoff), biên an toàn càng chắc!',
        '**Chất xúc tác (*Catalyst*)** (thanh lý, buyback, spinoff, tái cơ cấu) tự mở khóa giá trị mà không cần chờ đám đông đổi ý → giảm mạnh rủi ro!',
        'Áp dụng **quy luật 80/20**: 80% thông tin quan trọng nằm trong 20% thời gian đầu - đợi biết sạch 100% thì giá rẻ đã biến mất.',
      ],
      blocks: [
        {
          type: 'heading',
          text: '1. Chương 9: Nghệ thuật nghiên cứu & "80% thông tin trong 20% thời gian" (tr. 151-161)',
        },
        {
          type: 'bullets',
          items: [
            '**Biết chỗ đi săn:** Sàng lọc máy tính (*computer screening* - chính là `/screener` của bạn!) rất tốt để tìm mã chiết khấu giá trị thanh lý, nhưng **phải luôn tự kiểm lại số liệu gốc**.',
            '**Nghi ngờ lành mạnh (tr. 154):** Nếu căn nhà vùng Boston giá $300.000 bỗng rao $150.000, câu đầu tiên phải là *"Nó bị hỏng chỗ nào?"* - kiểm tra nợ tiềm ẩn, kiện tụng, đối thủ mới. Lý tưởng nhất là tìm ra **nguyên nhân bán tháo không liên quan đến cơ bản DN**.',
            '**Tư duy ngược có chọn lọc (Contrarian, tr. 155-156):** Không ai cãi ngược chuyện "mai mặt trời mọc"; chỉ đi ngược đám đông khi *quan điểm đám đông đang bóp méo tỷ lệ rủi ro/lợi nhuận*!',
            '**Quy tắc 80/20 & Đừng giống chuyên viên Clorox (tr. 156-157):** Đừng cố biết tới năng suất dây chuyền #2 nhà máy #3 rồi bỏ lỡ dấu hiệu sụp đổ lớn (*Clorox sập $53 → $11*). Sự bất định cao chính là nguồn gốc của giá rẻ.',
            '**Insider Buying (tr. 158-159):** *"Có vô số lý do để ban lãnh đạo bán cổ phiếu (thuế, mua nhà, chi tiêu), nhưng **chỉ có DUY NHẤT một lý do để họ bỏ tiền túi mua trên sàn**."* Chú ý cơ chế thưởng cổ phiếu/option gắn với giá cổ phiếu.',
          ],
        },
        {
          type: 'heading',
          text: '2. Chương 10-12: Bản đồ 6 "Mỏ vàng" tình huống đặc biệt (Case study thật từ sách)',
        },
        {
          type: 'table',
          caption: 'Toàn cảnh các ngách săn món hời đặc thù trong Phần III của Klarman',
          headers: ['Ngách cơ hội', 'Tại sao bị định giá sai?', 'Case study gốc trong sách', 'Liên hệ TTCK Việt Nam'],
          rows: [
            [
              '**Thanh lý DN (*Liquidation*)**',
              'Quỹ chỉ thích DN hoạt động liên tục, chê "điếu xì gà" phức tạp kéo dài.',
              '**City Investing Trust (1985):** NAV bảo thủ **$5,02**, mua **$3** (đã rớt sàn sang OTC không mã CK!) → trả tổng **~$9/cp (3×)** đến 1991.',
              'DN nhà nước giải thể khu công nghiệp / bán thanh lý tài sản ròng tiền mặt.',
            ],
            [
              '**Chứng khoán phức tạp**',
              'Dòng tiền phụ thuộc điều kiện lạ nên đa số quỹ ngại tính.',
              '**CVR của Dow/Marion (1989)**, CP ưu đãi BankAmerica/Seafirst reset theo nợ xấu.',
              'Chứng quyền, trái phiếu chuyển đổi kèm điều khoản đặc biệt.',
            ],
            [
              '**Quyền mua (*Rights Offering*)**',
              'Cổ đông cũ sợ nộp thêm tiền hoặc thiếu thông tin bản cáo bạch.',
              '**Consolidated Oil / Princeville (1984):** quyền mua **$3,25** bị bán **$0,015-0,03** → tăng vọt lên gần **$2** sau vài tuần!',
              'Phát hành thêm giá thấp tại VN (lưu ý tính kỹ pha loãng & động cơ hút tiền của lãnh đạo!).',
            ],
            [
              '**Risk Arbitrage**',
              'Bất định thương vụ M&A khiến chuyên gia quỹ cạn sức mua khi đổ tiền vào deal lớn.',
              '**Becor Western (1987):** sau sập 10/1987 giá rơi `<$10` trong khi tiền mặt $11-12/cp & gói mua lại trị giá **$14,25**.',
              'Các đợt chào mua công khai / thâu tóm chiến lược (soi chênh lệch giá vs xác suất hủy deal).',
            ],
            [
              '**Chia tách công ty con (*Spinoff*)**',
              'Cổ đông mẹ & quỹ chỉ số bán tống tháo vì quy mô nhỏ, khác ngành, chưa kịp vào database!',
              '**InterTAN / Tandy (1986):** quỹ $1B cầm $2,2M InterTAN (vs $40M/mã) xả thẳng về **$11** (= NNWC!) → vọt lên **$62¾** (1989)! Và **BNI/BR** (mẹ rẻ $19 → **2×**).',
              'Tập đoàn mẹ chia tách / đưa công ty con lên UPCoM ít người phân tích.',
            ],
            [
              '**Chuyển đổi sở hữu (*Thrift Conversion*, Ch.11)**',
              'Không có cổ đông cũ pha loãng; tiền IPO cộng thẳng vào vốn cũ (**"mua tiền mình, tặng không vốn cũ"**)!',
              '**Jamaica Savings Bank (1990):** IPO ở **47% BV**, nội bộ mua ngang giá, đủ tiền mua lại 1/3 CP để nâng BVPS từ $21,12 → $25,00!',
              'Cổ phần hóa DNNN sạch, ít nợ, đất vàng & ban lãnh đạo mua cùng cổ đông.',
            ],
          ],
        },
        {
          type: 'heading',
          text: '3. Chương 12: Chứng khoán Kiệt quệ & Phá sản (Distressed Securities, tr. 189-208)',
        },
        {
          type: 'paragraph',
          text: 'Doanh nghiệp sập vì **3 lý do**: (1) vận hành kém, (2) pháp lý (kiện tụng), hoặc (3) nợ vay quá lớn. Đáng chú ý, DN nặng tài sản (điện, thép) *ít bị phá hủy vận hành* hơn DN sống bằng niềm tin (ngân hàng, bán lẻ). Khi phá sản (**Chapter 11**), công ty được đóng băng trả lãi không bảo đảm, hủy hợp đồng bất lợi, hưởng thuế lỗ lũy kế (NOL) ⇒ **thường tích tụ núi tiền mặt!** (*"Money-market theory of bankruptcy"*).',
        },
        {
          type: 'bullets',
          title: '3 giai đoạn phá sản (Michael Price) & Quy tắc sống còn cho người thường',
          items: [
            '**Giai đoạn 1 (Ngay sau nộp đơn):** Hỗn loạn nhất, thông tin mù mờ, quỹ bị ép bán → **món hời lớn nhất** nhưng rủi ro cao nhất. **Giai đoạn 2 (Đàm phán):** Phân hóa rõ hơn. **Giai đoạn 3 (Chốt kế hoạch):** Gần giống Risk Arbitrage, lợi suất thấp nhưng dễ đoán.',
            '**Thứ bậc ưu tiên nợ (Senior → Fulcrum → Junior):** *"Fulcrum securities"* là tầng nợ được tài sản bảo đảm *một phần* (nhạy nhất khi giá trị DN hồi phục). Quyền **chặn 1/3** (*blocking position*) tạo *"hold-up value"* trên bàn đàm phán. Xem **HBJ (1990):** vốn hóa $4,6B → $1B, trái phiếu thứ cấp giá 25¢ trả gần 50¢; và **Bank of New England (1990):** trái phiếu $700M bán <$100M trong khi **cổ phiếu thường thấp cấp hơn lại có vốn hóa $250M** (vô lý tột cùng!).',
            '**Cảnh báo tối thượng của Klarman:** *"Nhà đầu tư không chuyên hãy **tránh xa CỔ PHIẾU THƯỜNG** của công ty phá sản ở hầu như mọi mức giá - vì chúng thường về gần 0!"*',
          ],
        },
      ],
      actions: [
        { kind: 'screener', label: 'Dùng máy tính sàng lọc mã ít người chú ý' },
        { kind: 'valuation', symbol: 'BWE', label: 'Kiểm tra chất lượng tài sản tiện ích & cổ tức' },
      ],
      quiz: {
        question: 'Tại sao Klarman đánh giá rất cao cổ phiếu chia tách (spinoff) như InterTAN?',
        options: [
          'Vì công ty con luôn tăng trưởng 50%/năm ngay sau khi tách',
          'Vì cổ đông mẹ, quỹ chỉ số và quỹ lớn thường bán tháo vô điều kiện (không vì hiểu rõ DN), tạo áp lực cung-cầu rẻ mạt',
          'Vì công ty mẹ bảo đảm mua lại cổ phiếu spinoff ở giá cao hơn',
        ],
        correctIndex: 1,
        explanation:
          'Klarman viết: *"Khác với đa số giao dịch khác, khi spinoff bị xả, người bán KHÔNG hề biết nhiều hơn người mua - thực ra họ biết ít hơn rất nhiều!"*',
      },
    },

    // =========================================================================
    // BÀI 9.6 - CHƯƠNG 13 & 14: QUẢN TRỊ DANH MỤC, THANH KHOẢN, BÁN & CHỌN QUỸ
    // =========================================================================
    {
      id: 'm9-l6',
      title: 'Phần III (Ch.13-14): Thanh khoản, Trung bình giá xuống, Nghệ thuật BÁN & Chọn Quỹ',
      subtitle:
        'Những bí quyết thực thi cuối cùng giúp không bị "đứt gánh" lúc hoảng loạn - vì sao Klarman ghét lệnh cắt lỗ (stop-loss) và câu hỏi "Do they eat home cooking?".',
      readMinutes: 10,
      keyTakeaways: [
        'Đa dạng hóa đúng là **10-15 mã** có *rủi ro khác nhau* (chứ không phải cầm 50 mã cùng 1 kiểu rủi ro!).',
        '**Bài test vàng trước khi mua:** *"Nếu nó giảm 20-30%, tôi có muốn mua thêm (average down) không?"* - nếu không, đừng mua từ đầu!',
        '**Lệnh cắt lỗ (stop-loss) là ý tưởng điên rồ** theo Klarman: nó coi thị trường thông minh hơn phân tích giá trị của chính bạn.',
      ],
      blocks: [
        {
          type: 'heading',
          text: '1. Thanh khoản - Ảo giác dễ chết người (tr. 209-212)',
        },
        {
          type: 'callout',
          tone: 'quote',
          title: 'Trích dẫn Louis Lowenstein (tr. 211)',
          text: '"Trên thị trường chứng khoán, **thanh khoản tồn tại cho từng cá nhân, nhưng KHÔNG tồn tại cho cả cộng đồng**. Khi hoảng loạn, thanh khoản trông rộng hàng dặm hóa ra chỉ sâu vài centimet!"',
          author: 'Louis Lowenstein',
        },
        {
          type: 'paragraph',
          text: 'Đầu tư là vòng lặp liên tục quản lý thanh khoản: *Tiền mặt → Tài sản kém thanh khoản hơn (để lấy lợi suất thêm) → Thu hồi tiền mặt khi giá đạt kỳ vọng*. Klarman khuyên cân đối **duration** (thời gian hoàn vốn bình quân) và **portfolio cash flow** (dòng tiền cổ tức / sự kiện thu tiền về danh mục) để giảm chi phí cơ hội khi thị trường đổ đèo.',
        },
        {
          type: 'heading',
          text: '2. Đa dạng hóa 10-15 mã & Phòng hộ (*Hedging*, tr. 212-215)',
        },
        {
          type: 'bullets',
          items: [
            '**10-15 mã là đủ:** Hiểu rất sâu một số ít ý tưởng tốt nhất luôn thắng biết hời hợt 100 mã! Đa dạng hóa quá mức biến danh mục thành quỹ chỉ số tầm thường.',
            '**Đa dạng hóa - Con ngựa thành Troy:** *"Đa dạng hóa KHÔNG phải bạn cầm bao nhiêu món khác nhau, mà là **các rủi ro của chúng có thực sự khác nhau không**."* Ôm 30 trái phiếu rác khác ngành vẫn sập cùng lúc khi tín dụng đóng băng!',
            '**Phòng hộ thông minh (Hedging):** Chỉ phòng hộ khi **giá rẻ & hợp lý** (như vụ mua quyền chọn bán *put options* chỉ số **Nikkei Nhật Bản 1988-1990** - trước khi Nhật sập **40%**!). Không bao giờ trả giá cắt cổ cho bảo hiểm.',
          ],
        },
        {
          type: 'heading',
          text: '3. Nghệ thuật MUA & BÁN (tr. 215-219)',
        },
        {
          type: 'pair_grid',
          title: 'Quy tắc thực thi giao dịch kỷ luật của Seth Klarman',
          items: [
            {
              leftLabel: 'MUA: Chừa chỗ trung bình giá xuống',
              leftText: 'Hiếm khi giải ngân trọn *full position* ngay 1 lệnh! Chừa tiền để mua hạ giá vốn nếu Mr. Market tiếp tục đạp rẻ hơn. *Bài test:* nếu chưa mua mà đã thấy mình KHÔNG dám mua thêm khi giá giảm → **đó là đầu cơ, hãy bỏ qua!**',
              rightLabel: 'BÁN: Quy tắc duy nhất & "Cho chim ăn"',
              rightText: 'Không bán cứng theo mốc "lãi X%", "P/E cố định", và **tuyệt đối tránh *stop-loss***. Quy tắc duy nhất: *"Mọi khoản đầu tư đều để bán ở đúng mức giá"* (so với các cơ hội thay thế!). Với mã thanh khoản mỏng: *"Cho đàn chim ăn lúc chúng đang đói"* (bán khi có cầu lớn, đừng chờ gãy!).',
            },
          ],
        },
        {
          type: 'callout',
          tone: 'tip',
          title: 'Gắn chặt với đời sống: Ở gần thị trường nhưng đừng bị nghiện bảng điện (tr. 216-217)',
          text: 'Bạn không thể "đóng két quên 10 năm" vì thị trường liên tục ném ra cơ hội mua/bán mới. Nhưng nếu thấy mình nghiện xanh/đỏ theo từng nhịp phút và bị môi giới kéo giao dịch, hãy giảm tần suất xem bảng xuống **1 lần/tuần hoặc khi BCTC ra quý mới**.',
        },
        {
          type: 'heading',
          text: '4. Chương 14: Chọn Môi giới, Quỹ & Lời kết (tr. 219-228)',
        },
        {
          type: 'table',
          caption: 'Bảng kiểm khi đánh giá môi giới / quản lý quỹ (hoặc chính bản thân bạn!)',
          headers: ['Tiêu chí Klarman', 'Câu hỏi bắt buộc phải hỏi'],
          rows: [
            ['**"Do they eat home cooking?"** *(Quan trọng nhất)*', 'Họ có bỏ tiền túi đầu tư song song cùng khách hàng không? (Rất ít tay bán trái phiếu rác tự mua trái phiếu rác cho chính mình!)'],
            ['Quy mô & Mức độ quan trọng', 'AUM có phình quá to làm tụt lợi suất không? Với môi giới: tài khoản của mình có thực sự quan trọng với họ không?'],
            ['Triết lý & Ràng buộc', 'Hướng tới **lợi suất tuyệt đối** hay chạy đua chỉ số? Có dám cầm tiền mặt khi đắt và tránh đòn bẩy không?'],
            ['Kỹ năng vs. May mắn', 'Thành tích trải qua ít nhất **1 chu kỳ hoàn chỉnh** chưa? Đạt được nhờ **nhiều kèo thắng vừa phải** hay ăn may 1-2 kèo duy nhất? Họ lỗ bao nhiêu trong năm thị trường sập?'],
          ],
        },
        {
          type: 'callout',
          tone: 'insight',
          title: 'Câu chốt toàn bộ cuốn Margin of Safety (tr. 228)',
          text: '*"Đừng tưởng không làm gì là tránh được lựa chọn; **sự ì trệ (inertia) cũng là một quyết định**. Kiếm được số tiền bạn đang có tốn rất nhiều mồ hôi - hãy hoặc là theo đuổi kỷ luật đầu tư giá trị thật nghiêm túc, hoặc tìm người có thành tích giá trị đã kiểm chứng quản lý giúp bạn."*\n\n- **Seth A. Klarman**, *Margin of Safety* (1991).',
        },
      ],
      actions: [
        { kind: 'screener', label: 'Xây danh sách 10-15 mã Con hào (đủ đa dạng rủi ro)' },
        { kind: 'valuation', symbol: 'DGC', label: 'Thực hành tính giá trị & biên an toàn trên DGC' },
      ],
      quiz: {
        question: 'Tại sao Seth Klarman coi lệnh cắt lỗ tự động (stop-loss) là chiến lược "điên rồ" với nhà đầu tư giá trị?',
        options: [
          'Vì phí đặt lệnh stop-loss rất đắt',
          'Vì thay vì tận dụng giá rẻ hơn để mua thêm, nó buộc bạn bán tháo đúng lúc giá giảm - coi thị trường biết giá trị doanh nghiệp rõ hơn chính bạn',
          'Vì cổ phiếu không bao giờ giảm dưới giá mua',
        ],
        correctIndex: 1,
        explanation:
          'Nếu giá trị nội tại không đổi (hoặc cơ bản vẫn vững), thị giá giảm tạm thời chỉ làm **Biên an toàn lớn hơn** - hành động hợp lý là cân nhắc mua thêm (average down) chứ không phải bị kích hoạt bán tháo.',
      },
    },
  ],
};
