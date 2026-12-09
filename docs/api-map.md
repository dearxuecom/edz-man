# eleace.cn `/design/` — REST API + AICmd 逆向地图

逆向来源：页面 bundle `index.94cfaf92.js`（237 个端点）+ 在已登录页面内实测（2026-12-05，org 1299，project 3052）。
实测方式：页面 MAIN world 内 `fetch`，带页面自身 header；JWT 不出浏览器。

---

## 1. 传输层

| 项 | 值 |
|---|---|
| Base URL | 同源 `/`（`e.baseURL="/"`） |
| 方法 | **全部 POST + JSON body**（包装函数 `Nn` 默认 `method:"post"`） |
| Headers | `x-requested-with: XMLHttpRequest`、`Content-Type: application/json`、`Authorization: <localStorage.Authorization>` |
| 组织范围 | 来自 JWT，**不是** header/body 字段（`userInfo.organizationId` 仅前端用） |
| 分页参数 | `pageIndex` / `pageSize`（不是 pageNum/page） |
| 响应包 | `{ code, data, message }` |
| 成功 | `code === 200` → 业务数据在 `data` |

### 业务错误码（实测）
| code | 含义 |
|---|---|
| 200 | 成功 |
| 400 | 参数错误，`message` 形如 `参数错误：[主键 ID 不能为空]` —— **直接告诉你缺哪个字段** |
| 10203002 | 无权限 |
| 10203001 / 10203003 | **重载码，不能直接当「登录失效」读**。见下 |
| 100957 | 免费版每项目最多 50 页原理图 |
| 500 | 服务端异常（如 `list-symbol-by-library` 传 `{}`） |

#### ⚠ 10203003 的真实语义（实测推翻先前结论）
前端响应拦截器把 `10203001 || 10203003` 一律当会话过期处理（`mCe(u)` 跳登录 + 删
`localStorage.userInfo` / `localStorage.Authorization`），**但后端也会用 10203003 表示
「请求体不被该端点接受」**，`message` 恒为 `系统错误，请稍后重试`。

决定性证据（同一秒、同一令牌、同一批请求）：

| body | 端点 | 结果 |
|---|---|---|
| `{symbolIds:[524,325,396,419,877]}` | `symbol/list-variant-content` | **code 200**，42 条 |
| `{symbolId:524}` | `symbol/list-variant-content` | code **10203003** |
| `{symbolLibraryId:18,representationTypes:["1"],sourceType:"PLATFORM"}` | `symbol/list-symbol-brief` | **code 200**，725 条 |
| `{symbolLibraryId:18,representationTypes:["1"]}`（缺 `sourceType`） | `symbol/list-symbol-brief` | code 200 但 `array[0]` |
| `{}` | `symbol/list-symbol-brief` | code **10203003** |

令牌有效时也能拿到 10203003 → **该码不证明会话死亡**。全部 14 次出现的 message 都是
`系统错误，请稍后重试`，无一次带鉴权文案。

正确判据（按顺序）：
1. `localStorage.getItem('Authorization')` 是否存在 —— 不存在才是真的登录失效；
2. 用一次已知稳定的只读调用做探针（`ram/api/user/query-login-info`），即扩展的
   `session_status` 工具；
3. 探针通而目标端点 10203003 → 是**参数形状问题**，不是鉴权问题。

> 已修复：`lib/ea-api.ts` 不再断言原因，而是把「令牌是否仍在 localStorage」作为独立事实
> 输出，并列出常见参数成因；新增 `session_status` 工具。

---

## 2. 端点总表（✓ = 实测通过，参数已确认）

### 2.1 身份 / 组织
| 端点 | body | 返回 |
|---|---|---|
| ✓ `ram/api/user/query-login-info` | `{}` | `{organizationId, organizationType, userId, name, userName, phone, email, ...}` |
| ✓ `ram/api/user/query-user-employee-info` | `{}` | 员工信息 |
| ✓ `ram/api/organization/list-organization-by-user-id` | `{}` | `[{id, organizationName, code, owner, ...}]` |
| ✓ `ram/api/organization/get-organization-feature` | `{}` | `{feature}` 功能开关（31 KB） |

### 2.2 项目 / 目录
| 端点 | body | 返回 |
|---|---|---|
| ✓ `cad/api/project/query-project` | `{id}` | 项目实体 |
| ✓ `cad/api/project/list-project-structure` | `{id}` | `[{structureType, structureTypeName, structureTemplateIdName}]` 例：`0 页 / 1 常规设备 / 2 端子排 / 3 插头 / 4 黑盒 / 5 PLC` |
| ✓ `cad/api/project/list-project-selected-attribute` | `{id}` | `[{attributeCode, attributeName, attributeValue}]` 例：`1001 项目名称=eleace-sample-project` |
| ✓ `cad/api/project/list-project-page-attribute` | `{id}` | 页属性配置 |
| ✓ `cad/api/project/query-project-extension` | `{projectId}` | 项目扩展（279 KB） |
| ✓ `cad/api/project/list-project-page-tree` | `{projectIds:[id]}` | **项目→结构→页 树**：`{projectId,id,parentId,name,description,type:PROJECT|PAGE_STRUCTURE|PAGE,pageStructureSign,children,pageExtendVO:{formId,type,version}}` |
| ✓ `cad/api/project/list-project-graphical-preview` | `{projectIds:[id]}` | 页缩略图 |
| ✓ `cad/api/project/list-recently-used-project-by-page` | `{}` | `{pageIndex,pageSize,totalCount,columns,data}` |
| ✓ `cad/api/project/list-favorite-project-by-page` | `{}` | 同上 |
| ✓ `cad/api/folder/list-organization-folder-tree` | `{}` | 空间树：`个人空间 / 组织公共空间 / 文件夹` |
| ✓ `cad/api/folder/list-organization-sub-folder` | `{id, name}` | 子文件夹 |
| ✓ `cad/api/folder/list-organization-sub-project` | `{id, name}` | `[{id,bizId,name,favoriteFlag,storageLocation,pageLatestUpdatedTime,creatorName}]` |

### 2.3 页
| 端点 | body | 返回 |
|---|---|---|
| ✓ `cad/api/page/list-page-info` | `{ids:[pageId]}` | 完整页（含 `content` / `contentGzip`，单页 ~147 KB） |
| ✓ `cad/api/page/list-page-by-form` | `{projectId}` | `[{id,name,type,typeName,description,frameId,formId,formTypeCode,projectId,projectName}]` |
| ✓ `cad/api/page/list-page-by-frame` | `{frameId}` | 分页 |
| ✓ `cad/api/page/list-page-history` | `{pageId}` | 分页历史 |
| ✓ `cad/api/page/list-page-type-brief` | `{}` | **34 种页类型**（见 §4） |
| ✓ `cad/api/page/list-page-structure-value-brief` | `{projectId, signType}` | **项目结构标识符取值 + 中文描述**，例：`signType=3 → [{value:"MCP",description:"主控柜"},{value:"LCP",description:"现场操作柜"},{value:"MM1.MB",description:"搅拌电机1维护盒"}]` |
| ✓ `cad/api/page/list-page-frame` | `{ids:[pageId]}` | 页图框 |
| ✗ `cad/api/page/list-page-structure-value-brief` 传 `{}` | — | 400 `不能为null,不能为null` |

### 2.4 符号库（**设计核心**）
| 端点 | body | 返回 |
|---|---|---|
| ✓ `cad/api/symbol/list-symbol-library-brief` | `{}` | 4 个库：`GRAPHICS(33) / IEC_SYS_Symbol(18) / PNE1_ACE(111) / SPECIAL(17)`，均 `type:SYSTEM` |
| ✓ `cad/api/symbol/list-symbol-brief` | `{symbolLibraryId, representationTypes:["1"], sourceType:"PLATFORM"\|"ENTERPRISE", featureIds?, folderIds?, likeSymbolNameOrNumber?}` | `[{id, number, name, symbolLibraryId, featureId, featureName, folderId, sourceType, variantList:[{id,name,type,symbolId,ratioLeft,ratioRight}], description}]`。库 18 + 多线 + `sourceType:"PLATFORM"` → **725 个 IEC 符号** |
| ⚠ **`sourceType` 必填** | 缺 `sourceType` | 仍 `code 200` 但返回 `array[0]` —— **静默空结果，最容易误判为「库里没有」** |
| ✓ `cad/api/symbol/query-symbol` | `{id}` | `{id,name,number,type,typeName,representationType,representationTypeName,symbolLibraryId,symbolLibraryName,description,featureId,connectionPointLogic,folderId,sourceType}` |
| ✓✓ `cad/api/symbol/list-variant-content` | **`{symbolIds:[id,...]}`（批量）** | **拿引脚模型的正确入口**：每符号每变体 `{id,name,type,symbolId,content,shapes,graphicalPreview,ratioLeft,ratioRight,version}`，`content` 内含 `pins[]` / `pinTexts[]` / `attributeTextGroups[]` / `offset` / `markLetter` / `featureCategoryName` / `symbol`(SVG)。实测 5 个 symbolId → 42 条（276 KB） |
| ✗ `list-variant-content` 单个 | `{symbolId:524}` | code **10203003** —— 必须用复数 `symbolIds` |
| ✓ `cad/api/symbol/list-variant` | `{symbolId}` 或 `{symbolIds}` / `{variantIds}` / `{variantType}` | 同上结构（单符号 ~255 KB） |
| ✓ `cad/api/symbol/list-variant-shapes` | `{ids:[symbolId], variantIds:[variantId]}` | 同上结构，`content=null`，`shapes` 有值（已放置图元的几何：`position`/`size`/`startPoint`/`endPoint`/`transform`/`attrs`） |
| ✓ `cad/api/symbol/list-first-variant-preview` | `{ids:[symbolId]}` | 首变体 SVG 预览（`graphicalPreview`，viewBox 0 0 100 100） |
| ✓ `cad/api/symbol/query-variant-meta` | `{ids:[variantId]}` | 变体 meta（多数为空） |
| ✓ `cad/api/symbol/query-label` | `{ids:[...]}` | 标签（多数为空） |
| ✓ `cad/api/symbol/list-symbol-type-brief` | `{}` | 50 种符号类型（功能/角/T节点/跳线/电位定义/中断点/连接定义/功能盒/结构盒/…） |
| ✓ `cad/api/symbol/list-symbol-representation-type-brief` | `{}` | 11 种表示类型：`1 多线 / 2 总览 / 3 成对关联参考 / 4 单线 / 5 拓扑 / 6 P&ID / 7 功能 / 8 预规划 / 9 图形 / 10 2D布局 / 11 主图` |
| ✓ `cad/api/symbol/list-feature-next-level` | `{parentId}` | 统一树浏览器：`[{id,name,dataType,lastLevel}]`。`parentId` 给 3210 等根 → 返回 4 个符号库（`dataType:"SYMBOL_LIBRARY"`）；给库/特征 id → 逐级下钻 |
| ⚠ `cad/api/symbol/list-symbol-by-library` | **数组**：`[{symbolLibraryName, symbolLibraryType, symbolName}, ...]`（bundle `zze()` 确认） | `symbolLibraryType ∈ SYSTEM \| SELF_OWNED \| ENTERPRISE`（`Oce()` 回退顺序即此三者）。传 `{}` 或单个对象 → 500 / 10203003。这是 `AICmd.create({type:"symbol", library, symbol})` 内部解析库名→id 的路径 |
| ✗ `featureIds` 传**父**特征 id | — | 返回 `[]`；必须传**叶子**特征 id |

### 2.5 宏（设备宏 = 真实器件）
| 端点 | body | 返回 |
|---|---|---|
| ✓ `cad/api/common-folder/list-common-folder-tree` | `{source}` | 宏库目录树。`source ∈ macro / window_macro / page_macro / two_d_layout / main_image / device_model / product_manual` |
| ✓ `cad/api/common-folder/list-platform-common-folder-tree` | `{source}` | 平台级目录树 |
| ✓ `cad/api/macro/list-macro-info` | `{folderIds:[id], category, belong}` | `[{macroDTO:{id,organizationId,folderId,name,belong,description,toPageScale,category,updatedTime,version}, macroVariants:[{id,type,name,macroId,content,graphicalPreview,representationType,representationTypeName,ratioLeft,ratioRight,description,frameId,frameName,updatedTime,version}]}]`（单个宏 ~313 KB）。也支持 `{names:["6ES7211-..."], category}`（bundle `iGe()` 确认，openMacro 用） |
| ✓ `cad/api/macro/list-macro-multiline-overview-first-variant` | `{folderIds:[id], category}` | **轻量列表**：`content=null` + `graphicalPreview`(SVG)。`AICmd.listFolderMacros` 用的就是它 |
| ✓ `cad/api/macro/list-macro-representation-type-brief` | `{}` | `1 单线 / 2 多线 / 3 2D布局 / 4 总览 / 5 图片 / 6 拓扑` |
| ✓✓ `cad/api/macro/query-variant` | **`{id: variantId}`** | **自动设计的真正积木**：单个宏变体，`content` = `{graphs, wires, linkInfos, defs, extra}`（实测 142388 → 134 KB）。`extra.designPointPosition` = 放置基准点 |
| ✓ `cad/api/macro/list-variant` | `{macroIds:[id], representationTypes?}` | 宏变体 |
| ✓ `cad/api/macro/query-variant-meta-label` | `{ids:[variantId]}` | 变体 meta label（多为空） |
| ✗ `cad/api/macro/query-macro-info` / `query-macro` / `query-label` | `{id}` | 实测 code 10203003（`{id}` 形状不被接受）。**用 `query-variant` + `list-macro-info` 替代** |
| 宏分类 | — | `SYMBOL_MACRO 符号宏 / WINDOW_MACRO 窗口宏 / PAGE_MACRO 页宏` |
| `belong` | — | `ENTERPRISE`（企业库，folderIds 来自 `list-common-folder-tree`，根 148418）/ `PLATFORM`（平台库，folderIds 来自 `list-platform-common-folder-tree`，根 637）。实测平台库 folderIds 19911 返回 10203003 —— 平台库需用平台树 id 命名空间，不要与企业库 id 混用 |
| `toPageScale` | — | 宏放置时是否随页缩放 |

实测样本：folder `148430`（西门子 S7-1200）→ 宏 `28849` = **`6ES7211-1AE40-0XB0`**，3 个变体（A/B/C，均多线）。

#### 2.5.1 宏 `content` 结构 —— graph 条目字段（自动设计核心）
`content.graphs[i]` 完整字段（实测 17/24/26 个 graph 的宏）：

| 字段 | 含义 |
|---|---|
| `id` | 图元 id（`SvgjsG…` 容器 / `SvgjsUse…` 引用 / `SvgjsImage…`） |
| `type` | `symbol / line / text / dynamicText / picture / rect` |
| `param` | `{offset, markLetter, featureCategoryName, pins[], pinTexts[], attributeTextGroups[], symbol(SVG), featureId, symbolId, symbolName, resizable, variantId, variantName, layoutSymbolScale}` |
| `position` | `[x, y]`（mm，页坐标） |
| `offset` / `transform` / `rotation` | 相对偏移 / 仿射矩阵 / 旋转 |
| `symbolInfo` | `{symbolId, symbolName, variantId, variantName, symbolNumber, representationType, representationTypeName, symbolLibraryId, symbolLibraryName}` —— **回链符号库** |
| `linkPointLogic` | 12 条连接点逻辑（码 4501–4514）：连接点类型 / 电缆连接点 / 电位传递到 / 电位类型 / 到用电设备来源 / 信号类型 / 目标跟踪到 / 目标数 / 鞍型跳线数量 / 内部外部 / 本质安全 / 源目标 |
| `featureInfo` | 特征路径（电气工程 → … → 叶子），含 `junctionPointLogic` 模板 |
| `attributeRecord` | 属性码→值：`3001 显示设备标识符 / 3003 连接点代号 / 3004 电位名 / 4000 功能文本 / 4001 标识字母 / 3301,3316 端子排 / 3116 查找方向` |
| `boxGraph` | 父盒子 graph id（黑盒/结构盒的成员归属） |
| `fields` | `{markLetter, featureCategoryName, mainFunction(bool), col}` |
| `shapeAttr` | SVG 渲染属性（`href:"#def<variantId>"` 等） |
| `defs` | `<use>` 引用的 SVG 片段库 |

**两个实例（完整解码）**：
- `6ES7211-1AE40-0XB0`（S7-1200 CPU 1211C，variant A，17 graphs）：`PLCC` 黑盒（markLetter K，featureCategoryName「PLC盒子」）+ 10 个 `PLCCP`「PLC连接点」（每个 1 pin）。连接点 attributeRecord：`3003`=端子号(1,2,4,3,1,5…)、`3004`=电位名(`L+`/`M`/`FE`/`2M`)、`3301/3316`=端子排(`X10`/`X11`)、`3116`=向左查找。
- `PSR-SCP- 24UC/URM/5X1/2X2`（菲尼克斯安全耦合继电器，26 graphs）：`DC` 黑盒 + 16 个 `DCP`「设备连接点」（上排 var A / 下排 var C）+ 5×`S` 常开触点（pin 13/14）+ 2×`O` 常闭触点。
- `NDR-120-24` / `NDR-480-24` / `SDR-960-48`（明纬电源）、`PNOZ S5`（皮尔兹）均已捕获。

**对自动设计的意义**：宏 = 厂商已画好的「器件级子图」（盒子 + 连接点 + 内部触点）。
`place` 一个宏变体 ≈ 一次落一个完整器件，不需要逐符号摆放和连线；
引脚语义（电位名、端子号、端子排）直接来自 `attributeRecord`，不需要模型猜。

### 2.6 属性 / 特征 / 结构（领域语义来源）
| 端点 | body | 返回 |
|---|---|---|
| ✓ `cad/api/attribute/list-attribute-info` | `{}` | **668 条属性字典**：`{id, code, name, sourceObjectName, categoryName, inputTypeName, defaultValue}` |
| ✓ `cad/api/attribute/list-source-object-category` | `{}` | 7 个属性宿主对象：`功能 / 项目 / 页 / 数据集 / 符号 / 部件 / 设备` + 分类（设备含 `端子/插针、连接、部件、功能、PLC`） |
| ✓ `cad/api/attribute/list-attribute-by-page` | `{}` | 分页 |
| ✓ `cad/api/feature/list-feature-tree` | `{}` | **1419 节点设备特征树**（7 层）：`电气工程 / 流体 / 机械 / 特殊符号`，节点带 `junctionPointLogic`（连接点逻辑属性码） |
| ✓ `cad/api/structure/list-structure-attribute` | `{}` | IEC 81346 标识符：`0 功能分配 == / 1 高层代号 = / 2 安装地点 ++ / 3 位置代号 + / 5 用户定义结构 # / 6 文档类型 &` |
| ✓ `cad/api/form/list-form` | `{}` | 71 个表格/表单模板（3.2 MB） |
| ✓ `cad/api/frame/list-frame-content` | `{ids:[frameId]}` | 图框内容 |

### 2.7 PDM 物料（真实选型）
| 端点 | body | 返回 |
|---|---|---|
| ✓ `pdm/api/material/list-material-by-page` | `{pageIndex, pageSize}` | `{totalCount, data:[{id,name,materialNo,orderNo,model,categoryId,categoryName,brandId,brandName,brandAbbreviation,seriesId,seriesName,unit,pictureId,twoDLayoutSymbolId,symbolMacroId,deviceModelId,attributeParameter,technicalParameter,...}]}`。**`symbolMacroId` 就是"这个物料用哪个宏画"** |
| ✓ `pdm/api/material-public/list-material-search-by-name-or-orderNo-or-model` | `{keyword}` | `[{...material}]`（`GV2ME` → 10 条） |
| ✓ `pdm/api/material-public/list-material-search-by-keywords` | `{checkedPublicParameterList, keywordList, pageIndex, pageSize}` | 聚合搜索（`checkedPublicParameterList:[]` 时聚合为空） |
| ✓ `pdm/api/brand/list-brand-brief` | `{}` | 27 个品牌 |
| ✓ `pdm/api/series/list-series` | `{}` | 39 个系列（含 `brandName / structureName / auditStateName`） |
| ✓ `pdm/api/category/list-category-tree` | `{}` | 物料分类树 |
| ✓ `pdm/api/category-public/list-category-tree` | `{}` | 平台分类树（61 KB） |
| ✓ `pdm/api/device/model/list-device-model-by-page` | `{folderId, pageIndex, pageSize}` | 设备模型（该 org 为空） |
| ✗ `pdm/api/material/list-material-attribute-aggregation` | `{}` | 500（需 ids） |

### 2.8 未验证（bundle 中存在，未实测）
`cad/api/page/create-page` / `create-pages` / `update-page-contents` / `delete-pages` / `restore-page`、`cad/api/project/create-project` / `copy-project` / `update-project-structure`、`cad/api/macro/create-macro` / `create-variant`、`cad/api/symbol/create-symbol` / `create-variant` / `update-variant-meta`、`cad/api/frame/create-frame`、`cad/api/file/upload-file`、`pdm/api/material/create-material`、`ram/api/*` 其余写接口。
> 结论：**画布写入走 AICmd，不走 REST**；REST 负责"读上下文"。

---

## 3. AICmd 写入契约（bundle 源码级确认）

入口 `window.AICmd.run(cmd, ...args)`，29 条命令。写入相关：

### 3.1 `create` — 数组，混合类型
```ts
// 符号：必须 library + symbol + variant 都是「名称」，坐标 mm
{ type: 'symbol', library: 'IEC_SYS_Symbol', symbol: 'K', variant: 'A', x: 120, y: 80, attrs?: {...} }
// 判定：对象无 type 且 symbol/variant 均为 string → 视为符号
// 解析链：Oce(libraryName)→库类型 → list-symbol-by-library({symbolLibraryName,symbolLibraryType,symbolName})
//        → list-variant-content({symbolIds}) → placeSymbols([{igraph,xMm,yMm,attrs}])
// 失败：skipped[{index, reason:"未解析到符号: 库/符号/变体"}]

// 连线：端点是「引脚引用」，不是坐标
{ type: 'wire', from: { graphId: 'SvgjsG123', pinIndex: 'A1' }, to: { graphId: 'SvgjsG456', pinIndex: '13' }, style?: { strokeWidth: 1.25 } }
// pinIndex 匹配顺序：pin.id → pin.index（如 "A1"/"13"/"x1"）→ Number(pinIndex)
// 失败原因：'未找到 from/to 引脚' | 'from/to 不能是同一引脚' | '连线已存在: <id>'

// 基础图形：line | rect | circle | ellipse | arc | polyline | polygon | path | text | picture | pin
```

### 3.2 放置规则（`placeSymbols` / `D0e`）
- 坐标单位 **mm**，内部 `Qi()` 换算；页面 4 mm 栅格。
- **重叠即失败**：`位置重叠: <symbolName> @ (x, y)` → 该项进 `skipped`，其余继续。
- `attrs` → 属性码→值；识别 `deviceIdentifier` / `fullDeviceIdentifier` / `terminalName` 三个具名字段。
- 部分符号自动写 `placementDirection`（变体名 ∈ `B/D/F/H` → 向上查找，否则向左查找）。
- 返回 `{ ok: [graphId...], skipped: [{index, reason}] }`。

### 3.3 读回
- `list {}` → `[{id, type, x, y}]`（**mm**，仅 4 字段）
- `get(id: string)` → 完整 shape JSON。已放置符号的 `param` 内含：
  `offset, markLetter, featureCategoryName, pins[], pinTexts[], attributeTextGroups[], featureId, symbolId, symbolName, symbolLibraryId, variantId, variantName, layoutSymbolScale`
  另有 `position / transform(scale 0.1) / rotation / linkPointLogic / featureInfo(特征路径)`。
- `get` 对 group id 返回 null；符号要看 `param` 必须用叶子图形 id。

---

## 4. 领域模型速查

### 4.1 页类型（34）
`1 安装板布局图 | 2 单线原理图 | 3 多线原理图 | 4 功能总览(流体) | 5 标题页/封页 | 6 目录 | 7 部件汇总表 | 8 设备列表 | 9 结构标识符总览 | 10 连接列表 | 12 端子排总览 | 13 端子图表 | 15 插头图表 | 16 插头总览 | 17 箱柜设备清单 | 18 总览图 | 19 电缆总览 | 20 电缆图表 | 21 PLC图表 | 22 拓扑图 | 23 图形 | 24 PDF | 25 部件列表 | 26 分散设备清单 | 27 设备连接图 | 28 端子连接图 | 29 端子排列图 | 30 插头连接图 | 31 电缆布线图 | 32 电缆连接图 | 33 PLC地址概览 | 34 PLC卡总览 | 35 电位总览 | 36 流体原理图`

### 4.2 设备特征树（1419 节点，节选）
```
电气工程(2893)
├ 端子和插头(3400) → 端子(3401) / 插针(3442) / 插头(3881) / 插座(3872)
├ 线圈，触点和保护电路(3369) → 线圈(3433) / 常开触点(3370) / 常闭触点(3553) / 转换触点(3569) / 保护电路(3586)
├ PLC/总线(2894)
├ 安全设备(2898) → 断路器(3210) / 漏电断路器(3211) / 热过载继电器(3212) / 熔断器(3213) / 电机保护开关(3215) / 避雷器(3216) / 安全开关(3209)
├ 传感器，开关和按钮(2895) → 开关/按钮(2950) / 接近开关(2951) / 限位开关(2955) / 光栅(2949)
├ 电压源和发电机(2899) → 发电机(3297) / 电压源(3298)
├ 变频器，变压器和整流器(2897) → 变压器(3172) / 变频器(3173) / 整流器(3174)
├ 信号设备(2896) → 信号灯(3104) / 发声(3105) / 指示仪表(3106) / 显示设备(3108)
├ 耗电设备(3365) → 电机(3366) / 灯(4115) / 加热器(4116)
├ 阀，闸和耦合器(3756) | 电子和逻辑组件(2900) | 电气工程特殊功能(3410)
流体(4185) | 机械(3620) | 特殊符号(3381)
```
> ⚠ `list-symbol-brief.featureIds` 只认**叶子** id（如 3448「端子，常规，带有鞍型跳线，1个连接点」），父 id 返回空。

### 4.3 符号 → 特征语义（725 个 IEC 符号 / 189 个特征组，节选）
| featureName | 数量 | 代表符号 |
|---|---|---|
| 开关，转换触点 | 47 | BW3D, BW3P, BWD |
| 开关，常开触点 | 29 | BSD, BSK, BSP |
| PLC 连接点, 常规 | 25 | PLC_CBOX, PLC_CBOX_PLUG |
| 开关，常闭触点 | 23 | SOTS, BOD, BOK |
| 按钮，转换触点 | 21 | SW2A, SW2D |
| 三极安全开关 | 19 | QL3_2, QLS3_1 |
| 电机保护开关,三极 | 13 | **QL3**, QL3M |
| 线圈,主回路分断 | 6 | **K**, KS, KST |
| 常开触点,辅助触点 | 5 | **S**, S_EL |
| 常闭触点,辅助触点 | 6 | **O**, OMW |
| 单相/两极断路器 | 4+4 | **FA1**, FA2 |
| 端子，常规，N个连接点 | 6~17 | **X1_B**, X2, X3_B |
| 电机，带PE，可变 | 17 | **M3_1STB**, M3S |
| 变压器，7个连接点 有PE | 8 | **T3STST** |
| 变频器，可变 | 5 | LSW1C, AFILTER |
| 灯，单个 / 信号设备，发声 | 7 / 9 | **H**, HLED / HP, HU |
| 电阻/电容/电感/二极管 | 6~10 | **R**, C, L1 |

### 4.4 符号变体内容（`content` JSON）—— 引脚模型
```json
{
  "offset": [-20, -20],
  "markLetter": "K",
  "featureCategoryName": "线圈",
  "pins": [
    { "id": 1, "type": "none", "index": "A1", "desc": "连接点描述[A1]",
      "rotation": 0, "direction": "up", "offset": [0, -25], "transfer": ["2"] }
  ],
  "pinTexts": [{ "pinId": 1, "type": "index", "value": "A1", "offset": [5,-21.9], "hideType": 2 }],
  "attributeTextGroups": [{ "dockingId": "1", "texts": [
      { "code": 3001, "name": "显示设备标识符", "leading": true },
      { "code": 3093, "name": "关联参考(主功能或辅助功能)" },
      { "code": 3005, "name": "技术参数" }, { "code": 3007, "name": "功能文本" },
      { "code": 3008, "name": "铭牌文本" }, { "code": 3009, "name": "装配地点(描述性)" } ] }],
  "symbol": "<g group-type=\"graph\">…SVG…</g>"
}
```
`shapes` JSON：`{shapes:[{id,type,position|startPoint/endPoint,size,transform,attrs,macroInfo}]}`，`type` 含 `pin`（引脚几何）、`dynamicText`、`line/polyline/arc/circle/rect…`。

### 4.5 引脚电气语义（`query-symbol.connectionPointLogic`）
按引脚序号给出属性矩阵，属性码来自特征树 `junctionPointLogic`：
| code | 名称 | 例（QL3 三极电机保护开关） |
|---|---|---|
| 4501 | 连接点类型 | 1~6 全为 `<1>芯线/导线` |
| 4502 | 电缆连接点 | 全 `否` |
| 4504 | 电位传递到 | `1→2, 2→1, 3→4, 4→3, 5→6, 6→5`（内部连通） |
| 4505 | 电位类型 | `<0>未定义` |
| 4507 | 信号类型 | `执行器` |
| 4508 | 目标跟踪到 | `2/1` |
> 端子 `X1_B`：4501 = `1:<1>芯线/导线, 2/3:<11>鞍型跳线`；4504 = `1→"2,3"`。
> **用途**：判断"这两个引脚内部是否已连通"，避免重复连线。

### 4.6 属性码（668 条，节选）
| 对象/分类 | 关键 code |
|---|---|
| 项目/常规 | 1001 项目名称, 1002 项目编号, 1003 项目描述, 1004 项目路径 |
| 页/常规 | 2001 页名, 2002 完整页名, 2003 页类型, 2004 页描述, 2022 图框名称, 2023 比例 |
| 页/结构 | 2101 上一级标识符, 2105 标识符, 2106 完整标识符, 2108 结构描述 |
| 设备/常规 | **3000 设备标识符, 3001 显示设备标识符, 3002 完整设备标识符, 3003 连接点代号, 3004 连接点描述, 3005 技术参数, 3007 功能文本, 3008 铭牌文本, 3009 装配地点** |
| 设备/端子插针 | 3101 端子/插针代号, 3102 端子/插针描述, 3103 插针名称 |
| 设备/连接 | 3201 源, 3202 目标, 3203 连接代号, 3205 连接颜色/编号, 3206 截面积/直径 |
| 部件 | 13 PLC / 12 安装 / 15 采购 / 17 BOM / 14 文档 / 16 认证 |

### 4.7 宏库目录（企业级，节选）
```
/ 电气工程
  PLC → 西门子/S7-1200 | 汇川技术/Easy系列, H3U/S | 倍福
  变频器 → 汇川 | ABB
  交换机 → 菲尼克斯/FL SWITCH
  开关 → 菲尼克斯/CBM
  继电器 → 菲尼克斯/PSRclassic | 皮尔兹
  电源 → 明纬/NDR, SDR
  端子和插头 → 菲尼克斯
  电压源和发电机 → 山特/UPS-T
  伺服驱动器 → 力士乐 | 汇川技术/SV630
  步进驱动器 → 雷赛
  数字量模块 → 汇川技术/GL20
  通讯模块 → 汇川技术/GL10
  HMI → 汇川/ITS7000
  仪器仪表 → 西门子
  现场分配器 → 富延升 | 连接 → 电缆, 分线器
```

---

## 5. 「一条命令真的画出设计」的链路

```
① 上下文（REST 读）
   list_projects → project_overview(结构/属性/页树) → list_pages
   project_structures(signType)  ← 位置代号/高层代号 + 中文描述
   search_materials("GV2ME")     ← 真实型号 → symbolMacroId
   list_macros(folderId)         ← 设备宏（PLC/断路器/电源…）

② 选符号（领域语义）
   search_symbols("电机保护开关") → [{name:"QL3", featureName, variants:["A"…]}]
   symbol_detail(symbolId)        → pins[{id,index,direction}] + connectionPointLogic

③ 落图（AICmd 写，mm、4mm 栅格、不重叠）
   create [{type:"symbol", library:"IEC_SYS_Symbol", symbol:"QL3", variant:"A", x, y}]
   → { ok:[graphId], skipped:[{index,reason}] }

④ 连线（引脚引用，不是坐标）
   create [{type:"wire", from:{graphId,pinIndex:"1"}, to:{graphId,pinIndex:"A1"}}]

⑤ 自检
   read_page（摘要 + 每符号 pins）→ 与计划 diff → 不符则 undo 重试
```

### 硬约束（踩过的坑）
1. 符号用**名称**（库名/符号名/变体名），不是 id。
2. 连线端点是 `{graphId, pinIndex}`；`pinIndex` 可用引脚 `id` 或端子代号（`A1`/`13`/`x1`）。
3. 放置**重叠即失败**；先读页面 bbox 再排坐标。
4. `featureIds` 过滤只认叶子特征 id。
5. `list-variant` / `list-page-info` / `list-macro-info` 单次 100 KB~3 MB，**必须裁剪后再喂模型**。
6. `list` 只给 `{id,type,x,y}`；要认符号必须 `get(id).param`。
7. **当前页**画布写入没有 REST 通道（走 AICmd）；**离屏页**有 REST 通道
   （`page/update-page-contents`，见 §7.3）。保存由应用自动完成，也可显式触发。
8. 免费版每项目 50 页原理图上限（code 100957）。

---

## 6. 与扩展的对应
| 扩展资产 | 内容 |
|---|---|
| `public/domain/symbols.json` | 725 个 IEC 平台符号（id/name/number/featureId/featureName/description/variantNames） |
| `public/domain/features.json` | 1419 特征节点（id/parentId/name/path/leaf/hasPinLogic） |
| `public/domain/attributes.json` | 668 属性码（code/name/object/category/inputType） |
| `public/domain/dicts.json` | 符号库、符号类型、表示类型、页类型、81346 标识符、属性宿主对象、宏分类、目录 source |
| `public/domain/macro-folders.json` | 企业级 + 平台级宏目录树、2D 布局目录树 |
| `lib/ea-api.ts` | 页面内 POST 客户端（MAIN world） |
| `lib/domain.ts` | 资产懒加载 + 符号/特征/属性检索 |

---

## 7. 能力边界扩展（2026-12-05 第二轮逆向，全部只读取证）

来源：bundle 挖掘脚本 `.scratch/mine-round6..25.mjs` + 只读实测 `.scratch/surface-probe3/4.mjs`。
**未对真实数据做任何写入。** 结论用于回答「notSupported 六项能不能继续做」。

### 7.1 页面暴露的 29 个全局（实测在运行时全部存在，除 3 个平台用户专属）

`LGe()` 只挂 AICmd 与 5 个 label/meta 函数，但 bundle 尾部另有一批 `window.*`：

| 全局 | 性质 | 用途 |
|---|---|---|
| `AICmd.run(cmd,...args)` | 写 | 29 条画布原子指令（唯一入口） |
| `showCurrentPage()` | 读 | 当前页对象（id/name/type/projectId/frameId/fullPageName） |
| `showPageContent()` | 读 | 当前页 content JSON（已解压） |
| `showPageShapes()` | 读 | 可编辑图元树（shape + node + children） |
| `showSelected()` | 读 | 选中图元/导线 `toJson()` |
| `showCurrentPageTable()` | 读 | 表格页 `{viewObj,allData,pageData}` |
| `showSymbolContent()` | 读 | 当前符号变体 content |
| **`showAiFeed()`** | 读 | **平台给 AI 的喂料格式**：`{deviceInfo[],cabInfo[],linkInfo[]}`，每项带 graphId/设备标识符/partsList/库名/符号名/变体/x,y,x2,y2/mm/markLetter/isMainFunction；linkInfo 带 source/target 端子 + 颜色 + 线径 |
| **`showProjectExtensions()`** | 读 | 项目级汇总：symbols/macros/parts/tables/frames/**unplacedDevices** |
| `showSelectedPlateConnections()` | 读 | 选中安装板的连接关系 |
| **`syncSelectedSimPlateToLayout()`** | 写 | 3D 仿真板 → 2D 布局页（逐页 `updatePage`+`addSavingPageId`） |
| **`syncSelectedLayoutPlateToSim()`** | 写 | 2D 布局页 → 3D：同步设备位姿 + `applyHostNetlist` + **`autoWire({scope:'project',keepManual:true})`** |
| **`collectAndSaveUsedParts()`** | 写 | **BOM 采集**：扫全项目页 + 未放置设备 → 递归展开组件组/附件 → 私库查物料 → `updatePartsToNew` 落库，返回 `{projectId,saved,materialNos}` |
| `cleanupUnusedProjectData()` | 写 | 清理项目内未使用的符号/宏/物料/表格/图框 |
| `repairDirtyProjectData()` | 写 | 按名称重绑定 id（org 284 专用逻辑，带 force 参数） |
| `clearProjectParts()` | 写 | **清空项目 BOM**（破坏性） |
| `optimizeCurrentModel()` | 写 | 当前 3D 模型网格减面 → 上传 GLB → `update-device-model` |
| `refreshFeatureTree()` / `refreshProjectFeature()` | 写(缓存) | 重建特征树 |
| `EAToolkit.resetSplitters/resetTabs` | 写(本地) | 清 localStorage 布局并 reload |
| `_setAuth(token)` | 写(本地) | 换令牌并 reload |
| `createAttributes` / `renameAttributeByCode` / `renameAttributes` | — | **仅 `isPlatformUser` 才挂载**，实测当前账号不存在 |

另有 `globalThis.__elecmap_panelAceHostCommands__`（仿真/模型页宿主命令注册表，实测为空数组，
只有打开仿真或模型舞台后才由 `c$t()` 填充）；命令分发器 `xme(key)` 支持
`export | wireLength | rewire | wireSettings | cabinetLibrary`。

### 7.2 AICmd 的真实边界（源码级）

```js
const _ze = new Set(["line","rect","circle","ellipse","arc","polyline","polygon","path","text","picture","pin"]);
// create 分三路：基础图形(_ze) / symbol(含无 type 的 {symbol,variant}) / wire
```

**关键发现：`library` 可省略 → 走「菜单符号」表**（`Gze()` 里 `if(!a){Fl().getMenuSymbol(e)…}`）。
菜单符号表由 `menuStore.getMenuSymbolList()` 硬编码，实测 SPECIAL 库（id 17）56 个符号全部可查：

| 符号名 | id | 语义 | 变体 |
|---|---|---|---|
| **PAN** | 533 / 1902 | **安装板**（布局页必需） | A |
| **PLCC** | 303 | **PLC 盒子** | A |
| **PLCCP** | 310 | PLC 连接点，常规 | A/B/C/D |
| DC | 163 | 黑盒 | A |
| SC | 164 | 结构盒 | A |
| CABDL / SH | 186 / 185 | 电缆定义 / 屏蔽 | — |
| CDP / PDP / PCP | 176 / 166 / 137 | 芯线导线 / 电位定义点 / 电位连接点 | A…D |
| TDEF / PDEF / ADP / BBDEF | 1082/1083/1084/2252 | 端子排定义 / 插头定义 / 部件定义 / 母线 | — |
| CO/BR/CR/TL*/TO*/TS/TST/COST/SLST/CRST/LBR/LBRL | — | 角连接点 / T 节点 / 跳线 | — |
| NWB1CPPOJIC | 314 | 网络/总线电缆连接点 | — |
| X / XBS / ERDE2 / PLC_CBOX_PLUG_1 | IEC_SYS_Symbol 库 | 端子 / 端子排 / PE / PLC 插头 | — |

→ **`place` 不传 library 就能放安装板、PLC 盒子、黑盒、结构盒、电缆定义、电位点、端子排定义**。
这直接推翻了「布局页/PLC 无法自动画」的旧结论。

`create` **没有** macro 类型；宏落图走的是另一条链（§7.4）。

平台自带 action-plan 协议（`VGe()`）：`cad.action-plan.v1` / `cad.macro-action-plan.v1`，
```cad-action-plan 围栏 JSON，`{protocol,kind:'action_plan',operations:[{target:{type:'MACRO',macroId,variantId},commands:[{cmd,args}]}]}`。
执行前 `isPageEditable()`，`sessionStorage['cad-action-plan:'+eventId]` 去重，
target 不匹配时自动 `AICmd.run('openMacro',{id,variantId})`。**cmd 仍限 `eG` 29 条**，
所以它是「宏编辑器里的批量改图」，不是「把宏放到图纸上」。

平台自己的 AI 聊天另有 `/agent/api/managed-agent/session|event/*`（create/open/send/list/stream SSE），
附件 JSON 里的 `{commands:[{command:'place_component',params:[{symbolName,variantName,symbolLibraryName,x,y,markLetter,functionText}]}]}`
由 `ANt()` 解析 → `Vze()` → `Gce()` → `placeSymbols()`。**与我们的 `place` 完全同一条底层路径**。

### 7.3 离屏跨页写入 + 保存 + 回滚（REST，实测确认）

`page/list-page-info {ids:[pageId]}` 返回字段（实测 pageId 49495）：
```
version=6, contentGzip(11024B base64), contentSha256, graphicalPreview, viewJson,
type="1", frameId, formId, formTypeCode, ratioLeft/Right, pageAttributeList, pageStructureList
```
**`content` 为空，正文在 `contentGzip`**。压缩算法实测可用浏览器原生 API 解开：
```js
const bin = Uint8Array.from(atob(contentGzip), c => c.charCodeAt(0));
const txt = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
// → 63759B, {graphs:41, wires:0, linkInfos:0, defs:2}
```
写回用 `CompressionStream('gzip')` + btoa（对应 bundle 的 `Os()`/`ip()`）。

写回端点 `page/update-page-contents`，**body 是数组**，每项：
```js
{ id, contentGzip, content: undefined, graphicalPreview, version }   // version = 乐观锁
```
返回 `[{id, version,…}]`，必须用新 version 覆盖本地缓存。应用内链路：
`vr().addSavingPageId(pageId)` → `flushSavePages()` → 离屏生成预览 `X0(page)` → `ip()` → `Cy()`。

**回滚三件套（全部只读确认存在）**：
| 端点 | body | 用途 |
|---|---|---|
| `page/list-page-history` | `{pageId,pageIndex:1,pageSize:100}` | 实测返回 `{data:[{id,originalVersion,currentVersion,eventType:'EDIT',updatedTime,versionSequence}]}` |
| `page/query-page-history-content` | `{id:<historyId>}` | 取历史正文 |
| `page/restore-page` | `{id:<historyId>}` | 恢复到该历史版本 |
| `page/recover-pages` | `{ids:[pageId]}` | 回收站恢复已删页 |

### 7.4 宏落图的真实链路（AICmd 之外）

面板 dragstart：`cb(e,'macro:'+id)`（只写 `dataTransfer.text/plain`）+ `ql().createByMacro(item)`。
store `createByMacro(me)`：拉全变体 → `batchCreateGraphInfo=[{type:'macro',rawData,variantList}]` → `loadCurrentShape(j)`。
`j()` → `ace(variant,projectId,category)`：
```js
Yu(content, projectId, "A4", { beforeClear: g => { g.graphs = category==="SYMBOL_MACRO" ? qle(g.graphs) : Az(g.graphs) } })
// 每个 Ft(symbol) 打上 macroInfo={macroId,macroVariantId}，并 ice()/Z2() 绑定项目特征
```
canvas `_ge(drop)` → `lB()` 克隆成 `new Ka(...)` + 导线引脚重映射 → `Xx(x,y)` 定位 →
mouseup `gU()` → `cA()` 克隆进 `currentShapesMap`、写 `macroInfo{macroId,macroVariantId,designPoint,uuid}`、`iR()` 标识符策略。
非 SYMBOL_MACRO 会弹粘贴编号对话框（`Cc.value=true`），除非 `hidePasteCodingWindow` 或 `initialAttribute[3001]` 已给。

**可用的程序化替代**：`Xle(content, projectId)` = `Yu(...qle...)` → `graphs.map(g=>g.toJson())`，
即「宏 → 普通图元 JSON」的**扁平化**函数，平台自己在 `updateMacroOnCurrentPage` 与「更新项目宏」里就用它。
配合 §7.3 的离屏写入，可以在**不碰 drag/drop** 的情况下把宏内容落到任意页：
读宏变体 content → 扁平化 → 平移/重编 id → 合并进目标页 graphs → gzip → update-page-contents。
代价：丢失 `macroInfo` 关联（后续「更新宏」不会跟着变），且标识符策略要自己实现。**属需验证项。**

### 7.5 项目 / 页 CRUD（端点 + payload 全部拿到）

| 操作 | 端点 | body |
|---|---|---|
| 新建项目 | `project/create-project` | 项目对象（`nwe(e,t)`，`t.hideToast`） |
| 删除项目 | `project/delete-project` | `{id}` |
| 重命名项目 | `project/rename` | 对象 |
| 复制 / 移动项目 | `project/copy-project` / `move-project` | 对象 |
| 新建单页 | `page/create-page` | 见下 |
| 批量建页 | `page/create-pages` | 数组（表格页批量生成用） |
| 删除页 | `page/delete-pages` | `{ids:[…]}` |
| 恢复页 | `page/recover-pages` | `{ids:[…]}` |
| 页改名 | `page/rename` | 对象 |
| 改页元数据 | `page/update-page` / `update-pages` | 对象 / 数组 |
| 改页正文 | `page/update-page-contents` | 数组（§7.3） |

空页 payload（bundle 实测原文）：
```js
{ description, fullPageName: ac(name, Et), name, projectId, type,
  formId, formTypeCode, ratioLeft: 1, ratioRight: 10,
  pageAttributeCommandList: [], pageStructureCommandList: Et,
  content: JSON.stringify({graphs:[],wires:[],linkInfos:[],defs:[]}),
  graphicalPreview: '<svg … viewBox="0 0 2102 1487"><defs></defs></svg>' }
// → ip()（gzip）→ WCe()
```
`type` 数字枚举（实测 `page/list-page-type-brief` 34 种）：
**1=安装板布局图**、2=单线原理图、3=多线原理图、5=标题页/封页、6=目录、7=部件汇总表、8=设备列表、
9=结构标识符总览、10=连接列表、12=端子排总览、13=端子图表、15=插头图表、16=插头总览、
17=箱柜设备清单、18=总览图、19=电缆总览、20=电缆图表、**21=PLC图表**、22=拓扑图、23=图形、24=PDF、
25=部件列表、26=分散设备清单、27=设备连接图、28=端子连接图、29=端子排列图、30=插头连接图、
31=电缆布线图、32=电缆连接图、**33=PLC地址概览**、**34=PLC卡总览**、35=电位总览、36=流体原理图。
（bundle 内 `KY={1:Layout,2:SingleLine,3:MultiLine,4:Others,18:Overview,24:Others}`）

`list-structure-template-brief` **必须带 projectId**：`{type:'0',projectId}` → 实测 200，
返回 `[{id:11798,name:'高层代号、位置代号和文档类型',category:'1',ableDelete:false}]`。

### 7.6 BOM / 物料 / 3D 的存储位置

**项目 BOM 不是独立表，而是项目扩展 KV**：
```js
// 读
query-project-extension {projectId, types:["PART","UNPLACED_DEVICES","ATTRIBUTES","LINK_RULE",
  "DEVICE_NUMBER","DEVICE_PROPERTY","FORM","FRAME","SYMBOL_MACRO","I18N","simulation_3d_data","SYMBOL"]}
// → [{id,projectId,type,valueJson}]，valueJson = gzip+base64
// 写（100ms 防抖）
update-project-extension [{projectId, type:"PART", valueJson: Os(JSON.stringify(parts))}]
```
实测 project 3052：PART 解出 14 条物料（93794B），UNPLACED_DEVICES 8348B，SYMBOL_MACRO 110824B，
FORM 44188B，DEVICE_PROPERTY 34412B。**`simulation_3d_data` 当前项目无该键**（未建仿真）。

→ 「BOM 写入」有两条路：①`collectAndSaveUsedParts()`（平台自己的采集器，最安全）；
②直接改 PART 扩展（危险，会绕过物料校验）。

PDM 主数据写端点确实存在：`material/create-material`（body 带 `createPrivateMaterialCommandList`，
重复料号有专门 toast）、`delete-material`、`update-material-basic-info`；brand/series/category/attribute CRUD 齐全。
**这是企业物料库，污染后影响所有人 → 默认不做。**

3D 器件模型：`pdm/api/device/model/{create,update,delete,query}-device-model`、
`list-device-model-by-page`、`list-associate-material-by-device-model-id`、
`batch-set-device-model-associate-material`；文件走 `file/upload-file(-large)`。

### 7.7 导出：无服务端 API，全客户端

234 个 url 字面量里**零** export/pdf/dxf/excel 端点。三个生成器：

| 格式 | 函数 | 机制 |
|---|---|---|
| PDF | `_9(pageIds, name, ?, mode)` | jsPDF（`new dye(size,'px',dims,true)`）+ VFS 字体 simsun/SimSunBold/msyh/MsyhBold/simhei/SimHeiBold；逐页离屏 SVG → `foreignObject` 转原生 → `svg2pdf`；`mode:'bw'/'gray'` 控色；页间超链接 `o.link(...)`；`o.save(name+'.pdf')` |
| DXF | `UM(pageIds, name, ?, mode, ?)` | 自研 writer `Byt`，`setDrawingExtents`，多页纵向拼版 |
| Excel | `_et(e,t)` | 表格页数据 → `Zet(Net(...))` |
| 线长 CSV | `Not()` | `La().wireLengthTable()` → Blob 下载（仿真页） |
| 3D 导出 | `Mot()`→`Aot()` | 仿真柜体（需先打开仿真舞台） |
| 页 JSON | `exportPageJson` | **仅 `userInfo.userId===339` 可见**（厂商内部账号） |

→ 扩展要导出，只能**复用页面函数**（需把它们暴露出来或触发工具栏）或**自己光栅化**（已有 screenshot 链路）。
「手动保存」= `flushSavePages()` + `update-page-contents`，不是没有保存，而是应用自动做了。

---

## 8. P1 安全档落地取证（2026-12-06，mine-round26..31）

本节是 §7 结论的**可执行化**：把「能做」变成「怎么做才安全」。全部只读取证，
实现见 `eleace-ext/lib/{ea-bridge,ea-api,pages,bom}.ts`，冒烟 46/46 全绿。

### 8.1 显式保存：唯一安全入口是合成 Ctrl+S

先排除了三条错路：

| 方案 | 为什么不行 |
|---|---|
| 自己 POST `update-page-contents` | 画布里未保存的编辑只在 store 里。把服务端读回的正文写回去会**静默丢弃**它们 |
| 取 Pinia store 调 `flushSavePages` | 生产 bundle 里 `__vue_app__` / `__vueParentComponent` / `__vnode` / `activePinia` / `setActivePinia` **全部不存在**，store 不可达 |
| `__eaSaveHook__` 之类自定义钩子 | 生产不存在，是早期探针的臆造 |

**保存链路（逐字）**：
```js
designStore.saveDrawing = Pt(ze=!1, Tt=!0)      // Tt = delay
  Tt || (Fr.length || Ur?.length===0) && Xt.addSavingPageId(page.id)
  await Xt.saveDrawing(Xn, ti, ze, Tt)
pageStore.saveDrawing = U(Lt,qt,ht=!1,_t=!0,ze)
  if (_t) x(Lt), me(); else return le(ht)
me = ca(ae, 30*1e3)                              // 30 秒防抖
le = (Lt=!0,qt) => (me.cancel(), ae(Lt,qt))      // == flushSavePages == 立即落库
ae(): 取 getCurrentQueue()；队列空 → 直接 return + toast「没有需要保存的内容」
      否则 X0(离屏预览) → ip(gzip) → Cy(POST) → V(回写本地 version)
```
`timeMachine.push()` → `tryAutoSave()`（50ms 防抖）→ `saveDrawing(!1,!0)`，
所以 **AICmd create 确实入队，但要等 30 秒**。

**Ctrl+S 路径（关键发现）**：
```js
J$e()  // App setup 中无参调用 → 监听器挂 document.body 的 keydown
f(m): S = ctrlKey && ['s','f'].includes(key.toLowerCase())   // 允许 input 目标
      if (S) { m.preventDefault(); s(key); return }
K_['s'] = wr.Save → Br.trigger(Save, true) → NU(true)
NU (Canvas setup Frt): if (isTabReadonly) return
      d.tryAutoSave.cancel?.(); await d.saveDrawing(G&&(Ie||!ye), !1)   // 第二参 false = 立即 flush
```
要点：
- **`NU` 不受 `rq()`（`lastFocusedPanel==='canvas'`）门控**，焦点在侧栏/输入框也能触发。
- `NU` 前的两个维护调用 `Ss()`（端子引脚跨距清理）与 `vn()`（导线重建，16ms 防抖版 `un`）
  都是真实 Ctrl+S 自己会做的事，**无额外副作用**。
- 只读页被应用自己的 `isTabReadonly` 守卫拦住。
- `defaultPrevented` 可用来判定「应用确实接管了事件」。

实现：`mainWorldTriggerSave()` 派发
`new KeyboardEvent('keydown',{key:'s',code:'KeyS',ctrlKey:true,bubbles:true,cancelable:true})`
到 `document.body`，随后读 `page/list-page-info` 轮询 version；
**只有 version 递增才报 `persisted:true`**。

### 8.2 页 CRUD 的精确契约

wrapper 逐字（`@92912` 起）：
```js
WCe(e)=POST page/create-page            KCe(e)=POST page/rename
gE(e) =POST page/create-pages           LS(e)=POST page/update-page-view (Array|single)
aw(e) =POST page/delete-pages {ids:e}   Jee(e)=POST page/recover-pages {ids:e}
JCe(e)=POST page/update-page            Ey(e)=POST page/update-pages
Cy(e) =POST page/update-page-contents
s7(id)=POST page/list-page-history {pageId:id,pageIndex:1,pageSize:100}
ewe(id)=POST page/query-page-history-content {id}
twe(id)=POST page/restore-page {id}     // id 是 historyId，不是 pageId
```

**rename 必带 version（乐观锁）**，调用点 `@1564379`：
```js
const Xt = vr().getPage(ze.id);
const hn = await KCe({ ...ze, version: Xt.version });   // ze = {id,name,description}
Xt.version = hn.version; Xt.name = hn.name; Xt.description = hn.description;
Xt.fullPageName = ac(Xt.name, Xt.pageStructureList ?? [], Xt.description);
```
→ **请求体只发 `{id,name,description,version}`；fullPageName 由服务端/本地重算，不要传。**

**空页 payload（无表格分支，逐字 `@1570200`）**：
```js
{ description, fullPageName: ac(name, Et), name, projectId, type,
  formId, formTypeCode, ratioLeft:1, ratioRight:10,
  pageAttributeCommandList: [], pageStructureCommandList: Et,
  content: JSON.stringify({graphs:[],wires:[],linkInfos:[],defs:[]}),
  graphicalPreview: '<svg … viewBox="0 0 2102 1487"><defs></defs></svg>' }
// → ip()（content → contentGzip）→ WCe()
```

**`Et`（pageStructureCommandList）两条构造路径**：
1. UI 路径：走页树 `PAGE_STRUCTURE` 祖先，`Xn[node.id] = node.name`，
   再 `Hs(projectId,'page').map((a,i)=>({signType,signTypeName,sequence:i+1,sign,value:Xn[a.signType]}))`。
   **键就是 signType** → 程序化等价于「继承参考页的 `pageStructureList`」（本扩展采用）。
2. `Uhe(projectId, values)`（`@3393111`，逐字）：
```js
const r = (await iI(projectId)).find(a => a.structureType === '0');
if (!r) throw new Error('项目页结构未配置');
return (await aI({projectId, structureTemplateName:r.structureTemplateIdName, structureType:r.structureType}))
  .projectStructureAttributeList
  .filter(a => a.availableType !== '0')
  .map((a,o) => ({signType:a.signType, signTypeName:a.signTypeName, sequence:o+1, sign:a.sign, value:values[a.signType]}));
```

**`ac(e,t,n)`（fullPageName）**：
```js
[t.filter(r=>r.value).map(r=>`${r.sign}${r.value}`).join(''), [e,n].filter(Boolean).join(' ')].join('/')
```

**`Cy` item 精确形状**：`Pu(m,["id","content","graphicalPreview","version"])` → `ip(h)`
→ **`{id, contentGzip, graphicalPreview, version}`**。
`Ewe(e){e.contentSha256=sha256(e.content)}` **全 bundle 只有定义、零调用点 → 写回不需要 contentSha256**。

### 8.3 菜单符号：36 个才是全集（澄清 §7.2）

`Gze(e,t,n,r,i)`：`const a = n?.trim() || void 0; if (!a) { const d = Fl().getMenuSymbol(e); … }`
→ 省略 library 时走**菜单表**。菜单表只硬编码 **36 个 SPECIAL 名 + 4 个 IEC_SYS_Symbol 名**
（`["X","XBS","ERDE2","PLC_CBOX_PLUG_1"]`）。

**「SPECIAL 库有 56 个符号」≠「菜单可解析 56 个」**：只有这 36 个能省略 library。
→ `public/domain/menu-symbols.json` 的 36 条资产**已是全集**，无需补采。

### 8.4 BOM 采集与读取

- 采集：`window.collectAndSaveUsedParts()` → `rle(projectId)`：扫全项目页 graphs 的
  `partsList`/`partsMaterialNos` + `getProjectUnplacedDevices`，递归展开
  `componentGroupItems`/`accessoryItems`（私库 `NE()` 查物料）→ `oa().updatePartsToNew(r,e)`，
  返回 `{projectId, saved, materialNos}`；无部件时早返回 `{saved:0, materialNos:[]}`。
- 读取：`query-project-extension {projectId, types:['PART','UNPLACED_DEVICES']}`
  → `valueJson` gzip+base64，用浏览器原生 `DecompressionStream('gzip')` 解开（零依赖）。
- **不接入** `material/create-material` / `delete-material`（企业物料库全组织共享）。

### 8.5 工程坑（实现时踩到，已修）

| 现象 | 根因 | 处置 |
|---|---|---|
| 新增工具报「未知工具」，但产物里明明有 | Chrome **缓存 service worker 脚本**，复用 profile 时跑旧 SW | 冒烟每次用全新 `--user-data-dir` |
| 长对话中工具执行了却卡住 | `MAX_ROUNDS` 按**整段历史**计数，预算耗尽后结果发不回模型 | 改为单次调用预算（10），耗尽时给出可读回复而非报错 |
| 侧栏只显示 `工具 → ok` | 结果未渲染，用户看不到「已保存到服务器」等结论 | 加 `toolPreview()`，优先显示 verdict/note/rollback |
