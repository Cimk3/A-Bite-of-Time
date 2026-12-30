# 方寸街区 / Fangcun District

《方寸街区》是 Minecraft 基岩版创造模式场景装饰附加包，提供料理、餐具、广告画、电子设备，以及医疗、家居、教学、实验、政务、服装店、交通、电气、新闻和军警等场景摆件。设备与广告采用固定展示内容，不扩展为运行系统。

## 安装

1. 从 [Release 下载页](https://github.com/Cimk3/A-Bite-of-Time/releases/latest)下载 `.mcaddon` 并打开导入；也可分别导入行为包（BP）和资源包（RP）。
2. 建议先备份世界，然后在世界设置中同时启用同一批次的 BP 与 RP。无需开启实验功能。
3. 进入创造模式，从物品栏分组查找物品，或使用下方命令取得。`/function mcpe_food/build_info` 可显示 BP 构建标识；请同时核对启用的 RP 批次。

目标环境为 Minecraft 基岩版国际正式版 26.52 的 Windows 和安卓客户端。客户端、触屏、普通模式、官方灵动视效、联机及性能结果见[验证记录](docs/VALIDATION.md)。

1.2.5 新增 4 款手机、2 款货架与 5 件军警装备。执行 `/function mcpe_food/tasting_125`。[操作说明](docs/RELEASE_v1.2.5.md) · [草图](docs/SKETCH_1.2.5.svg) · [离线预览](previews/edition-125.png)

1.2.2 新增「出版与公文」，可编辑书籍、法案文件和报纸。创造模式执行 `/function mcpe_food/publications`。[编辑、署名、管理员授权与历史版本](docs/RELEASE_v1.2.2.md)

1.2.1 支持 5×2 格黑板、货架连续组合和四层混合蒸笼。[操作与联机说明](docs/RELEASE_v1.2.1.md)

1.2.0 新增超市、教育、民航与机场、中餐和电气设备共 19 件。[新品及摆放说明](docs/RELEASE_v1.2.0.md)

1.1.1 修复六件台柜的缺面和接缝，收录消防救援、洗衣店、维修店的 23 件摆件、设备精修及四件公交设施。六件台柜可继续摆放桌面物件。[实机复验说明](docs/TRIAL_1.1.0.md)

1.0.1 修整 ASML 光刻机、四款笔记本、壁挂吹风机和饮料冷柜。1.0.0 加入 19 件酒店、图书、便利店和街区摆件，并精修 10 件既有模型。从旧版升级请参考 [1.0.0 实机复验说明](docs/TRIAL_1.0.0.md)。

## 摆放与使用

- 普通摆件可放在支持的完整顶面、半砖或倒置楼梯顶面；正放楼梯不支持。较高设备需要留出上方空间。
- 壁挂物品和广告屏需要完整背墙及空出的前方空间。大屏从点击的左下角向右上展开，墙面与空间均须完整。
- 吸顶悬臂屏需点击完整天花板底面放置，并保留支撑和下方空间。
- ICU 病床占 1×2 格，CT／CTA／DSA 占 2×3 格。空手点击病床任一支撑格的顶面可收回整张床。
- 空手点击摆件、展示实体或对应墙面可打开收回入口。服装只能放入兼容展示架，不能穿戴或单独摆放。
- 菜品、餐具、托盘和服装展示架等已有交互按游戏内菜单操作；设备、镜面和广告屏为静态展示。

## 常用命令

| 命令 | 用途 |
|---|---|
| `/function mcpe_food/tasting_120` | 领取 1.2.0 全部 19 件新品 |
| `/function mcpe_food/tasting_new` | 领取原有街区展示物品 |
| `/function mcpe_food/laboratory_equipment` | 实验设备 |
| `/function mcpe_food/medical_equipment` | 医疗器械 |
| `/function mcpe_food/electrical_equipment` | 电气设备 |
| `/function mcpe_food/news_equipment` | 新闻设备 |
| `/function mcpe_food/military_police_equipment` | 军警物品 |
| `/function mcpe_food/government_equipment` | 政务设备 |
| `/function mcpe_food/clothing_store` | 服装展示设施和服装 |
| `/function mcpe_food/transit_equipment` | 交通站务 |
| `/function mcpe_food/digital_ad_screens` | 电子广告屏 |
| `/function mcpe_food/electronics` | 电子设备兼容发放列表 |
| `/function mcpe_food/tasting_all_chinese` | 中餐全量列表 |

## 兼容与资源

保留既有物品、方块、配方和存档记录；普通色图与官方灵动视效 PBR 数据均使用本包私有资源。附加包不覆盖原版模型、贴图、材质、粒子或全局光照。新增内容不增加生存获取链或设备运行系统。

## 文档

- [完整物品目录](docs/CATALOG.md) · [广告说明](docs/ADVERTISEMENTS.md)
- [维护说明](docs/DEVELOPMENT.md) · [项目上下文](docs/PROJECT_CONTEXT.md)
- [进度](docs/PROGRESS.md) · [问题记录](docs/KNOWN_ISSUES.md) · [验证记录](docs/VALIDATION.md)
- [更新记录](docs/CHANGELOG.md) · [项目协作规则](AGENTS.md)

代码及美术源的使用条款见 [LICENSE](LICENSE)。
