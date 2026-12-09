/**
 * 本文件由脚本生成，请勿手改。
 *
 * 生成方式：`eleace-MCP/.scratch/gen-macro-map.mjs`
 * 数据来源（实测快照）：
 * - 功能树 `cad/api/feature/list-feature-tree`（1419 节点）
 * - IEC 符号 `cad/api/symbol/list-symbol-brief`（IEC_SYS_Symbol id=18，725 符号）
 * - SPECIAL 符号（id=17，37 符号，含 PHSDL 并联相间母线）
 *
 * ## 为什么与 feature-map-data.ts 分开
 *
 * 无宏路径 `ZHe` 对只写 featureDefinition 的行走 `qHe`：**按名全树查找，
 * 0 命中或 >1 命中直接 throw**。故 feature-map-data.ts 只收全树唯一名。
 *
 * 宏路径 `QHe` → `IN` → `Kk` 的 featureId / featureDefinition 取自
 * `Si(graph,'definition')` = `graph.featureInfo[4]`，而 featureInfo 由
 * `CHe` → `IHe` → `tv({symbolId,featureId})` 自动补全，**不经按名查找**。
 * ⇒ 宏路径可以用「重名但带系统符号」的叶节点（断路器 4 个极数节点即属此类）。
 *
 * ## 过滤规则（逐字对齐 Kk 的谓词）
 *
 * 已剔除：`js`（GRAPHICS 库 / 名为「图形」）、`Zc`（特殊符号+连接点）、
 * `ao`（线束）、`Aa`（盒子 DC/SC/PLCC/PAN/DC2/PLCC3/SC2）。
 * 盒子被剔除的原因：`sHe` 在宏含盒子且无 DCP/PCP 时 **throw**
 * 「宏盒子无连接点，无法定基准点」。
 *
 * ## 不变量
 *
 * 1. 每个 target 至少有一个系统符号，且该符号有可用变体名。
 * 2. `featurePath` 直接取自实测树，未手写。
 * 3. `nameCount` > 1 表示重名 —— **仅宏路径可用**，写进无宏 features 会 throw。
 * 4. `symbolId` / `featureId` 仅离线校验用，不写入 ADS 包。
 */

export interface MacroSymbolRef {
  symbolName: string
  symbolLibraryName: string
  /** 离线校验用，不写入包 */
  symbolId: number
  /** 变体名；`FHe` 读 symbolInfo.variant ?? variantName */
  variant: string
}

export interface MacroFeatureTarget {
  featureDefinition: string
  featurePath: string[]
  leaf: boolean
  /** 全树同名节点数；>1 表示只能走宏路径 */
  nameCount: number
  symbols: MacroSymbolRef[]
}

/** featureId（字符串键）→ 目标 */
export const MACRO_TARGETS: Record<string, MacroFeatureTarget> = {
 "2986": {
  "featureDefinition": "开关，三极常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "三极开关/按钮，6个连接点",
   "开关，三极常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "Q1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 877,
    "variant": "A"
   },
   {
    "symbolName": "Q3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 878,
    "variant": "A"
   },
   {
    "symbolName": "Q3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 879,
    "variant": "A"
   },
   {
    "symbolName": "QL3_6",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 880,
    "variant": "A"
   },
   {
    "symbolName": "QL3_7ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 881,
    "variant": "A"
   },
   {
    "symbolName": "QLTR3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 882,
    "variant": "A"
   },
   {
    "symbolName": "QTR3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 883,
    "variant": "A"
   },
   {
    "symbolName": "QTR3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 884,
    "variant": "A"
   },
   {
    "symbolName": "QTR4_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 890,
    "variant": "A"
   }
  ]
 },
 "3382": {
  "featureDefinition": "电位连接点",
  "featurePath": [
   "特殊符号",
   "特殊",
   "电位",
   "电位连接点",
   "电位连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "PCP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 137,
    "variant": "A"
   }
  ]
 },
 "3389": {
  "featureDefinition": "2个连接点",
  "featurePath": [
   "特殊符号",
   "特殊",
   "中断点",
   "中断点",
   "2个连接点"
  ],
  "leaf": true,
  "nameCount": 7,
  "symbols": [
   {
    "symbolName": "BP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 138,
    "variant": "A"
   }
  ]
 },
 "3420": {
  "featureDefinition": "设备连接点",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "设备连接点",
   "设备连接点",
   "设备连接点"
  ],
  "leaf": true,
  "nameCount": 3,
  "symbols": [
   {
    "symbolName": "DCP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 160,
    "variant": "A"
   }
  ]
 },
 "3421": {
  "featureDefinition": "设备连接点,2 个连接点",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "设备连接点",
   "设备连接点,2 个连接点",
   "设备连接点,2 个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "DCP2",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 161,
    "variant": "A"
   }
  ]
 },
 "3424": {
  "featureDefinition": "母线连接点",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "母线",
   "母线连接点",
   "母线连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "BCP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 162,
    "variant": "A"
   }
  ]
 },
 "3429": {
  "featureDefinition": "芯线/导线",
  "featurePath": [
   "特殊符号",
   "特殊",
   "连接",
   "连接定义点",
   "芯线/导线"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "CDP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 176,
    "variant": "A"
   }
  ]
 },
 "3431": {
  "featureDefinition": "电位定义点",
  "featurePath": [
   "特殊符号",
   "特殊",
   "电位",
   "电位定义点",
   "电位定义点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "PDP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 166,
    "variant": "A"
   }
  ]
 },
 "3435": {
  "featureDefinition": "线圈,主回路分断",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,主回路分断"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "K",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 325,
    "variant": "A"
   },
   {
    "symbolName": "KRES",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 338,
    "variant": "A"
   },
   {
    "symbolName": "KS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 340,
    "variant": "A"
   },
   {
    "symbolName": "KS2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 341,
    "variant": "A"
   },
   {
    "symbolName": "KST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 342,
    "variant": "A"
   },
   {
    "symbolName": " KWU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 372,
    "variant": "A"
   }
  ]
 },
 "3437": {
  "featureDefinition": "常开触点,主触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,主触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 397,
    "variant": "A"
   },
   {
    "symbolName": "SLA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 398,
    "variant": "A"
   },
   {
    "symbolName": "SL-EL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 399,
    "variant": "A"
   }
  ]
 },
 "3447": {
  "featureDefinition": "端子，常规，1个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,1个连接点",
   "端子，常规，1个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X1_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 213,
    "variant": "A"
   }
  ]
 },
 "3448": {
  "featureDefinition": "端子，常规，带有鞍型跳线，1个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，1个连接点",
   "端子，常规，带有鞍型跳线，1个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X1_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 214,
    "variant": "A"
   }
  ]
 },
 "3450": {
  "featureDefinition": "端子，常规，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,2个连接点",
   "端子，常规，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X2_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 215,
    "variant": "A"
   },
   {
    "symbolName": "XF",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 216,
    "variant": "A"
   },
   {
    "symbolName": "XFD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 217,
    "variant": "A"
   },
   {
    "symbolName": "XTR1_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 218,
    "variant": "A"
   },
   {
    "symbolName": "XTR2_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 219,
    "variant": "A"
   },
   {
    "symbolName": "XTR_SCH",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 220,
    "variant": "A"
   }
  ]
 },
 "3451": {
  "featureDefinition": "端子，常规，带有鞍型跳线，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，2个连接点",
   "端子，常规，带有鞍型跳线，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 194,
    "variant": "A"
   },
   {
    "symbolName": "X2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 221,
    "variant": "A"
   },
   {
    "symbolName": "X2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 223,
    "variant": "A"
   },
   {
    "symbolName": "X2_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 224,
    "variant": "A"
   },
   {
    "symbolName": "X2_BU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 225,
    "variant": "A"
   },
   {
    "symbolName": "X2_BU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 226,
    "variant": "A"
   },
   {
    "symbolName": "X2_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 227,
    "variant": "A"
   },
   {
    "symbolName": "X2_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 228,
    "variant": "A"
   },
   {
    "symbolName": "X2_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 229,
    "variant": "A"
   },
   {
    "symbolName": "X2_ST2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 230,
    "variant": "A"
   },
   {
    "symbolName": "X2_STBU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 231,
    "variant": "A"
   },
   {
    "symbolName": "X2_STBU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 232,
    "variant": "A"
   },
   {
    "symbolName": "X3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 233,
    "variant": "A"
   },
   {
    "symbolName": "X3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 234,
    "variant": "A"
   },
   {
    "symbolName": "X4_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 235,
    "variant": "A"
   },
   {
    "symbolName": "X4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 236,
    "variant": "A"
   },
   {
    "symbolName": "XTR3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 237,
    "variant": "A"
   }
  ]
 },
 "3453": {
  "featureDefinition": "端子，常规，3个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,3个连接点",
   "端子，常规，3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X3_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 238,
    "variant": "A"
   }
  ]
 },
 "3455": {
  "featureDefinition": "端子，常规，带有鞍型跳线，3个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，3个连接点",
   "端子，常规，带有鞍型跳线，3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X3_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 239,
    "variant": "A"
   },
   {
    "symbolName": "X3_BU1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 240,
    "variant": "A"
   },
   {
    "symbolName": "X3_BU12",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 241,
    "variant": "A"
   },
   {
    "symbolName": "X3_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 242,
    "variant": "A"
   },
   {
    "symbolName": "X3_ST1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 243,
    "variant": "A"
   },
   {
    "symbolName": "X3_ST12",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 244,
    "variant": "A"
   }
  ]
 },
 "3457": {
  "featureDefinition": "端子，常规，4个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,4个连接点",
   "端子，常规，4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X4_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 245,
    "variant": "A"
   },
   {
    "symbolName": "X4_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 246,
    "variant": "A"
   }
  ]
 },
 "3459": {
  "featureDefinition": "端子，常规，带有鞍型跳线，4个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，4个连接点",
   "端子，常规，带有鞍型跳线，4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X3_BU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 247,
    "variant": "A"
   },
   {
    "symbolName": "X3_BU22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 248,
    "variant": "A"
   },
   {
    "symbolName": "X3_ST2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 249,
    "variant": "A"
   },
   {
    "symbolName": "X3_ST22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 250,
    "variant": "A"
   },
   {
    "symbolName": "X3_STBU1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251,
    "variant": "A"
   },
   {
    "symbolName": "X3_STBU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 252,
    "variant": "A"
   },
   {
    "symbolName": "X4_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 253,
    "variant": "A"
   },
   {
    "symbolName": "X4_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 254,
    "variant": "A"
   },
   {
    "symbolName": "X4_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 255,
    "variant": "A"
   },
   {
    "symbolName": "XT1_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 256,
    "variant": "A"
   },
   {
    "symbolName": "XT2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 257,
    "variant": "A"
   },
   {
    "symbolName": "XT3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 258,
    "variant": "A"
   },
   {
    "symbolName": "XT4OL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 259,
    "variant": "A"
   },
   {
    "symbolName": "XT4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 260,
    "variant": "A"
   }
  ]
 },
 "3461": {
  "featureDefinition": "端子，常规，6个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,6个连接点",
   "端子，常规，6个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X6_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 261,
    "variant": "A"
   },
   {
    "symbolName": "X6_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 262,
    "variant": "A"
   }
  ]
 },
 "3463": {
  "featureDefinition": "端子，常规，带有鞍型跳线，6个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，6个连接点",
   "端子，常规，带有鞍型跳线，6个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X6_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 263,
    "variant": "A"
   },
   {
    "symbolName": "X6_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 264,
    "variant": "A"
   },
   {
    "symbolName": "X6_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 265,
    "variant": "A"
   }
  ]
 },
 "3465": {
  "featureDefinition": "端子，常规，8个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,8个连接点",
   "端子，常规，8个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X8_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 266,
    "variant": "A"
   },
   {
    "symbolName": "X8_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 267,
    "variant": "A"
   }
  ]
 },
 "3467": {
  "featureDefinition": "端子，常规，带有鞍型跳线，8个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，8个连接点",
   "端子，常规，带有鞍型跳线，8个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X8_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 268,
    "variant": "A"
   },
   {
    "symbolName": "X8_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 269,
    "variant": "A"
   },
   {
    "symbolName": "X8_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 270,
    "variant": "A"
   }
  ]
 },
 "3469": {
  "featureDefinition": "端子，常规，5个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,5个连接点",
   "端子，常规，5个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X5_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 271,
    "variant": "A"
   },
   {
    "symbolName": "X5_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 272,
    "variant": "A"
   }
  ]
 },
 "3470": {
  "featureDefinition": "端子，常规，带有鞍型跳线，5个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，5个连接点",
   "端子，常规，带有鞍型跳线，5个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X5_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 275,
    "variant": "A"
   },
   {
    "symbolName": "X5_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 276,
    "variant": "A"
   },
   {
    "symbolName": "X5_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 277,
    "variant": "A"
   }
  ]
 },
 "3473": {
  "featureDefinition": "端子，常规，7个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,7个连接点",
   "端子，常规，7个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X7_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 278,
    "variant": "A"
   },
   {
    "symbolName": "X7_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 279,
    "variant": "A"
   }
  ]
 },
 "3474": {
  "featureDefinition": "端子，常规，带有鞍型跳线，7个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，7个连接点",
   "端子，常规，带有鞍型跳线，7个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X7_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 280,
    "variant": "A"
   },
   {
    "symbolName": "X7_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 281,
    "variant": "A"
   },
   {
    "symbolName": "X7_B_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 282,
    "variant": "A"
   }
  ]
 },
 "3477": {
  "featureDefinition": "端子，常规，带有鞍型跳线，9个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "带有鞍形跳线的端子，9个连接点",
   "端子，常规，带有鞍型跳线，9个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X9_B_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 286,
    "variant": "A"
   }
  ]
 },
 "3478": {
  "featureDefinition": "端子，常规，9个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,9个连接点",
   "端子，常规，9个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X9_NB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 283,
    "variant": "A"
   }
  ]
 },
 "3481": {
  "featureDefinition": "母插针，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插针",
   "插针，2个连接点",
   "母插针，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "XBD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 294,
    "variant": "A"
   },
   {
    "symbolName": "XBD2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 295,
    "variant": "A"
   }
  ]
 },
 "3482": {
  "featureDefinition": "SH母插针，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插针",
   "插针，2个连接点",
   "SH母插针，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XBKOAX_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 296,
    "variant": "A"
   }
  ]
 },
 "3483": {
  "featureDefinition": "公插针和母插针",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插针",
   "插针，2个连接点",
   "公插针和母插针"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "XBS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 297,
    "variant": "A"
   },
   {
    "symbolName": "XBSK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298,
    "variant": "A"
   },
   {
    "symbolName": "XBS_SK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 299,
    "variant": "A"
   }
  ]
 },
 "3484": {
  "featureDefinition": "公插针，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插针",
   "插针，2个连接点",
   "公插针，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "XSD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 300,
    "variant": "A"
   },
   {
    "symbolName": "XSD2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 301,
    "variant": "A"
   }
  ]
 },
 "3485": {
  "featureDefinition": "SH公插针，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插针",
   "插针，2个连接点",
   "SH公插针，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XSKOAX_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 302,
    "variant": "A"
   }
  ]
 },
 "3488": {
  "featureDefinition": "PLC 连接点, 常规",
  "featurePath": [
   "电气工程",
   "PLC/总线",
   "PLC连接点",
   "PLC连接点，I/O，1连接",
   "PLC 连接点, 常规"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "PLC_CBOX_CON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 315,
    "variant": "A"
   },
   {
    "symbolName": "PLC_CBOX_PCON_PLUG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 324,
    "variant": "A"
   },
   {
    "symbolName": "PLC_CBOX_PCON_PLUG_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 344,
    "variant": "A"
   },
   {
    "symbolName": "PLC_CBOX_PCON_PLUG_FEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 345,
    "variant": "A"
   },
   {
    "symbolName": "PLC_CBOX_PCON_PLUG_M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 347,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1085,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_PLUG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1087,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_PLUG_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1088,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_PLUG_FEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1089,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_PLUG_M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1090,
    "variant": "A"
   },
   {
    "symbolName": "PLC_CBOX_LEFT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1091,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_LEFT_PLUG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1093,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_LEFT_PLUG_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1094,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_LEFT_PLUG_FEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1095,
    "variant": "A"
   },
   {
    "symbolName": " PLC_CBOX_LEFT_PLUG_M     ",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1096,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1097,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_PLUG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1098,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_PLUG_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1099,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_PLUG_FEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1100,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_PLUG_M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1101,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_LEFT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1102,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_LEFT_PLUG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1103,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_LEFT_PLUG_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1104,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_LEFT_PLUG_FEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1105,
    "variant": "A"
   },
   {
    "symbolName": " PLC_S_CBOX_LEFT_PLUG_M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1106,
    "variant": "A"
   },
   {
    "symbolName": "PLCCP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 310,
    "variant": "A"
   }
  ]
 },
 "3496": {
  "featureDefinition": "网络电缆连接点/总线电缆连接点, 常规",
  "featurePath": [
   "电气工程",
   "PLC/总线",
   "PLC连接点",
   "PLC连接点，网络/总线电缆",
   "网络电缆连接点/总线电缆连接点, 常规"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "NWB1CPPOJIC",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 314,
    "variant": "A"
   }
  ]
 },
 "3506": {
  "featureDefinition": "线圈,吸合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,吸合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KA2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 330,
    "variant": "A"
   }
  ]
 },
 "3507": {
  "featureDefinition": "线圈,吸合延时和释放延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,吸合延时和释放延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KAR2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 333,
    "variant": "A"
   }
  ]
 },
 "3508": {
  "featureDefinition": "线圈,电流断路器",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,电流断路器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KF1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 334,
    "variant": "A"
   }
  ]
 },
 "3509": {
  "featureDefinition": "线圈,自抑制继电器",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,自抑制继电器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KL2S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 335,
    "variant": "A"
   },
   {
    "symbolName": "KRM2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 339,
    "variant": "A"
   }
  ]
 },
 "3510": {
  "featureDefinition": "线圈,多功能继电器",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,多功能继电器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KM2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 337,
    "variant": "A"
   }
  ]
 },
 "3511": {
  "featureDefinition": "线圈,常规",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,常规"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 327,
    "variant": "A"
   }
  ]
 },
 "3512": {
  "featureDefinition": "线圈,释放延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,释放延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KR2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 332,
    "variant": "A"
   }
  ]
 },
 "3513": {
  "featureDefinition": "线圈,时钟发生器",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,时钟发生器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 370,
    "variant": "A"
   }
  ]
 },
 "3514": {
  "featureDefinition": "线圈,交流",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈,2个连接点",
   "线圈,交流"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 371,
    "variant": "A"
   }
  ]
 },
 "3517": {
  "featureDefinition": "线圈,常规,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,常规,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "K_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 373,
    "variant": "A"
   },
   {
    "symbolName": " KS3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 380,
    "variant": "A"
   },
   {
    "symbolName": " KST3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 381,
    "variant": "A"
   }
  ]
 },
 "3518": {
  "featureDefinition": "线圈,吸合延时,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,吸合延时,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KA3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 383,
    "variant": "A"
   }
  ]
 },
 "3519": {
  "featureDefinition": "线圈,释放延时,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,释放延时,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KR3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 378,
    "variant": "A"
   }
  ]
 },
 "3520": {
  "featureDefinition": "线圈,吸合延时和释放延时,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,吸合延时和释放延时,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KAR3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 376,
    "variant": "A"
   }
  ]
 },
 "3521": {
  "featureDefinition": "线圈,多功能继电器,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,多功能继电器,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KM3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 377,
    "variant": "A"
   }
  ]
 },
 "3522": {
  "featureDefinition": "线圈,时钟发生器,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "线圈,时钟发生器,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 382,
    "variant": "A"
   }
  ]
 },
 "3523": {
  "featureDefinition": "零序继电器/锁定接触器,3个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,3个连接点",
   "零序继电器/锁定接触器,3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KRM3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 379,
    "variant": "A"
   }
  ]
 },
 "3525": {
  "featureDefinition": "线圈,常规,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "线圈,常规,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "K_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 384,
    "variant": "A"
   },
   {
    "symbolName": "KS4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 393,
    "variant": "A"
   },
   {
    "symbolName": "KST4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 394,
    "variant": "A"
   }
  ]
 },
 "3526": {
  "featureDefinition": "线圈,吸合延时,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "线圈,吸合延时,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KA4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 385,
    "variant": "A"
   }
  ]
 },
 "3527": {
  "featureDefinition": "线圈,释放延时,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "线圈,释放延时,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KR4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 386,
    "variant": "A"
   }
  ]
 },
 "3528": {
  "featureDefinition": "线圈,吸合延时和释放延时,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "线圈,吸合延时和释放延时,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": " KAR4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 387,
    "variant": "A"
   }
  ]
 },
 "3529": {
  "featureDefinition": "线圈,多功能继电器,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "线圈,多功能继电器,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": " KM4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 391,
    "variant": "A"
   }
  ]
 },
 "3531": {
  "featureDefinition": "零序继电器/锁定接触器,4个连接点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "线圈",
   "线圈带有特殊驱动装置,4个连接点",
   "零序继电器/锁定接触器,4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KL4S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 388,
    "variant": "A"
   },
   {
    "symbolName": "KRM4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 392,
    "variant": "A"
   }
  ]
 },
 "3535": {
  "featureDefinition": "常开触点,弹簧复位",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,弹簧复位"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSTR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 404,
    "variant": "A"
   }
  ]
 },
 "3536": {
  "featureDefinition": "常开触点,断开延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,断开延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 402,
    "variant": "A"
   }
  ]
 },
 "3537": {
  "featureDefinition": "常开触点,断开延时和闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,断开延时和闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 403,
    "variant": "A"
   }
  ]
 },
 "3538": {
  "featureDefinition": "常开触点,滞后",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,滞后"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SNE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 401,
    "variant": "A"
   }
  ]
 },
 "3539": {
  "featureDefinition": "常开触点,瞬动,向右闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,瞬动,向右闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SWR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 412,
    "variant": "A"
   }
  ]
 },
 "3540": {
  "featureDefinition": "常开触点,瞬动,向左闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,瞬动,向左闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SWL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 411,
    "variant": "A"
   }
  ]
 },
 "3541": {
  "featureDefinition": "常开触点,瞬动,左右闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,瞬动,左右闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SWB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 410,
    "variant": "A"
   }
  ]
 },
 "3542": {
  "featureDefinition": "常开触点,超前",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,超前"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SVE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 408,
    "variant": "A"
   }
  ]
 },
 "3543": {
  "featureDefinition": "常开触点,辅助触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,辅助触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "O_EL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 395,
    "variant": "A"
   },
   {
    "symbolName": "S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 396,
    "variant": "A"
   },
   {
    "symbolName": "SMW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 400,
    "variant": "A"
   },
   {
    "symbolName": "S_EL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 413,
    "variant": "A"
   },
   {
    "symbolName": "S_EL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 415,
    "variant": "A"
   }
  ]
 },
 "3544": {
  "featureDefinition": "常开触点,过热释放",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,过热释放"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 407,
    "variant": "A"
   }
  ]
 },
 "3545": {
  "featureDefinition": "常开触点,闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "常开触点，2个连接点",
   "常开触点,闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 406,
    "variant": "A"
   }
  ]
 },
 "3547": {
  "featureDefinition": "熔断器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "单相安全熔断器",
   "熔断器"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "F1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 367,
    "variant": "A"
   }
  ]
 },
 "3548": {
  "featureDefinition": "单极熔断器式隔离开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "单相安全熔断器",
   "单极熔断器式隔离开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FLTR1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 368,
    "variant": "A"
   },
   {
    "symbolName": "FLTR_DU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 481,
    "variant": "A"
   },
   {
    "symbolName": "FTR1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 484,
    "variant": "A"
   },
   {
    "symbolName": "FS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 485,
    "variant": "A"
   },
   {
    "symbolName": "FS1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 486,
    "variant": "A"
   },
   {
    "symbolName": "FTR_DU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 487,
    "variant": "A"
   },
   {
    "symbolName": "F_SNH_1P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 488,
    "variant": "A"
   }
  ]
 },
 "3549": {
  "featureDefinition": "两极常开触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "两极常开触点，4个连接点",
   "两极常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SL2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 416,
    "variant": "A"
   }
  ]
 },
 "3551": {
  "featureDefinition": "三极常开触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常开触点",
   "三极常开触点，6个连接点",
   "三极常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SL3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 417,
    "variant": "A"
   }
  ]
 },
 "3555": {
  "featureDefinition": "常闭触点,主触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,主触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "OL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 420,
    "variant": "A"
   },
   {
    "symbolName": "OL_EL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 421,
    "variant": "A"
   }
  ]
 },
 "3559": {
  "featureDefinition": "常闭触点,断开延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,断开延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "OOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 424,
    "variant": "A"
   }
  ]
 },
 "3560": {
  "featureDefinition": "常闭触点,断开延时和闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,断开延时和闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "OSOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 427,
    "variant": "A"
   }
  ]
 },
 "3561": {
  "featureDefinition": "常闭触点,滞后",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,滞后"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "ONE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 423,
    "variant": "A"
   }
  ]
 },
 "3565": {
  "featureDefinition": "常闭触点,超前",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,超前"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "OVE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 431,
    "variant": "A"
   }
  ]
 },
 "3566": {
  "featureDefinition": "常闭触点,辅助触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,辅助触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "O",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 419,
    "variant": "A"
   },
   {
    "symbolName": "OMW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 422,
    "variant": "A"
   },
   {
    "symbolName": "OSTR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 429,
    "variant": "A"
   },
   {
    "symbolName": "OT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 430,
    "variant": "A"
   },
   {
    "symbolName": "O_EL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 432,
    "variant": "A"
   },
   {
    "symbolName": "O_SP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 433,
    "variant": "A"
   }
  ]
 },
 "3567": {
  "featureDefinition": "常闭触点,过热释放",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,过热释放"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FTH",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 418,
    "variant": "A"
   }
  ]
 },
 "3568": {
  "featureDefinition": "常闭触点,闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "常闭触点",
   "常闭触点，2个连接点",
   "常闭触点,闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "OSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 428,
    "variant": "A"
   }
  ]
 },
 "3575": {
  "featureDefinition": "转换触点,断开延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,断开延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2RV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 435,
    "variant": "A"
   },
   {
    "symbolName": "W2RV_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 436,
    "variant": "A"
   },
   {
    "symbolName": "W3RV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 461,
    "variant": "A"
   }
  ]
 },
 "3576": {
  "featureDefinition": "转换触点,断开延时和闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,断开延时和闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2ARV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 437,
    "variant": "A"
   },
   {
    "symbolName": "W2ARV_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 438,
    "variant": "A"
   },
   {
    "symbolName": "W3ARV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 460,
    "variant": "A"
   }
  ]
 },
 "3577": {
  "featureDefinition": "转换触点,滞后",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,滞后"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_NES_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 457,
    "variant": "A"
   },
   {
    "symbolName": "W3_NES_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 469,
    "variant": "A"
   }
  ]
 },
 "3578": {
  "featureDefinition": "转换触点,瞬动,向右闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,瞬动,向右闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_SWR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 452,
    "variant": "A"
   },
   {
    "symbolName": "W2_SWR_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 453,
    "variant": "A"
   },
   {
    "symbolName": "W3_SWR_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 468,
    "variant": "A"
   }
  ]
 },
 "3579": {
  "featureDefinition": "转换触点,瞬动,向左闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,瞬动,向左闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_SWL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 449,
    "variant": "A"
   },
   {
    "symbolName": "W2_SWL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 451,
    "variant": "A"
   },
   {
    "symbolName": "W3_SWL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 467,
    "variant": "A"
   }
  ]
 },
 "3580": {
  "featureDefinition": "转换触点,瞬动,左右闭合",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,瞬动,左右闭合"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_SWB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 447,
    "variant": "A"
   },
   {
    "symbolName": "W2_SWB_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 448,
    "variant": "A"
   },
   {
    "symbolName": "W3_SWB_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 466,
    "variant": "A"
   }
  ]
 },
 "3581": {
  "featureDefinition": "转换触点,超前",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,超前"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_VES_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 458,
    "variant": "A"
   },
   {
    "symbolName": "W3_VES_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 470,
    "variant": "A"
   }
  ]
 },
 "3582": {
  "featureDefinition": "转换触点,辅助触点",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,辅助触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 454,
    "variant": "A"
   },
   {
    "symbolName": "W2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 455,
    "variant": "A"
   },
   {
    "symbolName": "W3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 459,
    "variant": "A"
   },
   {
    "symbolName": "W3CO",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 463,
    "variant": "A"
   }
  ]
 },
 "3583": {
  "featureDefinition": "转换触点,过热释放",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,过热释放"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2TA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 443,
    "variant": "A"
   },
   {
    "symbolName": "W3TA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 464,
    "variant": "A"
   }
  ]
 },
 "3584": {
  "featureDefinition": "转换触点,闭合延时",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,闭合延时"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2AV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 440,
    "variant": "A"
   },
   {
    "symbolName": "W2AV_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 442,
    "variant": "A"
   },
   {
    "symbolName": "W3AV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 462,
    "variant": "A"
   }
  ]
 },
 "3585": {
  "featureDefinition": "转换触点,超前和滞后",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "转换触点",
   "转换触点,3个连接点",
   "转换触点,超前和滞后"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "W2_OU_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 456,
    "variant": "A"
   }
  ]
 },
 "3588": {
  "featureDefinition": "保护电路",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "保护电路",
   "保护电路,2连接点",
   "保护电路"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "F_AB_1P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 471,
    "variant": "A"
   }
  ]
 },
 "3589": {
  "featureDefinition": "保护电路,RC网络",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "保护电路",
   "保护电路,2连接点",
   "保护电路,RC网络"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "RCK2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 472,
    "variant": "A"
   },
   {
    "symbolName": "SCHB4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 476,
    "variant": "A"
   }
  ]
 },
 "3590": {
  "featureDefinition": "保护电路,二极管",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "保护电路",
   "保护电路,2连接点",
   "保护电路,二极管"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SCHB1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 473,
    "variant": "A"
   },
   {
    "symbolName": "SCHB7",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 477,
    "variant": "A"
   },
   {
    "symbolName": "SCHB5",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 478,
    "variant": "A"
   },
   {
    "symbolName": "SCHB6",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 479,
    "variant": "A"
   },
   {
    "symbolName": "SCHB8",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 480,
    "variant": "A"
   }
  ]
 },
 "3591": {
  "featureDefinition": "保护电路,压敏电阻",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "保护电路",
   "保护电路,2连接点",
   "保护电路,压敏电阻"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SCHB3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 475,
    "variant": "A"
   }
  ]
 },
 "3593": {
  "featureDefinition": "保护电路,稳压二极管",
  "featurePath": [
   "电气工程",
   "线圈，触点和保护电路",
   "保护电路",
   "保护电路,2连接点",
   "保护电路,稳压二极管"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SCHB2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 474,
    "variant": "A"
   }
  ]
 },
 "3594": {
  "featureDefinition": "两极熔断器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "两极断熔器",
   "两极熔断器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "F2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 489,
    "variant": "A"
   },
   {
    "symbolName": "F22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 490,
    "variant": "A"
   }
  ]
 },
 "3597": {
  "featureDefinition": "两极熔断器式隔离开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "两极断熔器",
   "两极熔断器式隔离开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FLTR2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 491,
    "variant": "A"
   },
   {
    "symbolName": "FLTR_DU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 492,
    "variant": "A"
   },
   {
    "symbolName": "FS2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 493,
    "variant": "A"
   },
   {
    "symbolName": "FTR2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 494,
    "variant": "A"
   },
   {
    "symbolName": "FTR22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 495,
    "variant": "A"
   },
   {
    "symbolName": "FTRNTS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 496,
    "variant": "A"
   },
   {
    "symbolName": "F_SNH_2P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 505,
    "variant": "A"
   }
  ]
 },
 "3598": {
  "featureDefinition": "三极熔断器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "三极断熔器",
   "三极熔断器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "F3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 497,
    "variant": "A"
   }
  ]
 },
 "3600": {
  "featureDefinition": "三极熔断器式隔离开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "三极断熔器",
   "三极熔断器式隔离开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FLTR3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 498,
    "variant": "A"
   },
   {
    "symbolName": "FLTR31",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 499,
    "variant": "A"
   },
   {
    "symbolName": "FLTR_DU3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 500,
    "variant": "A"
   },
   {
    "symbolName": "FLTR_DU31",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 501,
    "variant": "A"
   },
   {
    "symbolName": "FS3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 502,
    "variant": "A"
   },
   {
    "symbolName": "FTR3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 503,
    "variant": "A"
   },
   {
    "symbolName": "FTR_DU3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 504,
    "variant": "A"
   },
   {
    "symbolName": "F_SNH_3P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 506,
    "variant": "A"
   },
   {
    "symbolName": "FTR2NTS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 507,
    "variant": "A"
   }
  ]
 },
 "3603": {
  "featureDefinition": "四极熔断器式隔离开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "熔断器",
   "四极断熔器",
   "四极熔断器式隔离开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FTR3NTS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 508,
    "variant": "A"
   }
  ]
 },
 "3604": {
  "featureDefinition": "单相断路器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "断路器",
   "单相断路器",
   "单相断路器"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "FA1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 510,
    "variant": "A"
   },
   {
    "symbolName": "FAH1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 511,
    "variant": "A"
   },
   {
    "symbolName": "QL1_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 512,
    "variant": "A"
   },
   {
    "symbolName": "QL1_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 513,
    "variant": "A"
   }
  ]
 },
 "3605": {
  "featureDefinition": "两极断路器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "断路器",
   "两极断路器",
   "两极断路器"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "FA2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 514,
    "variant": "A"
   },
   {
    "symbolName": "FA2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 515,
    "variant": "A"
   },
   {
    "symbolName": "FAH2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 516,
    "variant": "A"
   },
   {
    "symbolName": "FAH2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 517,
    "variant": "A"
   }
  ]
 },
 "3606": {
  "featureDefinition": "电机保护开关,单极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电机保护开关",
   "电机保护开关，2个连接点",
   "电机保护开关,单极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KAS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 642,
    "variant": "A"
   },
   {
    "symbolName": "QL1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 643,
    "variant": "A"
   },
   {
    "symbolName": "QL1_5",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 644,
    "variant": "A"
   }
  ]
 },
 "3607": {
  "featureDefinition": "电机保护开关,两极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电机保护开关",
   "电机保护开关，4个连接点",
   "电机保护开关,两极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 645,
    "variant": "A"
   },
   {
    "symbolName": "QL2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 646,
    "variant": "A"
   }
  ]
 },
 "3611": {
  "featureDefinition": "三极断路器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "断路器",
   "三极断路器",
   "三极断路器"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "FA3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 522,
    "variant": "A"
   },
   {
    "symbolName": "FAH3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 523,
    "variant": "A"
   }
  ]
 },
 "3612": {
  "featureDefinition": "四极断路器",
  "featurePath": [
   "电气工程",
   "安全设备",
   "断路器",
   "四极断路器",
   "四极断路器"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "FA4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 520,
    "variant": "A"
   },
   {
    "symbolName": "FAH4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 521,
    "variant": "A"
   },
   {
    "symbolName": "FAH4-Copy",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 164780,
    "variant": "A"
   }
  ]
 },
 "3614": {
  "featureDefinition": "电机保护开关,三极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电机保护开关",
   "电机保护开关，6个连接点",
   "电机保护开关,三极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 524,
    "variant": "A"
   },
   {
    "symbolName": "QL3M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 525,
    "variant": "A"
   },
   {
    "symbolName": "QL3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 527,
    "variant": "A"
   },
   {
    "symbolName": "QL3_7",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 578,
    "variant": "A"
   },
   {
    "symbolName": "QL3_8",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 633,
    "variant": "A"
   },
   {
    "symbolName": "QL4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 634,
    "variant": "A"
   },
   {
    "symbolName": "QLIM11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 635,
    "variant": "A"
   },
   {
    "symbolName": "QLIM11_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 636,
    "variant": "A"
   },
   {
    "symbolName": "QLIM12",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 637,
    "variant": "A"
   },
   {
    "symbolName": "QLIM21",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 638,
    "variant": "A"
   },
   {
    "symbolName": "QLIM22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 639,
    "variant": "A"
   },
   {
    "symbolName": "QL3_7",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1181,
    "variant": "A"
   },
   {
    "symbolName": "QL3_8",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1182,
    "variant": "A"
   }
  ]
 },
 "3615": {
  "featureDefinition": "电机保护开关,四极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电机保护开关",
   "电机保护开关，8个连接点",
   "电机保护开关,四极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL4_1ML",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 640,
    "variant": "A"
   },
   {
    "symbolName": "QL4_1OL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 641,
    "variant": "A"
   }
  ]
 },
 "3616": {
  "featureDefinition": "单线圈电机，无PE",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "无PE和绕组的电机,2个连接点",
   "单线圈电机，无PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M2AIR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 528,
    "variant": "A"
   },
   {
    "symbolName": "M2AIRDC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 529,
    "variant": "A"
   },
   {
    "symbolName": "M2G",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1003,
    "variant": "A"
   },
   {
    "symbolName": "M2GN",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1004,
    "variant": "A"
   },
   {
    "symbolName": "M2GR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1005,
    "variant": "A"
   },
   {
    "symbolName": "M2G_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1006,
    "variant": "A"
   },
   {
    "symbolName": "M2G_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1007,
    "variant": "A"
   },
   {
    "symbolName": "M2G_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1008,
    "variant": "A"
   },
   {
    "symbolName": "M2W_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1010,
    "variant": "A"
   }
  ]
 },
 "3618": {
  "featureDefinition": "三相电机",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "带有PE的电机 ，4个连接点",
   "三相电机"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 530,
    "variant": "A"
   },
   {
    "symbolName": "M3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 531,
    "variant": "A"
   },
   {
    "symbolName": "M3_STELL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1014,
    "variant": "A"
   },
   {
    "symbolName": "M3_VE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1015,
    "variant": "A"
   }
  ]
 },
 "3619": {
  "featureDefinition": "开关，常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，常开触点，2个连接点",
   "开关，常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "BSD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 729,
    "variant": "A"
   },
   {
    "symbolName": "BSK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 730,
    "variant": "A"
   },
   {
    "symbolName": "BSP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 731,
    "variant": "A"
   },
   {
    "symbolName": "BSSW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 732,
    "variant": "A"
   },
   {
    "symbolName": "BST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 733,
    "variant": "A"
   },
   {
    "symbolName": "BSTA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 734,
    "variant": "A"
   },
   {
    "symbolName": "BST_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 735,
    "variant": "A"
   },
   {
    "symbolName": "QLS1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 736,
    "variant": "A"
   },
   {
    "symbolName": "QLTR1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 737,
    "variant": "A"
   },
   {
    "symbolName": "QTR1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 738,
    "variant": "A"
   },
   {
    "symbolName": "SREED",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 740,
    "variant": "A"
   },
   {
    "symbolName": "SS3P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 741,
    "variant": "A"
   },
   {
    "symbolName": "SS4P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 742,
    "variant": "A"
   },
   {
    "symbolName": "SSAR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 745,
    "variant": "A"
   },
   {
    "symbolName": "SSBE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 746,
    "variant": "A"
   },
   {
    "symbolName": "SSDR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 749,
    "variant": "A"
   },
   {
    "symbolName": "SSMNO",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 751,
    "variant": "A"
   },
   {
    "symbolName": "SSNE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 752,
    "variant": "A"
   },
   {
    "symbolName": "SSNEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 753,
    "variant": "A"
   },
   {
    "symbolName": "SSROL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 759,
    "variant": "A"
   },
   {
    "symbolName": "SSRR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 760,
    "variant": "A"
   },
   {
    "symbolName": "SSRW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 761,
    "variant": "A"
   },
   {
    "symbolName": "SSSPEED",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 763,
    "variant": "A"
   },
   {
    "symbolName": "SSSR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 764,
    "variant": "A"
   },
   {
    "symbolName": "SSSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 765,
    "variant": "A"
   },
   {
    "symbolName": "SSTO",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 766,
    "variant": "A"
   },
   {
    "symbolName": "SSXP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 767,
    "variant": "A"
   },
   {
    "symbolName": "SSZ2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 769,
    "variant": "A"
   },
   {
    "symbolName": "STRS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 770,
    "variant": "A"
   }
  ]
 },
 "3628": {
  "featureDefinition": "单极过热释放（双金属片式继电器）",
  "featurePath": [
   "电气工程",
   "安全设备",
   "热过载继电器",
   "散热，2个连接点",
   "单极过热释放（双金属片式继电器）"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 647,
    "variant": "A"
   }
  ]
 },
 "3629": {
  "featureDefinition": "两极过热释放（双金属片式继电器）",
  "featurePath": [
   "电气工程",
   "安全设备",
   "热过载继电器",
   "散热，4个连接点",
   "两极过热释放（双金属片式继电器）"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 648,
    "variant": "A"
   }
  ]
 },
 "3630": {
  "featureDefinition": "三极过热释放(双金属片式继电器)",
  "featurePath": [
   "电气工程",
   "安全设备",
   "热过载继电器",
   "散热，6个连接点",
   "三极过热释放(双金属片式继电器)"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 649,
    "variant": "A"
   }
  ]
 },
 "3631": {
  "featureDefinition": "四极过热释放(双金属片式继电器)",
  "featurePath": [
   "电气工程",
   "安全设备",
   "热过载继电器",
   "散热，8个连接点",
   "四极过热释放(双金属片式继电器)"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FT4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 650,
    "variant": "A"
   }
  ]
 },
 "3633": {
  "featureDefinition": "电流型漏电断路器,两极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "漏电电流型断路器",
   "电流型漏电断路器，4个连接点",
   "电流型漏电断路器,两极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FILS_02_01",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 651,
    "variant": "A"
   },
   {
    "symbolName": "FI_2_01",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 652,
    "variant": "A"
   },
   {
    "symbolName": "FI_2_02",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 653,
    "variant": "A"
   },
   {
    "symbolName": "FI_2_03",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 654,
    "variant": "A"
   },
   {
    "symbolName": "FI_2_04",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 655,
    "variant": "A"
   },
   {
    "symbolName": "FI_4_04",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 658,
    "variant": "A"
   }
  ]
 },
 "3635": {
  "featureDefinition": "电流型漏电断路器,四极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "漏电电流型断路器",
   "电流型漏电断路器，8个连接点",
   "电流型漏电断路器,四极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "FI_4_01",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 656,
    "variant": "A"
   },
   {
    "symbolName": "FI_4_02",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 657,
    "variant": "A"
   }
  ]
 },
 "3636": {
  "featureDefinition": "过压脱扣,2 个连接点",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电压型漏电断路器",
   "电压型漏电断路器,2个连接点",
   "过压脱扣,2 个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KUB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 659,
    "variant": "A"
   },
   {
    "symbolName": "KUB1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 661,
    "variant": "A"
   }
  ]
 },
 "3637": {
  "featureDefinition": "欠压脱扣,2 个连接点",
  "featurePath": [
   "电气工程",
   "安全设备",
   "电压型漏电断路器",
   "电压型漏电断路器,2个连接点",
   "欠压脱扣,2 个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "KUN",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 660,
    "variant": "A"
   },
   {
    "symbolName": "KUN1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 662,
    "variant": "A"
   }
  ]
 },
 "3638": {
  "featureDefinition": "单极安全开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "安全开关",
   "安全开关，2连接点",
   "单极安全开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL1_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 663,
    "variant": "A"
   },
   {
    "symbolName": "QLS1_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 664,
    "variant": "A"
   },
   {
    "symbolName": "QLT1_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 665,
    "variant": "A"
   },
   {
    "symbolName": "Q_1L",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 666,
    "variant": "A"
   },
   {
    "symbolName": "Q_1LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 667,
    "variant": "A"
   },
   {
    "symbolName": "Q_1LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 668,
    "variant": "A"
   },
   {
    "symbolName": "Q_1L_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 669,
    "variant": "A"
   }
  ]
 },
 "3639": {
  "featureDefinition": "两极安全开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "安全开关",
   "安全开关，4连接点",
   "两极安全开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QLS2_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 670,
    "variant": "A"
   },
   {
    "symbolName": "QLS2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 671,
    "variant": "A"
   },
   {
    "symbolName": "QLS2_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 672,
    "variant": "A"
   },
   {
    "symbolName": "QLS2_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 673,
    "variant": "A"
   },
   {
    "symbolName": "QLT2_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 674,
    "variant": "A"
   },
   {
    "symbolName": "QLT2_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 675,
    "variant": "A"
   },
   {
    "symbolName": "QLT2_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 676,
    "variant": "A"
   },
   {
    "symbolName": "QLT2_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 677,
    "variant": "A"
   },
   {
    "symbolName": "Q_2L",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 678,
    "variant": "A"
   },
   {
    "symbolName": "Q_2LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 679,
    "variant": "A"
   },
   {
    "symbolName": "Q_2LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 680,
    "variant": "A"
   },
   {
    "symbolName": "Q_2LSIG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 681,
    "variant": "A"
   },
   {
    "symbolName": "Q_2LSIG_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 682,
    "variant": "A"
   },
   {
    "symbolName": "Q_2LSIG_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 683,
    "variant": "A"
   }
  ]
 },
 "3640": {
  "featureDefinition": "三极安全开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "安全开关",
   "安全开关，6连接点",
   "三极安全开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 684,
    "variant": "A"
   },
   {
    "symbolName": "QL3_3ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 685,
    "variant": "A"
   },
   {
    "symbolName": "QL3_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 686,
    "variant": "A"
   },
   {
    "symbolName": "QLS3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 687,
    "variant": "A"
   },
   {
    "symbolName": "QLT3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 688,
    "variant": "A"
   },
   {
    "symbolName": "QLTR3_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 689,
    "variant": "A"
   },
   {
    "symbolName": "QL_3L",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 690,
    "variant": "A"
   },
   {
    "symbolName": "QL_3LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 691,
    "variant": "A"
   },
   {
    "symbolName": "QL_3LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 692,
    "variant": "A"
   },
   {
    "symbolName": "QL_3L_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 694,
    "variant": "A"
   },
   {
    "symbolName": "QSF3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 695,
    "variant": "A"
   },
   {
    "symbolName": "Q_3L",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 696,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 697,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 698,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LSI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 699,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LSIG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 700,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LSIG_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 701,
    "variant": "A"
   },
   {
    "symbolName": "Q_3LSI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 702,
    "variant": "A"
   },
   {
    "symbolName": "Q_3L_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 703,
    "variant": "A"
   }
  ]
 },
 "3641": {
  "featureDefinition": "四极安全开关",
  "featurePath": [
   "电气工程",
   "安全设备",
   "安全开关",
   "安全开关，8连接点",
   "四极安全开关"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "QL4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 704,
    "variant": "A"
   },
   {
    "symbolName": "QL4_3ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 705,
    "variant": "A"
   },
   {
    "symbolName": "QL4_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 708,
    "variant": "A"
   },
   {
    "symbolName": "QL4_5",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 709,
    "variant": "A"
   },
   {
    "symbolName": "QLS4_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 710,
    "variant": "A"
   },
   {
    "symbolName": "QLS4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 711,
    "variant": "A"
   },
   {
    "symbolName": "QLS4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 712,
    "variant": "A"
   },
   {
    "symbolName": "QL_4LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 713,
    "variant": "A"
   },
   {
    "symbolName": "QL_4LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 714,
    "variant": "A"
   },
   {
    "symbolName": "QL_4L_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 715,
    "variant": "A"
   },
   {
    "symbolName": "QSF4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 716,
    "variant": "A"
   },
   {
    "symbolName": "Q_4L",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 717,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 718,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 719,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LSI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 720,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LSIG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 721,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LSIG_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 722,
    "variant": "A"
   },
   {
    "symbolName": "Q_4LSI_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 723,
    "variant": "A"
   },
   {
    "symbolName": "Q_4L_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 724,
    "variant": "A"
   }
  ]
 },
 "3642": {
  "featureDefinition": "避雷器，单极",
  "featurePath": [
   "电气工程",
   "安全设备",
   "避雷器",
   "避雷器，2个连接点",
   "避雷器，单极"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "USP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 725,
    "variant": "A"
   }
  ]
 },
 "3645": {
  "featureDefinition": "避雷器，二极，4个连接点",
  "featurePath": [
   "电气工程",
   "安全设备",
   "避雷器",
   "避雷器，4个连接点",
   "避雷器，二极，4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "USP_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 726,
    "variant": "A"
   }
  ]
 },
 "3649": {
  "featureDefinition": "避雷器，三极，6个连接点",
  "featurePath": [
   "电气工程",
   "安全设备",
   "避雷器",
   "避雷器，6个连接点",
   "避雷器，三极，6个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "USP_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 727,
    "variant": "A"
   }
  ]
 },
 "3650": {
  "featureDefinition": "避雷器，四极，8个连接点",
  "featurePath": [
   "电气工程",
   "安全设备",
   "避雷器",
   "避雷器，8个连接点",
   "避雷器，四极，8个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "USP_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 728,
    "variant": "A"
   }
  ]
 },
 "3653": {
  "featureDefinition": "按钮，常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，常开触点，2个连接点",
   "按钮，常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 743,
    "variant": "A"
   },
   {
    "symbolName": "SSD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 747,
    "variant": "A"
   },
   {
    "symbolName": "SSF",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 750,
    "variant": "A"
   },
   {
    "symbolName": "SSNOT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 754,
    "variant": "A"
   },
   {
    "symbolName": "SSNOT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 755,
    "variant": "A"
   },
   {
    "symbolName": "SSNOT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 756,
    "variant": "A"
   },
   {
    "symbolName": "SSNOT4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 757,
    "variant": "A"
   },
   {
    "symbolName": "SSR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 758,
    "variant": "A"
   },
   {
    "symbolName": "SSS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 762,
    "variant": "A"
   },
   {
    "symbolName": "SSZ",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 768,
    "variant": "A"
   },
   {
    "symbolName": "SSA-Copy",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1079,
    "variant": "A"
   }
  ]
 },
 "3654": {
  "featureDefinition": "开关，常闭触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，常闭触点，2个连接点",
   "开关，常闭触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SOTS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 739,
    "variant": "A"
   },
   {
    "symbolName": "BOD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 771,
    "variant": "A"
   },
   {
    "symbolName": "BOK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 772,
    "variant": "A"
   },
   {
    "symbolName": "BOP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 773,
    "variant": "A"
   },
   {
    "symbolName": "BOSW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 774,
    "variant": "A"
   },
   {
    "symbolName": "BOT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 775,
    "variant": "A"
   },
   {
    "symbolName": "BOTA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 776,
    "variant": "A"
   },
   {
    "symbolName": "BOT_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 777,
    "variant": "A"
   },
   {
    "symbolName": "SCORD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 778,
    "variant": "A"
   },
   {
    "symbolName": "SO3P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 779,
    "variant": "A"
   },
   {
    "symbolName": "SO4P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 780,
    "variant": "A"
   },
   {
    "symbolName": "SOAR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 782,
    "variant": "A"
   },
   {
    "symbolName": "SOBE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 783,
    "variant": "A"
   },
   {
    "symbolName": "SODR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 785,
    "variant": "A"
   },
   {
    "symbolName": "SONE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 787,
    "variant": "A"
   },
   {
    "symbolName": "SONEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 788,
    "variant": "A"
   },
   {
    "symbolName": "SOROL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 794,
    "variant": "A"
   },
   {
    "symbolName": "SORR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 795,
    "variant": "A"
   },
   {
    "symbolName": "SORW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 796,
    "variant": "A"
   },
   {
    "symbolName": "SOSPEED",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 798,
    "variant": "A"
   },
   {
    "symbolName": "SOSR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 799,
    "variant": "A"
   },
   {
    "symbolName": "SOXP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 800,
    "variant": "A"
   },
   {
    "symbolName": "SOZ2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 802,
    "variant": "A"
   }
  ]
 },
 "3657": {
  "featureDefinition": "按钮，常闭触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，常闭触点，2个连接点",
   "按钮，常闭触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SOA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 781,
    "variant": "A"
   },
   {
    "symbolName": "SOD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 784,
    "variant": "A"
   },
   {
    "symbolName": "SOF",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 786,
    "variant": "A"
   },
   {
    "symbolName": "SONOT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 789,
    "variant": "A"
   },
   {
    "symbolName": "SONOT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 790,
    "variant": "A"
   },
   {
    "symbolName": "SONOT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 791,
    "variant": "A"
   },
   {
    "symbolName": "SONOT4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 792,
    "variant": "A"
   },
   {
    "symbolName": "SOR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 793,
    "variant": "A"
   },
   {
    "symbolName": "SOS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 797,
    "variant": "A"
   },
   {
    "symbolName": "SOZ",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 801,
    "variant": "A"
   }
  ]
 },
 "3658": {
  "featureDefinition": "开关，转换触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，转换触点，3个连接点",
   "开关，转换触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "BW3D",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 803,
    "variant": "A"
   },
   {
    "symbolName": "BW3P",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 804,
    "variant": "A"
   },
   {
    "symbolName": "BW3SW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 805,
    "variant": "A"
   },
   {
    "symbolName": "BWD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 806,
    "variant": "A"
   },
   {
    "symbolName": "BWK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 807,
    "variant": "A"
   },
   {
    "symbolName": "BWP_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 808,
    "variant": "A"
   },
   {
    "symbolName": "BWSW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 809,
    "variant": "A"
   },
   {
    "symbolName": "BWT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 810,
    "variant": "A"
   },
   {
    "symbolName": "SW2AR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 813,
    "variant": "A"
   },
   {
    "symbolName": "SW2AR_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 814,
    "variant": "A"
   },
   {
    "symbolName": "SW2A_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 815,
    "variant": "A"
   },
   {
    "symbolName": "SW2BE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 816,
    "variant": "A"
   },
   {
    "symbolName": "SW2BE_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 817,
    "variant": "A"
   },
   {
    "symbolName": "SW2DR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 819,
    "variant": "A"
   },
   {
    "symbolName": "SW2DR_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 820,
    "variant": "A"
   },
   {
    "symbolName": "SW2D_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 821,
    "variant": "A"
   },
   {
    "symbolName": "SW2F_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 823,
    "variant": "A"
   },
   {
    "symbolName": "SW2G_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 824,
    "variant": "A"
   },
   {
    "symbolName": "SW2HB_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 825,
    "variant": "A"
   },
   {
    "symbolName": "SW2NE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 826,
    "variant": "A"
   },
   {
    "symbolName": "SW2NEFe_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 827,
    "variant": "A"
   },
   {
    "symbolName": "SW2NEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 829,
    "variant": "A"
   },
   {
    "symbolName": "SW2NEM_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 830,
    "variant": "A"
   },
   {
    "symbolName": "SW2NE_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 831,
    "variant": "A"
   },
   {
    "symbolName": "SW2N_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 837,
    "variant": "A"
   },
   {
    "symbolName": "SW2PI_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 838,
    "variant": "A"
   },
   {
    "symbolName": "SW2ROL_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 840,
    "variant": "A"
   },
   {
    "symbolName": "SW2RR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 841,
    "variant": "A"
   },
   {
    "symbolName": "SW2RR_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 842,
    "variant": "A"
   },
   {
    "symbolName": "SW2RW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 843,
    "variant": "A"
   },
   {
    "symbolName": "SW2R_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 844,
    "variant": "A"
   },
   {
    "symbolName": "SW2SPEED_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 846,
    "variant": "A"
   },
   {
    "symbolName": "SW2SR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 847,
    "variant": "A"
   },
   {
    "symbolName": "SW2SR_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 848,
    "variant": "A"
   },
   {
    "symbolName": "SW2S_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 849,
    "variant": "A"
   },
   {
    "symbolName": "SW2UHR_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 850,
    "variant": "A"
   },
   {
    "symbolName": "SW2XP_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 851,
    "variant": "A"
   },
   {
    "symbolName": "SW2Z_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 853,
    "variant": "A"
   },
   {
    "symbolName": "SW3AR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 855,
    "variant": "A"
   },
   {
    "symbolName": "SW3BE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 856,
    "variant": "A"
   },
   {
    "symbolName": "SW3DR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 858,
    "variant": "A"
   },
   {
    "symbolName": "SW3NE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 860,
    "variant": "A"
   },
   {
    "symbolName": "SW3NEM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 861,
    "variant": "A"
   },
   {
    "symbolName": "SW3RR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 868,
    "variant": "A"
   },
   {
    "symbolName": "SW3RW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 869,
    "variant": "A"
   },
   {
    "symbolName": "SW3SR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 871,
    "variant": "A"
   },
   {
    "symbolName": "SWSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 874,
    "variant": "A"
   }
  ]
 },
 "3660": {
  "featureDefinition": "按钮，转换触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "开关/按钮，转换触点，3个连接点",
   "按钮，转换触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SW2A",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 812,
    "variant": "A"
   },
   {
    "symbolName": "SW2D",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 818,
    "variant": "A"
   },
   {
    "symbolName": "SW2F",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 822,
    "variant": "A"
   },
   {
    "symbolName": "SW2NOT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 832,
    "variant": "A"
   },
   {
    "symbolName": "SW2NOT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 833,
    "variant": "A"
   },
   {
    "symbolName": "SW2NOT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 834,
    "variant": "A"
   },
   {
    "symbolName": "SW2NOT4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 835,
    "variant": "A"
   },
   {
    "symbolName": "SW2R",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 839,
    "variant": "A"
   },
   {
    "symbolName": "SW2S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 845,
    "variant": "A"
   },
   {
    "symbolName": "SW2Z",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 852,
    "variant": "A"
   },
   {
    "symbolName": "SW3A",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 854,
    "variant": "A"
   },
   {
    "symbolName": "SW3D",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 857,
    "variant": "A"
   },
   {
    "symbolName": "SW3F",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 859,
    "variant": "A"
   },
   {
    "symbolName": "SW3NOT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 862,
    "variant": "A"
   },
   {
    "symbolName": "SW3NOT2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 863,
    "variant": "A"
   },
   {
    "symbolName": "SW3NOT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 864,
    "variant": "A"
   },
   {
    "symbolName": "SW3NOT4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 865,
    "variant": "A"
   },
   {
    "symbolName": "SW3R",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 866,
    "variant": "A"
   },
   {
    "symbolName": "SW3RCO",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 867,
    "variant": "A"
   },
   {
    "symbolName": "SW3S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 870,
    "variant": "A"
   },
   {
    "symbolName": "SW3Z",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 872,
    "variant": "A"
   }
  ]
 },
 "3662": {
  "featureDefinition": "开关，两极常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "两极开关/按钮，4个连接点",
   "开关，两极常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "Q2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 875,
    "variant": "A"
   },
   {
    "symbolName": "Q22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 876,
    "variant": "A"
   }
  ]
 },
 "3665": {
  "featureDefinition": "开关，四极常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "开关/按钮",
   "四极开关/按钮，8个连接点",
   "开关，四极常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "Q4_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 885,
    "variant": "A"
   },
   {
    "symbolName": "Q4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 886,
    "variant": "A"
   },
   {
    "symbolName": "QL4_6",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 887,
    "variant": "A"
   },
   {
    "symbolName": "QL4_7ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 888,
    "variant": "A"
   },
   {
    "symbolName": "QLTR4_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 889,
    "variant": "A"
   }
  ]
 },
 "3667": {
  "featureDefinition": "灯，单个",
  "featurePath": [
   "电气工程",
   "信号设备，发光和发声",
   "信号灯",
   "灯，单个",
   "灯，单个"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "H",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 948,
    "variant": "A"
   },
   {
    "symbolName": "HB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 949,
    "variant": "A"
   },
   {
    "symbolName": "HG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 950,
    "variant": "A"
   },
   {
    "symbolName": "HLED",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 951,
    "variant": "A"
   },
   {
    "symbolName": "HRL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 952,
    "variant": "A"
   },
   {
    "symbolName": "HT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 953,
    "variant": "A"
   },
   {
    "symbolName": "HT1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 954,
    "variant": "A"
   }
  ]
 },
 "3669": {
  "featureDefinition": "灯，3个连接点",
  "featurePath": [
   "电气工程",
   "信号设备，发光和发声",
   "信号灯",
   "灯，3个连接点",
   "灯，3个连接点"
  ],
  "leaf": true,
  "nameCount": 4,
  "symbols": [
   {
    "symbolName": "H4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 955,
    "variant": "A"
   }
  ]
 },
 "3671": {
  "featureDefinition": "光栅，常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "光栅",
   "光栅，常开触点，2个连接点",
   "光栅，常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SLS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 892,
    "variant": "A"
   },
   {
    "symbolName": "SLS_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 893,
    "variant": "A"
   }
  ]
 },
 "3672": {
  "featureDefinition": "光栅，发射器",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "光栅",
   "光栅，发送器，2个连接点",
   "光栅，发射器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SLSAC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 894,
    "variant": "A"
   },
   {
    "symbolName": "SLSAC_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 895,
    "variant": "A"
   },
   {
    "symbolName": "SLSDC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 896,
    "variant": "A"
   },
   {
    "symbolName": "SLSDC_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 897,
    "variant": "A"
   }
  ]
 },
 "3673": {
  "featureDefinition": "光栅，常开触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "光栅",
   "光栅，3个连接点",
   "光栅，常开触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SLEDC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 898,
    "variant": "A"
   },
   {
    "symbolName": "SLEDC_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 900,
    "variant": "A"
   },
   {
    "symbolName": "SSLR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 903,
    "variant": "A"
   },
   {
    "symbolName": "SSLRX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 904,
    "variant": "A"
   }
  ]
 },
 "3675": {
  "featureDefinition": "光栅，常闭触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "光栅",
   "光栅，3个连接点",
   "光栅，常闭触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SOLRX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 901,
    "variant": "A"
   },
   {
    "symbolName": "SOLR_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 906,
    "variant": "A"
   }
  ]
 },
 "3677": {
  "featureDefinition": "接近开关，常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "接近开关",
   "接近开关，常开触点，2个连接点",
   "接近开关，常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSNS1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 907,
    "variant": "A"
   },
   {
    "symbolName": "SSNS1_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 908,
    "variant": "A"
   }
  ]
 },
 "3678": {
  "featureDefinition": "接近开关，常闭触点，接触操作",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "接近开关",
   "接近开关，常闭触点，2个连接点",
   "接近开关，常闭触点，接触操作"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SONS1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 909,
    "variant": "A"
   },
   {
    "symbolName": "SONS1_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 910,
    "variant": "A"
   }
  ]
 },
 "3679": {
  "featureDefinition": "接近开关，常开触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "接近开关",
   "接近开关，3个连接点",
   "接近开关，常开触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSNS2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 915,
    "variant": "A"
   },
   {
    "symbolName": "SSNS2X",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 916,
    "variant": "A"
   },
   {
    "symbolName": "SSUS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 917,
    "variant": "A"
   },
   {
    "symbolName": "SSUS_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 918,
    "variant": "A"
   }
  ]
 },
 "3680": {
  "featureDefinition": "接近开关，常闭触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "接近开关",
   "接近开关，3个连接点",
   "接近开关，常闭触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SONS2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 911,
    "variant": "A"
   },
   {
    "symbolName": "SONS2X",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 912,
    "variant": "A"
   },
   {
    "symbolName": "SOUS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 913,
    "variant": "A"
   },
   {
    "symbolName": "SOUS_ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 914,
    "variant": "A"
   }
  ]
 },
 "3687": {
  "featureDefinition": "数字传感器，常闭触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "数字传感器，常规",
   "数字传感器，3个连接点",
   "数字传感器，常闭触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SODS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 920,
    "variant": "A"
   },
   {
    "symbolName": "SODSX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 921,
    "variant": "A"
   }
  ]
 },
 "3688": {
  "featureDefinition": "数字传感器，常开触点，带电源",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "数字传感器，常规",
   "数字传感器，3个连接点",
   "数字传感器，常开触点，带电源"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSDS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 922,
    "variant": "A"
   },
   {
    "symbolName": "SSDSX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 925,
    "variant": "A"
   }
  ]
 },
 "3711": {
  "featureDefinition": "模拟传感器，2个连接点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "模拟传感器",
   "模拟传感器，2个连接点",
   "模拟传感器，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "BT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 929,
    "variant": "A"
   },
   {
    "symbolName": "RNTC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 930,
    "variant": "A"
   },
   {
    "symbolName": "RPTC",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 931,
    "variant": "A"
   }
  ]
 },
 "3720": {
  "featureDefinition": "限位开关，常开触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "限位开关，机械的",
   "限位开关，常开触点，2个连接点",
   "限位开关，常开触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SSEND",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 933,
    "variant": "A"
   },
   {
    "symbolName": "SSG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 934,
    "variant": "A"
   },
   {
    "symbolName": "SSM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 935,
    "variant": "A"
   },
   {
    "symbolName": "SSN",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 936,
    "variant": "A"
   }
  ]
 },
 "3721": {
  "featureDefinition": "限位开关，常闭触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "限位开关，机械的",
   "限位开关，常闭触点，2个连接点",
   "限位开关，常闭触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SOEND",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 937,
    "variant": "A"
   },
   {
    "symbolName": "SOG",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 938,
    "variant": "A"
   },
   {
    "symbolName": "SOM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 939,
    "variant": "A"
   },
   {
    "symbolName": "SON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 940,
    "variant": "A"
   }
  ]
 },
 "3722": {
  "featureDefinition": "限位开关，转换触点",
  "featurePath": [
   "电气工程",
   "传感器，开关和按钮",
   "限位开关，机械的",
   "限位开关，转换触点，3个连接点",
   "限位开关，转换触点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SW2END_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 941,
    "variant": "A"
   },
   {
    "symbolName": "SW2G",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 942,
    "variant": "A"
   },
   {
    "symbolName": "SW2M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 943,
    "variant": "A"
   },
   {
    "symbolName": "SW2N",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 944,
    "variant": "A"
   },
   {
    "symbolName": "SW3G",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 945,
    "variant": "A"
   },
   {
    "symbolName": "SW3M",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 946,
    "variant": "A"
   },
   {
    "symbolName": "SW3N",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 947,
    "variant": "A"
   }
  ]
 },
 "3726": {
  "featureDefinition": "信号设备，发声，单个",
  "featurePath": [
   "电气工程",
   "信号设备，发光和发声",
   "信号设备，发声",
   "信号设备，发声，单个",
   "信号设备，发声，单个"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "HLSMK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 956,
    "variant": "A"
   },
   {
    "symbolName": "HLSP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 958,
    "variant": "A"
   },
   {
    "symbolName": "HMIK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 959,
    "variant": "A"
   },
   {
    "symbolName": "HP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 962,
    "variant": "A"
   },
   {
    "symbolName": "HSI",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 963,
    "variant": "A"
   },
   {
    "symbolName": "HSU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 964,
    "variant": "A"
   },
   {
    "symbolName": "HU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 965,
    "variant": "A"
   },
   {
    "symbolName": "HW",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 966,
    "variant": "A"
   },
   {
    "symbolName": "HWSS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 967,
    "variant": "A"
   }
  ]
 },
 "3730": {
  "featureDefinition": "指示仪表，2个连接点",
  "featurePath": [
   "电气工程",
   "信号设备，发光和发声",
   "指示仪表",
   "指示仪表，2个连接点",
   "指示仪表，2个连接点"
  ],
  "leaf": true,
  "nameCount": 4,
  "symbols": [
   {
    "symbolName": "HUH",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 968,
    "variant": "A"
   },
   {
    "symbolName": "PA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 969,
    "variant": "A"
   },
   {
    "symbolName": "PV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 970,
    "variant": "A"
   },
   {
    "symbolName": "PVAR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 971,
    "variant": "A"
   },
   {
    "symbolName": "PZAMP75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 972,
    "variant": "A"
   },
   {
    "symbolName": "PZBSTD75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 973,
    "variant": "A"
   },
   {
    "symbolName": "PZIMP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 974,
    "variant": "A"
   },
   {
    "symbolName": "PZMAX75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 975,
    "variant": "A"
   },
   {
    "symbolName": "PZVAR75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 977,
    "variant": "A"
   },
   {
    "symbolName": "PZVARH75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 979,
    "variant": "A"
   },
   {
    "symbolName": "PZWATT75",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 980,
    "variant": "A"
   },
   {
    "symbolName": "PZO",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 981,
    "variant": "A"
   },
   {
    "symbolName": "PZS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 982,
    "variant": "A"
   }
  ]
 },
 "3734": {
  "featureDefinition": "变压器，4个连接点",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变压器",
   "变压器，4个连接点",
   "变压器，4个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "TS11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 983,
    "variant": "A"
   },
   {
    "symbolName": "TS11SP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 984,
    "variant": "A"
   },
   {
    "symbolName": "TS12",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 985,
    "variant": "A"
   },
   {
    "symbolName": "TV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 986,
    "variant": "A"
   }
  ]
 },
 "3735": {
  "featureDefinition": "变压器，6个连接点",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变压器",
   "变压器，6个连接点",
   "变压器，6个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "SPT3ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 989,
    "variant": "A"
   },
   {
    "symbolName": "TS3DRDR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 990,
    "variant": "A"
   },
   {
    "symbolName": "TS3DRST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 991,
    "variant": "A"
   },
   {
    "symbolName": "TS3DRSTSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 992,
    "variant": "A"
   },
   {
    "symbolName": "TS3STDR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 993,
    "variant": "A"
   },
   {
    "symbolName": "TS3STST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 994,
    "variant": "A"
   },
   {
    "symbolName": "TS3STSTSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 995,
    "variant": "A"
   }
  ]
 },
 "3736": {
  "featureDefinition": "变压器，5个连接点 有PE",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变压器",
   "变压器，5个连接点",
   "变压器，5个连接点 有PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "T11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 987,
    "variant": "A"
   },
   {
    "symbolName": "TV1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 2191,
    "variant": "A"
   }
  ]
 },
 "3737": {
  "featureDefinition": "变压器，5个连接点 无PE",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变压器",
   "变压器，5个连接点",
   "变压器，5个连接点 无PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "TS11M1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 988,
    "variant": "A"
   }
  ]
 },
 "3739": {
  "featureDefinition": "变压器，7个连接点 有PE",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变压器",
   "变压器，7个连接点",
   "变压器，7个连接点 有PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SPTS3ST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 996,
    "variant": "A"
   },
   {
    "symbolName": "T3DRDR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 997,
    "variant": "A"
   },
   {
    "symbolName": "T3DRSTSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 998,
    "variant": "A"
   },
   {
    "symbolName": "T3DRST_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 999,
    "variant": "A"
   },
   {
    "symbolName": "T3STDR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1000,
    "variant": "A"
   },
   {
    "symbolName": "T3STST",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1001,
    "variant": "A"
   },
   {
    "symbolName": "T3STSTSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1002,
    "variant": "A"
   },
   {
    "symbolName": "TS11M11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1233,
    "variant": "A"
   }
  ]
 },
 "3741": {
  "featureDefinition": "交流电机，带PE",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "带有PE的电机 ，3个连接点",
   "交流电机，带PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M2W",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1012,
    "variant": "A"
   },
   {
    "symbolName": "M2W_VE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1013,
    "variant": "A"
   }
  ]
 },
 "3746": {
  "featureDefinition": "交流电机，双向",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "带有PE的电机 ，4个连接点",
   "交流电机，双向"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "MSTELL_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1016,
    "variant": "A"
   }
  ]
 },
 "3747": {
  "featureDefinition": "交流电机，带外壳保护",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "无PE和绕组的电机,2个连接点",
   "交流电机，带外壳保护"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M2W_VE_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1011,
    "variant": "A"
   }
  ]
 },
 "3751": {
  "featureDefinition": "直流电机，带外壳保护",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "无PE和绕组的电机,2个连接点",
   "直流电机，带外壳保护"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M2G_VE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1009,
    "variant": "A"
   }
  ]
 },
 "3754": {
  "featureDefinition": "步进电机",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "无PE的电机 ，4个连接点",
   "步进电机"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M_STEPP_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1017,
    "variant": "A"
   },
   {
    "symbolName": "M_STEPP_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1018,
    "variant": "A"
   }
  ]
 },
 "3760": {
  "featureDefinition": "天线",
  "featurePath": [
   "电气工程",
   "电缆/天线",
   "天线",
   "天线",
   "天线"
  ],
  "leaf": true,
  "nameCount": 3,
  "symbols": [
   {
    "symbolName": "ANT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1019,
    "variant": "A"
   }
  ]
 },
 "3763": {
  "featureDefinition": "屏蔽，电缆定义",
  "featurePath": [
   "电气工程",
   "电缆/天线",
   "屏蔽",
   "屏蔽",
   "屏蔽，电缆定义"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "SH",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 185,
    "variant": "A"
   }
  ]
 },
 "3764": {
  "featureDefinition": "电缆定义",
  "featurePath": [
   "电气工程",
   "电缆/天线",
   "电缆",
   "电缆",
   "电缆定义"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "CABDL",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 186,
    "variant": "A"
   }
  ]
 },
 "3770": {
  "featureDefinition": "并联相间母线",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "并联相间母线定义",
   "并联相间母线定义",
   "并联相间母线"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "PHSDL",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 191,
    "variant": "A"
   }
  ]
 },
 "3772": {
  "featureDefinition": "PE 设备连接点",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "设备连接点",
   "设备连接点",
   "PE 设备连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "ERDE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1022,
    "variant": "A"
   },
   {
    "symbolName": "ERDE1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1023,
    "variant": "A"
   },
   {
    "symbolName": "ERDE2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1024,
    "variant": "A"
   }
  ]
 },
 "3774": {
  "featureDefinition": "电感，单相",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "电感",
   "电感，单相",
   "电感，单相"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "FRTR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1025,
    "variant": "A"
   },
   {
    "symbolName": "L1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1026,
    "variant": "A"
   },
   {
    "symbolName": "LM1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1027,
    "variant": "A"
   },
   {
    "symbolName": "LM2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1028,
    "variant": "A"
   },
   {
    "symbolName": "L1_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1030,
    "variant": "A"
   },
   {
    "symbolName": "LMV1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 246193,
    "variant": "A"
   }
  ]
 },
 "3858": {
  "featureDefinition": "端子，可变",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子",
   "端子,可变",
   "端子，可变"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "X13_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 223277,
    "variant": "A"
   },
   {
    "symbolName": "X19_B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 223279,
    "variant": "A"
   }
  ]
 },
 "3885": {
  "featureDefinition": "插头，无PE，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插头",
   "插头，2个连接点",
   "插头，无PE，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU2S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1056,
    "variant": "A"
   }
  ]
 },
 "3888": {
  "featureDefinition": "插头，带PE，3个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插头",
   "插头，3个连接点",
   "插头，带PE，3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XUS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1058,
    "variant": "A"
   }
  ]
 },
 "3891": {
  "featureDefinition": "插头，带PE，4个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插头",
   "插头，4个连接点",
   "插头，带PE，4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU4S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1059,
    "variant": "A"
   }
  ]
 },
 "3892": {
  "featureDefinition": "插头，带PE，5个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插头",
   "插头，5个连接点",
   "插头，带PE，5个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU5S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1060,
    "variant": "A"
   }
  ]
 },
 "3898": {
  "featureDefinition": "插座，无PE，2个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插座",
   "插座，2个连接点",
   "插座，无PE，2个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1061,
    "variant": "A"
   }
  ]
 },
 "3901": {
  "featureDefinition": "插座，带PE，3个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插座",
   "插座，3个连接点",
   "插座，带PE，3个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1067,
    "variant": "A"
   },
   {
    "symbolName": "XU_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1069,
    "variant": "A"
   }
  ]
 },
 "3904": {
  "featureDefinition": "插座，带PE，4个连接点",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插座",
   "插座，4个连接点",
   "插座，带PE，4个连接点"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "XU4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1068,
    "variant": "A"
   },
   {
    "symbolName": "XU5",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1071,
    "variant": "A"
   }
  ]
 },
 "3910": {
  "featureDefinition": "端子排定义",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "端子排定义",
   "端子排定义",
   "端子排定义"
  ],
  "leaf": true,
  "nameCount": 3,
  "symbols": [
   {
    "symbolName": "TDEF",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 1082,
    "variant": "A"
   }
  ]
 },
 "3913": {
  "featureDefinition": "插头定义，公插针和母插针",
  "featurePath": [
   "电气工程",
   "端子和插头",
   "插头定义",
   "插头定义",
   "插头定义，公插针和母插针"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "PDEF",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 1083,
    "variant": "A"
   }
  ]
 },
 "3932": {
  "featureDefinition": "部件定义",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "部件",
   "部件定义",
   "部件定义"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "ADP",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 1084,
    "variant": "A"
   }
  ]
 },
 "3987": {
  "featureDefinition": "发电机，2个连接点",
  "featurePath": [
   "电气工程",
   "电压源和发电机",
   "发电机",
   "发电机，2个连接点",
   "发电机，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "G2GNR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1387,
    "variant": "A"
   }
  ]
 },
 "3989": {
  "featureDefinition": "电压源，2个连接点",
  "featurePath": [
   "电气工程",
   "电压源和发电机",
   "电压源",
   "电压源，2个连接点",
   "电压源，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "BAT",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1386,
    "variant": "A"
   }
  ]
 },
 "3994": {
  "featureDefinition": "变频器，可变",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "变频器",
   "变频器，可变",
   "变频器，可变"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "A3FILTER",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 4203,
    "variant": "A"
   },
   {
    "symbolName": "LSW1C",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 4209,
    "variant": "A"
   },
   {
    "symbolName": "LSW1B",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20497,
    "variant": "A"
   },
   {
    "symbolName": "LSW1A",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20498,
    "variant": "A"
   },
   {
    "symbolName": "AFILTER",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 120923,
    "variant": "A"
   }
  ]
 },
 "4035": {
  "featureDefinition": "半导体，2个连接点",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "半导体",
   "半导体，2个连接点",
   "半导体，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "V",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 92584,
    "variant": "A"
   },
   {
    "symbolName": "VZ",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 92585,
    "variant": "A"
   },
   {
    "symbolName": "PHD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 92587,
    "variant": "A"
   }
  ]
 },
 "4036": {
  "featureDefinition": "半导体，3个连接点",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "半导体",
   "半导体，3个连接点",
   "半导体，3个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "VTHY3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 92586,
    "variant": "A"
   }
  ]
 },
 "4061": {
  "featureDefinition": "电容器，单相",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "电容器",
   "电容器，单相",
   "电容器，单相"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "C",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20490,
    "variant": "A"
   },
   {
    "symbolName": "C4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20491,
    "variant": "A"
   },
   {
    "symbolName": "C5",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20492,
    "variant": "A"
   },
   {
    "symbolName": "C6",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20493,
    "variant": "A"
   },
   {
    "symbolName": "C3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20495,
    "variant": "A"
   },
   {
    "symbolName": "CU_MSP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 20496,
    "variant": "A"
   }
  ]
 },
 "4062": {
  "featureDefinition": "电阻，3个连接点",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "电阻",
   "电阻，3个连接点",
   "电阻，3个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "RP2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1260,
    "variant": "A"
   },
   {
    "symbolName": "RP4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1261,
    "variant": "A"
   }
  ]
 },
 "4063": {
  "featureDefinition": "电阻，单相",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "电阻",
   "电阻，单相",
   "电阻，单相"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "R",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1250,
    "variant": "A"
   },
   {
    "symbolName": "RA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1251,
    "variant": "A"
   },
   {
    "symbolName": "RCK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1252,
    "variant": "A"
   },
   {
    "symbolName": "RCP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1253,
    "variant": "A"
   },
   {
    "symbolName": "RF",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1254,
    "variant": "A"
   },
   {
    "symbolName": "RP1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1255,
    "variant": "A"
   },
   {
    "symbolName": "RP3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1256,
    "variant": "A"
   },
   {
    "symbolName": "RST1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1257,
    "variant": "A"
   },
   {
    "symbolName": "RST2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1258,
    "variant": "A"
   },
   {
    "symbolName": "RV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1259,
    "variant": "A"
   }
  ]
 },
 "4089": {
  "featureDefinition": "耦合器，单向",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "耦合器",
   "耦合器，单向",
   "耦合器，单向"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "YK",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298853,
    "variant": "A"
   }
  ]
 },
 "4092": {
  "featureDefinition": "闸，3个连接点，无PE",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "闸",
   "闸，3个连接点",
   "闸，3个连接点，无PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "YB3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298852,
    "variant": "A"
   }
  ]
 },
 "4094": {
  "featureDefinition": "闸，单向",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "闸",
   "闸，单向",
   "闸，单向"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "YB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298851,
    "variant": "A"
   }
  ]
 },
 "4096": {
  "featureDefinition": "阀，3个连接点，有PE",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "阀",
   "阀，3个连接点",
   "阀，3个连接点，有PE"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "Y1PE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298844,
    "variant": "A"
   }
  ]
 },
 "4099": {
  "featureDefinition": "阀，单向",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "阀",
   "阀，单向",
   "阀，单向"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "Y1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 2073,
    "variant": "A"
   },
   {
    "symbolName": "Y11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298841,
    "variant": "A"
   },
   {
    "symbolName": "Y11X",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298842,
    "variant": "A"
   },
   {
    "symbolName": "YX",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298843,
    "variant": "A"
   }
  ]
 },
 "4100": {
  "featureDefinition": "阀，可变",
  "featurePath": [
   "电气工程",
   "阀，闸和耦合器",
   "阀",
   "阀，可变",
   "阀，可变"
  ],
  "leaf": true,
  "nameCount": 3,
  "symbols": [
   {
    "symbolName": "Y2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298845,
    "variant": "A"
   },
   {
    "symbolName": "Y2X",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298846,
    "variant": "A"
   },
   {
    "symbolName": "Y_2Y_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298847,
    "variant": "A"
   },
   {
    "symbolName": "Y_2Y_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298848,
    "variant": "A"
   },
   {
    "symbolName": "Y_2Y_3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298849,
    "variant": "A"
   },
   {
    "symbolName": "Y_2Y_4",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 298850,
    "variant": "A"
   }
  ]
 },
 "4107": {
  "featureDefinition": "线路连接器",
  "featurePath": [
   "电气工程",
   "连接分线器/线路连接器",
   "连接分线器/线路连接器",
   "线路连接器，2个连接点",
   "线路连接器"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "LPE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 2808,
    "variant": "A"
   }
  ]
 },
 "4120": {
  "featureDefinition": "灯，2个连接点",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "灯",
   "灯，2个连接点",
   "灯，2个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "EH2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1114,
    "variant": "A"
   },
   {
    "symbolName": "EH3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1115,
    "variant": "A"
   },
   {
    "symbolName": "EHX2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1116,
    "variant": "A"
   },
   {
    "symbolName": "EHX1_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1117,
    "variant": "A"
   }
  ]
 },
 "4127": {
  "featureDefinition": "加热器，2个连接点",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "加热器",
   "加热器，2个连接点",
   "加热器，2个连接点"
  ],
  "leaf": true,
  "nameCount": 4,
  "symbols": [
   {
    "symbolName": "RE",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1118,
    "variant": "A"
   },
   {
    "symbolName": "RE_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1119,
    "variant": "A"
   }
  ]
 },
 "4135": {
  "featureDefinition": "整流器，4个连接点",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "整流器",
   "整流器，4个连接点",
   "整流器，4个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "G22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1194,
    "variant": "A"
   },
   {
    "symbolName": "GBOX22",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1221,
    "variant": "A"
   }
  ]
 },
 "4138": {
  "featureDefinition": "整流器，5个连接点",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "整流器",
   "整流器，5个连接点",
   "整流器，5个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "G23",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1208,
    "variant": "A"
   },
   {
    "symbolName": "G32",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1209,
    "variant": "A"
   },
   {
    "symbolName": "GBOX23",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1222,
    "variant": "A"
   },
   {
    "symbolName": "GBOX32",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1223,
    "variant": "A"
   }
  ]
 },
 "4140": {
  "featureDefinition": "整流器，6个连接点",
  "featurePath": [
   "电气工程",
   "变频器，变压器和整流器",
   "整流器",
   "整流器，6个连接点",
   "整流器，6个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "G33",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1220,
    "variant": "A"
   },
   {
    "symbolName": "GBOX33",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1224,
    "variant": "A"
   }
  ]
 },
 "4142": {
  "featureDefinition": "电阻，4个连接点",
  "featurePath": [
   "电气工程",
   "电子和逻辑组件",
   "电阻",
   "电阻，4个连接点",
   "电阻，4个连接点"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "RM",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1262,
    "variant": "A"
   },
   {
    "symbolName": "RM1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 1263,
    "variant": "A"
   }
  ]
 },
 "4170": {
  "featureDefinition": "母线",
  "featurePath": [
   "电气工程",
   "电气工程的特殊功能",
   "母线定义",
   "母线定义",
   "母线"
  ],
  "leaf": true,
  "nameCount": 2,
  "symbols": [
   {
    "symbolName": "BBDEF",
    "symbolLibraryName": "SPECIAL",
    "symbolId": 2252,
    "variant": "A"
   }
  ]
 },
 "4447": {
  "featureDefinition": "电机，带PE，可变",
  "featurePath": [
   "电气工程",
   "耗电设备（电机，加热器，灯）",
   "电机",
   "电机，可变",
   "电机，带PE，可变"
  ],
  "leaf": true,
  "nameCount": 1,
  "symbols": [
   {
    "symbolName": "M2M_2STB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 106863,
    "variant": "A"
   },
   {
    "symbolName": "M2S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251920,
    "variant": "A"
   },
   {
    "symbolName": "M2W_2T",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251921,
    "variant": "A"
   },
   {
    "symbolName": "M2YD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251922,
    "variant": "A"
   },
   {
    "symbolName": "M2YD_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251923,
    "variant": "A"
   },
   {
    "symbolName": "M3S",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251924,
    "variant": "A"
   },
   {
    "symbolName": "M3_1STB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251925,
    "variant": "A"
   },
   {
    "symbolName": "M3_1T",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251926,
    "variant": "A"
   },
   {
    "symbolName": "M6",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251927,
    "variant": "A"
   },
   {
    "symbolName": "M6SCHL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251928,
    "variant": "A"
   },
   {
    "symbolName": "M6SCHL_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251929,
    "variant": "A"
   },
   {
    "symbolName": "M6_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251930,
    "variant": "A"
   },
   {
    "symbolName": "M6_1STB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251938,
    "variant": "A"
   },
   {
    "symbolName": "M6_1T",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251941,
    "variant": "A"
   },
   {
    "symbolName": "M9SCHL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251942,
    "variant": "A"
   },
   {
    "symbolName": "M9SCHL_T",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251943,
    "variant": "A"
   },
   {
    "symbolName": "M9_2STB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "symbolId": 251944,
    "variant": "A"
   }
  ]
 }
}
