import type {
  FullValuationResult,
  IndustryBenchmark,
  PeerComparisonRow,
  ResidualIncomeResult,
  ReverseDcfResult,
  RnavAdjustmentItem,
  ScenarioValuationSummary,
  SectorArchetypeProfile,
  ValuationAssumptions,
  ValuationBaseMetrics,
  ValuationMethodId,
  ValuationMethodSummary,
  ValuationSectorArchetype,
  ValuationTickerRaw,
  WaccBreakdown,
} from '@/types/valuation';

export const SECTOR_ARCHETYPES: Record<ValuationSectorArchetype, SectorArchetypeProfile> = {
  consumer_tech_retail: {
    id: 'consumer_tech_retail',
    title: 'Tiêu dùng, Công nghệ, Bán lẻ & Dược phẩm',
    examples: 'FPT, VNM, MWG, PNJ, DHG, FRT',
    primaryMethods: ['dcf', 'pe'],
    crossCheckMethods: ['fcf_yield', 'ev_ebit'],
    primaryLabel: 'DCF (FCF / Owner Earnings), P/E & PEG',
    crossCheckLabel: 'FCF Yield, EV/EBIT',
    whyPrimary:
      'Đây là nhóm "nhẹ tài sản, giàu dòng tiền" - lợi nhuận ít bị méo bởi chu kỳ máy móc hay định giá đất đai. Giá trị thật nằm ở khả năng tạo dòng tiền đều đặn (DCF) và tốc độ tăng trưởng lợi nhuận (P/E gắn với tăng trưởng qua PEG).',
    whyCrossCheck:
      'FCF Yield giúp kiểm tra nhanh tỷ suất tiền mặt thật so với lãi suất tiết kiệm 12T (phát hiện lợi nhuận trên giấy). EV/EBIT loại bỏ ảnh hưởng đòn bẩy và tiền mặt dư thừa rất lớn của các công ty công nghệ/tiêu dùng.',
    whyNotOthers:
      'P/B không phản ánh giá trị thương hiệu, phần mềm hay mạng lưới cửa hàng (tài sản vô hình không nằm trên sổ sách). NCAV gần như vô nghĩa vì tài sản cốt lõi là con hào kinh doanh. RNAV không áp dụng vì không phải doanh nghiệp tích trữ đất.',
    checklist: [
      'Không ngoại suy tăng trưởng > 15-20%/năm quá 5 năm',
      'Kiểm tra tỷ trọng lợi nhuận lõi (loại lãi tài chính/thanh lý bất thường)',
      'Với bán lẻ đang mở chuỗi mạnh, so sánh cả FCF và Owner Earnings (Khấu hao)',
    ],
    trapNote: 'Tránh ngoại suy tốc độ tăng trưởng cao quá 5 năm; kiểm tra tỷ trọng lợi nhuận lõi.',
    defaultMosPct: 25,
    badgeClass: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  industrial_materials: {
    id: 'industrial_materials',
    title: 'Sản xuất công nghiệp, Vật liệu & Logistics',
    examples: 'HPG, BMP, DGC, DHC, PTB, VTP',
    primaryMethods: ['ev_ebit', 'ev_ebitda'],
    crossCheckMethods: ['pb_roe', 'dcf'],
    primaryLabel: 'EV/EBITDA, EV/EBIT',
    crossCheckLabel: 'P/B gắn ROE, DCF',
    whyPrimary:
      'Nhóm sản xuất nặng vốn thường có nợ vay lớn và chính sách khấu hao nhà máy rất khác nhau (có công ty khấu hao nhanh 7 năm, công ty 15 năm). EV/EBITDA & EV/EBIT triệt tiêu hoàn toàn độ nhiễu từ nợ vay và khấu hao để so sánh công bằng giữa các đối thủ cùng ngành.',
    whyCrossCheck:
      'P/B gắn ROE là mỏ neo rất hữu ích ở đáy chu kỳ khi lợi nhuận tạm sụt giảm nhưng tài sản nhà máy vẫn còn nguyên. DCF (ưu tiên FCFF hoặc Owner Earnings nếu đang xây nhà máy mới) giúp kiểm chứng giá trị qua cả chu kỳ.',
    whyNotOthers:
      'P/E rất dễ đánh lừa ở nhóm chu kỳ (thép, hóa chất, xi măng): khi ngành ở đỉnh lãi kỷ lục, P/E thấp nhất (3-5×) lại thường là lúc đắt nhất; khi ngành ở đáy lỗ, P/E nhảy vọt lên 40× nhưng có thể lại là vùng mua tốt.',
    checklist: [
      'Xác định doanh nghiệp đang ở pha nào của chu kỳ giá bán đầu ra & công suất',
      'Ưu tiên EV/EBIT (Buffett) hơn EV/EBITDA vì khấu hao là chi phí tiền thật dài hạn',
      'Với DN ôm tiền mặt lớn (như BMP, DGC), bật tùy chọn loại DTTC (Mã 21) khỏi EBIT',
    ],
    trapNote:
      'Tuyệt đối không dùng P/E ở đỉnh chu kỳ (P/E thấp nhất lại thường là lúc đắt nhất).',
    defaultMosPct: 35,
    badgeClass: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
  },
  utilities_infra: {
    id: 'utilities_infra',
    title: 'Điện, Nước, Cảng biển, Sân bay & Hạ tầng ổn định',
    examples: 'BWE, REE, ACV, NCT, SCS, DVP, NT2, TDM',
    primaryMethods: ['ddm', 'dcf'],
    crossCheckMethods: ['ev_ebit', 'fcf_yield'],
    primaryLabel: 'DDM (Cổ tức), DCF',
    crossCheckLabel: 'EV/EBIT (Lõi), FCF Yield',
    whyPrimary:
      'Doanh thu mang tính độc quyền tự nhiên (nhà ga hàng hóa sân bay, cảng biển, cấp nước, lưới điện) hoặc hợp đồng dài hạn, nhu cầu ít suy giảm kể cả khi kinh tế khó khăn. Phần lớn lợi nhuận được chia bằng cổ tức tiền mặt đều đặn nên DDM (Gordon) và DCF cho kết quả rất đáng tin cậy.',
    whyCrossCheck:
      'EV/EBIT lõi (đã tách riêng tiền mặt & ĐTTC dài hạn) đo chính xác giá trị cỗ máy khai thác hạ tầng mà không đếm trùng lãi tiền gửi. FCF Yield (đã cộng tiền mặt ròng dư thừa) cho biết lợi suất tiền thật ngay lập tức so với gửi tiết kiệm.',
    whyNotOthers:
      'P/B hoặc NCAV/NNWC hoàn toàn không phản ánh quyền khai thác hạ tầng độc quyền (nhiều nhà ga/nhà máy đã khấu hao gần hết nên sổ sách rất nhỏ nhưng dòng tiền cực lớn).',
    checklist: [
      'Kiểm tra thời hạn nhượng quyền khai thác cảng/sân bay hoặc rủi ro mở nhà ga cạnh tranh mới',
      'Kiểm tra lịch trả nợ vay ngoại tệ (nếu có) và thời điểm tài sản hết khấu hao',
      'So sánh cả cổ tức TB 3 năm và mức chia năm gần nhất để tránh lệch kỳ chi trả',
    ],
    trapNote:
      'Kiểm tra rủi ro nhượng quyền/hợp đồng độc quyền, nợ vay ngoại tệ và thời điểm hết khấu hao tài sản.',
    defaultMosPct: 25,
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  financial: {
    id: 'financial',
    title: 'Ngân hàng, Chứng khoán & Bảo hiểm',
    examples: 'VCB, TCB, MBB, ACB, SSI, BVH',
    primaryMethods: ['pb_roe', 'rim'],
    crossCheckMethods: ['pe', 'ddm'],
    primaryLabel: 'P/B gắn ROE & Residual Income (RIM)',
    crossCheckLabel: 'P/E, DDM (Cổ tức)',
    whyPrimary:
      'Với ngân hàng/tài chính, bảng cân đối được ghi gần sát giá trị thị trường hơn DN sản xuất và Vốn chủ sở hữu chính là "nguyên liệu" quyết định dư địa tăng trưởng tín dụng/cho vay margin. Công thức P/B hợp lý = (ROE − g)/(r − g) gắn chặt mức giá trả thêm với hiệu quả sinh lời trên vốn.',
    whyCrossCheck:
      'P/E giúp kiểm tra nhanh khả năng sinh lời 12T tới so với lịch sử chính ngân hàng đó. DDM áp dụng cho các ngân hàng/công ty bảo hiểm trả cổ tức tiền mặt đều.',
    whyNotOthers:
      'TUYỆT ĐỐI KHÔNG dùng DCF (FCF/FCFF), EV/EBITDA hay NCAV! Tiền gửi khách hàng và nợ vay nằm ở bên Nợ nhưng lại chính là nguyên liệu kinh doanh - không thể tách biệt "nợ tài chính" với "dòng tiền hoạt động" hay tính Enterprise Value như DN phi tài chính.',
    checklist: [
      'Kiểm tra chất lượng tài sản: NPL (nợ xấu), LLR (bao phủ nợ xấu), nợ nhóm 2',
      'Đánh giá khả năng sinh lời lõi: NIM, CIR, CASA và hệ số an toàn vốn CAR',
      'Lưu ý trích lập dự phòng có thể đẩy lợi nhuận & P/E lên/xuống mạnh trong ngắn hạn',
    ],
    trapNote:
      'Không dùng DCF hay EV/EBITDA vì tiền gửi/nợ vay là nguyên liệu kinh doanh. Soi thêm NIM, CIR, NPL, LLR, CAR.',
    defaultMosPct: 25,
    badgeClass: 'bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/30',
  },
  real_estate_holding: {
    id: 'real_estate_holding',
    title: 'Bất động sản, Khu công nghiệp & Holding',
    examples: 'VHM, DXG, KBC, NLG, IDC, KDH',
    primaryMethods: ['rnav'],
    crossCheckMethods: ['pb_roe', 'pe'],
    primaryLabel: 'RNAV (Định giá lại tài sản ròng)',
    crossCheckLabel: 'P/B, P/E chu kỳ',
    whyPrimary:
      'Theo kế toán Việt Nam (TT99/TT200), quỹ đất tồn kho (Mã 140), chi phí XDCB dở dang (Mã 242) và khoản đầu tư công ty liên kết (Mã 252) đều ghi nhận theo GIÁ GỐC LỊCH SỬ - có thể thấp hơn giá thị trường rất nhiều. RNAV định giá lại từng dự án/cổ phần theo giá trị thị trường hiện tại (trừ thuế TNDN 20%).',
    whyCrossCheck:
      'P/B là chốt chặn an toàn nhanh khi chưa có đủ thông tin từng dự án. P/E chỉ nên xem trên chu kỳ trung bình 5 năm (hoặc kèm Người mua trả tiền trước ngắn hạn Mã 312) để tránh bẫy bàn giao cục bộ.',
    whyNotOthers:
      'DCF 1 năm (TTM) rất dễ méo cực đoan: năm bàn giao dự án lớn, CFO/FCF nhảy vọt làm giá DCF phồng ảo; năm chưa bàn giao, FCF âm sâu làm định giá sai lệch hoàn toàn.',
    checklist: [
      'Kiểm tra pháp lý quỹ đất (1/500, sổ đỏ, tiền sử dụng đất đã nộp chưa)',
      'Soi Người mua trả tiền trước (Mã 312) - "của để dành" sắp ghi nhận doanh thu',
      'Luôn chiết khấu thêm 20%-30% trên RNAV cho rủi ro chậm tiến độ & nợ trái phiếu',
    ],
    trapNote:
      'Kiểm tra pháp lý dự án, nợ trái phiếu đáo hạn và chiết khấu thêm 20%-30% cho rủi ro chậm tiến độ.',
    defaultMosPct: 40,
    badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
};

export function detectValuationArchetype(raw: ValuationTickerRaw): SectorArchetypeProfile {
  if (raw.ct !== 'corp') return SECTOR_ARCHETYPES.financial;

  const icb = (raw.icb || '').trim();
  const ind = `${raw.ind} ${raw.indd}`.toLowerCase();
  const fullText = `${raw.ind} ${raw.indd} ${raw.fn} ${raw.n}`.toLowerCase();

  if (icb.startsWith('86') || ind.includes('bất động sản')) {
    return SECTOR_ARCHETYPES.real_estate_holding;
  }

  const isTransportInfra =
    icb.startsWith('277') &&
    (fullText.includes('cảng') ||
      fullText.includes('sân bay') ||
      fullText.includes('hàng không') ||
      fullText.includes('hàng hóa nội bài') ||
      fullText.includes('hàng hóa sài gòn') ||
      fullText.includes('phục vụ mặt đất') ||
      fullText.includes('cao tốc') ||
      fullText.includes('cầu đường') ||
      fullText.includes('cầu phà') ||
      fullText.includes('trạm thu phí') ||
      fullText.includes('bến xe') ||
      fullText.includes('đảm bảo giao thông'));

  if (
    icb.startsWith('75') ||
    isTransportInfra ||
    ind.includes('tiện ích') ||
    ind.includes('điện') ||
    ind.includes('nước') ||
    ind.includes('cảng')
  ) {
    return SECTOR_ARCHETYPES.utilities_infra;
  }
  if (
    icb.startsWith('95') ||
    icb.startsWith('35') ||
    icb.startsWith('37') ||
    icb.startsWith('45') ||
    icb.startsWith('53') ||
    icb.startsWith('55') ||
    icb.startsWith('57') ||
    icb.startsWith('65') ||
    ind.includes('công nghệ') ||
    ind.includes('bán lẻ') ||
    ind.includes('thực phẩm') ||
    ind.includes('y tế') ||
    ind.includes('dược') ||
    ind.includes('viễn thông') ||
    ind.includes('đồ dùng')
  ) {
    return SECTOR_ARCHETYPES.consumer_tech_retail;
  }
  return SECTOR_ARCHETYPES.industrial_materials;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function r2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function computeBaseMetrics(
  raw: ValuationTickerRaw,
  priceOverride?: number,
  sharesOverride?: number,
  evExcludeFinIncome?: boolean,
  useNormalizedMidCycle = false,
  bonusFundPctOverride?: number
): ValuationBaseMetrics {
  const priceVnd = priceOverride ?? raw.p ?? 0;
  const shares = sharesOverride ?? raw.sh ?? 0;
  const marketCapB = priceVnd > 0 && shares > 0 ? (priceVnd * shares) / 1e9 : (raw.mc ?? 0) / 1000;

  const bs = raw.bs;
  const ttm = raw.ttm;
  const norm = raw.norm;
  const isFinancial = raw.ct !== 'corp';
  const useCoreEv = evExcludeFinIncome ?? !isFinancial;
  const isNormalizedActive = Boolean(useNormalizedMidCycle && norm && norm.yrs >= 2);
  const ktplPct = clamp(bonusFundPctOverride ?? raw.h.ktpl ?? 0, 0, 30);

  const totalDebtB = ((bs.sd ?? 0) + (bs.ld ?? 0)) / 1000;
  const cashAndHtmB = ((bs.c ?? 0) + (bs.htm ?? 0)) / 1000;
  const ltFinInvB = !isFinancial ? Math.max(0, (bs.ltf ?? 0) / 1000) : 0;
  const netDebtB = totalDebtB - cashAndHtmB;
  const nciB = (bs.nci ?? 0) / 1000;
  const eqB = (bs.eq ?? 0) / 1000;
  const parentEquityB = eqB - nciB;
  // Khi dùng Core EBIT (loại DTTC Mã 21), trừ cả Tiền & HTM (110+123) và ĐTTC dài hạn phi liên kết (250-252) khỏi EV
  const nonOpFinAssetsForEvB = cashAndHtmB + (useCoreEv ? ltFinInvB : 0);
  const evB = marketCapB + totalDebtB + nciB - nonOpFinAssetsForEvB;
  const bvps = shares > 0 && bs.eq !== null ? (parentEquityB * 1e9) / shares : null;

  // Tiền mặt ròng dư thừa sau trừ đệm vận hành 3% doanh thu, nợ vay & NCI (cộng vào FCF Yield tránh bỏ sót tiền mặt)
  const revTtmB = Math.max(0, (ttm.rev ?? 0) / 1000);
  const opCashBufferB = Math.min(Math.max(0, (bs.c ?? 0) / 1000), 0.03 * revTtmB);
  const excessNetCashB = !isFinancial
    ? Math.max(0, Math.max(0, cashAndHtmB - opCashBufferB) + ltFinInvB - totalDebtB - nciB)
    : 0;

  let effectiveTaxRate = 0.2;
  if (ttm.ebt !== null && ttm.ebt > 0 && ttm.tax !== null) {
    effectiveTaxRate = clamp(ttm.tax / ttm.ebt, 0, 0.5);
  }

  const finIncomeB = Math.max(0, (ttm.fin ?? 0) / 1000);
  const othIncomeB = (ttm.oth ?? 0) / 1000;
  const rawEbitTtmB =
    ttm.ebt !== null ? (ttm.ebt + Math.max(0, ttm.int ?? 0)) / 1000 : null;
  const coreEbitTtmB =
    ttm.coreEbit !== undefined && ttm.coreEbit !== null
      ? ttm.coreEbit / 1000
      : rawEbitTtmB !== null
        ? rawEbitTtmB - finIncomeB - othIncomeB
        : null;

  const ebitB = isNormalizedActive
    ? useCoreEv
      ? norm?.coreEbit !== undefined && norm?.coreEbit !== null
        ? norm.coreEbit / 1000
        : norm?.ebit !== null && norm?.ebit !== undefined
          ? norm.ebit / 1000 - finIncomeB
          : coreEbitTtmB
      : norm?.ebit !== null && norm?.ebit !== undefined
        ? norm.ebit / 1000
        : rawEbitTtmB
    : useCoreEv
      ? coreEbitTtmB
      : rawEbitTtmB;

  const depB = ttm.dep !== null ? Math.max(0, ttm.dep) / 1000 : 0;
  const ebitdaTtmB = ebitB !== null ? ebitB + depB : null;
  const ebitdaB = isNormalizedActive
    ? useCoreEv
      ? norm?.coreEbitda !== undefined && norm?.coreEbitda !== null
        ? norm.coreEbitda / 1000
        : ebitdaTtmB
      : norm?.ebitda !== null && norm?.ebitda !== undefined
        ? norm.ebitda / 1000
        : ebitdaTtmB
    : ebitdaTtmB;

  const cfoB = ttm.cfo !== null ? ttm.cfo / 1000 : null;
  const capB = ttm.cap !== null ? Math.max(0, ttm.cap) / 1000 : 0;
  const fcfTtmB = cfoB !== null ? cfoB - capB : null;
  const fcfB =
    isNormalizedActive && norm?.fcf !== null && norm?.fcf !== undefined ? norm.fcf / 1000 : fcfTtmB;
  // Owner Earnings: dùng Khấu hao làm Maintenance CapEx; nếu thiếu khấu hao (LCTT trực tiếp) thì dự phòng bảo thủ bằng CapEx
  const maintCapexB = depB > 0 ? depB : capB;
  const oeTtmB = cfoB !== null ? cfoB - maintCapexB : null;
  const ownerEarningsB =
    isNormalizedActive && norm?.oe !== null && norm?.oe !== undefined ? norm.oe / 1000 : oeTtmB;
  // FCFF chuẩn CFA/Damodaran từ LCTT: FCFF = CFO + Chi phí đi vay × (1 − t) − |CapEx|
  const intB = Math.max(0, (ttm.int ?? 0) / 1000);
  const fcffTtmB =
    cfoB !== null ? cfoB + intB * (1 - effectiveTaxRate) - capB : null;
  const fcffB =
    isNormalizedActive && norm?.fcff !== null && norm?.fcff !== undefined ? norm.fcff / 1000 : fcffTtmB;

  const npmGrossB =
    isNormalizedActive && norm?.npm !== null && norm?.npm !== undefined
      ? norm.npm / 1000
      : ttm.npm !== null
        ? ttm.npm / 1000
        : null;
  // Trừ phần trích Quỹ khen thưởng phúc lợi (chảy ra khỏi VCSH sang Nợ phải trả Mã 353) để phản ánh đúng lợi nhuận thuộc về cổ đông
  const npmB = npmGrossB !== null ? npmGrossB * (1 - ktplPct / 100) : null;
  const epsTtm = shares > 0 && npmB !== null ? (npmB * 1e9) / shares : null;
  const currentPE =
    priceVnd > 0 && epsTtm !== null && epsTtm > 0 ? priceVnd / epsTtm : null;
  const currentPB =
    priceVnd > 0 && bvps !== null && bvps > 0 ? priceVnd / bvps : null;
  const currentEvEbitda =
    !isFinancial && evB > 0 && ebitdaB !== null && ebitdaB > 0 ? evB / ebitdaB : null;
  const currentEvEbit =
    !isFinancial && evB > 0 && ebitB !== null && ebitB > 0 ? evB / ebitB : null;
  const roeTtmPct =
    npmB !== null && parentEquityB > 0 ? (npmB / parentEquityB) * 100 : null;

  const fcfYieldMcPct =
    !isFinancial && marketCapB > 0 && fcfB !== null ? (fcfB / marketCapB) * 100 : null;
  const fcfYieldEvPct =
    !isFinancial && evB > 0 && fcfB !== null ? (fcfB / evB) * 100 : null;
  const oeYieldMcPct =
    !isFinancial && marketCapB > 0 && ownerEarningsB !== null ? (ownerEarningsB / marketCapB) * 100 : null;

  const divRefB = (raw.h.div3y ?? ttm.div ?? raw.h.divLY ?? 0) / 1000;
  const dividendYieldPct =
    marketCapB > 0 && divRefB > 0 ? (divRefB / marketCapB) * 100 : null;

  // NCAV = TSNH (100) - Tổng nợ phải trả (300) - CP ưu đãi (411b) - NCI (429)
  const ncavB =
    !isFinancial && bs.ca !== null && bs.tl !== null
      ? (bs.ca - bs.tl - Math.max(0, bs.pref ?? 0) - Math.max(0, bs.nci ?? 0)) / 1000
      : null;
  const ncavPerShare = shares > 0 && ncavB !== null ? (ncavB * 1e9) / shares : null;
  const grahamBuyPrice = ncavPerShare !== null && ncavPerShare > 0 ? (ncavPerShare * 2) / 3 : null;
  const priceToNcav =
    priceVnd > 0 && ncavPerShare !== null && ncavPerShare > 0 ? priceVnd / ncavPerShare : null;

  // Klarman NNWC (Net-Net Working Capital): Tiền 100% + HTM 100% + Phải thu 75% + HTK 50% - Tổng nợ - CP ưu đãi - NCI
  const nnwcB =
    !isFinancial && bs.tl !== null
      ? ((bs.c ?? 0) +
          (bs.htm ?? 0) +
          0.75 * Math.max(0, bs.ar ?? 0) +
          0.5 * Math.max(0, bs.inv ?? 0) -
          bs.tl -
          Math.max(0, bs.pref ?? 0) -
          Math.max(0, bs.nci ?? 0)) /
        1000
      : null;
  const nnwcPerShare = shares > 0 && nnwcB !== null ? (nnwcB * 1e9) / shares : null;
  const priceToNnwc =
    priceVnd > 0 && nnwcPerShare !== null && nnwcPerShare > 0 ? priceVnd / nnwcPerShare : null;
  const adtv20B = raw.adtv !== undefined && raw.adtv !== null ? r2(raw.adtv / 1000) : null;

  return {
    priceVnd,
    shares,
    marketCapB,
    totalDebtB,
    cashAndHtmB,
    ltFinInvB,
    excessNetCashB,
    netDebtB,
    nciB,
    parentEquityB,
    evB,
    bvps,
    effectiveTaxRate,
    ebitB,
    ebitdaB,
    fcfB,
    ownerEarningsB,
    fcffB,
    epsTtm,
    currentPE,
    currentPB,
    currentEvEbitda,
    currentEvEbit,
    roeTtmPct,
    fcfYieldMcPct,
    fcfYieldEvPct,
    oeYieldMcPct,
    dividendYieldPct,
    ncavB,
    ncavPerShare,
    grahamBuyPrice,
    priceToNcav,
    nnwcB,
    nnwcPerShare,
    priceToNnwc,
    adtv20B,
    isNormalizedActive,
  };
}

/** Tạo bộ giả định mặc định thông minh, bám sát dữ liệu thật & trung vị ngành của doanh nghiệp */
export function createDefaultAssumptions(
  raw: ValuationTickerRaw,
  benchmark?: IndustryBenchmark
): ValuationAssumptions {
  const archetype = detectValuationArchetype(raw);
  const base = computeBaseMetrics(raw);

  // Tự chọn chế độ DCF hợp lý:
  // - Nếu DN ôm Tiền ròng lớn (>10% vốn hóa) hoặc Nợ/VCSH > 0.8 -> ưu tiên FCFF (chuẩn VAS: CFO tách lãi tiền gửi sang CFI Mã 27, FCFF cộng lại +Tiền +ĐTTC DH -Nợ -NCI nên chính xác tuyệt đối!)
  // - Nếu đang chi lớn mở rộng CapEx (FCF âm hoặc < 45% LNST trong khi Owner Earnings khỏe hơn rõ) -> gợi ý Owner Earnings
  const debtToEq = base.parentEquityB > 0 ? base.totalDebtB / base.parentEquityB : 0;
  const netCashRatio =
    base.marketCapB > 0
      ? (base.cashAndHtmB + base.ltFinInvB - base.totalDebtB - base.nciB) / base.marketCapB
      : 0;
  const npmB = (raw.ttm.npm ?? 0) / 1000;
  const heavyExpansionCapex =
    (base.ownerEarningsB ?? 0) > 0 &&
    ((base.fcfB ?? 0) <= 0 ||
      (npmB > 0 && (base.fcfB ?? 0) < npmB * 0.45 && (base.ownerEarningsB ?? 0) > (base.fcfB ?? 0) * 1.4));

  let dcfMode: ValuationAssumptions['dcfMode'] = 'fcf';
  if (raw.ct === 'corp') {
    if ((debtToEq > 0.8 || netCashRatio > 0.1) && (base.fcffB ?? 0) > 0) {
      dcfMode = 'fcff';
    } else if (heavyExpansionCapex) {
      dcfMode = 'owner_earnings';
    }
  }

  // Tăng trưởng 5 năm bảo thủ: kết hợp CAGR DT & LNST lịch sử; với nhóm hạ tầng/tiện ích chia cổ tức cao thì kẹp trần 10% tránh ngoại suy hậu COVID
  const histG =
    raw.h.npmG5 !== null && raw.h.revG5 !== null && raw.h.npmG5 > 0 && raw.h.revG5 > 0
      ? Math.min(raw.h.npmG5, (raw.h.npmG5 + raw.h.revG5) / 2)
      : raw.h.npmG5 ?? raw.h.revG5 ?? 10;
  const isMatureInfraCashCow =
    archetype.id === 'utilities_infra' && (base.dividendYieldPct ?? 0) >= 6.0;
  const conservativeG = isMatureInfraCashCow
    ? r1(clamp(histG * 0.72, 5, 9.5))
    : r1(clamp(histG * 0.8, 6, 15));

  // Phần bù quy mô nhỏ & thanh khoản thấp (Size / Illiquidity Premium chuẩn thị trường VN)
  let illiqPremPct = 0;
  if (raw.ct === 'corp') {
    if (
      (base.adtv20B !== null && base.adtv20B < 0.5) ||
      (base.marketCapB > 0 && base.marketCapB < 1000)
    ) {
      illiqPremPct = 1.5;
    } else if (
      (base.adtv20B !== null && base.adtv20B < 3.0) ||
      (base.marketCapB > 0 && base.marketCapB < 5000)
    ) {
      illiqPremPct = 1.0;
    }
  }

  const dcfDiscountR = r1((dcfMode === 'fcff' ? 11.5 : 13.0) + illiqPremPct);
  const dcfTerminalG = 3.5;

  // DDM: ưu tiên TB 3 năm để tránh lệch quý chi trả cổ tức ở VN
  const div3yPerShare =
    base.shares > 0 && raw.h.div3y !== null ? Math.round((raw.h.div3y * 1e6) / base.shares) : 0;
  const ddmMode: ValuationAssumptions['ddmMode'] =
    raw.h.div3y && raw.h.div3y > 0
      ? 'avg3y'
      : raw.ttm.div && raw.ttm.div > 0
        ? 'ttm'
        : 'last_year';

  // Target P/E: trung vị lịch sử DN hoặc trung vị ngành (kẹp [6, 22])
  const refPe = raw.h.peMed ?? benchmark?.pe ?? (raw.ct === 'bank' ? 9 : 13);
  const targetPE = r1(clamp(refPe, 6, 22));
  const autoKtplPct = r1(clamp(raw.h.ktpl ?? 0, 0, 25));

  // P/B + ROE (đã trừ tỷ lệ trích Quỹ KTPL để nhất quán lợi nhuận thuộc về cổ đông)
  const roe5yNet =
    raw.h.roe5y !== null ? raw.h.roe5y * (1 - autoKtplPct / 100) : null;
  const refRoe =
    roe5yNet !== null && base.roeTtmPct !== null
      ? (roe5yNet + base.roeTtmPct) / 2
      : roe5yNet ?? base.roeTtmPct ?? benchmark?.roe ?? 15;
  const sustainableRoe = r1(clamp(refRoe, 5, 32));
  const pbGrowth = r1(clamp(sustainableRoe * 0.25, 3, 6.5));
  const pbCostOfEquity = 13.0;
  // RIM Terminal ROE: với NH/TC cạnh tranh hội tụ nhanh hơn (25% thặng dư còn lại); với DN có con hào giữ 50% thặng dư ROE sau giai đoạn fade để không tự mâu thuẫn với P/B-ROE
  const rimTerminalRoe =
    raw.ct !== 'corp'
      ? r1(clamp(pbCostOfEquity + Math.max(0, sustainableRoe - pbCostOfEquity) * 0.25, pbCostOfEquity, 20))
      : r1(clamp(pbCostOfEquity + Math.max(0, sustainableRoe - pbCostOfEquity) * 0.5, pbCostOfEquity, 25));

  // EV/EBITDA & EV/EBIT (đã tính đồng bộ trên Core Operating EBIT)
  const targetEvEbitda = r1(clamp(raw.h.evEbitdaMed ?? benchmark?.evEbitda ?? 8.5, 4, 18));
  const targetEvEbit = r1(clamp(raw.h.evEbitMed ?? benchmark?.evEbit ?? 11.0, 5, 22));

  // RNAV default items từ BCTC (chỉ hiển thị các khoản có giá trị sổ sách > 0)
  const rnavCandidates: Array<{ id: string; label: string; code: string; valM: number | null | undefined }> = [
    { id: 'inv', label: 'Hàng tồn kho / Quỹ đất', code: 'Mã 140', valM: raw.bs.inv },
    { id: 'cip', label: 'Chi phí XDCB dở dang', code: 'Mã 242', valM: raw.bs.cip },
    { id: 'ip', label: 'Bất động sản đầu tư', code: 'Mã 230', valM: raw.bs.ip },
    { id: 'assoc', label: 'Đầu tư công ty liên kết', code: 'Mã 252', valM: raw.bs.assoc },
    { id: 'ltf', label: 'Đầu tư tài chính dài hạn khác', code: 'Mã 253+255', valM: raw.bs.ltf },
  ];
  const rnavItems: RnavAdjustmentItem[] = rnavCandidates
    .filter((c) => (c.valM ?? 0) > 0)
    .map((c) => {
      const b = r1((c.valM ?? 0) / 1000);
      return { id: c.id, label: c.label, code: c.code, bookValueB: b, marketValueB: b };
    });
  if (rnavItems.length === 0) {
    rnavItems.push({
      id: 'custom_1',
      label: 'Dự án / Quỹ đất định giá lại',
      code: 'Tùy chỉnh',
      bookValueB: 0,
      marketValueB: 0,
    });
  }

  // Tự chọn các phương pháp đưa vào Khoảng Giá Trị Tổng Hợp theo đúng ngành
  const selectedMethods: ValuationMethodId[] =
    archetype.id === 'consumer_tech_retail'
      ? ['dcf', 'pe', 'ev_ebit']
      : archetype.id === 'utilities_infra'
        ? (raw.h.div3y ?? raw.ttm.div ?? 0) > 0
          ? ['ddm', 'dcf', 'ev_ebit', 'fcf_yield']
          : ['dcf', 'ev_ebit', 'pe']
        : [...archetype.primaryMethods, ...archetype.crossCheckMethods.slice(0, 1)];

  return {
    priceVnd: base.priceVnd,
    shares: base.shares,
    useNormalizedMidCycle: false,
    dcfMode,
    dcfTerminalMode: 'gordon',
    dcfExitMultiple: r1(clamp(raw.h.evEbitdaMed ?? benchmark?.evEbitda ?? 10.0, 5, 20)),
    dcfGrowth5Y: conservativeG,
    dcfTerminalG,
    dcfDiscountR,
    dcfCustomCf0B: null,
    waccRiskFreePct: 3.0,
    waccErpPct: r1(8.5 + illiqPremPct),
    waccBeta: r2(clamp(raw.beta ?? 1.0, 0.3, 2.2)),
    waccCostOfDebtPct: 8.5,
    ddmMode,
    ddmCustomD0: div3yPerShare,
    ddmGrowth: 4.0,
    ddmDiscountR: 12.0,
    peStripExtraordinary: true,
    peExtraFinGainB: 0,
    peBonusFundPct: autoKtplPct,
    peExpectedGrowth: conservativeG,
    peTargetMultiple: targetPE,
    pbSustainableRoe: sustainableRoe,
    pbGrowth,
    pbCostOfEquity,
    rimFadeYears: 7,
    rimTerminalRoe,
    targetEvEbitda,
    targetEvEbit,
    evExcludeFinIncome: raw.ct === 'corp',
    depositRatePct: 5.5,
    targetFcfYieldPct: r1(8.5 + illiqPremPct),
    fcfYieldUseOwnerEarnings: heavyExpansionCapex,
    rnavItems,
    rnavTaxPct: 20,
    rnavDelayDiscountPct: archetype.id === 'real_estate_holding' ? 20 : 0,
    scenarioBearProb: 25,
    scenarioBaseProb: 50,
    scenarioBullProb: 25,
    scenarioBearHaircutPct: 30,
    scenarioBullBoostPct: 25,
    reverseDcfYears: 5,
    expectedReturnHorizon: 5,
    marginOfSafetyPct: archetype.defaultMosPct,
    selectedMethods,
  };
}

/** Hàm lõi chiết khấu dòng tiền 2 giai đoạn (Gordon Growth hoặc Exit Multiple) */
function twoStageDcfTotal(
  cf0B: number,
  gRate: number,
  gTerm: number,
  rRate: number,
  years = 5,
  terminalMode: 'gordon' | 'exit_multiple' = 'gordon',
  exitMultiple = 10
): {
  pvExplicitB: number;
  terminalValueB: number;
  pvTerminalB: number;
  totalB: number;
  projections: Array<{ year: number; cfB: number; pvB: number }>;
} {
  const projections: Array<{ year: number; cfB: number; pvB: number }> = [];
  let pvExplicitB = 0;
  let cf = cf0B;
  for (let t = 1; t <= years; t++) {
    cf = cf * (1 + gRate);
    const pv = cf / Math.pow(1 + rRate, t);
    pvExplicitB += pv;
    projections.push({ year: t, cfB: cf, pvB: pv });
  }
  const cfFinal = cf;
  const terminalValueB =
    terminalMode === 'exit_multiple'
      ? cfFinal * Math.max(1, exitMultiple)
      : (cfFinal * (1 + gTerm)) / (rRate - gTerm);
  const pvTerminalB = terminalValueB / Math.pow(1 + rRate, years);
  return {
    pvExplicitB,
    terminalValueB,
    pvTerminalB,
    totalB: pvExplicitB + pvTerminalB,
    projections,
  };
}

/** Giải Implied IRR (%/năm): nếu mua ở thị giá hiện tại, lợi nhuận kỳ vọng mỗi năm là bao nhiêu %? */
function solveDcfImpliedIrr(
  cf0B: number | null,
  targetTotalB: number,
  g5Pct: number,
  gTermPct: number,
  years = 5,
  terminalMode: 'gordon' | 'exit_multiple' = 'gordon',
  exitMultiple = 10
): number | null {
  if (cf0B === null || cf0B <= 0 || targetTotalB <= 0) return null;
  const g5 = g5Pct / 100;
  const gTerm = gTermPct / 100;
  let lo = terminalMode === 'exit_multiple' ? 0.005 : gTerm + 0.002;
  let hi = 0.8; // tối đa 80%/năm
  const fLo = twoStageDcfTotal(cf0B, g5, gTerm, lo, years, terminalMode, exitMultiple).totalB;
  const fHi = twoStageDcfTotal(cf0B, g5, gTerm, hi, years, terminalMode, exitMultiple).totalB;
  if (targetTotalB >= fLo) return r1(lo * 100);
  if (targetTotalB <= fHi) return r1(hi * 100);
  for (let iter = 0; iter < 60; iter++) {
    const mid = (lo + hi) / 2;
    const val = twoStageDcfTotal(cf0B, g5, gTerm, mid, years, terminalMode, exitMultiple).totalB;
    if (val > targetTotalB) lo = mid;
    else hi = mid;
  }
  return r1(((lo + hi) / 2) * 100);
}

/** Giải ngược (Reverse DCF) tốc độ tăng trưởng ngầm định g mà thị giá hiện tại đang yêu cầu */
function solveReverseDcf(
  cf0B: number | null,
  targetTotalB: number,
  rPct: number,
  gTermPct: number,
  years: 5 | 10,
  histGrowthRef: number | null,
  histYrs?: number
): ReverseDcfResult {
  if (cf0B === null || cf0B <= 0) {
    return {
      valid: false,
      reason: 'Dòng tiền gốc (CF₀) âm hoặc thiếu dữ liệu LCTT - không giải ngược được DCF.',
      cf0B,
      targetValueB: targetTotalB,
      impliedGrowthPct: null,
      status: 'na',
      verdict: 'Không khả dụng do dòng tiền gốc âm.',
    };
  }
  if (targetTotalB <= 0) {
    return {
      valid: false,
      reason:
        'EV ≤ 0: Tiền & tiền gửi đã lớn hơn toàn bộ Vốn hóa + Nợ vay + NCI - cổ phiếu đang giao dịch dưới lượng tiền mặt ròng.',
      cf0B,
      targetValueB: targetTotalB,
      impliedGrowthPct: null,
      status: 'attractive',
      verdict:
        'Không giải ngược được vì EV ≤ 0 (tiền mặt + HTM đã vượt Vốn hóa + Nợ vay + NCI). Thị trường gần như định giá hoạt động kinh doanh lõi ≤ 0đ.',
    };
  }
  const r = rPct / 100;
  const gTerm = gTermPct / 100;
  if (r <= gTerm + 0.005) {
    return {
      valid: false,
      reason: 'Tỷ suất chiết khấu r phải lớn hơn tăng trưởng vĩnh viễn g∞.',
      cf0B,
      targetValueB: targetTotalB,
      impliedGrowthPct: null,
      status: 'na',
      verdict: 'Cần đặt r > g∞.',
    };
  }

  let lo = -0.35;
  let hi = 1.0;
  const fLo = twoStageDcfTotal(cf0B, lo, gTerm, r, years).totalB;
  const fHi = twoStageDcfTotal(cf0B, hi, gTerm, r, years).totalB;

  let implied: number;
  if (targetTotalB <= fLo) {
    implied = lo * 100;
  } else if (targetTotalB >= fHi) {
    implied = hi * 100;
  } else {
    for (let iter = 0; iter < 60; iter++) {
      const mid = (lo + hi) / 2;
      const val = twoStageDcfTotal(cf0B, mid, gTerm, r, years).totalB;
      if (val < targetTotalB) lo = mid;
      else hi = mid;
    }
    implied = ((lo + hi) / 2) * 100;
  }
  const gRounded = r1(implied);

  let status: ReverseDcfResult['status'] = 'reasonable';
  let verdict = '';
  const histLabel = histYrs ? `CAGR ${histYrs}N` : 'CAGR 5N';
  if (gRounded <= 5) {
    status = 'attractive';
    verdict = `Kỳ vọng thị trường rất thấp (${gRounded}%/năm trong ${years}N) - chỉ cần đi ngang hoặc tăng nhẹ là đã đạt sinh lời ${rPct}%/năm.`;
  } else if (gRounded <= 12) {
    status = 'reasonable';
    verdict = `Thị trường đang kỳ vọng tăng trưởng hợp lý (${gRounded}%/năm trong ${years}N)${
      histGrowthRef !== null ? ` so với ${histLabel} lịch sử ${histGrowthRef}%/năm.` : '.'
    }`;
  } else if (gRounded <= 20) {
    status = 'demanding';
    verdict = `Kỳ vọng khá cao (${gRounded}%/năm suốt ${years}N) - chỉ hợp lý nếu doanh nghiệp có con hào rộng & dư địa mở rộng lớn.`;
  } else {
    status = 'extreme';
    verdict = `Rất đắt theo dòng tiền hiện tại: thị giá đang đòi hỏi tăng trưởng ${gRounded}%/năm liên tục suốt ${years} năm mới hòa vốn kỳ vọng ${rPct}%/năm!`;
  }

  return {
    valid: true,
    cf0B,
    targetValueB: targetTotalB,
    impliedGrowthPct: gRounded,
    status,
    verdict,
  };
}

/** Tính lợi nhuận kỳ vọng %/năm nếu mua tại P0 và giá hội tụ về targetPrice sau T năm + nhận cổ tức đều */
function annualizedReturn(
  currentPrice: number,
  targetPrice: number | null,
  years: number,
  divYieldPct = 0
): number | null {
  if (currentPrice <= 0 || targetPrice === null || targetPrice <= 0 || years <= 0) return null;
  const priceCagr = (Math.pow(targetPrice / currentPrice, 1 / years) - 1) * 100;
  return r1(clamp(priceCagr + divYieldPct, -80, 120));
}

/** Chạy toàn bộ các phương pháp định giá + WACC + Residual Income + NNWC + 3 Kịch bản + Reverse DCF */
export function runFullValuation(
  raw: ValuationTickerRaw,
  assumptions: ValuationAssumptions
): FullValuationResult {
  const archetype = detectValuationArchetype(raw);
  const base = computeBaseMetrics(
    raw,
    assumptions.priceVnd,
    assumptions.shares,
    assumptions.evExcludeFinIncome,
    assumptions.useNormalizedMidCycle,
    assumptions.peBonusFundPct
  );
  const isFinancial = raw.ct !== 'corp';
  const N = base.shares;
  const P0 = base.priceVnd;
  const finIncomeB = Math.max(0, (raw.ttm.fin ?? 0) / 1000);
  const divYieldPctSafe = Math.max(0, Math.min(20, base.dividendYieldPct ?? 0));
  const holdYrs = assumptions.expectedReturnHorizon;

  // WACC Builder (CAPM + Chi phí nợ sau thuế)
  const kePct = assumptions.waccRiskFreePct + assumptions.waccBeta * assumptions.waccErpPct;
  const kdAfterTaxPct = assumptions.waccCostOfDebtPct * (1 - base.effectiveTaxRate);
  const totalCapB = base.marketCapB + (isFinancial ? 0 : base.totalDebtB);
  const eqW = totalCapB > 0 ? base.marketCapB / totalCapB : 1;
  const debtW = 1 - eqW;
  const wacc: WaccBreakdown = {
    costOfEquityPct: r2(kePct),
    afterTaxCostOfDebtPct: r2(kdAfterTaxPct),
    equityWeightPct: r1(eqW * 100),
    debtWeightPct: r1(debtW * 100),
    waccPct: r2(clamp(eqW * kePct + debtW * kdAfterTaxPct, 5, 25)),
  };

  // =========================================================================
  // 1. DCF (2 giai đoạn 5 năm + Terminal Value) & Implied IRR
  // =========================================================================
  const autoCf0B =
    assumptions.dcfMode === 'fcf'
      ? base.fcfB
      : assumptions.dcfMode === 'owner_earnings'
        ? base.ownerEarningsB
        : base.fcffB;
  const cf0B = assumptions.dcfCustomCf0B !== null ? assumptions.dcfCustomCf0B : autoCf0B;
  const g5 = assumptions.dcfGrowth5Y / 100;
  const gTerm = assumptions.dcfTerminalG / 100;
  const rDcf = assumptions.dcfDiscountR / 100;
  const fcffNonOpBridgeB = base.cashAndHtmB + base.ltFinInvB - base.totalDebtB - base.nciB;
  const reverseTargetB =
    assumptions.dcfMode === 'fcff' ? base.marketCapB - fcffNonOpBridgeB : base.marketCapB;

  let dcf: FullValuationResult['dcf'];
  if (isFinancial) {
    dcf = {
      valid: false,
      reason: 'Không áp dụng DCF dòng tiền tự do cho Ngân hàng / Chứng khoán / Bảo hiểm.',
      cf0B,
      projections: [],
      pvExplicitB: 0,
      terminalValueB: 0,
      pvTerminalB: 0,
      tvSharePct: 0,
      enterpriseOrTotalB: 0,
      equityValueB: 0,
      fairPrice: null,
      impliedIrrPct: null,
      sensitivity: { gValues: [], rValues: [], matrix: [] },
    };
  } else if (cf0B === null || cf0B <= 0) {
    dcf = {
      valid: false,
      reason:
        assumptions.dcfMode === 'fcf'
          ? 'FCF TTM âm (có thể do đang mở rộng CapEx). Hãy chuyển sang "Owner Earnings (Khấu hao)" hoặc nhập dòng tiền chuẩn hóa.'
          : 'Dòng tiền gốc (CF₀) âm hoặc thiếu dữ liệu LCTT.',
      cf0B,
      projections: [],
      pvExplicitB: 0,
      terminalValueB: 0,
      pvTerminalB: 0,
      tvSharePct: 0,
      enterpriseOrTotalB: 0,
      equityValueB: 0,
      fairPrice: null,
      impliedIrrPct: null,
      sensitivity: { gValues: [], rValues: [], matrix: [] },
    };
  } else if (assumptions.dcfTerminalMode === 'gordon' && rDcf <= gTerm + 0.005) {
    dcf = {
      valid: false,
      reason: 'Tỷ suất chiết khấu (r) phải lớn hơn tốc độ tăng trưởng vĩnh viễn (g∞).',
      cf0B,
      projections: [],
      pvExplicitB: 0,
      terminalValueB: 0,
      pvTerminalB: 0,
      tvSharePct: 0,
      enterpriseOrTotalB: 0,
      equityValueB: 0,
      fairPrice: null,
      impliedIrrPct: null,
      sensitivity: { gValues: [], rValues: [], matrix: [] },
    };
  } else {
    const core = twoStageDcfTotal(
      cf0B,
      g5,
      gTerm,
      rDcf,
      5,
      assumptions.dcfTerminalMode,
      assumptions.dcfExitMultiple
    );
    const toEquity = (totalB: number) =>
      assumptions.dcfMode === 'fcff' ? totalB + fcffNonOpBridgeB : totalB;
    const eqValB = toEquity(core.totalB);
    const fairPrice = N > 0 && eqValB > 0 ? Math.round((eqValB * 1e9) / N) : null;
    const impliedIrrPct = solveDcfImpliedIrr(
      cf0B,
      reverseTargetB,
      assumptions.dcfGrowth5Y,
      assumptions.dcfTerminalG,
      5,
      assumptions.dcfTerminalMode,
      assumptions.dcfExitMultiple
    );

    const gValues = [-4, -2, 0, 2, 4].map((d) => r1(assumptions.dcfGrowth5Y + d));
    const rValues = [-2, -1, 0, 1, 2].map((d) => r1(assumptions.dcfDiscountR + d));
    const matrix = gValues.map((gv) =>
      rValues.map((rv) => {
        const rr = rv / 100;
        if (assumptions.dcfTerminalMode === 'gordon' && rr <= gTerm + 0.005) return null;
        if (rr <= 0.01 || N <= 0) return null;
        const tVal = twoStageDcfTotal(
          cf0B,
          gv / 100,
          gTerm,
          rr,
          5,
          assumptions.dcfTerminalMode,
          assumptions.dcfExitMultiple
        ).totalB;
        const eq = toEquity(tVal);
        return eq > 0 ? Math.round((eq * 1e9) / N) : null;
      })
    );

    dcf = {
      valid: true,
      cf0B,
      projections: core.projections,
      pvExplicitB: core.pvExplicitB,
      terminalValueB: core.terminalValueB,
      pvTerminalB: core.pvTerminalB,
      tvSharePct: core.totalB > 0 ? (core.pvTerminalB / core.totalB) * 100 : 0,
      enterpriseOrTotalB: core.totalB,
      equityValueB: eqValB,
      fairPrice,
      impliedIrrPct,
      sensitivity: { gValues, rValues, matrix },
    };
  }

  // =========================================================================
  // 2. DDM - Gordon Growth (+ Expected Return = D1/P0 + g)
  // =========================================================================
  let d0 = 0;
  if (assumptions.ddmMode === 'custom') {
    d0 = Math.max(0, assumptions.ddmCustomD0);
  } else {
    const divTotalM =
      assumptions.ddmMode === 'avg3y'
        ? raw.h.div3y
        : assumptions.ddmMode === 'ttm'
          ? raw.ttm.div
          : raw.h.divLY;
    d0 = N > 0 && divTotalM !== null && divTotalM > 0 ? Math.round((divTotalM * 1e6) / N) : 0;
  }
  const gDdm = assumptions.ddmGrowth / 100;
  const rDdm = assumptions.ddmDiscountR / 100;
  let ddmFair: number | null = null;
  let ddmReason: string | undefined;
  if (d0 <= 0) {
    ddmReason = 'Doanh nghiệp không chia cổ tức tiền mặt trong giai đoạn đã chọn.';
  } else if (rDdm <= gDdm + 0.005) {
    ddmReason = 'Tỷ suất kỳ vọng (r) phải lớn hơn tốc độ tăng trưởng cổ tức (g).';
  } else {
    ddmFair = Math.round((d0 * (1 + gDdm)) / (rDdm - gDdm));
  }
  const ddmExpectedReturn =
    P0 > 0 && d0 > 0
      ? r1(((d0 * (1 + gDdm)) / P0) * 100 + assumptions.ddmGrowth)
      : null;
  const ddm = {
    valid: ddmFair !== null,
    reason: ddmReason,
    d0,
    fairPrice: ddmFair,
    currentYieldPct: P0 > 0 && d0 > 0 ? (d0 / P0) * 100 : null,
  };

  // =========================================================================
  // 3. P/E & PEG (hỗ trợ Chuẩn hóa chu kỳ 5-7N + loại Mã 40 & Lãi tài chính bất thường)
  // =========================================================================
  let adjNpmM =
    base.isNormalizedActive && raw.norm?.npm !== null && raw.norm?.npm !== undefined
      ? raw.norm.npm
      : raw.ttm.npm;
  if (!base.isNormalizedActive && adjNpmM !== null && assumptions.peStripExtraordinary && raw.ttm.oth !== null) {
    adjNpmM = adjNpmM - raw.ttm.oth * (1 - base.effectiveTaxRate);
  }
  if (adjNpmM !== null && assumptions.peExtraFinGainB > 0) {
    adjNpmM = adjNpmM - assumptions.peExtraFinGainB * 1000 * (1 - base.effectiveTaxRate);
  }
  if (adjNpmM !== null && assumptions.peBonusFundPct > 0) {
    adjNpmM = adjNpmM * (1 - clamp(assumptions.peBonusFundPct, 0, 30) / 100);
  }
  const adjustedEps = N > 0 && adjNpmM !== null ? (adjNpmM * 1e6) / N : null;
  const currentPE =
    P0 > 0 && adjustedEps !== null && adjustedEps > 0 ? P0 / adjustedEps : null;
  const forwardEps =
    adjustedEps !== null && adjustedEps > 0
      ? adjustedEps * (1 + assumptions.peExpectedGrowth / 100)
      : null;
  const peFairPrice =
    forwardEps !== null && forwardEps > 0 && assumptions.peTargetMultiple > 0
      ? Math.round(forwardEps * assumptions.peTargetMultiple)
      : null;
  const peg =
    currentPE !== null && assumptions.peExpectedGrowth > 0
      ? currentPE / assumptions.peExpectedGrowth
      : null;
  const pegZone: FullValuationResult['pePeg']['pegZone'] =
    peg === null ? 'na' : peg < 1.0 ? 'attractive' : peg <= 2.0 ? 'fair' : 'expensive';

  // Expected Return theo P/E sau T năm: EPS tăng g%/năm (bảo thủ) + P/E hội tụ về target + Cổ tức
  const peFuturePriceT =
    adjustedEps !== null && adjustedEps > 0 && assumptions.peTargetMultiple > 0
      ? adjustedEps *
        Math.pow(1 + clamp(assumptions.peExpectedGrowth, -15, 25) / 100, holdYrs) *
        assumptions.peTargetMultiple
      : null;
  const peExpectedReturn = annualizedReturn(P0, peFuturePriceT, holdYrs, divYieldPctSafe);

  // =========================================================================
  // 4. P/B gắn với ROE: Fair P/B = (ROE - g) / (r - g)
  // =========================================================================
  const roeDec = assumptions.pbSustainableRoe / 100;
  const pbG = assumptions.pbGrowth / 100;
  const pbR = assumptions.pbCostOfEquity / 100;
  let fairPB: number | null = null;
  let pbFairPrice: number | null = null;
  let pbReason: string | undefined;
  let pbWarning: string | undefined;

  if (base.bvps === null || base.bvps <= 0) {
    pbReason = 'Giá trị sổ sách (BVPS) âm hoặc thiếu dữ liệu.';
  } else if (pbR <= pbG + 0.005) {
    pbReason = 'Chi phí vốn (r) phải lớn hơn tăng trưởng dài hạn (g).';
  } else if (roeDec <= pbG) {
    pbReason = 'ROE bền vững đang thấp hơn tốc độ tăng trưởng g.';
  } else {
    fairPB = (roeDec - pbG) / (pbR - pbG);
    pbFairPrice = Math.round(base.bvps * fairPB);
    if (assumptions.pbCostOfEquity - assumptions.pbGrowth < 4) {
      pbWarning =
        'Khoảng cách (r − g) < 4% khiến P/B hợp lý nhạy cảm mạnh - nên kiểm tra bảo thủ hơn.';
    } else if (
      raw.h.roe5y !== null &&
      base.roeTtmPct !== null &&
      Math.abs(raw.h.roe5y - base.roeTtmPct) > 10
    ) {
      pbWarning = `ROE TTM (${r1(base.roeTtmPct)}%) lệch >10 đ% so với TB 5N (${raw.h.roe5y}%) - cẩn trọng rủi ro chu kỳ.`;
    }
  }
  const pbExpectedReturn = annualizedReturn(P0, pbFairPrice, holdYrs, divYieldPctSafe);

  // =========================================================================
  // 4b. Residual Income Model (RIM - Thu nhập thặng dư cho Ngân hàng & DN ổn định)
  // =========================================================================
  let rim: ResidualIncomeResult;
  if (base.bvps === null || base.bvps <= 0 || base.parentEquityB <= 0 || N <= 0) {
    rim = {
      valid: false,
      reason: 'Thiếu dữ liệu Vốn chủ sở hữu hoặc BVPS âm.',
      bvps0: base.bvps,
      pvResidualB: 0,
      pvTerminalResidualB: 0,
      fairPrice: null,
      impliedPB: null,
    };
  } else if (pbR <= pbG + 0.005) {
    rim = {
      valid: false,
      reason: 'Chi phí vốn (r) phải lớn hơn tăng trưởng dài hạn (g).',
      bvps0: base.bvps,
      pvResidualB: 0,
      pvTerminalResidualB: 0,
      fairPrice: null,
      impliedPB: null,
    };
  } else {
    const fadeN = clamp(Math.round(assumptions.rimFadeYears), 3, 10);
    const termRoeDec = assumptions.rimTerminalRoe / 100;
    let bv = base.parentEquityB;
    let pvRi = 0;
    for (let t = 1; t <= fadeN; t++) {
      // ROE hội tụ tuyến tính từ ROE bền vững (t=1) về ROE dài hạn (đạt tại t = fadeN + 1)
      const roeT = roeDec + ((termRoeDec - roeDec) * (t - 1)) / Math.max(1, fadeN);
      const riT = (roeT - pbR) * bv;
      pvRi += riT / Math.pow(1 + pbR, t);
      // Clean Surplus nhất quán 100% với P/B-ROE: khi termRoe === roeDec, RIM cho kết quả khớp tuyệt đối P/B-ROE
      bv = bv * (1 + pbG);
    }
    const termRi = (termRoeDec - pbR) * bv;
    const pvTermRi = termRi / ((pbR - pbG) * Math.pow(1 + pbR, fadeN));
    const totalRimEqB = base.parentEquityB + pvRi + pvTermRi;
    const rimFair = totalRimEqB > 0 ? Math.round((totalRimEqB * 1e9) / N) : null;
    rim = {
      valid: rimFair !== null && rimFair > 0,
      bvps0: base.bvps,
      pvResidualB: r1(pvRi),
      pvTerminalResidualB: r1(pvTermRi),
      fairPrice: rimFair,
      impliedPB: rimFair && base.bvps > 0 ? r2(rimFair / base.bvps) : null,
    };
  }
  const rimExpectedReturn = annualizedReturn(P0, rim.fairPrice, holdYrs, divYieldPctSafe);

  // =========================================================================
  // 5. EV/EBITDA & EV/EBIT (Chuẩn không đếm trùng tiền gửi & cộng trả ĐTTC phi liên kết)
  // =========================================================================
  let targetEvFromEbitdaB: number | null = null;
  let targetEvFromEbitB: number | null = null;
  let fairPriceEbitda: number | null = null;
  let fairPriceEbit: number | null = null;
  const evToEqBridgeB =
    base.cashAndHtmB +
    (assumptions.evExcludeFinIncome ? base.ltFinInvB : 0) -
    base.totalDebtB -
    base.nciB;

  if (!isFinancial && N > 0) {
    if (base.ebitdaB !== null && base.ebitdaB > 0 && assumptions.targetEvEbitda > 0) {
      targetEvFromEbitdaB = base.ebitdaB * assumptions.targetEvEbitda;
      const eq = targetEvFromEbitdaB + evToEqBridgeB;
      if (eq > 0) fairPriceEbitda = Math.round((eq * 1e9) / N);
    }
    if (base.ebitB !== null && base.ebitB > 0 && assumptions.targetEvEbit > 0) {
      targetEvFromEbitB = base.ebitB * assumptions.targetEvEbit;
      const eq = targetEvFromEbitB + evToEqBridgeB;
      if (eq > 0) fairPriceEbit = Math.round((eq * 1e9) / N);
    }
  }

  // =========================================================================
  // 6. FCF Yield / Owner Earnings Yield (cộng Tiền ròng dư thừa vì CFO chuẩn VAS tách lãi gửi NH sang CFI)
  // =========================================================================
  const activeCfYieldB = assumptions.fcfYieldUseOwnerEarnings ? base.ownerEarningsB : base.fcfB;
  const yieldMcPct =
    !isFinancial && base.marketCapB > 0 && activeCfYieldB !== null
      ? (activeCfYieldB / base.marketCapB) * 100
      : null;
  const yieldEvPct =
    !isFinancial && base.evB > 0 && activeCfYieldB !== null
      ? (activeCfYieldB / base.evB) * 100
      : null;
  const pToFcf =
    !isFinancial && base.marketCapB > 0 && activeCfYieldB !== null && activeCfYieldB > 0
      ? base.marketCapB / activeCfYieldB
      : null;
  const spreadVsDepositPp =
    yieldMcPct !== null ? yieldMcPct - assumptions.depositRatePct : null;
  const fcfYieldFairEquityB =
    !isFinancial && activeCfYieldB !== null && activeCfYieldB > 0 && assumptions.targetFcfYieldPct > 0
      ? activeCfYieldB / (assumptions.targetFcfYieldPct / 100) + base.excessNetCashB
      : null;
  const fcfYieldFairPrice =
    fcfYieldFairEquityB !== null && fcfYieldFairEquityB > 0 && N > 0
      ? Math.round((fcfYieldFairEquityB * 1e9) / N)
      : null;
  const cashAdjOwnerYieldPct =
    !isFinancial && base.marketCapB > 0 && activeCfYieldB !== null && activeCfYieldB > 0
      ? ((activeCfYieldB +
          base.excessNetCashB * (assumptions.depositRatePct / 100) * (1 - base.effectiveTaxRate)) /
          base.marketCapB) *
        100
      : null;
  const fcfYieldExpectedReturn =
    cashAdjOwnerYieldPct !== null && cashAdjOwnerYieldPct > 0
      ? r1(cashAdjOwnerYieldPct + assumptions.dcfTerminalG)
      : null;
  const fcfYieldZone: FullValuationResult['fcfYield']['zone'] =
    yieldMcPct === null
      ? 'na'
      : yieldMcPct >= 7.0 && yieldMcPct > assumptions.depositRatePct + 1.5
        ? 'attractive'
        : yieldMcPct >= assumptions.depositRatePct
          ? 'fair'
          : 'low';

  // =========================================================================
  // 7. RNAV - Revalued Net Asset Value
  // =========================================================================
  const totalBookSelectedB = assumptions.rnavItems.reduce((s, it) => s + (it.bookValueB || 0), 0);
  const totalMarketSelectedB = assumptions.rnavItems.reduce((s, it) => s + (it.marketValueB || 0), 0);
  const surplusB = totalMarketSelectedB - totalBookSelectedB;
  const citTaxB = surplusB > 0 ? surplusB * (clamp(assumptions.rnavTaxPct, 0, 40) / 100) : 0;
  const rnavGrossB = base.parentEquityB + surplusB - citTaxB;
  const rnavNetB = rnavGrossB * (1 - clamp(assumptions.rnavDelayDiscountPct, 0, 70) / 100);
  const rnavFairPrice = N > 0 && rnavNetB > 0 ? Math.round((rnavNetB * 1e9) / N) : null;
  const discountToNavPct =
    P0 > 0 && rnavFairPrice !== null && rnavFairPrice > 0
      ? ((rnavFairPrice - P0) / rnavFairPrice) * 100
      : null;

  // =========================================================================
  // 8. NCAV Benjamin Graham & NNWC Seth Klarman
  // =========================================================================
  const isCigarButt =
    !isFinancial &&
    P0 > 0 &&
    base.grahamBuyPrice !== null &&
    P0 <= base.grahamBuyPrice;
  const isKlarmanNetNet =
    !isFinancial &&
    P0 > 0 &&
    base.nnwcPerShare !== null &&
    base.nnwcPerShare > 0 &&
    P0 <= base.nnwcPerShare;
  let ncavWarning: string | null = null;
  if (isFinancial) {
    ncavWarning = 'Không áp dụng NCAV / NNWC cho nhóm Tài chính (Ngân hàng / CK / BH).';
  } else if (raw.h.loss3 >= 2) {
    ncavWarning = `Cảnh báo bẫy giá trị: lỗ ${raw.h.loss3}/3 năm gần nhất, có nguy cơ bào mòn tiền mặt.`;
  } else if ((base.fcfB ?? 0) < 0 && (raw.ttm.cfo ?? 0) < 0) {
    ncavWarning = 'Cảnh báo: CFO TTM âm - cần kiểm tra chất lượng khoản phải thu và hàng tồn kho.';
  }

  // =========================================================================
  // Reverse DCF (Định giá ngược từ thị giá hiện tại)
  // =========================================================================
  const reverseDcf = isFinancial
    ? {
        valid: false,
        reason: 'Không áp dụng Reverse DCF cho nhóm Ngân hàng / Chứng khoán / Bảo hiểm.',
        cf0B: null,
        targetValueB: reverseTargetB,
        impliedGrowthPct: null,
        status: 'na' as const,
        verdict: 'Dùng P/B gắn ROE hoặc P/E thay cho Reverse DCF.',
      }
    : solveReverseDcf(
        cf0B,
        reverseTargetB,
        assumptions.dcfDiscountR,
        assumptions.dcfTerminalG,
        assumptions.reverseDcfYears,
        raw.h.npmG5 ?? raw.h.revG5,
        raw.h.gYrs
      );

  // =========================================================================
  // Tổng hợp tất cả phương pháp + Lợi nhuận kỳ vọng %/năm + Biên an toàn
  // =========================================================================
  const upsideOf = (fp: number | null) =>
    P0 > 0 && fp !== null && fp > 0 ? r1(((fp - P0) / P0) * 100) : null;

  const isPrim = (id: ValuationMethodId) => archetype.primaryMethods.includes(id);
  const isCross = (id: ValuationMethodId) => archetype.crossCheckMethods.includes(id);

  const methods: ValuationMethodSummary[] = [
    {
      id: 'dcf',
      group: 'intrinsic',
      label:
        assumptions.dcfMode === 'fcf'
          ? 'DCF (FCF 2 giai đoạn)'
          : assumptions.dcfMode === 'owner_earnings'
            ? 'DCF (Owner Earnings)'
            : 'DCF (FCFF → EV)',
      shortLabel: 'DCF',
      fairPrice: dcf.fairPrice,
      upsidePct: upsideOf(dcf.fairPrice),
      expectedAnnualReturnPct: dcf.impliedIrrPct,
      expectedReturnNote: 'IRR ngầm định trọn đời (giữ ở giá hiện tại)',
      applicable: !isFinancial,
      isPrimary: isPrim('dcf'),
      isCrossCheck: isCross('dcf'),
      detail:
        assumptions.dcfTerminalMode === 'exit_multiple'
          ? `g=${assumptions.dcfGrowth5Y}%, r=${assumptions.dcfDiscountR}%, Exit ${assumptions.dcfExitMultiple}×`
          : `g=${assumptions.dcfGrowth5Y}%, r=${assumptions.dcfDiscountR}%, g∞=${assumptions.dcfTerminalG}%`,
    },
    {
      id: 'ddm',
      group: 'intrinsic',
      label: 'DDM (Chiết khấu Cổ tức)',
      shortLabel: 'DDM',
      fairPrice: ddm.fairPrice,
      upsidePct: upsideOf(ddm.fairPrice),
      expectedAnnualReturnPct: ddmExpectedReturn,
      expectedReturnNote: 'D₁/P₀ + g (tỷ suất cổ tức + tăng trưởng)',
      applicable: ddm.d0 > 0,
      isPrimary: isPrim('ddm'),
      isCrossCheck: isCross('ddm'),
      detail: `D₀=${d0.toLocaleString('vi-VN')}đ, g=${assumptions.ddmGrowth}%, r=${assumptions.ddmDiscountR}%`,
    },
    {
      id: 'pe',
      group: 'relative',
      label: 'P/E Dự phóng & PEG',
      shortLabel: 'P/E',
      fairPrice: peFairPrice,
      upsidePct: upsideOf(peFairPrice),
      expectedAnnualReturnPct: peExpectedReturn,
      expectedReturnNote: `Giữ ${holdYrs}N (EPS tăng g + re-rate P/E + cổ tức)`,
      applicable: true,
      isPrimary: isPrim('pe'),
      isCrossCheck: isCross('pe'),
      detail: `P/E mục tiêu ${assumptions.peTargetMultiple}× • PEG ${peg !== null ? r2(peg) : '-'}${assumptions.peBonusFundPct > 0 ? ` • KTPL ${assumptions.peBonusFundPct}%` : ''}`,
    },
    {
      id: 'pb_roe',
      group: 'relative',
      label: 'P/B gắn với ROE',
      shortLabel: 'P/B-ROE',
      fairPrice: pbFairPrice,
      upsidePct: upsideOf(pbFairPrice),
      expectedAnnualReturnPct: pbExpectedReturn,
      expectedReturnNote: `Hội tụ P/B hợp lý sau ${holdYrs}N + cổ tức`,
      applicable: true,
      isPrimary: isPrim('pb_roe'),
      isCrossCheck: isCross('pb_roe'),
      detail: `P/B hợp lý ${fairPB !== null ? `${r2(fairPB)}×` : '-'} (ROE ${assumptions.pbSustainableRoe}%)`,
    },
    {
      id: 'rim',
      group: 'relative',
      label: 'Residual Income (Thu nhập thặng dư)',
      shortLabel: 'RIM',
      fairPrice: rim.fairPrice,
      upsidePct: upsideOf(rim.fairPrice),
      expectedAnnualReturnPct: rimExpectedReturn,
      expectedReturnNote: `Hội tụ giá trị RIM sau ${holdYrs}N + cổ tức`,
      applicable: rim.valid,
      isPrimary: isPrim('rim'),
      isCrossCheck: isCross('rim'),
      detail: `BVPS + PV Thặng dư ${assumptions.rimFadeYears}N (P/B ngầm ${rim.impliedPB ?? '-'}×)`,
    },
    {
      id: 'ev_ebit',
      group: 'relative',
      label: 'EV/EBIT (Chuẩn Buffett)',
      shortLabel: 'EV/EBIT',
      fairPrice: fairPriceEbit,
      upsidePct: upsideOf(fairPriceEbit),
      expectedAnnualReturnPct: annualizedReturn(P0, fairPriceEbit, holdYrs, divYieldPctSafe),
      expectedReturnNote: `Hội tụ EV/EBIT sau ${holdYrs}N + cổ tức`,
      applicable: !isFinancial,
      isPrimary: isPrim('ev_ebit'),
      isCrossCheck: isCross('ev_ebit'),
      detail: `Mục tiêu ${assumptions.targetEvEbit}× (Hiện ${base.currentEvEbit ? `${r1(base.currentEvEbit)}×` : '-'})${assumptions.evExcludeFinIncome ? ' • Lõi' : ''}`,
    },
    {
      id: 'ev_ebitda',
      group: 'relative',
      label: 'EV/EBITDA',
      shortLabel: 'EV/EBITDA',
      fairPrice: fairPriceEbitda,
      upsidePct: upsideOf(fairPriceEbitda),
      expectedAnnualReturnPct: annualizedReturn(P0, fairPriceEbitda, holdYrs, divYieldPctSafe),
      expectedReturnNote: `Hội tụ EV/EBITDA sau ${holdYrs}N + cổ tức`,
      applicable: !isFinancial,
      isPrimary: isPrim('ev_ebitda'),
      isCrossCheck: isCross('ev_ebitda'),
      detail: `Mục tiêu ${assumptions.targetEvEbitda}× (Hiện ${base.currentEvEbitda ? `${r1(base.currentEvEbitda)}×` : '-'})${assumptions.evExcludeFinIncome ? ' • Lõi' : ''}`,
    },
    {
      id: 'fcf_yield',
      group: 'relative',
      label: 'FCF / Owner Earnings Yield',
      shortLabel: 'FCF Yield',
      fairPrice: fcfYieldFairPrice,
      upsidePct: upsideOf(fcfYieldFairPrice),
      expectedAnnualReturnPct: fcfYieldExpectedReturn,
      expectedReturnNote: 'Yield hiện tại + g∞ bảo thủ',
      applicable: !isFinancial,
      isPrimary: isPrim('fcf_yield'),
      isCrossCheck: isCross('fcf_yield'),
      detail: `Yield MC ${yieldMcPct !== null ? `${r1(yieldMcPct)}%` : '-'}${yieldEvPct !== null && base.excessNetCashB > 0 ? ` (EV ${r1(yieldEvPct)}%)` : ''} • MT ${assumptions.targetFcfYieldPct}%`,
    },
    {
      id: 'rnav',
      group: 'asset',
      label: 'RNAV (Tài sản định giá lại)',
      shortLabel: 'RNAV',
      fairPrice: rnavFairPrice,
      upsidePct: upsideOf(rnavFairPrice),
      expectedAnnualReturnPct: annualizedReturn(P0, rnavFairPrice, holdYrs, divYieldPctSafe),
      expectedReturnNote: `Thu hẹp chiết khấu RNAV trong ${holdYrs}N`,
      applicable: !isFinancial,
      isPrimary: isPrim('rnav'),
      isCrossCheck: isCross('rnav'),
      detail: `Thặng dư ${surplusB >= 0 ? '+' : ''}${r1(surplusB)} tỷ • CK tiến độ ${assumptions.rnavDelayDiscountPct}%`,
    },
    {
      id: 'ncav',
      group: 'asset',
      label: 'NCAV Graham (2/3 NCAV)',
      shortLabel: 'NCAV',
      fairPrice: base.grahamBuyPrice !== null ? Math.round(base.grahamBuyPrice) : null,
      upsidePct: upsideOf(base.grahamBuyPrice),
      expectedAnnualReturnPct: annualizedReturn(P0, base.ncavPerShare, holdYrs, 0),
      expectedReturnNote: `Nếu giá hồi về 1× NCAV trong ${holdYrs}N`,
      applicable: !isFinancial && base.ncavPerShare !== null && base.ncavPerShare > 0,
      isPrimary: false,
      isCrossCheck: false,
      detail: `NCAV/cp ${base.ncavPerShare !== null ? Math.round(base.ncavPerShare).toLocaleString('vi-VN') : '-'}đ`,
    },
    {
      id: 'nnwc',
      group: 'asset',
      label: 'NNWC Klarman (Thanh lý bảo thủ)',
      shortLabel: 'NNWC',
      fairPrice: base.nnwcPerShare !== null && base.nnwcPerShare > 0 ? Math.round(base.nnwcPerShare) : null,
      upsidePct: upsideOf(base.nnwcPerShare),
      expectedAnnualReturnPct: annualizedReturn(P0, base.nnwcPerShare, holdYrs, 0),
      expectedReturnNote: `Giá trị thanh lý ròng 100% Tiền + 75% PT + 50% HTK`,
      applicable: !isFinancial && base.nnwcPerShare !== null && base.nnwcPerShare > 0,
      isPrimary: false,
      isCrossCheck: false,
      detail: `Giá/NNWC ${base.priceToNnwc !== null ? `${r2(base.priceToNnwc)}×` : 'NNWC ≤ 0'}`,
    },
  ];

  // Tính khoảng giá trị tổng hợp từ các phương pháp người dùng tích chọn
  const activeSelected = methods.filter(
    (m) => assumptions.selectedMethods.includes(m.id) && m.fairPrice !== null && m.fairPrice > 0
  );
  const pool =
    activeSelected.length > 0
      ? activeSelected
      : methods.filter(
          (m) => m.applicable && m.id !== 'ncav' && m.id !== 'nnwc' && m.fairPrice !== null && m.fairPrice > 0
        );

  const sortedPrices = pool.map((m) => m.fairPrice as number).sort((a, b) => a - b);
  const sortedReturns = pool
    .map((m) => m.expectedAnnualReturnPct)
    .filter((v): v is number => v !== null && Number.isFinite(v))
    .sort((a, b) => a - b);

  const pickMedian = (arr: number[]) =>
    arr.length === 0
      ? null
      : arr.length % 2 === 1
        ? arr[Math.floor(arr.length / 2)]
        : (arr[arr.length / 2 - 1] + arr[arr.length / 2]) / 2;

  const minPrice = sortedPrices.length > 0 ? sortedPrices[0] : null;
  const maxPrice = sortedPrices.length > 0 ? sortedPrices[sortedPrices.length - 1] : null;
  const medianPriceRaw = pickMedian(sortedPrices);
  const medianPrice = medianPriceRaw !== null ? Math.round(medianPriceRaw) : null;
  const medianExpReturn = pickMedian(sortedReturns);

  const mosFactor = 1 - clamp(assumptions.marginOfSafetyPct, 0, 80) / 100;
  const buyZoneLow = minPrice !== null ? Math.round(minPrice * mosFactor) : null;
  const buyZoneMid = medianPrice !== null ? Math.round(medianPrice * mosFactor) : null;
  const buyZoneHigh = maxPrice !== null ? Math.round(maxPrice * mosFactor) : null;
  const upsideMidPct =
    P0 > 0 && medianPrice !== null ? r1(((medianPrice - P0) / P0) * 100) : null;
  const currentMosPct =
    P0 > 0 && medianPrice !== null && medianPrice > 0
      ? r1(((medianPrice - P0) / medianPrice) * 100)
      : null;

  let verdict: FullValuationResult['composite']['verdict'] = 'na';
  let verdictLabel = 'Chưa đủ dữ liệu định giá';
  if (P0 > 0 && buyZoneMid !== null && medianPrice !== null) {
    if (P0 <= buyZoneMid) {
      verdict = 'undervalued';
      verdictLabel = 'Trong vùng giải ngân (Đủ biên an toàn)';
    } else if (P0 <= medianPrice * 1.1) {
      verdict = 'fair';
      verdictLabel = 'Quanh vùng giá trị hợp lý';
    } else {
      verdict = 'overvalued';
      verdictLabel = 'Cao hơn giá trị nội tại ước tính';
    }
  }

  // 3 Kịch bản Bear / Base / Bull gắn xác suất (Klarman & Howard Marks)
  const probSum = Math.max(
    1,
    Math.max(0, assumptions.scenarioBearProb) +
      Math.max(0, assumptions.scenarioBaseProb) +
      Math.max(0, assumptions.scenarioBullProb)
  );
  const wBear = Math.max(0, assumptions.scenarioBearProb) / probSum;
  const wBase = Math.max(0, assumptions.scenarioBaseProb) / probSum;
  const wBull = Math.max(0, assumptions.scenarioBullProb) / probSum;
  const baseScen = medianPrice;
  const bearScen =
    baseScen !== null
      ? Math.round(baseScen * (1 - clamp(assumptions.scenarioBearHaircutPct, 5, 70) / 100))
      : null;
  const bullScen =
    baseScen !== null
      ? Math.round(baseScen * (1 + clamp(assumptions.scenarioBullBoostPct, 5, 100) / 100))
      : null;
  const expectedScen =
    bearScen !== null && baseScen !== null && bullScen !== null
      ? Math.round(bearScen * wBear + baseScen * wBase + bullScen * wBull)
      : null;
  const bearDownsidePct = P0 > 0 && bearScen !== null ? r1(((bearScen - P0) / P0) * 100) : null;
  const bullUpsidePct = P0 > 0 && bullScen !== null ? r1(((bullScen - P0) / P0) * 100) : null;
  const expectedUpsidePct = P0 > 0 && expectedScen !== null ? r1(((expectedScen - P0) / P0) * 100) : null;
  const asymmetryRatio =
    bearDownsidePct !== null && bullUpsidePct !== null && bullUpsidePct > 0
      ? bearDownsidePct < 0
        ? r2(bullUpsidePct / Math.abs(bearDownsidePct))
        : 9.9
      : null;
  const scenarios: ScenarioValuationSummary = {
    bearPrice: bearScen,
    basePrice: baseScen,
    bullPrice: bullScen,
    expectedPrice: expectedScen,
    bearDownsidePct,
    expectedUpsidePct,
    asymmetryRatio,
  };

  return {
    base,
    archetype,
    dcf,
    ddm,
    pePeg: {
      adjustedEps,
      forwardEps,
      currentPE,
      peg,
      pegZone,
      fairPrice: peFairPrice,
    },
    pbRoe: {
      bvps: base.bvps,
      currentPB: base.currentPB,
      fairPB,
      fairPrice: pbFairPrice,
      reason: pbReason,
      warning: pbWarning,
    },
    wacc,
    rim,
    scenarios,
    evMultiples: {
      evB: base.evB,
      finIncomeB,
      ltFinInvB: base.ltFinInvB,
      ebitdaB: base.ebitdaB,
      ebitB: base.ebitB,
      currentEvEbitda: base.currentEvEbitda,
      currentEvEbit: base.currentEvEbit,
      targetEvFromEbitdaB,
      targetEvFromEbitB,
      fairPriceEbitda,
      fairPriceEbit,
    },
    fcfYield: {
      activeCfB: activeCfYieldB,
      yieldMcPct,
      yieldEvPct,
      pToFcf,
      spreadVsDepositPp,
      fairPrice: fcfYieldFairPrice,
      zone: fcfYieldZone,
    },
    rnav: {
      parentEquityB: base.parentEquityB,
      totalBookSelectedB,
      totalMarketSelectedB,
      surplusB,
      citTaxB,
      rnavGrossB,
      rnavNetB,
      fairPrice: rnavFairPrice,
      discountToNavPct,
    },
    ncav: {
      ncavB: base.ncavB,
      ncavPerShare: base.ncavPerShare,
      grahamBuyPrice: base.grahamBuyPrice,
      priceToNcav: base.priceToNcav,
      isCigarButt,
      nnwcB: base.nnwcB,
      nnwcPerShare: base.nnwcPerShare,
      priceToNnwc: base.priceToNnwc,
      isKlarmanNetNet,
      qualityWarning: ncavWarning,
    },
    reverseDcf,
    methods,
    composite: {
      count: activeSelected.length,
      minPrice,
      medianPrice,
      maxPrice,
      buyZoneLow,
      buyZoneMid,
      buyZoneHigh,
      upsideMidPct,
      currentMosPct,
      expectedAnnualReturnPct: medianExpReturn !== null ? r1(medianExpReturn) : null,
      verdict,
      verdictLabel,
    },
  };
}

/** Xây bảng so sánh đối thủ cùng ngành (Peer Table): top 8 DN lớn nhất cùng ngành ICB + mã đang xem */
export function buildPeerComparison(
  targetRaw: ValuationTickerRaw,
  allItems: ValuationTickerRaw[],
  maxPeers = 8
): PeerComparisonRow[] {
  const sameInd = allItems.filter((it) => it.ind === targetRaw.ind && (it.mc ?? 0) > 0);
  sameInd.sort((a, b) => (b.mc ?? 0) - (a.mc ?? 0));
  const picked = sameInd.slice(0, maxPeers);
  if (!picked.some((p) => p.t === targetRaw.t)) {
    picked.pop();
    picked.unshift(targetRaw);
  }
  return picked.map((it) => {
    const m = computeBaseMetrics(it);
    return {
      ticker: it.t,
      name: it.n,
      exchange: it.ex,
      isTarget: it.t === targetRaw.t,
      marketCapB: m.marketCapB,
      pe: m.currentPE,
      pb: m.currentPB,
      evEbit: m.currentEvEbit,
      roe: m.roeTtmPct,
      fcfYield: m.fcfYieldMcPct,
      netDebtToEq:
        it.ct === 'corp' && m.parentEquityB > 0 ? r2(m.netDebtB / m.parentEquityB) : null,
      moatScore: it.moat?.score ?? null,
      adtv20B: m.adtv20B,
    };
  });
}
