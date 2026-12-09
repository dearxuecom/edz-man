/**
 * 本文件由脚本生成，请勿手改。
 *
 * 生成方式：`.scratch/gen-feature-map.mjs` + `.scratch/emit-feature-map.mjs`
 * 数据来源：
 * - 功能树 `cad/api/feature/list-feature-tree`（1419 节点，4 根）
 * - 符号库 `cad/api/symbol/list-symbol-brief`（IEC_SYS_Symbol id=18，725 符号）
 *
 * 不变量：
 * 1. 所有 `featureDefinition` 名在系统功能树**全树（含非叶节点）唯一**
 *    —— `qHe` 对不存在/重名直接 throw。
 * 2. `featurePath` 自根到叶**直接取自实测树**，未手写
 *    —— `Dhe`/`_he` 按名称逐层大小写不敏感匹配。
 * 3. `symbolName` 为空表示该功能定义在 IEC 系统库无符号，
 *    只写 `featureDefinition` 走 `qHe` 路径。
 * 4. `approximate: true` 表示语义近似，mapper 记 `FEATURE_APPROX` 诊断。
 */

export interface RawFeatureTarget {
  featureDefinition: string
  featurePath: string[]
  symbolName: string
  symbolLibraryName: string
  leaf: boolean
  featureId: number
  symbolId: number
  approximate?: boolean
}

export interface RawKeywordRule {
  id: string
  keywords: string[]
  byPoleCount: Record<string, RawFeatureTarget>
  default: RawFeatureTarget
}

export const KIND_TARGETS: Record<string, RawFeatureTarget> = {
  "Coil": {
    "featureDefinition": "线圈,常规",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "线圈",
      "线圈,2个连接点",
      "线圈,常规"
    ],
    "symbolName": "KP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3511,
    "symbolId": 327,
    "leaf": true,
    "approximate": false
  },
  "MainContact": {
    "featureDefinition": "常开触点,主触点",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常开触点",
      "常开触点，2个连接点",
      "常开触点,主触点"
    ],
    "symbolName": "SL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3437,
    "symbolId": 397,
    "leaf": true,
    "approximate": false
  },
  "MainContacts3": {
    "featureDefinition": "三极常开触点",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常开触点",
      "三极常开触点，6个连接点",
      "三极常开触点"
    ],
    "symbolName": "SL3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3551,
    "symbolId": 417,
    "leaf": true,
    "approximate": false
  },
  "MainContacts4": {
    "featureDefinition": "开关，四极常开触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "开关/按钮",
      "四极开关/按钮，8个连接点",
      "开关，四极常开触点"
    ],
    "symbolName": "Q4_1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3665,
    "symbolId": 885,
    "leaf": true,
    "approximate": true
  },
  "No": {
    "featureDefinition": "常开触点,辅助触点",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常开触点",
      "常开触点，2个连接点",
      "常开触点,辅助触点"
    ],
    "symbolName": "O_EL",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3543,
    "symbolId": 395,
    "leaf": true,
    "approximate": false
  },
  "Nc": {
    "featureDefinition": "常闭触点,辅助触点",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常闭触点",
      "常闭触点，2个连接点",
      "常闭触点,辅助触点"
    ],
    "symbolName": "O",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3566,
    "symbolId": 419,
    "leaf": true,
    "approximate": false
  },
  "Changeover": {
    "featureDefinition": "转换触点,辅助触点",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "转换触点",
      "转换触点,3个连接点",
      "转换触点,辅助触点"
    ],
    "symbolName": "W2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3582,
    "symbolId": 454,
    "leaf": true,
    "approximate": false
  },
  "NoOnDelay": {
    "featureDefinition": "常开触点,闭合延时",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常开触点",
      "常开触点，2个连接点",
      "常开触点,闭合延时"
    ],
    "symbolName": "SSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3545,
    "symbolId": 406,
    "leaf": true,
    "approximate": false
  },
  "NcOnDelay": {
    "featureDefinition": "常闭触点,闭合延时",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常闭触点",
      "常闭触点，2个连接点",
      "常闭触点,闭合延时"
    ],
    "symbolName": "OSV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3568,
    "symbolId": 428,
    "leaf": true,
    "approximate": false
  },
  "NoOffDelay": {
    "featureDefinition": "常开触点,断开延时",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常开触点",
      "常开触点，2个连接点",
      "常开触点,断开延时"
    ],
    "symbolName": "SOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3536,
    "symbolId": 402,
    "leaf": true,
    "approximate": false
  },
  "NcOffDelay": {
    "featureDefinition": "常闭触点,断开延时",
    "featurePath": [
      "电气工程",
      "线圈，触点和保护电路",
      "常闭触点",
      "常闭触点，2个连接点",
      "常闭触点,断开延时"
    ],
    "symbolName": "OOV",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3559,
    "symbolId": 424,
    "leaf": true,
    "approximate": false
  },
  "PushbuttonNo": {
    "featureDefinition": "按钮，常开触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "开关/按钮",
      "开关/按钮，常开触点，2个连接点",
      "按钮，常开触点"
    ],
    "symbolName": "SSA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3653,
    "symbolId": 743,
    "leaf": true,
    "approximate": false
  },
  "PushbuttonNc": {
    "featureDefinition": "按钮，常闭触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "开关/按钮",
      "开关/按钮，常闭触点，2个连接点",
      "按钮，常闭触点"
    ],
    "symbolName": "SOA",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3657,
    "symbolId": 781,
    "leaf": true,
    "approximate": false
  },
  "SwitchNo": {
    "featureDefinition": "开关，常开触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "开关/按钮",
      "开关/按钮，常开触点，2个连接点",
      "开关，常开触点"
    ],
    "symbolName": "BSD",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3619,
    "symbolId": 729,
    "leaf": true,
    "approximate": false
  },
  "SwitchNc": {
    "featureDefinition": "开关，常闭触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "开关/按钮",
      "开关/按钮，常闭触点，2个连接点",
      "开关，常闭触点"
    ],
    "symbolName": "SOTS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3654,
    "symbolId": 739,
    "leaf": true,
    "approximate": false
  },
  "Disconnector3": {
    "featureDefinition": "三极安全开关",
    "featurePath": [
      "电气工程",
      "安全设备",
      "安全开关",
      "安全开关，6连接点",
      "三极安全开关"
    ],
    "symbolName": "QL3_2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3640,
    "symbolId": 684,
    "leaf": true,
    "approximate": false
  },
  "Sensor": {
    "featureDefinition": "数字传感器，常开触点，带电源",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "数字传感器，常规",
      "数字传感器，3个连接点",
      "数字传感器，常开触点，带电源"
    ],
    "symbolName": "SSDS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3688,
    "symbolId": 922,
    "leaf": true,
    "approximate": false
  },
  "SensorNc": {
    "featureDefinition": "数字传感器，常闭触点，带电源",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "数字传感器，常规",
      "数字传感器，3个连接点",
      "数字传感器，常闭触点，带电源"
    ],
    "symbolName": "SODS",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3687,
    "symbolId": 920,
    "leaf": true,
    "approximate": false
  },
  "Transmitter": {
    "featureDefinition": "测量变送器，可变",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "变频器",
      "变频器，可变",
      "测量变送器，可变"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4000,
    "symbolId": 0,
    "leaf": true,
    "approximate": false
  },
  "Thermistor": {
    "featureDefinition": "数字温度传感器，常开触点",
    "featurePath": [
      "电气工程",
      "传感器，开关和按钮",
      "数字传感器，常规",
      "数字传感器，常开触点，2个连接点",
      "数字温度传感器，常开触点"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3700,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "Breaker1": {
    "featureDefinition": "断路器",
    "featurePath": [
      "电气工程",
      "安全设备",
      "断路器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3210,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "Breaker2": {
    "featureDefinition": "断路器",
    "featurePath": [
      "电气工程",
      "安全设备",
      "断路器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3210,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "Breaker3": {
    "featureDefinition": "断路器",
    "featurePath": [
      "电气工程",
      "安全设备",
      "断路器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3210,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "Breaker4": {
    "featureDefinition": "断路器",
    "featurePath": [
      "电气工程",
      "安全设备",
      "断路器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3210,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "ResidualCurrent": {
    "featureDefinition": "电流型漏电断路器,两极",
    "featurePath": [
      "电气工程",
      "安全设备",
      "漏电电流型断路器",
      "电流型漏电断路器，4个连接点",
      "电流型漏电断路器,两极"
    ],
    "symbolName": "FILS_02_01",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3633,
    "symbolId": 651,
    "leaf": true,
    "approximate": false
  },
  "MotorProtection": {
    "featureDefinition": "电机保护开关,三极",
    "featurePath": [
      "电气工程",
      "安全设备",
      "电机保护开关",
      "电机保护开关，6个连接点",
      "电机保护开关,三极"
    ],
    "symbolName": "QL3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3614,
    "symbolId": 524,
    "leaf": true,
    "approximate": false
  },
  "Overload": {
    "featureDefinition": "三极过热释放(双金属片式继电器)",
    "featurePath": [
      "电气工程",
      "安全设备",
      "热过载继电器",
      "散热，6个连接点",
      "三极过热释放(双金属片式继电器)"
    ],
    "symbolName": "FT3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3630,
    "symbolId": 649,
    "leaf": true,
    "approximate": false
  },
  "Fuse": {
    "featureDefinition": "单极熔断器式隔离开关",
    "featurePath": [
      "电气工程",
      "安全设备",
      "熔断器",
      "单相安全熔断器",
      "单极熔断器式隔离开关"
    ],
    "symbolName": "FLTR1",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3548,
    "symbolId": 368,
    "leaf": true,
    "approximate": false
  },
  "Fuse3": {
    "featureDefinition": "三极熔断器",
    "featurePath": [
      "电气工程",
      "安全设备",
      "熔断器",
      "三极断熔器",
      "三极熔断器"
    ],
    "symbolName": "F3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3598,
    "symbolId": 497,
    "leaf": true,
    "approximate": false
  },
  "SurgeProtection": {
    "featureDefinition": "避雷器，单极",
    "featurePath": [
      "电气工程",
      "安全设备",
      "避雷器",
      "避雷器，2个连接点",
      "避雷器，单极"
    ],
    "symbolName": "USP",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3642,
    "symbolId": 725,
    "leaf": true,
    "approximate": false
  },
  "Motor3": {
    "featureDefinition": "三相电机",
    "featurePath": [
      "电气工程",
      "耗电设备（电机，加热器，灯）",
      "电机",
      "带有PE的电机 ，4个连接点",
      "三相电机"
    ],
    "symbolName": "M3",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3618,
    "symbolId": 530,
    "leaf": true,
    "approximate": false
  },
  "Motor1": {
    "featureDefinition": "交流电机，带PE",
    "featurePath": [
      "电气工程",
      "耗电设备（电机，加热器，灯）",
      "电机",
      "带有PE的电机 ，3个连接点",
      "交流电机，带PE"
    ],
    "symbolName": "M2W",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3741,
    "symbolId": 1012,
    "leaf": true,
    "approximate": false
  },
  "MotorDc": {
    "featureDefinition": "单线圈电机，无PE",
    "featurePath": [
      "电气工程",
      "耗电设备（电机，加热器，灯）",
      "电机",
      "无PE和绕组的电机,2个连接点",
      "单线圈电机，无PE"
    ],
    "symbolName": "M2AIR",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3616,
    "symbolId": 528,
    "leaf": true,
    "approximate": false
  },
  "FrequencyConverter": {
    "featureDefinition": "变频器，常规，可变",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "变频器",
      "变频器，可变",
      "变频器，常规，可变"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3995,
    "symbolId": 0,
    "leaf": true,
    "approximate": false
  },
  "SoftStarter": {
    "featureDefinition": "变频器，常规，可变",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "变频器",
      "变频器，可变",
      "变频器，常规，可变"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3995,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "Heater": {
    "featureDefinition": "加热器，带PE，可变",
    "featurePath": [
      "电气工程",
      "耗电设备（电机，加热器，灯）",
      "加热器",
      "加热器，可变",
      "加热器，带PE，可变"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4131,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "SocketOutlet": {
    "featureDefinition": "插座，无PE，2个连接点",
    "featurePath": [
      "电气工程",
      "端子和插头",
      "插座",
      "插座，2个连接点",
      "插座，无PE，2个连接点"
    ],
    "symbolName": "XU2",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3898,
    "symbolId": 1061,
    "leaf": true,
    "approximate": false
  },
  "Signal": {
    "featureDefinition": "灯，常规，3个连接点",
    "featurePath": [
      "电气工程",
      "信号设备，发光和发声",
      "信号灯",
      "灯，3个连接点",
      "灯，常规，3个连接点"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3670,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "Meter": {
    "featureDefinition": "指示仪表，常规，2个连接点",
    "featurePath": [
      "电气工程",
      "信号设备，发光和发声",
      "指示仪表",
      "指示仪表，2个连接点",
      "指示仪表，常规，2个连接点"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3731,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "PowerSupply": {
    "featureDefinition": "整流器",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "整流器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3174,
    "symbolId": 0,
    "leaf": false,
    "approximate": true
  },
  "Transformer": {
    "featureDefinition": "变压器，5个连接点 有PE",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "变压器",
      "变压器，5个连接点",
      "变压器，5个连接点 有PE"
    ],
    "symbolName": "T11",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3736,
    "symbolId": 987,
    "leaf": true,
    "approximate": false
  },
  "CurrentTransformer": {
    "featureDefinition": "变压器",
    "featurePath": [
      "电气工程",
      "变频器，变压器和整流器",
      "变压器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3172,
    "symbolId": 0,
    "leaf": false,
    "approximate": true
  },
  "Battery": {
    "featureDefinition": "电压源",
    "featurePath": [
      "电气工程",
      "电压源和发电机",
      "电压源"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3298,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "PvGenerator": {
    "featureDefinition": "发电机",
    "featurePath": [
      "电气工程",
      "电压源和发电机",
      "发电机"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3297,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "Terminal": {
    "featureDefinition": "端子，常规，2个连接点",
    "featurePath": [
      "电气工程",
      "端子和插头",
      "端子",
      "端子,2个连接点",
      "端子，常规，2个连接点"
    ],
    "symbolName": "X2_NB",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3450,
    "symbolId": 215,
    "leaf": true,
    "approximate": false
  },
  "PlcInput": {
    "featureDefinition": "PLC 连接点, 常规",
    "featurePath": [
      "电气工程",
      "PLC/总线",
      "PLC连接点",
      "PLC连接点，I/O，1连接",
      "PLC 连接点, 常规"
    ],
    "symbolName": "PLC_CBOX_CON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3488,
    "symbolId": 315,
    "leaf": true,
    "approximate": false
  },
  "PlcOutput": {
    "featureDefinition": "PLC 连接点, 常规",
    "featurePath": [
      "电气工程",
      "PLC/总线",
      "PLC连接点",
      "PLC连接点，I/O，1连接",
      "PLC 连接点, 常规"
    ],
    "symbolName": "PLC_CBOX_CON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3488,
    "symbolId": 315,
    "leaf": true,
    "approximate": false
  },
  "PlcAnalogInput": {
    "featureDefinition": "PLC 连接点, 常规",
    "featurePath": [
      "电气工程",
      "PLC/总线",
      "PLC连接点",
      "PLC连接点，I/O，1连接",
      "PLC 连接点, 常规"
    ],
    "symbolName": "PLC_CBOX_CON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3488,
    "symbolId": 315,
    "leaf": true,
    "approximate": false
  },
  "PlcAnalogOutput": {
    "featureDefinition": "PLC 连接点, 常规",
    "featurePath": [
      "电气工程",
      "PLC/总线",
      "PLC连接点",
      "PLC连接点，I/O，1连接",
      "PLC 连接点, 常规"
    ],
    "symbolName": "PLC_CBOX_CON",
    "symbolLibraryName": "IEC_SYS_Symbol",
    "featureId": 3488,
    "symbolId": 315,
    "leaf": true,
    "approximate": false
  },
  "Valve": {
    "featureDefinition": "阀，常规，3个连接点",
    "featurePath": [
      "电气工程",
      "阀，闸和耦合器",
      "阀",
      "阀，3个连接点",
      "阀，常规，3个连接点"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4098,
    "symbolId": 0,
    "leaf": true,
    "approximate": false
  },
  "Actuator": {
    "featureDefinition": "执行器",
    "featurePath": [
      "流体",
      "执行器，加热器和热交换器",
      "执行器"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4211,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "DirectionalValve": {
    "featureDefinition": "阀，常规，3个连接点",
    "featurePath": [
      "电气工程",
      "阀，闸和耦合器",
      "阀",
      "阀，3个连接点",
      "阀，常规，3个连接点"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4098,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  },
  "Cylinder": {
    "featureDefinition": "气缸",
    "featurePath": [
      "流体",
      "执行器，加热器和热交换器",
      "气缸"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4212,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "Pump": {
    "featureDefinition": "泵",
    "featurePath": [
      "流体",
      "泵和压力增强器",
      "泵"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4215,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "FluidComponent": {
    "featureDefinition": "流体",
    "featurePath": [
      "流体"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 4185,
    "symbolId": 0,
    "leaf": false,
    "approximate": false
  },
  "PlugPin": {
    "featureDefinition": "插针，常规",
    "featurePath": [
      "电气工程",
      "端子和插头",
      "插针",
      "插针，2个连接点",
      "插针，常规"
    ],
    "symbolName": "",
    "symbolLibraryName": "",
    "featureId": 3866,
    "symbolId": 0,
    "leaf": true,
    "approximate": true
  }
}

export const KEYWORD_TARGETS: RawKeywordRule[] = [
  {
    "id": "overunder",
    "keywords": [
      "过欠压",
      "过/欠压",
      "过压欠压",
      "over/undervoltage",
      "over and undervoltage",
      "over- and undervoltage",
      "overvoltage and undervoltage",
      "undervoltage and overvoltage",
      "over/under voltage",
      "überspannung und unterspannung",
      "über- und unterspannung"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "过压脱扣,2 个连接点",
      "featurePath": [
        "电气工程",
        "安全设备",
        "电压型漏电断路器",
        "电压型漏电断路器,2个连接点",
        "过压脱扣,2 个连接点"
      ],
      "symbolName": "KUB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3636,
      "symbolId": 659,
      "leaf": true,
      "approximate": true
    }
  },
  {
    "id": "shunt",
    "keywords": [
      "分励",
      "shunt"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "线圈,主回路分断",
      "featurePath": [
        "电气工程",
        "线圈，触点和保护电路",
        "线圈",
        "线圈,2个连接点",
        "线圈,主回路分断"
      ],
      "symbolName": "K",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3435,
      "symbolId": 325,
      "leaf": true,
      "approximate": true
    }
  },
  {
    "id": "under",
    "keywords": [
      "欠电压",
      "欠压",
      "undervoltage",
      "under voltage"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "欠压脱扣,2 个连接点",
      "featurePath": [
        "电气工程",
        "安全设备",
        "电压型漏电断路器",
        "电压型漏电断路器,2个连接点",
        "欠压脱扣,2 个连接点"
      ],
      "symbolName": "KUN",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3637,
      "symbolId": 660,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "over",
    "keywords": [
      "过电压",
      "过压",
      "overvoltage",
      "over voltage"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "过压脱扣,2 个连接点",
      "featurePath": [
        "电气工程",
        "安全设备",
        "电压型漏电断路器",
        "电压型漏电断路器,2个连接点",
        "过压脱扣,2 个连接点"
      ],
      "symbolName": "KUB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3636,
      "symbolId": 659,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "busbar",
    "keywords": [
      "汇流排",
      "母排",
      "母线",
      "busbar"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "并联相间母线",
      "featurePath": [
        "电气工程",
        "电气工程的特殊功能",
        "并联相间母线定义",
        "并联相间母线定义",
        "并联相间母线"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3770,
      "symbolId": 0,
      "leaf": true,
      "approximate": true
    }
  },
  {
    "id": "mech",
    "keywords": [
      "挂锁",
      "手柄锁定",
      "锁定机构",
      "旋转操作手柄",
      "操作手柄",
      "旋转手柄",
      "padlock",
      "padlocking",
      "handle lock",
      "locking mechanism",
      "rotary operating handle",
      "operating handle",
      "rotary handle",
      "drehantrieb",
      "hängeschloss",
      "verriegelung"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "系统附件",
      "featurePath": [
        "机械",
        "系统附件"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3622,
      "symbolId": 0,
      "leaf": false,
      "approximate": true
    }
  },
  {
    "id": "aux",
    "keywords": [
      "辅助触点",
      "auxiliary contact"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "常开触点,辅助触点",
      "featurePath": [
        "电气工程",
        "线圈，触点和保护电路",
        "常开触点",
        "常开触点，2个连接点",
        "常开触点,辅助触点"
      ],
      "symbolName": "O_EL",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3543,
      "symbolId": 395,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "alarm",
    "keywords": [
      "故障信号",
      "信号触点",
      "报警触点",
      "fault signal",
      "signal contact",
      "alarm contact",
      "fault contact",
      "störmeldung",
      "meldekontakt"
    ],
    "byPoleCount": {},
    "default": {
      "featureDefinition": "转换触点,辅助触点",
      "featurePath": [
        "电气工程",
        "线圈，触点和保护电路",
        "转换触点",
        "转换触点,3个连接点",
        "转换触点,辅助触点"
      ],
      "symbolName": "W2",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3582,
      "symbolId": 454,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "breaker",
    "keywords": [
      "小型断路器",
      "微型断路器",
      "断路器",
      "MCB",
      "circuit breaker"
    ],
    "byPoleCount": {
      "1": {
        "featureDefinition": "断路器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "断路器"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3210,
        "symbolId": 0,
        "leaf": false,
        "approximate": false
      },
      "2": {
        "featureDefinition": "断路器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "断路器"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3210,
        "symbolId": 0,
        "leaf": false,
        "approximate": false
      },
      "3": {
        "featureDefinition": "断路器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "断路器"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3210,
        "symbolId": 0,
        "leaf": false,
        "approximate": false
      },
      "4": {
        "featureDefinition": "断路器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "断路器"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3210,
        "symbolId": 0,
        "leaf": false,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "断路器",
      "featurePath": [
        "电气工程",
        "安全设备",
        "断路器"
      ],
      "symbolName": "",
      "symbolLibraryName": "",
      "featureId": 3210,
      "symbolId": 0,
      "leaf": false,
      "approximate": false
    }
  },
  {
    "id": "rcd",
    "keywords": [
      "漏电",
      "剩余电流",
      "RCD",
      "RCBO"
    ],
    "byPoleCount": {
      "2": {
        "featureDefinition": "电流型漏电断路器,两极",
        "featurePath": [
          "电气工程",
          "安全设备",
          "漏电电流型断路器",
          "电流型漏电断路器，4个连接点",
          "电流型漏电断路器,两极"
        ],
        "symbolName": "FILS_02_01",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3633,
        "symbolId": 651,
        "leaf": true,
        "approximate": false
      },
      "3": {
        "featureDefinition": "电流型漏电断路器,三极",
        "featurePath": [
          "电气工程",
          "安全设备",
          "漏电电流型断路器",
          "电流型漏电断路器，6个连接点",
          "电流型漏电断路器,三极"
        ],
        "symbolName": "",
        "symbolLibraryName": "",
        "featureId": 3634,
        "symbolId": 0,
        "leaf": true,
        "approximate": false
      },
      "4": {
        "featureDefinition": "电流型漏电断路器,四极",
        "featurePath": [
          "电气工程",
          "安全设备",
          "漏电电流型断路器",
          "电流型漏电断路器，8个连接点",
          "电流型漏电断路器,四极"
        ],
        "symbolName": "FI_4_01",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3635,
        "symbolId": 656,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "电流型漏电断路器,两极",
      "featurePath": [
        "电气工程",
        "安全设备",
        "漏电电流型断路器",
        "电流型漏电断路器，4个连接点",
        "电流型漏电断路器,两极"
      ],
      "symbolName": "FILS_02_01",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3633,
      "symbolId": 651,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "overload",
    "keywords": [
      "热过载",
      "过载继电器",
      "overload"
    ],
    "byPoleCount": {
      "1": {
        "featureDefinition": "单极过热释放（双金属片式继电器）",
        "featurePath": [
          "电气工程",
          "安全设备",
          "热过载继电器",
          "散热，2个连接点",
          "单极过热释放（双金属片式继电器）"
        ],
        "symbolName": "FT1",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3628,
        "symbolId": 647,
        "leaf": true,
        "approximate": false
      },
      "2": {
        "featureDefinition": "两极过热释放（双金属片式继电器）",
        "featurePath": [
          "电气工程",
          "安全设备",
          "热过载继电器",
          "散热，4个连接点",
          "两极过热释放（双金属片式继电器）"
        ],
        "symbolName": "FT2",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3629,
        "symbolId": 648,
        "leaf": true,
        "approximate": false
      },
      "3": {
        "featureDefinition": "三极过热释放(双金属片式继电器)",
        "featurePath": [
          "电气工程",
          "安全设备",
          "热过载继电器",
          "散热，6个连接点",
          "三极过热释放(双金属片式继电器)"
        ],
        "symbolName": "FT3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3630,
        "symbolId": 649,
        "leaf": true,
        "approximate": false
      },
      "4": {
        "featureDefinition": "四极过热释放(双金属片式继电器)",
        "featurePath": [
          "电气工程",
          "安全设备",
          "热过载继电器",
          "散热，8个连接点",
          "四极过热释放(双金属片式继电器)"
        ],
        "symbolName": "FT4",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3631,
        "symbolId": 650,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "三极过热释放(双金属片式继电器)",
      "featurePath": [
        "电气工程",
        "安全设备",
        "热过载继电器",
        "散热，6个连接点",
        "三极过热释放(双金属片式继电器)"
      ],
      "symbolName": "FT3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3630,
      "symbolId": 649,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "fuse",
    "keywords": [
      "熔断",
      "fuse"
    ],
    "byPoleCount": {
      "1": {
        "featureDefinition": "单极熔断器式隔离开关",
        "featurePath": [
          "电气工程",
          "安全设备",
          "熔断器",
          "单相安全熔断器",
          "单极熔断器式隔离开关"
        ],
        "symbolName": "FLTR1",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3548,
        "symbolId": 368,
        "leaf": true,
        "approximate": false
      },
      "2": {
        "featureDefinition": "两极熔断器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "熔断器",
          "两极断熔器",
          "两极熔断器"
        ],
        "symbolName": "F2",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3594,
        "symbolId": 489,
        "leaf": true,
        "approximate": false
      },
      "3": {
        "featureDefinition": "三极熔断器",
        "featurePath": [
          "电气工程",
          "安全设备",
          "熔断器",
          "三极断熔器",
          "三极熔断器"
        ],
        "symbolName": "F3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3598,
        "symbolId": 497,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "单极熔断器式隔离开关",
      "featurePath": [
        "电气工程",
        "安全设备",
        "熔断器",
        "单相安全熔断器",
        "单极熔断器式隔离开关"
      ],
      "symbolName": "FLTR1",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3548,
      "symbolId": 368,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "spd",
    "keywords": [
      "避雷",
      "浪涌",
      "surge",
      "SPD"
    ],
    "byPoleCount": {
      "1": {
        "featureDefinition": "避雷器，单极",
        "featurePath": [
          "电气工程",
          "安全设备",
          "避雷器",
          "避雷器，2个连接点",
          "避雷器，单极"
        ],
        "symbolName": "USP",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3642,
        "symbolId": 725,
        "leaf": true,
        "approximate": false
      },
      "2": {
        "featureDefinition": "避雷器，二极，4个连接点",
        "featurePath": [
          "电气工程",
          "安全设备",
          "避雷器",
          "避雷器，4个连接点",
          "避雷器，二极，4个连接点"
        ],
        "symbolName": "USP_2",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3645,
        "symbolId": 726,
        "leaf": true,
        "approximate": false
      },
      "3": {
        "featureDefinition": "避雷器，三极，6个连接点",
        "featurePath": [
          "电气工程",
          "安全设备",
          "避雷器",
          "避雷器，6个连接点",
          "避雷器，三极，6个连接点"
        ],
        "symbolName": "USP_3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3649,
        "symbolId": 727,
        "leaf": true,
        "approximate": false
      },
      "4": {
        "featureDefinition": "避雷器，四极，8个连接点",
        "featurePath": [
          "电气工程",
          "安全设备",
          "避雷器",
          "避雷器，8个连接点",
          "避雷器，四极，8个连接点"
        ],
        "symbolName": "USP_4",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3650,
        "symbolId": 728,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "避雷器，单极",
      "featurePath": [
        "电气工程",
        "安全设备",
        "避雷器",
        "避雷器，2个连接点",
        "避雷器，单极"
      ],
      "symbolName": "USP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3642,
      "symbolId": 725,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "terminal",
    "keywords": [
      "端子",
      "terminal"
    ],
    "byPoleCount": {
      "1": {
        "featureDefinition": "端子，常规，1个连接点",
        "featurePath": [
          "电气工程",
          "端子和插头",
          "端子",
          "端子,1个连接点",
          "端子，常规，1个连接点"
        ],
        "symbolName": "X1_NB",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3447,
        "symbolId": 213,
        "leaf": true,
        "approximate": false
      },
      "2": {
        "featureDefinition": "端子，常规，2个连接点",
        "featurePath": [
          "电气工程",
          "端子和插头",
          "端子",
          "端子,2个连接点",
          "端子，常规，2个连接点"
        ],
        "symbolName": "X2_NB",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3450,
        "symbolId": 215,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "端子，常规，2个连接点",
      "featurePath": [
        "电气工程",
        "端子和插头",
        "端子",
        "端子,2个连接点",
        "端子，常规，2个连接点"
      ],
      "symbolName": "X2_NB",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3450,
      "symbolId": 215,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "motor",
    "keywords": [
      "电机",
      "motor"
    ],
    "byPoleCount": {
      "2": {
        "featureDefinition": "单线圈电机，无PE",
        "featurePath": [
          "电气工程",
          "耗电设备（电机，加热器，灯）",
          "电机",
          "无PE和绕组的电机,2个连接点",
          "单线圈电机，无PE"
        ],
        "symbolName": "M2AIR",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3616,
        "symbolId": 528,
        "leaf": true,
        "approximate": false
      },
      "3": {
        "featureDefinition": "交流电机，带PE",
        "featurePath": [
          "电气工程",
          "耗电设备（电机，加热器，灯）",
          "电机",
          "带有PE的电机 ，3个连接点",
          "交流电机，带PE"
        ],
        "symbolName": "M2W",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3741,
        "symbolId": 1012,
        "leaf": true,
        "approximate": false
      },
      "4": {
        "featureDefinition": "三相电机",
        "featurePath": [
          "电气工程",
          "耗电设备（电机，加热器，灯）",
          "电机",
          "带有PE的电机 ，4个连接点",
          "三相电机"
        ],
        "symbolName": "M3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3618,
        "symbolId": 530,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "三相电机",
      "featurePath": [
        "电气工程",
        "耗电设备（电机，加热器，灯）",
        "电机",
        "带有PE的电机 ，4个连接点",
        "三相电机"
      ],
      "symbolName": "M3",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3618,
      "symbolId": 530,
      "leaf": true,
      "approximate": false
    }
  },
  {
    "id": "contactor",
    "keywords": [
      "接触器",
      "contactor"
    ],
    "byPoleCount": {
      "3": {
        "featureDefinition": "三极常开触点",
        "featurePath": [
          "电气工程",
          "线圈，触点和保护电路",
          "常开触点",
          "三极常开触点，6个连接点",
          "三极常开触点"
        ],
        "symbolName": "SL3",
        "symbolLibraryName": "IEC_SYS_Symbol",
        "featureId": 3551,
        "symbolId": 417,
        "leaf": true,
        "approximate": false
      }
    },
    "default": {
      "featureDefinition": "线圈,常规",
      "featurePath": [
        "电气工程",
        "线圈，触点和保护电路",
        "线圈",
        "线圈,2个连接点",
        "线圈,常规"
      ],
      "symbolName": "KP",
      "symbolLibraryName": "IEC_SYS_Symbol",
      "featureId": 3511,
      "symbolId": 327,
      "leaf": true,
      "approximate": false
    }
  }
]
