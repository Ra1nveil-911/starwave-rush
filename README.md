# 星轨电台 · Starwave Rush

[打开游戏](https://ra1nveil-911.github.io/starwave-rush/)

五位电台信使在云端城市里收集星碟。点顶部的起点按钮可从任意街区开始。每 360 米进入下一站，六站共 2,160 米，绕完一圈会继续生成新路线。场景会不断延伸，挑战持续到撞上障碍。五位角色使用相同的运动规则和碰撞范围。

| 起点 | 特殊障碍 | 应对 |
| --- | --- | --- |
| [云朵商街](https://ra1nveil-911.github.io/starwave-rush/?start=1) | 弹跳音箱 | 沿弧形星碟跳过音箱 |
| [星糖海湾](https://ra1nveil-911.github.io/starwave-rush/?start=2) | 翻卷海浪 | 从浪尖上方跳过 |
| [霓虹夜市](https://ra1nveil-911.github.io/starwave-rush/?start=3) | 霓虹光栅 | 从光束下面滑过 |
| [樱花邮局](https://ra1nveil-911.github.io/starwave-rush/?start=4) | 速递邮车 | 避开驶进黄色标线的车辆 |
| [极光冰港](https://ra1nveil-911.github.io/starwave-rush/?start=5) | 破冰尖峰 | 跳过冰棱 |
| [月面乐园](https://ra1nveil-911.github.io/starwave-rush/?start=6) | 低空飞碟 | 在飞碟下滑行 |

| 动作 | 键盘 | 手机 |
| --- | --- | --- |
| 选人 | 左右键或点头像 | 点头像或横向滑动 |
| 开始 | 空格或点开始跑酷 | 点开始跑酷 |
| 变道 | ← → 或 A D | 左右滑 |
| 跳跃 | ↑、W 或空格 | 上滑 |
| 滑铲和快速落地 | ↓ 或 S | 下滑 |
| 暂停和继续 | Esc 或 P | 点击暂停和继续 |
| 静音 | M | 点击喇叭 |

橙色路栏可以跳过，粉色闸门需要下滑，红叉只能绕行。迎面列车会鸣笛并亮起轨道警示灯，及时变道避开车头和车厢。约 85 米处第一次遇到列车，向左可进入双层高架。沿蓝色斜坡登上第一层，沿紫色斜坡继续登上第二层。每米 5 分，每个星碟 10 分，连捡满 12 枚后每枚 20 分。收集 56 枚触发 4.5 秒飞行，自动吸附星碟并获得三倍星碟分。磁铁持续 9 秒，每 18 组障碍生成一个护盾，可抵消一次碰撞，幸运星奖励 500 分。

最高分、起点、选人和声音偏好保存在当前浏览器的本地存储。切到后台会暂停。建议使用支持 WebGL 2 的新版浏览器。

## 本地预览和开发

发布文件已包含在仓库中。在根目录运行 `python -m http.server 8080`，然后打开 [本地预览](http://localhost:8080/)。请使用 HTTP 服务加载 3D 文件。

编辑时使用 Node.js 22 或更新版本。执行 `npm ci` 安装依赖，`npm test` 运行规则测试，`npm run build` 生成浏览器加载的 `app.js`。GitHub Pages 从 main 分支根目录发布。

- `src/run.js` 管理固定步长、随机路段、移动、碰撞和分数。测试使用可复现的种子。
- `src/world.js`、`src/paint.js` 和 `src/districts.js` 负责道路、场景和特效，`src/doll.js` 与 `src/stage.js` 负责角色。
- `src/audio.js` 使用 Web Audio 实时合成原创新曲与反馈音效。
- `src/main.js` 管理菜单、按键、触控、存档与每帧更新。

使用 Blender 4.5 LTS 重新生成模型时，运行 `blender -b --factory-startup --python creation/make_crew.py -- models`。模型和可编辑的五人场景会写入 models 目录。将生成的五个 GLB 放入 assets 便可替换游戏模型。场景中的衣服和头发使用名为 Tint 的顶点颜色。角色动作在网页端实时计算。

Lumi、Rin、Sola、Vivi、Mio 为原创角色。云端城市的远景以[首尔市汉江资料](https://english.seoul.go.kr/service/amusement/hangang/)为灵感，背景和街景为程序绘制。页面使用 [Three.js](https://threejs.org/)、[Fredoka](https://fonts.google.com/specimen/Fredoka) 和 [Lilita One](https://fonts.google.com/specimen/Lilita+One) 的字形。第三方许可见 [licenses](./licenses)。
