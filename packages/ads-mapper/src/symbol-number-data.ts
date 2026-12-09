/**
 * 本文件由脚本生成，请勿手改。
 *
 * 生成方式：`eleace-MCP/.scratch/gen-symbol-number-map.mjs`
 * 数据来源（与 macro-map-data.ts 同源，实测快照）：
 * - IEC 符号 `cad/api/symbol/list-symbol-brief`（IEC_SYS_Symbol id=18，725 符号）
 * - SPECIAL 符号（id=17，37 符号，含 PHSDL 并联相间母线）
 *
 * ## 用途（《符号宏导出ADS.md》第 99 行）
 *
 * > 模板上的符号属性。兼容格式 `库;符号号;变量号` 会到符号库里把符号号换成符号名。
 *
 * EPLAN 的符号引用是「库;符号号;变量号」（号是数字，变量 0-based），
 * ADS 要的是「库名 + 符号名 + 变量字母」。本表提供该转换的**唯一权威数据**。
 *
 * ## ★ 复合键不唯一（实测，必须知道）
 *
 * `库;号` 有 **5 组冲突**，共 762 条符号：
 *   IEC_SYS_Symbol;50 → X2_ST(id229) / LPE(id2808)
 *   SPECIAL;1 → PCP(id137) / SLST(id1543)
 *   SPECIAL;2 → BP(id138) / COST(id1544)
 *   SPECIAL;3 → CO(id140) / TST(id1545)
 *   SPECIAL;4 → TLRU(id141) / TS(id1546)
 *
 * ⇒ 查询这些键**必须**返回歧义标记与全部候选，由调用方用功能定义消歧或如实报错。
 *   静默取第一个会挑错符号（例如把「电位连接点 PCP」当成「SLST」），比报错更糟。
 *
 * ## 变量号约定
 *
 * EPLAN 变量号 0/1/2 → A/B/C（指南第 35 行）。本表 `variants` 是系统**真实存在**的
 * 变量字母集合，查询时须校验目标变量在其中 —— 例如 PLCC 只有 A、DCP 只有 A–D，
 * 而 ERDE 有 A–H。越界即报错，不静默钳位。
 */

/** 一条符号目录（号 → 名） */
export interface SymbolNumberEntry {
  /** ADS 系统符号 id（唯一） */
  symbolId: number
  /** EPLAN 符号号（库内**可能重复**，见文件头） */
  number: number
  /** ADS 符号名（已 trim；库内别名带前导空格） */
  symbolName: string
  symbolLibraryName: string
  featureId: number
  featureName: string
  /** 系统真实存在的变量字母（大写） */
  variants: string[]
}

/** 全部 762 条，按 库名 → 号 → id 排序 */
export const SYMBOL_NUMBER_ENTRIES: readonly SymbolNumberEntry[] = [
 {
  "symbolId": 194,
  "number": 32,
  "symbolName": "X",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 213,
  "number": 34,
  "symbolName": "X1_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3447,
  "featureName": "端子，常规，1个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 214,
  "number": 35,
  "symbolName": "X1_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3448,
  "featureName": "端子，常规，带有鞍型跳线，1个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 215,
  "number": 36,
  "symbolName": "X2_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 216,
  "number": 37,
  "symbolName": "XF",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 217,
  "number": 38,
  "symbolName": "XFD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 218,
  "number": 39,
  "symbolName": "XTR1_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 219,
  "number": 40,
  "symbolName": "XTR2_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 220,
  "number": 41,
  "symbolName": "XTR_SCH",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3450,
  "featureName": "端子，常规，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 221,
  "number": 42,
  "symbolName": "X2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 223,
  "number": 44,
  "symbolName": "X2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 224,
  "number": 45,
  "symbolName": "X2_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 225,
  "number": 46,
  "symbolName": "X2_BU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 226,
  "number": 47,
  "symbolName": "X2_BU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 227,
  "number": 48,
  "symbolName": "X2_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 228,
  "number": 49,
  "symbolName": "X2_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 229,
  "number": 50,
  "symbolName": "X2_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 2808,
  "number": 50,
  "symbolName": "LPE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4107,
  "featureName": "线路连接器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 230,
  "number": 51,
  "symbolName": "X2_ST2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 231,
  "number": 52,
  "symbolName": "X2_STBU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 232,
  "number": 53,
  "symbolName": "X2_STBU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 233,
  "number": 54,
  "symbolName": "X3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 234,
  "number": 55,
  "symbolName": "X3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 235,
  "number": 56,
  "symbolName": "X4_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 236,
  "number": 57,
  "symbolName": "X4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 237,
  "number": 58,
  "symbolName": "XTR3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3451,
  "featureName": "端子，常规，带有鞍型跳线，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 238,
  "number": 59,
  "symbolName": "X3_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3453,
  "featureName": "端子，常规，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 239,
  "number": 60,
  "symbolName": "X3_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 240,
  "number": 61,
  "symbolName": "X3_BU1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 241,
  "number": 62,
  "symbolName": "X3_BU12",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 242,
  "number": 63,
  "symbolName": "X3_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 243,
  "number": 64,
  "symbolName": "X3_ST1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 244,
  "number": 65,
  "symbolName": "X3_ST12",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3455,
  "featureName": "端子，常规，带有鞍型跳线，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 245,
  "number": 66,
  "symbolName": "X4_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3457,
  "featureName": "端子，常规，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 246,
  "number": 67,
  "symbolName": "X4_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3457,
  "featureName": "端子，常规，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 247,
  "number": 68,
  "symbolName": "X3_BU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 248,
  "number": 69,
  "symbolName": "X3_BU22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 249,
  "number": 70,
  "symbolName": "X3_ST2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 250,
  "number": 71,
  "symbolName": "X3_ST22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251,
  "number": 72,
  "symbolName": "X3_STBU1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 252,
  "number": 73,
  "symbolName": "X3_STBU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 253,
  "number": 74,
  "symbolName": "X4_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 254,
  "number": 75,
  "symbolName": "X4_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 255,
  "number": 76,
  "symbolName": "X4_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 256,
  "number": 77,
  "symbolName": "XT1_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 257,
  "number": 78,
  "symbolName": "XT2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 258,
  "number": 79,
  "symbolName": "XT3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 259,
  "number": 80,
  "symbolName": "XT4OL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 260,
  "number": 81,
  "symbolName": "XT4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3459,
  "featureName": "端子，常规，带有鞍型跳线，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 261,
  "number": 82,
  "symbolName": "X6_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3461,
  "featureName": "端子，常规，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 262,
  "number": 83,
  "symbolName": "X6_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3461,
  "featureName": "端子，常规，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 263,
  "number": 84,
  "symbolName": "X6_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3463,
  "featureName": "端子，常规，带有鞍型跳线，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 264,
  "number": 85,
  "symbolName": "X6_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3463,
  "featureName": "端子，常规，带有鞍型跳线，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 265,
  "number": 86,
  "symbolName": "X6_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3463,
  "featureName": "端子，常规，带有鞍型跳线，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 266,
  "number": 87,
  "symbolName": "X8_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3465,
  "featureName": "端子，常规，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 267,
  "number": 88,
  "symbolName": "X8_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3465,
  "featureName": "端子，常规，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 268,
  "number": 89,
  "symbolName": "X8_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3467,
  "featureName": "端子，常规，带有鞍型跳线，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 269,
  "number": 90,
  "symbolName": "X8_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3467,
  "featureName": "端子，常规，带有鞍型跳线，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 270,
  "number": 91,
  "symbolName": "X8_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3467,
  "featureName": "端子，常规，带有鞍型跳线，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 271,
  "number": 92,
  "symbolName": "X5_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3469,
  "featureName": "端子，常规，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 272,
  "number": 93,
  "symbolName": "X5_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3469,
  "featureName": "端子，常规，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 275,
  "number": 94,
  "symbolName": "X5_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3470,
  "featureName": "端子，常规，带有鞍型跳线，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 276,
  "number": 95,
  "symbolName": "X5_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3470,
  "featureName": "端子，常规，带有鞍型跳线，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 277,
  "number": 96,
  "symbolName": "X5_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3470,
  "featureName": "端子，常规，带有鞍型跳线，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 278,
  "number": 97,
  "symbolName": "X7_NB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3473,
  "featureName": "端子，常规，7个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 279,
  "number": 98,
  "symbolName": "X7_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3473,
  "featureName": "端子，常规，7个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 280,
  "number": 99,
  "symbolName": "X7_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3474,
  "featureName": "端子，常规，带有鞍型跳线，7个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 281,
  "number": 100,
  "symbolName": "X7_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3474,
  "featureName": "端子，常规，带有鞍型跳线，7个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 282,
  "number": 101,
  "symbolName": "X7_B_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3474,
  "featureName": "端子，常规，带有鞍型跳线，7个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 283,
  "number": 102,
  "symbolName": "X9_NB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3478,
  "featureName": "端子，常规，9个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 286,
  "number": 103,
  "symbolName": "X9_B_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3477,
  "featureName": "端子，常规，带有鞍型跳线，9个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 294,
  "number": 106,
  "symbolName": "XBD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3481,
  "featureName": "母插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 295,
  "number": 107,
  "symbolName": "XBD2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3481,
  "featureName": "母插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 296,
  "number": 108,
  "symbolName": "XBKOAX_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3482,
  "featureName": "SH母插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 297,
  "number": 109,
  "symbolName": "XBS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3483,
  "featureName": "公插针和母插针",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298,
  "number": 110,
  "symbolName": "XBSK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3483,
  "featureName": "公插针和母插针",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 299,
  "number": 111,
  "symbolName": "XBS_SK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3483,
  "featureName": "公插针和母插针",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 300,
  "number": 112,
  "symbolName": "XSD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3484,
  "featureName": "公插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 301,
  "number": 113,
  "symbolName": "XSD2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3484,
  "featureName": "公插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 302,
  "number": 114,
  "symbolName": "XSKOAX_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3485,
  "featureName": "SH公插针，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 315,
  "number": 117,
  "symbolName": "PLC_CBOX_CON",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 324,
  "number": 120,
  "symbolName": "PLC_CBOX_PCON_PLUG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 325,
  "number": 121,
  "symbolName": "K",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 327,
  "number": 122,
  "symbolName": "KP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3511,
  "featureName": "线圈,常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 330,
  "number": 125,
  "symbolName": "KA2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3506,
  "featureName": "线圈,吸合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 332,
  "number": 126,
  "symbolName": "KR2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3512,
  "featureName": "线圈,释放延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 333,
  "number": 127,
  "symbolName": "KAR2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3507,
  "featureName": "线圈,吸合延时和释放延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 334,
  "number": 128,
  "symbolName": "KF1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3508,
  "featureName": "线圈,电流断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 335,
  "number": 129,
  "symbolName": "KL2S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3509,
  "featureName": "线圈,自抑制继电器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 337,
  "number": 130,
  "symbolName": "KM2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3510,
  "featureName": "线圈,多功能继电器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 338,
  "number": 131,
  "symbolName": "KRES",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 339,
  "number": 132,
  "symbolName": "KRM2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3509,
  "featureName": "线圈,自抑制继电器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 340,
  "number": 133,
  "symbolName": "KS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 341,
  "number": 134,
  "symbolName": "KS2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 342,
  "number": 135,
  "symbolName": "KST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 344,
  "number": 137,
  "symbolName": "PLC_CBOX_PCON_PLUG_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 345,
  "number": 138,
  "symbolName": "PLC_CBOX_PCON_PLUG_FEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 347,
  "number": 139,
  "symbolName": "PLC_CBOX_PCON_PLUG_M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 367,
  "number": 156,
  "symbolName": "F1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3547,
  "featureName": "熔断器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 368,
  "number": 157,
  "symbolName": "FLTR1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 370,
  "number": 159,
  "symbolName": "KT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3513,
  "featureName": "线圈,时钟发生器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 371,
  "number": 160,
  "symbolName": "KW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3514,
  "featureName": "线圈,交流",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 372,
  "number": 161,
  "symbolName": "KWU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3435,
  "featureName": "线圈,主回路分断",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 373,
  "number": 162,
  "symbolName": "K_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3517,
  "featureName": "线圈,常规,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 376,
  "number": 163,
  "symbolName": "KAR3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3520,
  "featureName": "线圈,吸合延时和释放延时,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 377,
  "number": 164,
  "symbolName": "KM3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3521,
  "featureName": "线圈,多功能继电器,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 378,
  "number": 165,
  "symbolName": "KR3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3519,
  "featureName": "线圈,释放延时,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 379,
  "number": 166,
  "symbolName": "KRM3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3523,
  "featureName": "零序继电器/锁定接触器,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 380,
  "number": 167,
  "symbolName": "KS3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3517,
  "featureName": "线圈,常规,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 381,
  "number": 168,
  "symbolName": "KST3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3517,
  "featureName": "线圈,常规,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 382,
  "number": 169,
  "symbolName": "KT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3522,
  "featureName": "线圈,时钟发生器,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 383,
  "number": 170,
  "symbolName": "KA3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3518,
  "featureName": "线圈,吸合延时,3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 384,
  "number": 171,
  "symbolName": "K_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3525,
  "featureName": "线圈,常规,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 385,
  "number": 172,
  "symbolName": "KA4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3526,
  "featureName": "线圈,吸合延时,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 386,
  "number": 173,
  "symbolName": "KR4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3527,
  "featureName": "线圈,释放延时,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 387,
  "number": 174,
  "symbolName": "KAR4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3528,
  "featureName": "线圈,吸合延时和释放延时,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 388,
  "number": 175,
  "symbolName": "KL4S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3531,
  "featureName": "零序继电器/锁定接触器,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 391,
  "number": 176,
  "symbolName": "KM4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3529,
  "featureName": "线圈,多功能继电器,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 392,
  "number": 177,
  "symbolName": "KRM4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3531,
  "featureName": "零序继电器/锁定接触器,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 393,
  "number": 178,
  "symbolName": "KS4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3525,
  "featureName": "线圈,常规,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 394,
  "number": 179,
  "symbolName": "KST4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3525,
  "featureName": "线圈,常规,4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 395,
  "number": 180,
  "symbolName": "O_EL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3543,
  "featureName": "常开触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 396,
  "number": 181,
  "symbolName": "S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3543,
  "featureName": "常开触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 397,
  "number": 182,
  "symbolName": "SL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3437,
  "featureName": "常开触点,主触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 398,
  "number": 183,
  "symbolName": "SLA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3437,
  "featureName": "常开触点,主触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 399,
  "number": 184,
  "symbolName": "SL-EL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3437,
  "featureName": "常开触点,主触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 400,
  "number": 185,
  "symbolName": "SMW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3543,
  "featureName": "常开触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 401,
  "number": 186,
  "symbolName": "SNE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3538,
  "featureName": "常开触点,滞后",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 402,
  "number": 187,
  "symbolName": "SOV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3536,
  "featureName": "常开触点,断开延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 403,
  "number": 188,
  "symbolName": "SSOV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3537,
  "featureName": "常开触点,断开延时和闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 404,
  "number": 189,
  "symbolName": "SSTR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3535,
  "featureName": "常开触点,弹簧复位",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 406,
  "number": 191,
  "symbolName": "SSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3545,
  "featureName": "常开触点,闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 407,
  "number": 192,
  "symbolName": "ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3544,
  "featureName": "常开触点,过热释放",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 408,
  "number": 193,
  "symbolName": "SVE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3542,
  "featureName": "常开触点,超前",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 410,
  "number": 194,
  "symbolName": "SWB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3541,
  "featureName": "常开触点,瞬动,左右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 411,
  "number": 195,
  "symbolName": "SWL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3540,
  "featureName": "常开触点,瞬动,向左闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 412,
  "number": 196,
  "symbolName": "SWR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3539,
  "featureName": "常开触点,瞬动,向右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 413,
  "number": 197,
  "symbolName": "S_EL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3543,
  "featureName": "常开触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 415,
  "number": 198,
  "symbolName": "S_EL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3543,
  "featureName": "常开触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 416,
  "number": 199,
  "symbolName": "SL2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3549,
  "featureName": "两极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 417,
  "number": 200,
  "symbolName": "SL3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3551,
  "featureName": "三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 418,
  "number": 201,
  "symbolName": "FTH",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3567,
  "featureName": "常闭触点,过热释放",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 419,
  "number": 202,
  "symbolName": "O",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 420,
  "number": 203,
  "symbolName": "OL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3555,
  "featureName": "常闭触点,主触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 421,
  "number": 204,
  "symbolName": "OL_EL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3555,
  "featureName": "常闭触点,主触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 422,
  "number": 205,
  "symbolName": "OMW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 423,
  "number": 206,
  "symbolName": "ONE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3561,
  "featureName": "常闭触点,滞后",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 424,
  "number": 207,
  "symbolName": "OOV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3559,
  "featureName": "常闭触点,断开延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 427,
  "number": 208,
  "symbolName": "OSOV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3560,
  "featureName": "常闭触点,断开延时和闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 428,
  "number": 209,
  "symbolName": "OSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3568,
  "featureName": "常闭触点,闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 429,
  "number": 210,
  "symbolName": "OSTR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 430,
  "number": 211,
  "symbolName": "OT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 431,
  "number": 212,
  "symbolName": "OVE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3565,
  "featureName": "常闭触点,超前",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 432,
  "number": 213,
  "symbolName": "O_EL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 433,
  "number": 214,
  "symbolName": "O_SP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3566,
  "featureName": "常闭触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 435,
  "number": 216,
  "symbolName": "W2RV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3575,
  "featureName": "转换触点,断开延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 436,
  "number": 217,
  "symbolName": "W2RV_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3575,
  "featureName": "转换触点,断开延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 437,
  "number": 218,
  "symbolName": "W2ARV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3576,
  "featureName": "转换触点,断开延时和闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 438,
  "number": 219,
  "symbolName": "W2ARV_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3576,
  "featureName": "转换触点,断开延时和闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 440,
  "number": 220,
  "symbolName": "W2AV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3584,
  "featureName": "转换触点,闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 442,
  "number": 222,
  "symbolName": "W2AV_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3584,
  "featureName": "转换触点,闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 443,
  "number": 223,
  "symbolName": "W2TA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3583,
  "featureName": "转换触点,过热释放",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 447,
  "number": 227,
  "symbolName": "W2_SWB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3580,
  "featureName": "转换触点,瞬动,左右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 448,
  "number": 228,
  "symbolName": "W2_SWB_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3580,
  "featureName": "转换触点,瞬动,左右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 449,
  "number": 229,
  "symbolName": "W2_SWL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3579,
  "featureName": "转换触点,瞬动,向左闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 451,
  "number": 230,
  "symbolName": "W2_SWL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3579,
  "featureName": "转换触点,瞬动,向左闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 452,
  "number": 231,
  "symbolName": "W2_SWR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3578,
  "featureName": "转换触点,瞬动,向右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 453,
  "number": 232,
  "symbolName": "W2_SWR_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3578,
  "featureName": "转换触点,瞬动,向右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 454,
  "number": 233,
  "symbolName": "W2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3582,
  "featureName": "转换触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 455,
  "number": 234,
  "symbolName": "W2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3582,
  "featureName": "转换触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 456,
  "number": 235,
  "symbolName": "W2_OU_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3585,
  "featureName": "转换触点,超前和滞后",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 457,
  "number": 236,
  "symbolName": "W2_NES_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3577,
  "featureName": "转换触点,滞后",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 458,
  "number": 237,
  "symbolName": "W2_VES_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3581,
  "featureName": "转换触点,超前",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 459,
  "number": 238,
  "symbolName": "W3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3582,
  "featureName": "转换触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 460,
  "number": 239,
  "symbolName": "W3ARV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3576,
  "featureName": "转换触点,断开延时和闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 461,
  "number": 240,
  "symbolName": "W3RV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3575,
  "featureName": "转换触点,断开延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 462,
  "number": 241,
  "symbolName": "W3AV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3584,
  "featureName": "转换触点,闭合延时",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 463,
  "number": 242,
  "symbolName": "W3CO",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3582,
  "featureName": "转换触点,辅助触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 464,
  "number": 243,
  "symbolName": "W3TA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3583,
  "featureName": "转换触点,过热释放",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 466,
  "number": 245,
  "symbolName": "W3_SWB_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3580,
  "featureName": "转换触点,瞬动,左右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 467,
  "number": 246,
  "symbolName": "W3_SWL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3579,
  "featureName": "转换触点,瞬动,向左闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 468,
  "number": 247,
  "symbolName": "W3_SWR_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3578,
  "featureName": "转换触点,瞬动,向右闭合",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 469,
  "number": 248,
  "symbolName": "W3_NES_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3577,
  "featureName": "转换触点,滞后",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 470,
  "number": 249,
  "symbolName": "W3_VES_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3581,
  "featureName": "转换触点,超前",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "触点映像"
  ]
 },
 {
  "symbolId": 471,
  "number": 250,
  "symbolName": "F_AB_1P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3588,
  "featureName": "保护电路",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 472,
  "number": 251,
  "symbolName": "RCK2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3589,
  "featureName": "保护电路,RC网络",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 473,
  "number": 252,
  "symbolName": "SCHB1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3590,
  "featureName": "保护电路,二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 474,
  "number": 253,
  "symbolName": "SCHB2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3593,
  "featureName": "保护电路,稳压二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 475,
  "number": 254,
  "symbolName": "SCHB3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3591,
  "featureName": "保护电路,压敏电阻",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 476,
  "number": 255,
  "symbolName": "SCHB4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3589,
  "featureName": "保护电路,RC网络",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 477,
  "number": 256,
  "symbolName": "SCHB7",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3590,
  "featureName": "保护电路,二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 478,
  "number": 257,
  "symbolName": "SCHB5",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3590,
  "featureName": "保护电路,二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 479,
  "number": 258,
  "symbolName": "SCHB6",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3590,
  "featureName": "保护电路,二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 480,
  "number": 259,
  "symbolName": "SCHB8",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3590,
  "featureName": "保护电路,二极管",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 481,
  "number": 260,
  "symbolName": "FLTR_DU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 484,
  "number": 261,
  "symbolName": "FTR1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 485,
  "number": 262,
  "symbolName": "FS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 486,
  "number": 263,
  "symbolName": "FS1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 487,
  "number": 264,
  "symbolName": "FTR_DU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 488,
  "number": 265,
  "symbolName": "F_SNH_1P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3548,
  "featureName": "单极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 489,
  "number": 266,
  "symbolName": "F2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3594,
  "featureName": "两极熔断器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 490,
  "number": 267,
  "symbolName": "F22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3594,
  "featureName": "两极熔断器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 491,
  "number": 268,
  "symbolName": "FLTR2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 492,
  "number": 269,
  "symbolName": "FLTR_DU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 493,
  "number": 270,
  "symbolName": "FS2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 494,
  "number": 271,
  "symbolName": "FTR2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 495,
  "number": 272,
  "symbolName": "FTR22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 496,
  "number": 273,
  "symbolName": "FTRNTS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 497,
  "number": 274,
  "symbolName": "F3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3598,
  "featureName": "三极熔断器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 498,
  "number": 275,
  "symbolName": "FLTR3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 499,
  "number": 276,
  "symbolName": "FLTR31",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 500,
  "number": 277,
  "symbolName": "FLTR_DU3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 501,
  "number": 278,
  "symbolName": "FLTR_DU31",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 502,
  "number": 279,
  "symbolName": "FS3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 503,
  "number": 280,
  "symbolName": "FTR3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 504,
  "number": 281,
  "symbolName": "FTR_DU3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 505,
  "number": 282,
  "symbolName": "F_SNH_2P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3597,
  "featureName": "两极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 506,
  "number": 283,
  "symbolName": "F_SNH_3P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 507,
  "number": 284,
  "symbolName": "FTR2NTS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3600,
  "featureName": "三极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 508,
  "number": 285,
  "symbolName": "FTR3NTS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3603,
  "featureName": "四极熔断器式隔离开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 510,
  "number": 287,
  "symbolName": "FA1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3604,
  "featureName": "单相断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 511,
  "number": 288,
  "symbolName": "FAH1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3604,
  "featureName": "单相断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 512,
  "number": 289,
  "symbolName": "QL1_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3604,
  "featureName": "单相断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 513,
  "number": 290,
  "symbolName": "QL1_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3604,
  "featureName": "单相断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 514,
  "number": 291,
  "symbolName": "FA2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3605,
  "featureName": "两极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 515,
  "number": 292,
  "symbolName": "FA2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3605,
  "featureName": "两极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 516,
  "number": 293,
  "symbolName": "FAH2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3605,
  "featureName": "两极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 517,
  "number": 294,
  "symbolName": "FAH2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3605,
  "featureName": "两极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 520,
  "number": 297,
  "symbolName": "FA4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3612,
  "featureName": "四极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 521,
  "number": 298,
  "symbolName": "FAH4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3612,
  "featureName": "四极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 522,
  "number": 299,
  "symbolName": "FA3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3611,
  "featureName": "三极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 523,
  "number": 300,
  "symbolName": "FAH3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3611,
  "featureName": "三极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 524,
  "number": 301,
  "symbolName": "QL3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 525,
  "number": 302,
  "symbolName": "QL3M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 527,
  "number": 303,
  "symbolName": "QL3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 528,
  "number": 304,
  "symbolName": "M2AIR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 529,
  "number": 305,
  "symbolName": "M2AIRDC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 530,
  "number": 306,
  "symbolName": "M3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3618,
  "featureName": "三相电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 531,
  "number": 307,
  "symbolName": "M3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3618,
  "featureName": "三相电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 578,
  "number": 310,
  "symbolName": "QL3_7",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 633,
  "number": 311,
  "symbolName": "QL3_8",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "B"
  ]
 },
 {
  "symbolId": 634,
  "number": 312,
  "symbolName": "QL4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 635,
  "number": 313,
  "symbolName": "QLIM11",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 636,
  "number": 314,
  "symbolName": "QLIM11_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 637,
  "number": 315,
  "symbolName": "QLIM12",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 638,
  "number": 316,
  "symbolName": "QLIM21",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 639,
  "number": 317,
  "symbolName": "QLIM22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 640,
  "number": 318,
  "symbolName": "QL4_1ML",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3615,
  "featureName": "电机保护开关,四极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 641,
  "number": 319,
  "symbolName": "QL4_1OL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3615,
  "featureName": "电机保护开关,四极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 642,
  "number": 320,
  "symbolName": "KAS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3606,
  "featureName": "电机保护开关,单极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 643,
  "number": 321,
  "symbolName": "QL1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3606,
  "featureName": "电机保护开关,单极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 644,
  "number": 322,
  "symbolName": "QL1_5",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3606,
  "featureName": "电机保护开关,单极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 645,
  "number": 323,
  "symbolName": "QL2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3607,
  "featureName": "电机保护开关,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 646,
  "number": 324,
  "symbolName": "QL2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3607,
  "featureName": "电机保护开关,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 647,
  "number": 325,
  "symbolName": "FT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3628,
  "featureName": "单极过热释放（双金属片式继电器）",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 648,
  "number": 326,
  "symbolName": "FT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3629,
  "featureName": "两极过热释放（双金属片式继电器）",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 649,
  "number": 327,
  "symbolName": "FT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3630,
  "featureName": "三极过热释放(双金属片式继电器)",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 650,
  "number": 328,
  "symbolName": "FT4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3631,
  "featureName": "四极过热释放(双金属片式继电器)",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 651,
  "number": 329,
  "symbolName": "FILS_02_01",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 652,
  "number": 330,
  "symbolName": "FI_2_01",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 653,
  "number": 331,
  "symbolName": "FI_2_02",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 654,
  "number": 332,
  "symbolName": "FI_2_03",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 655,
  "number": 333,
  "symbolName": "FI_2_04",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 656,
  "number": 334,
  "symbolName": "FI_4_01",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3635,
  "featureName": "电流型漏电断路器,四极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 657,
  "number": 335,
  "symbolName": "FI_4_02",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3635,
  "featureName": "电流型漏电断路器,四极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 658,
  "number": 336,
  "symbolName": "FI_4_04",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3633,
  "featureName": "电流型漏电断路器,两极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 659,
  "number": 337,
  "symbolName": "KUB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3636,
  "featureName": "过压脱扣,2 个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 660,
  "number": 338,
  "symbolName": "KUN",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3637,
  "featureName": "欠压脱扣,2 个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 661,
  "number": 339,
  "symbolName": "KUB1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3636,
  "featureName": "过压脱扣,2 个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 662,
  "number": 340,
  "symbolName": "KUN1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3637,
  "featureName": "欠压脱扣,2 个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 663,
  "number": 341,
  "symbolName": "QL1_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 664,
  "number": 342,
  "symbolName": "QLS1_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 665,
  "number": 343,
  "symbolName": "QLT1_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 666,
  "number": 344,
  "symbolName": "Q_1L",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 667,
  "number": 345,
  "symbolName": "Q_1LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 668,
  "number": 346,
  "symbolName": "Q_1LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 669,
  "number": 347,
  "symbolName": "Q_1L_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3638,
  "featureName": "单极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 670,
  "number": 348,
  "symbolName": "QLS2_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 671,
  "number": 349,
  "symbolName": "QLS2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 672,
  "number": 350,
  "symbolName": "QLS2_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 673,
  "number": 351,
  "symbolName": "QLS2_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 674,
  "number": 352,
  "symbolName": "QLT2_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 675,
  "number": 353,
  "symbolName": "QLT2_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 676,
  "number": 354,
  "symbolName": "QLT2_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 677,
  "number": 355,
  "symbolName": "QLT2_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 678,
  "number": 356,
  "symbolName": "Q_2L",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 679,
  "number": 357,
  "symbolName": "Q_2LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 680,
  "number": 358,
  "symbolName": "Q_2LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 681,
  "number": 359,
  "symbolName": "Q_2LSIG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 682,
  "number": 360,
  "symbolName": "Q_2LSIG_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 683,
  "number": 361,
  "symbolName": "Q_2LSIG_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3639,
  "featureName": "两极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 684,
  "number": 362,
  "symbolName": "QL3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 685,
  "number": 363,
  "symbolName": "QL3_3ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 686,
  "number": 364,
  "symbolName": "QL3_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 687,
  "number": 365,
  "symbolName": "QLS3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 688,
  "number": 366,
  "symbolName": "QLT3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 689,
  "number": 367,
  "symbolName": "QLTR3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 690,
  "number": 368,
  "symbolName": "QL_3L",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 691,
  "number": 369,
  "symbolName": "QL_3LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 692,
  "number": 370,
  "symbolName": "QL_3LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 694,
  "number": 371,
  "symbolName": "QL_3L_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 695,
  "number": 372,
  "symbolName": "QSF3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 696,
  "number": 373,
  "symbolName": "Q_3L",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 697,
  "number": 374,
  "symbolName": "Q_3LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 698,
  "number": 375,
  "symbolName": "Q_3LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 699,
  "number": 376,
  "symbolName": "Q_3LSI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 700,
  "number": 377,
  "symbolName": "Q_3LSIG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 701,
  "number": 378,
  "symbolName": "Q_3LSIG_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 702,
  "number": 379,
  "symbolName": "Q_3LSI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 703,
  "number": 380,
  "symbolName": "Q_3L_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3640,
  "featureName": "三极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 704,
  "number": 381,
  "symbolName": "QL4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 705,
  "number": 382,
  "symbolName": "QL4_3ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 708,
  "number": 383,
  "symbolName": "QL4_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 709,
  "number": 384,
  "symbolName": "QL4_5",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 710,
  "number": 385,
  "symbolName": "QLS4_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 711,
  "number": 386,
  "symbolName": "QLS4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 712,
  "number": 387,
  "symbolName": "QLS4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 713,
  "number": 388,
  "symbolName": "QL_4LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 714,
  "number": 389,
  "symbolName": "QL_4LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 715,
  "number": 390,
  "symbolName": "QL_4L_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 716,
  "number": 391,
  "symbolName": "QSF4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 717,
  "number": 392,
  "symbolName": "Q_4L",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 718,
  "number": 393,
  "symbolName": "Q_4LI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 719,
  "number": 394,
  "symbolName": "Q_4LI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 720,
  "number": 395,
  "symbolName": "Q_4LSI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 721,
  "number": 396,
  "symbolName": "Q_4LSIG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 722,
  "number": 397,
  "symbolName": "Q_4LSIG_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 723,
  "number": 398,
  "symbolName": "Q_4LSI_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 724,
  "number": 399,
  "symbolName": "Q_4L_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3641,
  "featureName": "四极安全开关",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 725,
  "number": 400,
  "symbolName": "USP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3642,
  "featureName": "避雷器，单极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 726,
  "number": 401,
  "symbolName": "USP_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3645,
  "featureName": "避雷器，二极，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 727,
  "number": 402,
  "symbolName": "USP_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3649,
  "featureName": "避雷器，三极，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 728,
  "number": 403,
  "symbolName": "USP_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3650,
  "featureName": "避雷器，四极，8个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 729,
  "number": 404,
  "symbolName": "BSD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 730,
  "number": 405,
  "symbolName": "BSK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 731,
  "number": 406,
  "symbolName": "BSP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 732,
  "number": 407,
  "symbolName": "BSSW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 733,
  "number": 408,
  "symbolName": "BST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 734,
  "number": 409,
  "symbolName": "BSTA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 735,
  "number": 410,
  "symbolName": "BST_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 736,
  "number": 411,
  "symbolName": "QLS1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 737,
  "number": 412,
  "symbolName": "QLTR1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 738,
  "number": 413,
  "symbolName": "QTR1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 739,
  "number": 414,
  "symbolName": "SOTS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 740,
  "number": 415,
  "symbolName": "SREED",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 741,
  "number": 416,
  "symbolName": "SS3P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 742,
  "number": 417,
  "symbolName": "SS4P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 743,
  "number": 418,
  "symbolName": "SSA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 745,
  "number": 419,
  "symbolName": "SSAR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 746,
  "number": 420,
  "symbolName": "SSBE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 747,
  "number": 421,
  "symbolName": "SSD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 749,
  "number": 422,
  "symbolName": "SSDR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 750,
  "number": 423,
  "symbolName": "SSF",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 751,
  "number": 424,
  "symbolName": "SSMNO",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 752,
  "number": 425,
  "symbolName": "SSNE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 753,
  "number": 426,
  "symbolName": "SSNEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 754,
  "number": 427,
  "symbolName": "SSNOT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 755,
  "number": 428,
  "symbolName": "SSNOT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 756,
  "number": 429,
  "symbolName": "SSNOT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 757,
  "number": 430,
  "symbolName": "SSNOT4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 758,
  "number": 431,
  "symbolName": "SSR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 759,
  "number": 432,
  "symbolName": "SSROL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 760,
  "number": 433,
  "symbolName": "SSRR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 761,
  "number": 434,
  "symbolName": "SSRW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 762,
  "number": 435,
  "symbolName": "SSS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 763,
  "number": 436,
  "symbolName": "SSSPEED",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 764,
  "number": 437,
  "symbolName": "SSSR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 765,
  "number": 438,
  "symbolName": "SSSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 766,
  "number": 439,
  "symbolName": "SSTO",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 767,
  "number": 440,
  "symbolName": "SSXP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 768,
  "number": 441,
  "symbolName": "SSZ",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 769,
  "number": 442,
  "symbolName": "SSZ2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 770,
  "number": 443,
  "symbolName": "STRS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3619,
  "featureName": "开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 771,
  "number": 444,
  "symbolName": "BOD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 772,
  "number": 445,
  "symbolName": "BOK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 773,
  "number": 446,
  "symbolName": "BOP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 774,
  "number": 447,
  "symbolName": "BOSW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 775,
  "number": 448,
  "symbolName": "BOT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 776,
  "number": 449,
  "symbolName": "BOTA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 777,
  "number": 450,
  "symbolName": "BOT_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 778,
  "number": 451,
  "symbolName": "SCORD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 779,
  "number": 452,
  "symbolName": "SO3P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 780,
  "number": 453,
  "symbolName": "SO4P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 781,
  "number": 454,
  "symbolName": "SOA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 782,
  "number": 455,
  "symbolName": "SOAR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 783,
  "number": 456,
  "symbolName": "SOBE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 784,
  "number": 457,
  "symbolName": "SOD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 785,
  "number": 458,
  "symbolName": "SODR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 786,
  "number": 459,
  "symbolName": "SOF",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 787,
  "number": 460,
  "symbolName": "SONE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 788,
  "number": 461,
  "symbolName": "SONEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 789,
  "number": 462,
  "symbolName": "SONOT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 790,
  "number": 463,
  "symbolName": "SONOT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 791,
  "number": 464,
  "symbolName": "SONOT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 792,
  "number": 465,
  "symbolName": "SONOT4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 793,
  "number": 466,
  "symbolName": "SOR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 794,
  "number": 467,
  "symbolName": "SOROL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 795,
  "number": 468,
  "symbolName": "SORR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 796,
  "number": 469,
  "symbolName": "SORW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 797,
  "number": 470,
  "symbolName": "SOS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 798,
  "number": 471,
  "symbolName": "SOSPEED",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 799,
  "number": 472,
  "symbolName": "SOSR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 800,
  "number": 473,
  "symbolName": "SOXP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 801,
  "number": 474,
  "symbolName": "SOZ",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3657,
  "featureName": "按钮，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 802,
  "number": 475,
  "symbolName": "SOZ2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3654,
  "featureName": "开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 803,
  "number": 476,
  "symbolName": "BW3D",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 804,
  "number": 477,
  "symbolName": "BW3P",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 805,
  "number": 478,
  "symbolName": "BW3SW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 806,
  "number": 479,
  "symbolName": "BWD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 807,
  "number": 480,
  "symbolName": "BWK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 808,
  "number": 481,
  "symbolName": "BWP_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 809,
  "number": 482,
  "symbolName": "BWSW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 810,
  "number": 483,
  "symbolName": "BWT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 812,
  "number": 484,
  "symbolName": "SW2A",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 813,
  "number": 485,
  "symbolName": "SW2AR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 814,
  "number": 486,
  "symbolName": "SW2AR_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 815,
  "number": 487,
  "symbolName": "SW2A_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 816,
  "number": 488,
  "symbolName": "SW2BE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 817,
  "number": 489,
  "symbolName": "SW2BE_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 818,
  "number": 490,
  "symbolName": "SW2D",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 819,
  "number": 491,
  "symbolName": "SW2DR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 820,
  "number": 492,
  "symbolName": "SW2DR_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 821,
  "number": 493,
  "symbolName": "SW2D_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 822,
  "number": 494,
  "symbolName": "SW2F",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 823,
  "number": 495,
  "symbolName": "SW2F_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 824,
  "number": 496,
  "symbolName": "SW2G_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 825,
  "number": 497,
  "symbolName": "SW2HB_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 826,
  "number": 498,
  "symbolName": "SW2NE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 827,
  "number": 499,
  "symbolName": "SW2NEFe_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 829,
  "number": 500,
  "symbolName": "SW2NEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 830,
  "number": 501,
  "symbolName": "SW2NEM_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 831,
  "number": 502,
  "symbolName": "SW2NE_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 832,
  "number": 503,
  "symbolName": "SW2NOT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 833,
  "number": 504,
  "symbolName": "SW2NOT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 834,
  "number": 505,
  "symbolName": "SW2NOT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 835,
  "number": 506,
  "symbolName": "SW2NOT4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 837,
  "number": 507,
  "symbolName": "SW2N_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 838,
  "number": 508,
  "symbolName": "SW2PI_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 839,
  "number": 509,
  "symbolName": "SW2R",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 840,
  "number": 510,
  "symbolName": "SW2ROL_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 841,
  "number": 511,
  "symbolName": "SW2RR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 842,
  "number": 512,
  "symbolName": "SW2RR_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 843,
  "number": 513,
  "symbolName": "SW2RW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 844,
  "number": 514,
  "symbolName": "SW2R_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 845,
  "number": 515,
  "symbolName": "SW2S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 846,
  "number": 516,
  "symbolName": "SW2SPEED_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 847,
  "number": 517,
  "symbolName": "SW2SR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 848,
  "number": 518,
  "symbolName": "SW2SR_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 849,
  "number": 519,
  "symbolName": "SW2S_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 850,
  "number": 520,
  "symbolName": "SW2UHR_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 851,
  "number": 521,
  "symbolName": "SW2XP_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 852,
  "number": 522,
  "symbolName": "SW2Z",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 853,
  "number": 523,
  "symbolName": "SW2Z_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 854,
  "number": 524,
  "symbolName": "SW3A",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 855,
  "number": 525,
  "symbolName": "SW3AR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 856,
  "number": 526,
  "symbolName": "SW3BE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 857,
  "number": 527,
  "symbolName": "SW3D",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 858,
  "number": 528,
  "symbolName": "SW3DR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 859,
  "number": 529,
  "symbolName": "SW3F",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 860,
  "number": 530,
  "symbolName": "SW3NE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 861,
  "number": 531,
  "symbolName": "SW3NEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 862,
  "number": 532,
  "symbolName": "SW3NOT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 863,
  "number": 533,
  "symbolName": "SW3NOT2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 864,
  "number": 534,
  "symbolName": "SW3NOT3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 865,
  "number": 535,
  "symbolName": "SW3NOT4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 866,
  "number": 536,
  "symbolName": "SW3R",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 867,
  "number": 537,
  "symbolName": "SW3RCO",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 868,
  "number": 538,
  "symbolName": "SW3RR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 869,
  "number": 539,
  "symbolName": "SW3RW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 870,
  "number": 540,
  "symbolName": "SW3S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 871,
  "number": 541,
  "symbolName": "SW3SR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 872,
  "number": 542,
  "symbolName": "SW3Z",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3660,
  "featureName": "按钮，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 874,
  "number": 543,
  "symbolName": "SWSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3658,
  "featureName": "开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 875,
  "number": 544,
  "symbolName": "Q2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3662,
  "featureName": "开关，两极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 876,
  "number": 545,
  "symbolName": "Q22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3662,
  "featureName": "开关，两极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 877,
  "number": 546,
  "symbolName": "Q1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 878,
  "number": 547,
  "symbolName": "Q3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 879,
  "number": 548,
  "symbolName": "Q3_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 880,
  "number": 549,
  "symbolName": "QL3_6",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 881,
  "number": 550,
  "symbolName": "QL3_7ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 882,
  "number": 551,
  "symbolName": "QLTR3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 883,
  "number": 552,
  "symbolName": "QTR3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 884,
  "number": 553,
  "symbolName": "QTR3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 885,
  "number": 554,
  "symbolName": "Q4_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3665,
  "featureName": "开关，四极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 886,
  "number": 555,
  "symbolName": "Q4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3665,
  "featureName": "开关，四极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 887,
  "number": 556,
  "symbolName": "QL4_6",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3665,
  "featureName": "开关，四极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 888,
  "number": 557,
  "symbolName": "QL4_7ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3665,
  "featureName": "开关，四极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 889,
  "number": 558,
  "symbolName": "QLTR4_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3665,
  "featureName": "开关，四极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 890,
  "number": 559,
  "symbolName": "QTR4_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 2986,
  "featureName": "开关，三极常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 892,
  "number": 560,
  "symbolName": "SLS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3671,
  "featureName": "光栅，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 893,
  "number": 561,
  "symbolName": "SLS_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3671,
  "featureName": "光栅，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 894,
  "number": 562,
  "symbolName": "SLSAC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3672,
  "featureName": "光栅，发射器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 895,
  "number": 563,
  "symbolName": "SLSAC_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3672,
  "featureName": "光栅，发射器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 896,
  "number": 564,
  "symbolName": "SLSDC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3672,
  "featureName": "光栅，发射器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 897,
  "number": 565,
  "symbolName": "SLSDC_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3672,
  "featureName": "光栅，发射器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 898,
  "number": 566,
  "symbolName": "SLEDC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3673,
  "featureName": "光栅，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 900,
  "number": 567,
  "symbolName": "SLEDC_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3673,
  "featureName": "光栅，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 901,
  "number": 568,
  "symbolName": "SOLRX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3675,
  "featureName": "光栅，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 903,
  "number": 570,
  "symbolName": "SSLR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3673,
  "featureName": "光栅，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 904,
  "number": 571,
  "symbolName": "SSLRX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3673,
  "featureName": "光栅，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 906,
  "number": 572,
  "symbolName": "SOLR_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3675,
  "featureName": "光栅，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 907,
  "number": 573,
  "symbolName": "SSNS1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3677,
  "featureName": "接近开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 908,
  "number": 574,
  "symbolName": "SSNS1_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3677,
  "featureName": "接近开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 909,
  "number": 575,
  "symbolName": "SONS1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3678,
  "featureName": "接近开关，常闭触点，接触操作",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 910,
  "number": 576,
  "symbolName": "SONS1_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3678,
  "featureName": "接近开关，常闭触点，接触操作",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 911,
  "number": 577,
  "symbolName": "SONS2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3680,
  "featureName": "接近开关，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 912,
  "number": 578,
  "symbolName": "SONS2X",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3680,
  "featureName": "接近开关，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 913,
  "number": 579,
  "symbolName": "SOUS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3680,
  "featureName": "接近开关，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 914,
  "number": 580,
  "symbolName": "SOUS_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3680,
  "featureName": "接近开关，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 915,
  "number": 581,
  "symbolName": "SSNS2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3679,
  "featureName": "接近开关，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 916,
  "number": 582,
  "symbolName": "SSNS2X",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3679,
  "featureName": "接近开关，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 917,
  "number": 583,
  "symbolName": "SSUS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3679,
  "featureName": "接近开关，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 918,
  "number": 584,
  "symbolName": "SSUS_ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3679,
  "featureName": "接近开关，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 920,
  "number": 585,
  "symbolName": "SODS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3687,
  "featureName": "数字传感器，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 921,
  "number": 586,
  "symbolName": "SODSX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3687,
  "featureName": "数字传感器，常闭触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 922,
  "number": 587,
  "symbolName": "SSDS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3688,
  "featureName": "数字传感器，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 925,
  "number": 588,
  "symbolName": "SSDSX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3688,
  "featureName": "数字传感器，常开触点，带电源",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 929,
  "number": 589,
  "symbolName": "BT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3711,
  "featureName": "模拟传感器，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 930,
  "number": 590,
  "symbolName": "RNTC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3711,
  "featureName": "模拟传感器，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 931,
  "number": 591,
  "symbolName": "RPTC",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3711,
  "featureName": "模拟传感器，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 933,
  "number": 592,
  "symbolName": "SSEND",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3720,
  "featureName": "限位开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 934,
  "number": 593,
  "symbolName": "SSG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3720,
  "featureName": "限位开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 935,
  "number": 594,
  "symbolName": "SSM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3720,
  "featureName": "限位开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 936,
  "number": 595,
  "symbolName": "SSN",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3720,
  "featureName": "限位开关，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 937,
  "number": 596,
  "symbolName": "SOEND",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3721,
  "featureName": "限位开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 938,
  "number": 597,
  "symbolName": "SOG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3721,
  "featureName": "限位开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 939,
  "number": 598,
  "symbolName": "SOM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3721,
  "featureName": "限位开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 940,
  "number": 599,
  "symbolName": "SON",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3721,
  "featureName": "限位开关，常闭触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 941,
  "number": 600,
  "symbolName": "SW2END_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 942,
  "number": 601,
  "symbolName": "SW2G",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 943,
  "number": 602,
  "symbolName": "SW2M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 944,
  "number": 603,
  "symbolName": "SW2N",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 945,
  "number": 604,
  "symbolName": "SW3G",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 946,
  "number": 605,
  "symbolName": "SW3M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 947,
  "number": 606,
  "symbolName": "SW3N",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3722,
  "featureName": "限位开关，转换触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 948,
  "number": 607,
  "symbolName": "H",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 949,
  "number": 608,
  "symbolName": "HB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 950,
  "number": 609,
  "symbolName": "HG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 951,
  "number": 610,
  "symbolName": "HLED",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 952,
  "number": 611,
  "symbolName": "HRL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 953,
  "number": 612,
  "symbolName": "HT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 954,
  "number": 613,
  "symbolName": "HT1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3667,
  "featureName": "灯，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 955,
  "number": 614,
  "symbolName": "H4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3669,
  "featureName": "灯，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 956,
  "number": 615,
  "symbolName": "HLSMK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 958,
  "number": 617,
  "symbolName": "HLSP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 959,
  "number": 618,
  "symbolName": "HMIK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 962,
  "number": 619,
  "symbolName": "HP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 963,
  "number": 620,
  "symbolName": "HSI",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 964,
  "number": 621,
  "symbolName": "HSU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 965,
  "number": 622,
  "symbolName": "HU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 966,
  "number": 623,
  "symbolName": "HW",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 967,
  "number": 624,
  "symbolName": "HWSS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3726,
  "featureName": "信号设备，发声，单个",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 968,
  "number": 625,
  "symbolName": "HUH",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 969,
  "number": 626,
  "symbolName": "PA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 970,
  "number": 627,
  "symbolName": "PV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 971,
  "number": 628,
  "symbolName": "PVAR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 972,
  "number": 629,
  "symbolName": "PZAMP75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 973,
  "number": 630,
  "symbolName": "PZBSTD75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 974,
  "number": 631,
  "symbolName": "PZIMP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 975,
  "number": 632,
  "symbolName": "PZMAX75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 977,
  "number": 633,
  "symbolName": "PZVAR75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 979,
  "number": 635,
  "symbolName": "PZVARH75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 980,
  "number": 636,
  "symbolName": "PZWATT75",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 981,
  "number": 637,
  "symbolName": "PZO",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 982,
  "number": 638,
  "symbolName": "PZS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3730,
  "featureName": "指示仪表，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 983,
  "number": 639,
  "symbolName": "TS11",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3734,
  "featureName": "变压器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 984,
  "number": 640,
  "symbolName": "TS11SP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3734,
  "featureName": "变压器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 985,
  "number": 641,
  "symbolName": "TS12",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3734,
  "featureName": "变压器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 986,
  "number": 642,
  "symbolName": "TV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3734,
  "featureName": "变压器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 987,
  "number": 643,
  "symbolName": "T11",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3736,
  "featureName": "变压器，5个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 988,
  "number": 644,
  "symbolName": "TS11M1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3737,
  "featureName": "变压器，5个连接点 无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 989,
  "number": 645,
  "symbolName": "SPT3ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 990,
  "number": 646,
  "symbolName": "TS3DRDR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 991,
  "number": 647,
  "symbolName": "TS3DRST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 992,
  "number": 648,
  "symbolName": "TS3DRSTSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 993,
  "number": 649,
  "symbolName": "TS3STDR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 994,
  "number": 650,
  "symbolName": "TS3STST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 995,
  "number": 651,
  "symbolName": "TS3STSTSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3735,
  "featureName": "变压器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 996,
  "number": 652,
  "symbolName": "SPTS3ST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 997,
  "number": 653,
  "symbolName": "T3DRDR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 998,
  "number": 654,
  "symbolName": "T3DRSTSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 999,
  "number": 655,
  "symbolName": "T3DRST_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1000,
  "number": 656,
  "symbolName": "T3STDR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1001,
  "number": 657,
  "symbolName": "T3STST",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1002,
  "number": 658,
  "symbolName": "T3STSTSV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1003,
  "number": 659,
  "symbolName": "M2G",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1004,
  "number": 660,
  "symbolName": "M2GN",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1005,
  "number": 661,
  "symbolName": "M2GR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1006,
  "number": 662,
  "symbolName": "M2G_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1007,
  "number": 663,
  "symbolName": "M2G_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1008,
  "number": 664,
  "symbolName": "M2G_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1009,
  "number": 665,
  "symbolName": "M2G_VE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3751,
  "featureName": "直流电机，带外壳保护",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1010,
  "number": 666,
  "symbolName": "M2W_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3616,
  "featureName": "单线圈电机，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1011,
  "number": 667,
  "symbolName": "M2W_VE_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3747,
  "featureName": "交流电机，带外壳保护",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1012,
  "number": 668,
  "symbolName": "M2W",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3741,
  "featureName": "交流电机，带PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1013,
  "number": 669,
  "symbolName": "M2W_VE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3741,
  "featureName": "交流电机，带PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1014,
  "number": 670,
  "symbolName": "M3_STELL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3618,
  "featureName": "三相电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1015,
  "number": 671,
  "symbolName": "M3_VE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3618,
  "featureName": "三相电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1016,
  "number": 672,
  "symbolName": "MSTELL_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3746,
  "featureName": "交流电机，双向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1017,
  "number": 673,
  "symbolName": "M_STEPP_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3754,
  "featureName": "步进电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1018,
  "number": 674,
  "symbolName": "M_STEPP_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3754,
  "featureName": "步进电机",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1019,
  "number": 675,
  "symbolName": "ANT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3760,
  "featureName": "天线",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1022,
  "number": 677,
  "symbolName": "ERDE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3772,
  "featureName": "PE 设备连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1023,
  "number": 678,
  "symbolName": "ERDE1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3772,
  "featureName": "PE 设备连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1024,
  "number": 679,
  "symbolName": "ERDE2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3772,
  "featureName": "PE 设备连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1025,
  "number": 680,
  "symbolName": "FRTR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1026,
  "number": 681,
  "symbolName": "L1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1027,
  "number": 682,
  "symbolName": "LM1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1028,
  "number": 683,
  "symbolName": "LM2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1030,
  "number": 685,
  "symbolName": "L1_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1056,
  "number": 686,
  "symbolName": "XU2S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3885,
  "featureName": "插头，无PE，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1058,
  "number": 687,
  "symbolName": "XUS",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3888,
  "featureName": "插头，带PE，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1059,
  "number": 688,
  "symbolName": "XU4S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3891,
  "featureName": "插头，带PE，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1060,
  "number": 689,
  "symbolName": "XU5S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3892,
  "featureName": "插头，带PE，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1061,
  "number": 690,
  "symbolName": "XU2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3898,
  "featureName": "插座，无PE，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1067,
  "number": 691,
  "symbolName": "XU",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3901,
  "featureName": "插座，带PE，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1068,
  "number": 692,
  "symbolName": "XU4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3904,
  "featureName": "插座，带PE，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1069,
  "number": 693,
  "symbolName": "XU_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3901,
  "featureName": "插座，带PE，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1071,
  "number": 694,
  "symbolName": "XU5",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3904,
  "featureName": "插座，带PE，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1079,
  "number": 700,
  "symbolName": "SSA-Copy",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3653,
  "featureName": "按钮，常开触点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1085,
  "number": 701,
  "symbolName": "PLC_CBOX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1087,
  "number": 703,
  "symbolName": "PLC_CBOX_PLUG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1088,
  "number": 704,
  "symbolName": "PLC_CBOX_PLUG_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1089,
  "number": 705,
  "symbolName": "PLC_CBOX_PLUG_FEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1090,
  "number": 706,
  "symbolName": "PLC_CBOX_PLUG_M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1091,
  "number": 707,
  "symbolName": "PLC_CBOX_LEFT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E"
  ]
 },
 {
  "symbolId": 1093,
  "number": 708,
  "symbolName": "PLC_CBOX_LEFT_PLUG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1094,
  "number": 709,
  "symbolName": "PLC_CBOX_LEFT_PLUG_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1095,
  "number": 710,
  "symbolName": "PLC_CBOX_LEFT_PLUG_FEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1096,
  "number": 711,
  "symbolName": "PLC_CBOX_LEFT_PLUG_M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1097,
  "number": 712,
  "symbolName": "PLC_S_CBOX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1098,
  "number": 713,
  "symbolName": "PLC_S_CBOX_PLUG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1099,
  "number": 714,
  "symbolName": "PLC_S_CBOX_PLUG_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1100,
  "number": 715,
  "symbolName": "PLC_S_CBOX_PLUG_FEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1101,
  "number": 716,
  "symbolName": "PLC_S_CBOX_PLUG_M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1102,
  "number": 717,
  "symbolName": "PLC_S_CBOX_LEFT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1103,
  "number": 718,
  "symbolName": "PLC_S_CBOX_LEFT_PLUG",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1104,
  "number": 719,
  "symbolName": "PLC_S_CBOX_LEFT_PLUG_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1105,
  "number": 720,
  "symbolName": "PLC_S_CBOX_LEFT_PLUG_FEM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1106,
  "number": 721,
  "symbolName": "PLC_S_CBOX_LEFT_PLUG_M",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1114,
  "number": 722,
  "symbolName": "EH2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4120,
  "featureName": "灯，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1115,
  "number": 723,
  "symbolName": "EH3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4120,
  "featureName": "灯，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1116,
  "number": 724,
  "symbolName": "EHX2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4120,
  "featureName": "灯，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1117,
  "number": 725,
  "symbolName": "EHX1_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4120,
  "featureName": "灯，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1118,
  "number": 726,
  "symbolName": "RE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4127,
  "featureName": "加热器，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1119,
  "number": 727,
  "symbolName": "RE_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4127,
  "featureName": "加热器，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1181,
  "number": 728,
  "symbolName": "QL3_7",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1182,
  "number": 729,
  "symbolName": "QL3_8",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3614,
  "featureName": "电机保护开关,三极",
  "variants": [
   "A",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H",
   "B"
  ]
 },
 {
  "symbolId": 1194,
  "number": 730,
  "symbolName": "G22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4135,
  "featureName": "整流器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1208,
  "number": 731,
  "symbolName": "G23",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4138,
  "featureName": "整流器，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1209,
  "number": 732,
  "symbolName": "G32",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4138,
  "featureName": "整流器，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1220,
  "number": 733,
  "symbolName": "G33",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4140,
  "featureName": "整流器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1221,
  "number": 734,
  "symbolName": "GBOX22",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4135,
  "featureName": "整流器，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1222,
  "number": 735,
  "symbolName": "GBOX23",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4138,
  "featureName": "整流器，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1223,
  "number": 736,
  "symbolName": "GBOX32",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4138,
  "featureName": "整流器，5个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1224,
  "number": 737,
  "symbolName": "GBOX33",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4140,
  "featureName": "整流器，6个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1233,
  "number": 739,
  "symbolName": "TS11M11",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3739,
  "featureName": "变压器，7个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1250,
  "number": 740,
  "symbolName": "R",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1251,
  "number": 741,
  "symbolName": "RA",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1252,
  "number": 742,
  "symbolName": "RCK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1253,
  "number": 743,
  "symbolName": "RCP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1254,
  "number": 744,
  "symbolName": "RF",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1255,
  "number": 745,
  "symbolName": "RP1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1256,
  "number": 746,
  "symbolName": "RP3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1257,
  "number": 747,
  "symbolName": "RST1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1258,
  "number": 748,
  "symbolName": "RST2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1259,
  "number": 749,
  "symbolName": "RV",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4063,
  "featureName": "电阻，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1260,
  "number": 750,
  "symbolName": "RP2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4062,
  "featureName": "电阻，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1261,
  "number": 751,
  "symbolName": "RP4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4062,
  "featureName": "电阻，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1262,
  "number": 752,
  "symbolName": "RM",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4142,
  "featureName": "电阻，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1263,
  "number": 753,
  "symbolName": "RM1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4142,
  "featureName": "电阻，4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1386,
  "number": 754,
  "symbolName": "BAT",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3989,
  "featureName": "电压源，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1387,
  "number": 755,
  "symbolName": "G2GNR",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3987,
  "featureName": "发电机，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 2073,
  "number": 758,
  "symbolName": "Y1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4099,
  "featureName": "阀，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 2191,
  "number": 759,
  "symbolName": "TV1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3736,
  "featureName": "变压器，5个连接点 有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 4203,
  "number": 760,
  "symbolName": "A3FILTER",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3994,
  "featureName": "变频器，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 4209,
  "number": 761,
  "symbolName": "LSW1C",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3994,
  "featureName": "变频器，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20490,
  "number": 762,
  "symbolName": "C",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20491,
  "number": 763,
  "symbolName": "C4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20492,
  "number": 764,
  "symbolName": "C5",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20493,
  "number": 765,
  "symbolName": "C6",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20495,
  "number": 766,
  "symbolName": "C3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20496,
  "number": 767,
  "symbolName": "CU_MSP",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4061,
  "featureName": "电容器，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20497,
  "number": 768,
  "symbolName": "LSW1B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3994,
  "featureName": "变频器，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 20498,
  "number": 769,
  "symbolName": "LSW1A",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3994,
  "featureName": "变频器，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 92584,
  "number": 771,
  "symbolName": "V",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4035,
  "featureName": "半导体，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 92585,
  "number": 772,
  "symbolName": "VZ",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4035,
  "featureName": "半导体，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 92586,
  "number": 773,
  "symbolName": "VTHY3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4036,
  "featureName": "半导体，3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 92587,
  "number": 774,
  "symbolName": "PHD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4035,
  "featureName": "半导体，2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 106863,
  "number": 776,
  "symbolName": "M2M_2STB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 119466,
  "number": 777,
  "symbolName": "ASTD_100",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4173,
  "featureName": "图形",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 120923,
  "number": 778,
  "symbolName": "AFILTER",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3994,
  "featureName": "变频器，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 164780,
  "number": 779,
  "symbolName": "FAH4-Copy",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3612,
  "featureName": "四极断路器",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 223277,
  "number": 780,
  "symbolName": "X13_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3858,
  "featureName": "端子，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 223279,
  "number": 781,
  "symbolName": "X19_B",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3858,
  "featureName": "端子，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 246193,
  "number": 782,
  "symbolName": "LMV1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 3774,
  "featureName": "电感，单相",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251920,
  "number": 783,
  "symbolName": "M2S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251921,
  "number": 784,
  "symbolName": "M2W_2T",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251922,
  "number": 785,
  "symbolName": "M2YD",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251923,
  "number": 786,
  "symbolName": "M2YD_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251924,
  "number": 787,
  "symbolName": "M3S",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251925,
  "number": 788,
  "symbolName": "M3_1STB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251926,
  "number": 789,
  "symbolName": "M3_1T",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251927,
  "number": 790,
  "symbolName": "M6",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251928,
  "number": 791,
  "symbolName": "M6SCHL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251929,
  "number": 792,
  "symbolName": "M6SCHL_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251930,
  "number": 793,
  "symbolName": "M6_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251938,
  "number": 794,
  "symbolName": "M6_1STB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251941,
  "number": 795,
  "symbolName": "M6_1T",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251942,
  "number": 796,
  "symbolName": "M9SCHL",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251943,
  "number": 797,
  "symbolName": "M9SCHL_T",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 251944,
  "number": 798,
  "symbolName": "M9_2STB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4447,
  "featureName": "电机，带PE，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298841,
  "number": 799,
  "symbolName": "Y11",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4099,
  "featureName": "阀，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298842,
  "number": 800,
  "symbolName": "Y11X",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4099,
  "featureName": "阀，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298843,
  "number": 801,
  "symbolName": "YX",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4099,
  "featureName": "阀，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298844,
  "number": 802,
  "symbolName": "Y1PE",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4096,
  "featureName": "阀，3个连接点，有PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298845,
  "number": 803,
  "symbolName": "Y2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298846,
  "number": 804,
  "symbolName": "Y2X",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298847,
  "number": 805,
  "symbolName": "Y_2Y_1",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298848,
  "number": 806,
  "symbolName": "Y_2Y_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298849,
  "number": 807,
  "symbolName": "Y_2Y_3",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298850,
  "number": 808,
  "symbolName": "Y_2Y_4",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4100,
  "featureName": "阀，可变",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298851,
  "number": 809,
  "symbolName": "YB",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4094,
  "featureName": "闸，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298852,
  "number": 810,
  "symbolName": "YB3_2",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4092,
  "featureName": "闸，3个连接点，无PE",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 298853,
  "number": 811,
  "symbolName": "YK",
  "symbolLibraryName": "IEC_SYS_Symbol",
  "featureId": 4089,
  "featureName": "耦合器，单向",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 137,
  "number": 1,
  "symbolName": "PCP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3382,
  "featureName": "电位连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1543,
  "number": 1,
  "symbolName": "SLST",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4153,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 138,
  "number": 2,
  "symbolName": "BP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3389,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1544,
  "number": 2,
  "symbolName": "COST",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4151,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 140,
  "number": 3,
  "symbolName": "CO",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3392,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1545,
  "number": 3,
  "symbolName": "TST",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4155,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 141,
  "number": 4,
  "symbolName": "TLRU",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3393,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 1546,
  "number": 4,
  "symbolName": "TS",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4155,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 1547,
  "number": 5,
  "symbolName": "CRST",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4157,
  "featureName": "4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 143,
  "number": 6,
  "symbolName": "BR",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3395,
  "featureName": "4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 144,
  "number": 7,
  "symbolName": "CR",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3398,
  "featureName": "4个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D",
   "E",
   "F",
   "G",
   "H"
  ]
 },
 {
  "symbolId": 145,
  "number": 8,
  "symbolName": "TLRO",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3393,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 146,
  "number": 9,
  "symbolName": "TOUL",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3393,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 147,
  "number": 10,
  "symbolName": "CRL",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3399,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B"
  ]
 },
 {
  "symbolId": 160,
  "number": 12,
  "symbolName": "DCP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3420,
  "featureName": "设备连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 161,
  "number": 13,
  "symbolName": "DCP2",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3421,
  "featureName": "设备连接点,2 个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 162,
  "number": 14,
  "symbolName": "BCP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3424,
  "featureName": "母线连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 163,
  "number": 15,
  "symbolName": "DC",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3413,
  "featureName": "黑盒",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 164,
  "number": 16,
  "symbolName": "SC",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3427,
  "featureName": "结构盒",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 166,
  "number": 18,
  "symbolName": "PDP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3431,
  "featureName": "电位定义点",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 176,
  "number": 21,
  "symbolName": "CDP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3429,
  "featureName": "芯线/导线",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 185,
  "number": 22,
  "symbolName": "SH",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3763,
  "featureName": "屏蔽，电缆定义",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 186,
  "number": 23,
  "symbolName": "CABDL",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3764,
  "featureName": "电缆定义",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 191,
  "number": 24,
  "symbolName": "PHSDL",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3770,
  "featureName": "并联相间母线",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 212,
  "number": 25,
  "symbolName": "TOUR",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3393,
  "featureName": "3个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 303,
  "number": 26,
  "symbolName": "PLCC",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3486,
  "featureName": "PLC盒子",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 310,
  "number": 27,
  "symbolName": "PLCCP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3488,
  "featureName": "PLC 连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 314,
  "number": 28,
  "symbolName": "NWB1CPPOJIC",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3496,
  "featureName": "网络电缆连接点/总线电缆连接点, 常规",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 },
 {
  "symbolId": 533,
  "number": 29,
  "symbolName": "PAN",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3625,
  "featureName": "安装板",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 1082,
  "number": 32,
  "symbolName": "TDEF",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3910,
  "featureName": "端子排定义",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 1083,
  "number": 33,
  "symbolName": "PDEF",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3913,
  "featureName": "插头定义，公插针和母插针",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 1084,
  "number": 34,
  "symbolName": "ADP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3932,
  "featureName": "部件定义",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 1902,
  "number": 44,
  "symbolName": "PAN",
  "symbolLibraryName": "SPECIAL",
  "featureId": 3625,
  "featureName": "安装板",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 1991,
  "number": 45,
  "symbolName": "ACBP",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4166,
  "featureName": "2个连接点",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 2252,
  "number": 47,
  "symbolName": "BBDEF",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4170,
  "featureName": "母线",
  "variants": [
   "A"
  ]
 },
 {
  "symbolId": 32464,
  "number": 50,
  "symbolName": "LBR",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4446,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B"
  ]
 },
 {
  "symbolId": 32465,
  "number": 51,
  "symbolName": "LBRL",
  "symbolLibraryName": "SPECIAL",
  "featureId": 4446,
  "featureName": "2个连接点",
  "variants": [
   "A",
   "B",
   "C",
   "D"
  ]
 }
]

/** `库名;号` 有歧义的键（5 组）——查询必须消歧 */
export const AMBIGUOUS_NUMBER_KEYS: readonly string[] = [
 "IEC_SYS_Symbol;50",
 "SPECIAL;1",
 "SPECIAL;2",
 "SPECIAL;3",
 "SPECIAL;4"
]
