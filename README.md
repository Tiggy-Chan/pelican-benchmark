# 《鹈鹕测试》——人类自古以来就痴迷于画鹈鹕骑自行车

![cover](docs/cover.jpg)

▶ **Bilibili 4K 60fps 成片观看**：[https://www.bilibili.com/video/BV1FD1rzJEVe](https://www.bilibili.com/video/BV1FD1rzJEVe)

> 一支 **2:17（137.0 秒，120 BPM，4K 3840×2160 @ 60fps）** 的全代码程序生成艺术史动画短片。
> 一只鹈鹕骑着自行车，沿一条贯穿全片的道路，依次穿过 **20 个不同时代、地域与艺术风格** 的画框，每过一道画框便逐寸变换画风；全片画面由 `p5.js + p5.brush` 与 Canvas 2D 纯函数 `renderAt(t)` 绘制，配乐与音效全部由同源 Web Audio 引擎程序合成，**零外部图片、视频或音频素材**。

## 快速预览与本地渲染

环境要求：Node 20+、Google Chrome（macOS 推荐）。

```bash
npm install                    # 安装 p5 / p5.brush / puppeteer-core / ffmpeg-static
npm run dev                    # 启动浏览器实时预览（含实时 Web Audio、1080p/4K 切换与进度拖动）
npm run render:audio           # 离线渲染 48 kHz 16-bit 立体声 out/soundtrack.wav
npm run render:film            # 4 路独立 Chrome 分段流式导出最终 4K 60fps 音画成片 MP4
node tools/sheet.mjs --mode overview --out out/overview.png  # 生成 24 格全片接触表
```

## 全片 24 格总览

![overview](docs/overview.jpg)

## 全片结构（120 BPM · 2:17）

- **Intro（`0:00–0:05`，2.5 小节）**：纸张质感衬线纪录片字幕、角落摹本素描《图一 鹈鹕骑行图（摹本）》、强拍落字「——早在自行车被发明之前。」
- **20 个时代版块（`0:05–2:05`，每版 3 小节 = 6.0 s，脚踏一圈 = 2 拍）**：

| # | 时代与画风 | 核心梗 / 技法 | 程序合成配乐 | 源码 |
|---|---|---|---|---|
| 01 | **撒哈拉岩画**（约前 4000，塔西里风格） | 赭石颜料岩壁、牧人与琴形长角牛停下围观 | 手鼓与人声吟唱 | [s01_sahara.js](src/scenes/s01_sahara.js) |
| 02 | **埃及壁画**（约前 1300） | 王名框「鹈鹕测试」、18 格底稿、第 2 小节定格标准侧身姿 | 埃及竖琴 | [s02_egypt.js](src/scenes/s02_egypt.js) |
| 03 | **汉画像石拓片**（约 100，水墨） | 黑底白线拓片质感，混入车马出行队列 | 汉代编钟与鼓 | [s03_han.js](src/scenes/s03_han.js) |
| 04 | **唐代白描**（约 750，水墨） | 纯墨线「吴带当风」，羽毛与长帛随风翻飞 | 唐代琵琶 | [s04_tang.js](src/scenes/s04_tang.js) |
| 05 | **宋代山水**（约 1000，水墨） | 致敬范宽巨碑山水，鹈鹕极小、第 2 小节 2.45× 推镜寻找 | 宋代古琴 | [s05_song.js](src/scenes/s05_song.js) |
| 06 | **清明上河图**（约 1100，水墨淡彩） | 界画淡彩骑过汴河虹桥，桥上路人与漕船船夫纷纷回头 | 笛子加锣鼓 | [s06_qingming.js](src/scenes/s06_qingming.js) |
| 07 | **玛雅抄本**（约 1200） | 树皮纸折页书，玛雅点横数字每圈实时记录踏板圈数 | 玛雅陶笛与木鼓 | [s07_maya.js](src/scenes/s07_maya.js) |
| 08 | **莫卧儿细密画**（约 1600） | 金色花边框与宫廷花园，宾客从多视角同时围观 | 西塔琴与塔布拉鼓 | [s08_mughal.js](src/scenes/s08_mughal.js) |
| 09 | **八大山人写意**（约 1690，水墨） | 80% 生宣留白、寥寥数笔，与石上孤禽同步翻白眼 | 箫 | [s09_bada.js](src/scenes/s09_bada.js) |
| 10 | **爪哇皮影戏**（约 1800，10fps） | 镂空牛皮皮影、3 根可见操纵杆、一顿一顿的车轮 | 甘美兰 | [s10_wayang.js](src/scenes/s10_wayang.js) |
| 11 | **浮世绘**（1830s，广重东海道） | Bokashi 天空、富士山、东海道松并木与惊愕飞脚 | 三味线与拍子木 | [s11_ukiyoe.js](src/scenes/s11_ukiyoe.js) |
| 12 | **梵高《星月夜》**（1889） | 厚涂油画，漩涡星空与星环随自行车轮 1:1 同步旋转 | 浪漫弦乐 | [s12_vangogh.js](src/scenes/s12_vangogh.js) |
| 13 | **蒙克《呐喊》**（1893） | 骑过峡湾木桥，呐喊者变成被鹈鹕吓到的路人 | 弦乐与走调尖叫 | [s13_munch.js](src/scenes/s13_munch.js) |
| 14 | **《诺斯费拉图》**（1922） | 实体不出现，只有拉长黑影爬上哥特楼梯墙；尾拍通电转场 | 默片钢琴与管风琴 | [s14_nosferatu.js](src/scenes/s14_nosferatu.js) |
| 15 | **示波器矢量图**（1950s） | 14→15 影子通电无缝切入；拧错旋钮扭成李萨如图形下一拍弹回 | 正弦波蜂鸣与电子管嗡嗡声 | [s15_oscilloscope.js](src/scenes/s15_oscilloscope.js) |
| 16 | **8-bit 像素游戏**（1980s，12fps） | 虚构横版平台，250×250 原生像素跳坑吃星币、强拍弹出 1UP | 四声道芯片音乐 | [s16_pixel.js](src/scenes/s16_pixel.js) |
| 17 | **早期聊天窗口**（2000s，8fps） | 虚构「飞鸽传书 2003」+ 64 色 Bayer 抖动动图 + 强拍窗口抖动 | MIDI 铃声与消息提示音 | [s17_chat.js](src/scenes/s17_chat.js) |
| 18 | **蒸汽波**（2010s） | 粉紫青网格、低多边形棕榈、大理石胸像 + 第 2 小节 VHS 跳针 | 151.2→120 BPM 磁带降速混响与跳针 | [s18_vaporwave.js](src/scenes/s18_vaporwave.js) |
| 19 | **竖屏短视频**（2020s） | 收窄为 9:16 竖屏黑边、虚构「微帧」点赞弹幕、进度条走完精准过框 | 现代流行节拍 | [s19_short.js](src/scenes/s19_short.js) |
| 20 | **代码美学**（2020s） | 深色编辑器 SVG 代码逐行写出，全片最精致的矢量鹈鹕答卷 | 干净钢琴加合成器 | [s20_code.js](src/scenes/s20_code.js) |

- **Outro（`2:05–2:17`，6 小节 = 12.0 s）**：拉远展开 **7×3 展墙**（20 格定格 + 第 21 格空新闻发布会席位「鹈鹕（本人）」）→ 全乐器齐奏渐弱 + 强拍闪光灯推镜 → 尾拍鹈鹕从席位后方骑车掠过，只留一声车铃。

## 架构目录

- `src/beat/` — 120 BPM 主时间轴、20 版块元数据、复古时间量化
- `src/kit/` — `p5.js + p5.brush` WebGL 桥接、确定性 PRNG、4K 分辨率感知烘焙缓存、水墨共享引擎（`ink.js`）、画框与标题卡
- `src/rig/` — 参数化鹈鹕 + 自行车骨骼木偶（双腿/双翼 2-bone IK，脚踏一圈 = 2 拍）
- `src/scenes/` — `intro.js`、`s01_sahara.js` ~ `s20_code.js`、`outro.js`、`registry.js`
- `src/main/` — `renderAt(t)` 调度、连续长卷镜头、穿框推近、浏览器播放器
- `audio/` — 同源 Web Audio 程序合成引擎（含蒸汽波 151.2→120 BPM 磁带四步管线）
- `briefs/` — `STYLE.md` 与全部 20 份时代美术简报
- `tools/` — 本地预览服务、截图、接触表、离线 WAV 渲染、零盘占分段流式 4K 导出

## 开源协议

本项目源码采用 **[MIT License](LICENSE)** 开源。
第三方开源依赖及版权致敬声明详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
