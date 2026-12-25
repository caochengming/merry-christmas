# 圣诞快乐 · Merry Christmas

一个会发光的圣诞网页：雪花、圣诞老人的雪橇和礼物盒由粒子拼成，再从盒子里长出圣诞树。点亮九颗彩球，收下九个祝福，最后打开树顶星星里的贺卡。

## 直接看

- 双击 `圣诞快乐.html`，单个文件，不需要联网。
- 放到网上：把 `dist/` 里的内容全部传上去，首页是 `index.html`。

点“点亮圣诞树”开始，点左上角“自动播放”可以从头放到尾。

## 改内容

所有文字都在 `site/src/story.js`。改完重新打包：

```bash
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
./venv/bin/python build.py
```

第一次打包会自动下载字体，之后生成 `dist/` 和 `圣诞快乐.html`。

## 目录

| 位置 | 内容 |
| --- | --- |
| `site/src/story.js` | 全部文字 |
| `site/src/main.js` | 动画、交互、音乐同步 |
| `site/src/shaders.js` | 天空、湖面、粒子、烟花的着色器 |
| `site/src/style.css` | 样式 |
| `art/draw.js` | 十张插画，全部由代码绘制，用浏览器打开 `art/preview.html` 可以看全部（成品图在 `assets/art/`） |
| `music/` | 配乐的乐谱和合成脚本（macOS，成品是 `assets/music.m4a`） |

## 素材

- 插画为原创。
- 配乐自行编配，曲子都是公有领域的老歌：平安夜、铃儿响叮当、We Wish You a Merry Christmas、Joy to the World。
- 字体：马善政楷书、霞鹜文楷、Great Vibes，均为 SIL Open Font License。
