# 猴子拆炸弹 · 三人联机版

三个人各拿一部手机打开同一个网址，分别扮演 🙉聋猴 / 🙊哑猴 / 🙈瞎猴，靠互相传消息合作拆弹。
数据用 Firebase Realtime Database 同步，配置已经写在 `src/firebase.js` 里，不用再改。

## 先在电脑上测试一遍（可选但建议）

需要电脑上装好 [Node.js](https://nodejs.org)（装 LTS 版本就行）。

1. 解压这个项目文件夹，用终端 / 命令行 `cd` 进入这个文件夹
2. 运行：
   ```
   npm install
   ```
   （第一次运行会下载一堆依赖包，等它跑完）
3. 运行：
   ```
   npm run dev
   ```
4. 终端会显示一个网址，通常是 `http://localhost:5173`，用浏览器打开看看能不能正常创建房间、选角色

如果这一步就报错，把报错信息发给我看。

## 部署上线，拿到真正能用的网址

不需要自己会写代码，跟着做就行：

### 第一步：把代码传到 GitHub

1. 去 [github.com](https://github.com) 注册一个账号（免费）
2. 登录后点右上角 `+` → `New repository`，随便取个名字（比如 `bombanana-game`），选 Public，点 `Create repository`
3. 建好后，页面上会提示怎么上传代码。最简单的方式：找到页面上 `uploading an existing file` 的链接，直接把这个项目文件夹里**除了 `node_modules` 文件夹之外**的所有文件和文件夹拖进去上传（`node_modules` 不用传，很大也没必要）
4. 上传完点 `Commit changes`

### 第二步：用 Vercel 部署

1. 去 [vercel.com](https://vercel.com)，点 `Sign Up`，选择用 GitHub 账号登录（这样能直接读到你刚才建的仓库）
2. 登录后点 `Add New` → `Project`
3. 找到你刚才建的 `bombanana-game` 仓库，点 `Import`
4. 其他设置都不用改（Vercel 会自动识别这是个 Vite 项目），直接点 `Deploy`
5. 等一两分钟，部署完成后会给你一个网址，类似 `bombanana-game.vercel.app`

### 第三步：开玩

把这个网址发给另外两个玩家，三部手机各自打开，创建/加入同一个房间号，选角色，就能真正实时联机拆弹了。

## 遇到问题怎么办

- 本地跑不起来 / 报错：把终端里的报错文字复制发给我
- 部署到 Vercel 后打不开、白屏：截图给我看看浏览器控制台的报错（按 F12 或长按刷新查看"检查"）
- 消息发不出去 / 收不到：去 Firebase 控制台确认 Realtime Database 的安全规则还是"测试模式"（允许公开读写），如果不小心切换成了"锁定模式"就会导致连不上
