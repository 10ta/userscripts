# Toolkit 自用油猴脚本合集

一个脚本，多个小功能。每个功能在 Tampermonkey 菜单里有独立开关（✅ 开 / ⬜ 关），点一下切换并自动刷新页面。只显示对当前网站生效的功能。

开关分两种：全局开关对所有网站生效；标有"（本站）"的是按网站开关，只对当前网站开启或关闭（例如解除复制限制，只在需要的网站上开）。

## 安装

安装 Tampermonkey（或 Violentmonkey）后，打开下面的链接即可安装，之后会随 Release 自动更新：

https://github.com/10ta/userscripts/releases/latest/download/toolkit.user.js

## 功能列表

<!-- modules:start -->
| 模块 | 默认 | 作用站点 | 说明 |
|---|---|---|---|
| 字体替换 (`font-inject`) | 按网站（预置 0 个） | 全部 | Use my own sans / serif / mono font stacks on pages, keeping icon fonts intact. |
| 改用衬线字体 (`font-serif`) | 按网站（预置 0 个） | 全部 | Use the serif stack of font-inject on this site. |
| 点时间戳复制 fxtwitter 链接 (`fxtwitter-link`) | 开 | /(^\|\.)x\.com$/ /(^\|\.)twitter\.com$/ | Click a post timestamp on X/Twitter to copy its fxtwitter.com link (tracking parameters removed). |
| 隐藏分享按钮 (`x-hide-share`) | 开 | /(^\|\.)x\.com$/ /(^\|\.)twitter\.com$/ | Hide the Share button under posts on X/Twitter. |
| 解除复制/右键限制 (`remove-web-limits`) | 按网站（预置 61 个） | 全部 | Unblock copy, cut, text selection and the context menu on sites that disable them. |
| Twemoji 替换 (`twemoji-everywhere`) | 开 | 全部 | Map common emoji font names to the locally installed Twemoji (COLR) font. |
<!-- modules:end -->

（上表由构建脚本根据 `src/modules/` 自动生成，不要手动修改。）

## 独立脚本（standalone）

放在 `standalone/` 目录里的 `*.user.js` 不打包进 Toolkit，而是各自作为独立脚本发布，在 Tampermonkey 里单独安装：每个脚本拥有完整的原生运行环境（自己的 `@grant`、`@run-at`、沙箱），开关用 Tampermonkey 弹出菜单里每个脚本自带的启用开关。构建时会把 `@updateURL` / `@downloadURL` 指向本仓库的 Release，并自动给版本号追加最后一次提交该文件的时间（如 `0.6.4` → `0.6.4.202610132101`），所以改完直接 push 就会触发更新，不需要手动改 `@version`。文件名必须以 `.user.js` 结尾，且不要用 `+` 等特殊字符（会出现在下载链接里）。

安装链接：

<!-- standalone:start -->
- Southplus Plus：https://github.com/10ta/userscripts/releases/latest/download/south-plus-plus.user.js
<!-- standalone:end -->

### 更新独立脚本的流程

**不需要手动改版本号。** 构建时会在脚本自己的 `@version` 后面追加"最后一次提交这个文件的时间"（UTC，精确到分钟），例如 `2.57.73` 会变成 `2.57.73.202610140115`。只要文件有新提交，版本号就一定变大，Tampermonkey 就会更新。想改 `@version` 也可以，只是不必要。

1. **替换文件**：把新版脚本覆盖到 `standalone/` 里的**同名**文件（如 `south-plus-plus.user.js`）。不要改文件名，否则安装链接会变。
2. **补回本地改动**：如果是拿上游的新版整个覆盖，之前在仓库里对它做过的修改会被冲掉，需要重新加上。这些修改列在下方的「本地改动记录」里。
3. **检查元数据**：
   - `@name` 和 `@namespace` 尽量保持不变。Tampermonkey 用这两项识别"是不是同一个脚本"，改了以后会被当成另一个新脚本：旧的不会自动更新，得手动卸载旧的、重新安装。
   - `@updateURL` / `@downloadURL` 不用管，构建会自动改写。
4. **本地检查（可选）**：执行 `npm run build`，能通过语法检查就会生成 `dist/<名字>.user.js`。可以把它粘贴进 Tampermonkey 试一下。
5. **提交并推送**：

   ```bash
   git add standalone/
   git commit -m "sp++: 更新到 x.y.z"
   git push
   ```

6. **自动发布**：推送到 main 后，GitHub Actions 会构建并发布新的 Release。已安装的脚本会在 Tampermonkey 下次检查更新时自动更新。如果想马上更新，可以在 Tampermonkey 里点"检查更新"。

新增一个独立脚本的流程相同：把 `名字.user.js` 放进 `standalone/` 即可。构建会自动把它的安装链接写进上面的列表（本地执行 `npm run build` 后，README 一并提交）。

### 本地改动记录

`south-plus-plus.user.js`（上游 3.13）的改动都带有 `[local perf]` 注释，覆盖新版后搜这个标记逐处补回。目的是让页面空闲时不再持续重绘（CPU/GPU 发热）：

- **「装饰动效循环播放」默认改为关**（`spp_fx_loop`）：设置项定义、设置面板、`fxLoopOn()` 三处的默认值 `true` → `false`，提示文字同步修改。
- **动效总闸覆盖所有无限动画**：上游的 `FX_LESS_SEL` 是手写名单，漏了图墙无图卡片的扫光、站外导航转盘、版头 loader 等。在 `fxLoopOn()` 后面加了 `collectInfiniteAnimSelectors()` / `fxScope()` / `buildFxAutoCss()`，并改写了 `applyFxGate()`、`initFxGate()`：扫描样式表，把所有 `infinite` 规则生成 `html.spp-fx-less …{animation:none}`，写进 `<style id="spp-fx-auto">`（悬停才触发的动画、星空流动不受影响）。
- **首页星图（`initEnhancedGalaxy`）**：动效关时 `start()` 只画一帧静态星图，不再跑 60fps 的 rAF（原来每秒写入约 1200 次 style）；`selectPlanet()` 和 `paintNodeStyle()` 末尾补了 `if (!raf) paint(0);`。
- **站外导航转盘（`buildFriendChrono`）**：动效关时巡航从 rAF 改为 250ms 定时器（`flkSchedule()`，`stopRaf()` 同步修改）；`flkUpdateTelemetry()` 的百分秒改用 `nodeValue` 写入、日期只在变化时写，避免每 35ms 唤醒一次监听 body 的 MutationObserver。
- 旧版对 `initStarfield()` 的改动（删掉星星层）不再需要：上游已把星空流动改为可选项 `spp_star_motion`，默认关闭（星星静止）。

**新功能放哪里：**

- **Toolkit 模块**（`src/modules/`，`register` 写法）：小功能、纯 CSS 或少量事件处理，希望和其他功能共用一个脚本、统一在 Toolkit 菜单里开关，适合按网站开关的功能。
- **独立脚本**（`standalone/`）：现成的第三方脚本；需要 `@grant none` 在网页环境里运行、依赖精确的 `@run-at` 时机、用到 `@require` / `@resource` / `@connect`；逻辑较复杂、希望出问题时不影响其他功能。

## 按网站开关的数据保存

按网站开关的"正式名单"是模块代码里的 `enabledByDefault` 加上例外名单 `defaultSites`，跟随仓库同步到所有浏览器。在菜单里切换只会在当前浏览器记录**本地改动**（额外开启 / 额外关闭的网站），叠加在正式名单之上：

- 本地改动保存在 Tampermonkey 的脚本存储里，脚本更新不会丢失；删除脚本、卸载扩展或重置浏览器时会丢失。每个浏览器各自一份。
- 有本地改动时，对应模块下面会出现 **📋 导出本地改动**：复制成可以直接粘贴进 `defaultSites` 的格式。整理进代码并 push 后，所有浏览器都会生效。
- 写回代码后，可以用 **🧹 清除本地改动** 清空本地记录（不清也没关系，已经写进名单的"额外开启"会自动变成多余项）。

## 新增功能

```bash
npm run new -- my-feature "我的新功能"   # 生成 src/modules/my-feature.js
# 编辑 run(ctx) 里的逻辑
npm run build                            # 本地构建到 dist/toolkit.user.js
```

把 `dist/toolkit.user.js` 的内容粘贴进 Tampermonkey 就能在本地测试。确认没问题后 push 到 main，GitHub Actions 会自动构建、发布 Release，已安装的脚本随后自动更新。

模块写法：

```js
register({
  id: 'my-feature',                 // 唯一 ID，也是开关的存储键，发布后不要再改
  name: '我的新功能',               // 菜单显示名称
  description: '一句话说明',
  enabledByDefault: false,          // 首次安装时是否默认开启
  match: [/(^|\.)example\.com$/],   // 只在这些域名生效；省略则对所有网站生效
  // parent: 'font-inject',          // 在菜单中缩进显示在另一个模块下面（作为它的子选项）
  // scope: 'site',                  // 改为按网站开关（菜单显示"（本站）"）
  // defaultSites: ['example.com'],  // 按网站开关时的例外名单（含子域名）：
  //                                 //   enabledByDefault 为 false 时是"默认开启的网站"，为 true 时是"默认关闭的网站"
  run(ctx) {
    ctx.addStyle('body { ... }');           // 注入 CSS
    ctx.onReady(() => { /* 操作 DOM */ });  // 等 DOM 就绪
    ctx.get('key', 默认值);                 // 本模块私有存储
    ctx.set('key', 值);
    ctx.log('调试信息');
    ctx.host;                               // 当前域名
    ctx.page;                               // 页面真实的 window，用于修改页面自身的 JS
    ctx.expose(fn);                         // 把函数交给页面 JS 调用前先包一层（Firefox 需要）
  },
});
```

`run` 在 `document-start` 阶段执行，注入样式不会闪烁；需要操作页面元素时放进 `ctx.onReady`。每个模块在独立作用域里运行，顶层变量不会互相冲突。

## 目录结构

``` bash
src/core.js           模块注册、开关菜单、运行时
src/modules/*.js      每个文件一个功能（以 _ 开头的文件不会被打包）
scripts/build.mjs     构建：拼接、语法检查、生成 README 功能表
scripts/new-module.mjs 新建模块模板
standalone/*.user.js  独立脚本，单独发布、单独安装
```

版本号格式为 `年.月日.构建序号`（月日、构建序号补零，如 `2026.0922.00020`），保证按数字比较时始终递增，Tampermonkey 能正确识别更新，GitHub 的 Release/Tag 列表也能按正确顺序排列。

## Debug

在控制台查询实际调用名字: 当前示例为merri开头的

```javascript
(await queryLocalFonts())
  .filter(f => /merri/i.test(f.family))
  .map(f => `${f.family} | ${f.fullName} | ${f.style}`)

```

## 致谢与许可

`src/modules/remove-web-limits.js` 基于 [Cat73/remove-web-limits](https://github.com/Cat7373/remove-web-limits) 及 [qxin 的修改版](https://github.com/qxinGitHub/Remove-web-limits-) 重写，原项目采用 LGPLv3 许可。