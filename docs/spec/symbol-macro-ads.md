# 把 EPLAN 符号宏提取到 ADS

符号宏进 ADS 走的是「先从部件上找出原理图宏，再按变量放到图纸上拆开，最后写成宏变量 JSON」。功能模板是另一路，只在部件自己没有功能模板时，才用宏里的符号补功能模板。

## 写到哪里

一个部件导出成一份 gzip 压缩的 JSON，格式名是 `ea-part-ads`。符号宏相关的内容落在三处：

- `materials[].macroRefKey` 指向第一个成功读到的符号宏。
- `resources.macros[]` 是宏本身。每个宏有 `refKey`、`name`、`folderPath`、`variants`。`.ema` 的 `category` 是 `WINDOW_MACRO`，`.ems` 是 `SYMBOL_MACRO`。
- `resources.symbols[]` 是宏里出现过的符号目录，按「符号库 + 符号名」去重。`IEC_symbol` / `IEC_symbole` 写成 `IEC_SYS_Symbol`。

每个宏变量的 `content` 是再套一层 JSON 字符串，里面是 `graphs`、空的 `wires`、空的 `linkInfos`、`defs`。符号图形不展开成线条，只留符号名和库名，由 ACE 按符号库再画。带尺寸的黑盒、PLC 盒会在这个占位 SVG 里写一个矩形。

功能模板不在宏里。它写到 `materials[].otherAttributes.features`。`resources.features` 只是这些功能定义路径的目录。

## 选哪个宏文件

只读原理图符号宏，不读三维宏 `ARTICLE_MACRO`。按这个顺序收集，同路径只留一次：

1. `ARTICLE_GROUPSYMBOLMACRO_IEC`
2. `ARTICLE_GROUPSYMBOLMACRO`
3. `ARTICLE_GROUPSYMBOLMACRO_NFPA_MM`
4. `ARTICLE_GROUPSYMBOLMACRO_NFPA_INCH`
5. `ARTICLE_GROUPSYMBOLMACRO_GB_CCC`
6. `ARTICLE_GROUPSYMBOLMACRO_GOST`
7. `ARTICLE_GROUPSYMBOLMACRO_CUSTOM_MACRO` 的 1 到 10

路径里的 `$(MD_MACROS)` 会展开。文件不在时，`.ema` 和 `.ems` 互换再找一次。这些属性都空时，才用部件列表上那条宏路径。一个都找不到，ADS 里就没有符号宏，进度里记「没有符号宏」。

## 怎么从宏里取出内容

必须先有打开的 EPLAN 项目。导出开始时记下当前图纸页，读完用安全点回滚，图纸上不留临时放置。同一宏文件按修改时间缓存，最多留 8 个。

每个宏只读三种表达类型：多线、总览、单线。图形和部件放置属于二维布局，不进符号宏。多线如果列不出变量，仍试变量 0。变量序号 0、1、2 写成 A、B、C。

每个变量的读取顺序是：

1. 打开这个表达类型和变量，记下宏原点。
2. 总览先从宏对象本身读一遍，用来保住盒子尺寸。
3. 把宏放到图纸远处（大约 X = -200000，每个变量再左移 4000）。先按成组放置。
4. 成组结果里符号少于 2 个，并且不是「只有 1 个符号、图形不超过 2 个」，就丢掉这次结果，再拆组放一次。
5. 总览如果宏文件里已经读到内容，放置结果只用来补「有尺寸的设备盒」；宏文件里已经有可用尺寸的盒子，就不再用放置结果替换。
6. 没有图纸页时，只读宏对象，不放置。

放置和直接读宏，都把对象摊平后分成三类：

- `SymbolReference` 进符号表。三维部件放置符号（功能定义或符号名是部件放置）直接丢掉。宏边框图形丢掉。块引用拆成内部图形和文本。
- 图形命名空间里的直线、矩形、折线、圆、文本进图形表。
- 属性文本、宏盒上的文本进文本表。路径功能文本丢掉。

符号按盒子、连接点、其他符号分开，再按左上角排序后写入表格。每一行记下：宏变量、表达类型、符号名、功能定义、符号库、符号变量、相对基准点、宽高、连接点代号、连接点描述、插头代号、旋转角度。

符号名优先用 `FUNC_SYMB_NAME`，库名优先用 `FUNC_SYMBLIB_NAME`，没有再用符号变量上的主符号。功能定义取中文名，没有中文再用英文。黑盒和 PLC 盒的宽高取包住全部连接点的矩形，基准点改到这个矩形中心；太小则用包围盒。连接点才读连接点代号、描述和插头代号。

全部变量读完后做一次连接点折叠，按变量和表达类型分组：

- `PLCCP2` 旁边有配对的 `ACBP`，把 `PLCCP2` 改名为 `PLCCP`，删掉 `ACBP`，并打上「已替换」标记。
- `DCP2` 旁边有配对的 `ACBP`，把 `DCP2` 改名为 `DCP`，同样删掉 `ACBP`。
- 配对看变量方向：A 在下方、C 在上方、左右变量在对应一侧，对齐容差约 1.5。

## 写成宏变量

同一「宏变量 + 表达类型」合成一个 variant。表达类型写成：

| 读到的类型 | `variants[].representationType` | 符号上的 `representationType` |
|---|---|---|
| 多线 | `Multi-line` | 1，多线 |
| 总览 | `Overview` | 2，总览 |
| 单线 | `Single-line` | 4，单线 |

一个宏一种内容都没有时，仍写一个空的变量 A、多线，避免宏记录是空的。

写每个符号时会丢掉两类：变量 A 里的结构盒（功能定义含「结构盒」，或 SPECIAL 库的 `SC`；黑盒保留），以及部件放置符号。其余符号变成 `graphs` 里 `type = "symbol"` 的一项，编号 `s1`、`s2`。

符号名还会再改一次：

- SPECIAL 库的 `DCPNG` 写成 `DCP`，并按变量方向挪基准点。
- SPECIAL 库的 `PLCCPOV` 写成 `PLCCP`。
- `PLCC` 的变量一律写成 A。
- PLC 连接点和 `DCP2` 的变量 E/F/G/H 写成 A/B/C/D。
- `DCP2` 在对应方向 20 mm 内还有断开符号（`ACBP`、`DCBR`、`CBRK`、`BRK`，或功能定义含「断开」）时，名字再改成 `DCP`。

`symbolInfo` 里是库名、符号名、变量（空则 A）、表达类型、`defId`。`fields.featureDefinition` 是功能定义；黑盒、PLC 盒、PLC 箱再加 `bpDirection = In/Out`。`param` 里是占位 SVG、连接点列表；连接点或有插头代号时带上 `plugLocation`、`plugLocationAuto`。折叠过的符号带 `replaced: true`。

有宽高（两边都至少 1）的符号，位置写成矩形左上角，并带 `width`、`height`。EPLAN 坐标 Y 向上，写进 ADS 时换成画布用的左上角、Y 向下。普通符号位置就是相对基准点。旋转写在图形变换里。

图形按原来的类型写成 `g1`、`g2`。文本写成 `t1`、`t2`，但已经挂到符号上的属性文本不再单独出现。连接点属性文本挂回对应符号。宏属性文本如果内容是空的，用这个部件的部件编号、型号、订货号填上。路径功能文本不写。

施耐德部件还有一步：非布局变量里，圆圈形接地图形会改成 `ERDE` 符号，并和 `DCPNG` 的位置对齐。

同一宏里，相同「库 + 导出后的符号名 + 变量 + 表达类型」只建一条 `defs`。这些符号再汇总进 `resources.symbols`。

## 功能模板和宏的关系

功能模板先从部件的 `FunctionTemplatePositions` 读，不从宏里猜。每一条模板写成一条 feature：第一条 `isMainFunction = true`。功能定义、符号、连接点按这个顺序补，已经有的值不覆盖：

1. 功能定义库里的中文名称；没有再用模板上的功能定义文本。纯数字不算。
2. 模板上的符号属性。兼容格式 `库;符号号;变量号` 会到符号库里把符号号换成符号名。
3. 功能定义上的 `BaseSymbol`。
4. 再没有，就用功能定义类别、组、编号，到 `IEC_symbol`、`GB_symbol`、`SPECIAL` 里找默认符号和默认针脚。
5. 连接点代号和描述先用模板上的汇总值，没有再逐针拼接，还没有再用功能定义默认针脚。导出时用 `¶` 分隔。

部件上一条功能模板都没有时，才用宏里实际出现的符号补 `otherAttributes.features`。这时每个符号一条：功能定义、符号库、符号名、变量、连接点、插头代号。黑盒或没有连接点代号时，`linkPointIndex` 写 `null`。宏里有功能模板时，宏符号不再覆盖部件上的模板。
