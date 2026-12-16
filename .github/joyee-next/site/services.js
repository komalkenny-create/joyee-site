const services = [
  {
    slug:"supplier-selection", photo:"drawings.webp", example:0,
    en:{
      title:"Supplier selection and quote comparison",
      intro:"Choose a factory with a clear view of what each quote covers, which requirements are still open and when the goods could be ready.",
      need:["Latest drawings, quantities and intended use","Delivery location, target date and budget range","Required certificates and any specifications you cannot change"],
      actions:[
        ["Set a common basis for pricing","We turn your drawings or reference samples into a request for quotation. We separate essential requirements from preferences and ask you to confirm any missing dimensions or standards."],
        ["Check the shortlist","We ask prospective suppliers which operations they handle in-house, what they outsource and how they would check your order. We flag claims that still need documents, samples or a site visit."],
        ["Compare the complete offer","We align units, currencies and delivery terms, then list tooling, samples, packing and inland freight separately. We ask factories to clarify exclusions, payment milestones and how long each offer stands."]
      ],
      decision:"Select a supplier to sample, request an alternative or revise the brief. We ask you to approve any change to the required specification.",
      outputs:["Supplier shortlist and capability notes","Itemised comparison of quotes and lead times","Unresolved questions and recommended sample checks"],
      tip:"For a window order, one factory may quote frames alone. We ask both factories to price glazing, hardware and export packing separately so you can compare the same scope."
    },
    zh:{
      title:"供应商筛选与报价比较",intro:"选厂前，先看清每家报价包含什么、哪些要求还没落实，以及货物预计何时能交付。",
      need:["最新版图纸、数量和用途","交货地点、目标日期与预算范围","必要证书和不能更改的技术要求"],
      actions:[
        ["明确统一的询价条件","把图纸或参考样品整理为询价清单，区分必要条件和可选项。遇到尺寸缺失或标准不清时，先与您确认，再请各厂报价。"],
        ["核实候选工厂的能力","确认哪些工序由工厂完成、哪些需要外协，以及如何检验本批订单。对尚未核实的承诺，列明需要补充的文件、样品或现场核查。"],
        ["逐项核算报价范围","统一计量单位、币种和交货条件，单列模具、样品、包装和境内运费。逐厂确认报价未含项、付款节点与有效期。"]
      ],
      decision:"由您选择打样工厂、要求增加候选方或调整采购要求。涉及必要规格的变更，先请您书面确认。",
      outputs:["候选工厂及能力核对记录","分项报价与交期对比表","待澄清事项和样品检查建议"],
      tip:"采购门窗时，有的工厂只报窗框价格。我们会请各家分别列出玻璃、五金与出口包装费用，方便您按相同范围比较。"
    }
  },
  {
    slug:"sample-production",photo:"windows.webp",example:2,
    en:{
      title:"Sample approval and custom production",
      intro:"Give the factory one approved specification to work from and keep a record of any change that could affect fit, appearance, cost or timing.",
      need:["A drawing or reference sample with a revision date","Critical dimensions, finishes and acceptable tolerances","Artwork, carton labels and target dispatch date"],
      actions:[
        ["Agree on the sample","We record material, finish, fit and packing requirements, confirm sample charges and ask the factory which details the sample can demonstrate. We flag any feature that needs a separate test."],
        ["Close the revision list","We collect photos, measurements and your comments against the same version. When a change affects tooling or timing, we request a revised price and schedule before you sign off."],
        ["Follow the production milestones","We check material readiness, the first units and the packing schedule against the agreed plan. When a delay or substitution arises, we outline the options and seek your instructions."]
      ],
      decision:"Approve the identified sample and drawing revision before the production run. Decide how to handle later changes to materials, quantities or dates.",
      outputs:["Sample record with photos and revision history","Approved specification and packaging instructions","Milestone tracker with outstanding decisions"],
      tip:"For windows that vary by floor, we match each frame number to its opening, confirm the hinge side on the drawings and carry that number through to the carton label."
    },
    zh:{
      title:"样品确认与定制生产",intro:"让工厂按同一套确认文件生产，并记录每次修改对装配、外观、价格和交期的影响。",
      need:["注明版本日期的图纸或参考样件","关键尺寸、表面处理和允许偏差","印刷文件、外箱标签与目标发货日期"],
      actions:[
        ["约定样品检查范围","明确材质、饰面、装配及包装要求，核实打样费用。请工厂说明哪些细节可以通过样品确认，哪些性能需要另行测试。"],
        ["逐项关闭修改意见","按同一版本整理照片、测量结果和您的意见。修改如涉及模具或工期，先向工厂索取更新的报价和进度计划，再请您确认。"],
        ["跟进关键生产节点","按约定检查备料、首件和包装计划。如有延期或材料替换，列出可选方案及其影响，交由您决定。"]
      ],
      decision:"量产前确认样品编号及图纸版本。后续涉及材料、数量或交期的变更，也由您决定是否接受。",
      outputs:["样品照片及版本变更记录","确认后的规格与包装说明","生产节点表和待决定事项"],
      tip:"不同楼层的窗户尺寸不同时，我们逐个核对窗框编号和洞口，在图纸上确认开启方向，并把对应编号延续到外箱标签。"
    }
  },
  {
    slug:"quality-inspection",photo:"pipe-check.webp",example:1,
    en:{
      title:"Quality checks before shipment",
      intro:"See what was checked, where a batch differs from the order and what needs your decision while the goods are still at the factory.",
      need:["Purchase order and approved sample or specification","Sampling instructions and acceptance criteria","Required reports, batch markings and loading deadline"],
      actions:[
        ["Define the inspection scope","We agree which lots to check, the sample size and the measurements to record. If specialist testing is needed, we coordinate the scope and fee with a suitable inspector or laboratory for your approval."],
        ["Record findings by batch","We arrange checks of quantities, dimensions, visible finish, labels and packaging against the agreed list. Photos and measurements are tied to specific cartons or batches. The report identifies anything the inspector could not verify."],
        ["Follow up on discrepancies","We request the factory’s proposed remedy, revised timing and evidence of correction. If a second inspection is needed, we confirm its scope with you and record any remaining exceptions."]
      ],
      decision:"Decide whether to release the goods, request rework or hold a batch for another check. A sampling report describes the units examined and the limits of the inspection.",
      outputs:["Agreed inspection checklist and sample scope","Dated photographs and measurements by batch","Discrepancy log and reinspection notes"],
      tip:"When a pipe bundle label differs from the mill record, we identify the affected bundle, request traceability documents and flag it for your decision before loading."
    },
    zh:{
      title:"出货前质量检查",intro:"趁货物还在工厂，弄清检查覆盖了哪些批次、哪里与订单不符，以及哪些问题需要您决定。",
      need:["采购订单和确认样或技术规格","抽样要求与验收标准","所需报告、批次标识和最晚装运时间"],
      actions:[
        ["约定验货范围","明确检查批次、抽样数量与实测项目。如需专业测试，协调检验机构或实验室提供范围和费用，交您确认。"],
        ["按批次记录结果","按清单安排数量、尺寸、外观、标签和包装检查。将照片、测量数据与具体箱号或批次对应，在报告中注明现场无法核实的项目。"],
        ["跟进差异和整改","请工厂说明整改方案、完成时间并提供证据。需要复检时，与您确认范围，逐项记录仍然存在的偏差。"]
      ],
      decision:"由您决定放行、返工或暂缓某批货物并安排复检。抽检报告会明确已检查的样本和检验范围。",
      outputs:["验货清单及抽样范围","按批次归档的现场照片与测量记录","偏差清单、整改及复检记录"],
      tip:"管材捆签与工厂批次记录不一致时，我们会标出受影响的捆号，要求工厂补充追溯文件，并在装柜前请您决定如何处理。"
    }
  },
  {
    slug:"export-logistics",photo:"ocean.webp",example:3,
    en:{
      title:"Consolidation and export logistics",
      intro:"Bring separate factory orders into one shipping plan with clear collection dates, packing records and responsibilities at each handover.",
      need:["Supplier contacts and expected ready dates","Consignee, destination, delivery terms and required arrival window","Packing restrictions and instructions from your broker or forwarder"],
      actions:[
        ["Plan collections and booking","We compare the factories’ ready dates with warehouse cut-offs and sailing options. We ask the forwarder for cost and timing differences between shipping together and splitting an urgent batch."],
        ["Reconcile cartons and paperwork","We map carton marks, weights and quantities to each order, cross-check the packing list and commercial invoice, and coordinate export documents with the appointed broker. We raise missing information before the filing deadline."],
        ["Track handovers","We share pickup and loading updates, pass on transport documents for your review and follow the carrier’s schedule. If a sailing changes, we request revised options and alert your receiving team."]
      ],
      decision:"Confirm the freight option and consignee details. Agree who handles import clearance and local delivery with your destination broker before booking.",
      outputs:["Collection dates and consolidation plan","Packing list, invoice checks and document checklist","Shipment references and handover updates"],
      tip:"If one supplier is late, we compare the extra freight for a split shipment with the effect of holding the full order on your installation schedule."
    },
    zh:{
      title:"多厂集货与出口统筹",intro:"把分散在不同工厂的订单整合进一份发运计划，明确提货日期、包装记录和每次交接的责任方。",
      need:["工厂联系人和预计备货日期","收货人、目的地、交货条件和到货窗口","包装限制及报关行或货代的操作要求"],
      actions:[
        ["安排提货与订舱","对照各厂备货时间、仓库截收时间和可选船期。请货代比较整批发运与急件分运的费用和时效差异。"],
        ["核对箱货与单证","逐笔核对唛头、重量和数量，交叉检查装箱单与商业发票，协调指定报关行准备出口文件，在申报截止前列出缺失资料。"],
        ["跟进运输交接","同步提货和装柜进度，提交运输单据供您核对，跟踪承运人公布的船期。遇到改船，及时索取备选方案并通知收货团队。"]
      ],
      decision:"确认运输方案及收货人信息。订舱前与目的地代理明确进口清关和当地配送的负责方。",
      outputs:["提货时间表与集货方案","装箱单、发票核对记录及单证清单","运输单号和交接进度"],
      tip:"某家工厂交货晚时，我们会比较分批发运增加的费用与整批等待对安装计划的影响，供您判断是否先发急件。"
    }
  }
];
