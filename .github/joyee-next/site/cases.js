// Edit the two language versions together. Keep sample: true until the customer
// has approved a documented outcome and the associated image for public use.
const projects = [
  {
    image: "drawings.webp", category: "selection", sample: true,
    en: {
      title: "Comparing quotes for a building project",
      brief: "A contractor needs to know which factory quote covers everything in the drawings.",
      plan: "Send the same drawings and quantity list to each factory. Check whether fixings, finishes, packing and inland freight are included. Ask each supplier to price any missing items separately.",
      deliverable: "A side-by-side cost comparison showing exclusions, open questions and the lead time for each option.",
      result: ""
    },
    zh: {
      title: "工程采购，如何把不同工厂的报价放在一起比？",
      brief: "承包商想知道，哪家工厂的报价真正覆盖了图纸中的全部要求。",
      plan: "按同一版图纸和数量清单向各厂询价，逐项核实配件、表面处理、包装和国内运输费用，要求供应商单列漏报项目。",
      deliverable: "一份同口径比价表，标明各家的未含项目、待确认事项和交期。",
      result: ""
    }
  },
  {
    image: "pipe-check.webp", category: "quality", sample: true,
    en: {
      title: "Checking pipe batches before shipment",
      brief: "An importer wants to confirm that each bundle matches the approved sizes and batch records.",
      plan: "Agree on the sampling plan with the buyer. Check markings and dimensions against the order, match bundle labels to the mill records and photograph any differences before loading.",
      deliverable: "A bundle checklist with photos, measurements and any issues that need the buyer’s decision before release.",
      result: ""
    },
    zh: {
      title: "管材装运前，如何核对每一批货？",
      brief: "进口商需要确认各捆管材的规格和批次记录是否与已确认的订单一致。",
      plan: "与买方商定抽检方案，按订单核对标识和尺寸，将每捆标签与工厂批次记录对应，装货前拍照记录差异。",
      deliverable: "分捆核对清单、实测数据、现场照片，以及需要买方决定的放行事项。",
      result: ""
    }
  },
  {
    image: "windows.webp", category: "custom", sample: true,
    en: {
      title: "Custom windows for different room layouts",
      brief: "A developer needs window frames made to fit openings that vary from one floor to the next.",
      plan: "Match each opening on the buyer’s plans to a frame number. Ask the factory for drawings that show dimensions, opening direction and hardware. Obtain the buyer’s approval of a finish sample before production.",
      deliverable: "A room-by-room window schedule, drawings for approval and a sample record for the chosen finish.",
      result: ""
    },
    zh: {
      title: "不同楼层的窗户，如何按洞口尺寸定制？",
      brief: "各楼层窗洞尺寸不同，开发商希望工厂逐一对应生产，方便到场安装。",
      plan: "按买方图纸为每个窗洞和窗框编号，请工厂在深化图中标清尺寸、开启方向和五金配置。量产前请买方确认饰面样品。",
      deliverable: "按房间排列的门窗清单、待确认图纸和饰面封样记录。",
      result: ""
    }
  },
  {
    image: "offshore.webp", category: "export", sample: true,
    en: {
      title: "Combining spare parts from several factories",
      brief: "A maintenance team needs parts from separate suppliers to reach the same port for a scheduled shutdown.",
      plan: "Work back from the required arrival date. Compare factory dispatch dates with the forwarder’s cut-off, plan warehouse collection and flag late items for a separate shipping decision.",
      deliverable: "A collection schedule, a consolidated packing list and a list of items at risk of missing the sailing.",
      result: ""
    },
    zh: {
      title: "多家工厂的备件，如何赶上同一船期？",
      brief: "海外检修团队计划停机维护，需要不同供应商的备件在指定时间前运抵同一港口。",
      plan: "根据到港要求倒排计划，核对各厂发货时间与货代截单时间，安排集货入仓。对可能晚到的物料，提前请买方决定是否分批发运。",
      deliverable: "各厂提货计划、合并装箱单和可能错过船期的物料清单。",
      result: ""
    }
  },
  {
    image: "solar.webp", category: "selection", sample: true,
    en: {
      title: "Finding a second source for solar mounts",
      brief: "An installer wants a backup supplier whose mounting parts fit an existing system.",
      plan: "Use the buyer’s drawings and an approved part as references. Ask candidate suppliers to document their materials and tolerances, then coordinate sample checks with the installer before recommending a shortlist.",
      deliverable: "A supplier shortlist with sample differences, minimum order quantities and production lead times.",
      result: ""
    },
    zh: {
      title: "为现有光伏支架寻找备选供应商",
      brief: "安装商需要备用供货渠道，新采购的配件必须与现有安装系统匹配。",
      plan: "以买方图纸和确认样件为参照，向候选工厂索取材料与公差说明，协调安装商核验样品后再提交候选名单。",
      deliverable: "供应商候选清单，列明样件差异、最低订购量和生产周期。",
      result: ""
    }
  },
  {
    image: "ceiling.webp", category: "export", sample: true,
    en: {
      title: "Packing a ceiling order by installation zone",
      brief: "A site team needs panels and trims delivered in the order crews will install them.",
      plan: "Map the panel schedule to the installation zones. Coordinate carton labels across factories, prepare a loading sequence with the forwarder and reconcile the packing list with the export paperwork.",
      deliverable: "A carton index for each zone, a proposed loading plan and a checked set of shipping documents.",
      result: ""
    },
    zh: {
      title: "吊顶材料按施工区域分装出口",
      brief: "施工团队需要按安装顺序收到各区域对应的面板与收边条。",
      plan: "把面板明细与施工区域对应，协调各厂统一外箱标签，与货代安排装柜顺序，核对装箱清单与出口单证。",
      deliverable: "分区箱号索引、建议装柜顺序和已核对的运输单据。",
      result: ""
    }
  }
];
