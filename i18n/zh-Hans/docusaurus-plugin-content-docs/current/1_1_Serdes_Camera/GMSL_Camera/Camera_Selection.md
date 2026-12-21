---
sidebar_position: 1
---

# GMSL 摄像头选型

## 简介

GMSL（Gigabit Multimedia Serial Link）摄像头是面向自动驾驶、机器人和工业自动化等高要求应用的高性能成像方案。这类摄像头通过 SerDes 技术在单根同轴电缆上传输高分辨率视频、控制信号和供电，传输距离最长可达 15 米。

## 选型标准

为应用选择 GMSL 摄像头时，请重点考虑以下因素：

- **分辨率**：根据具体需求选择合适分辨率（720p 到 4K）
- **帧率**: 更高帧率可捕捉更快运动，但需要更高带宽
- **传感器类型**: 不同厂商传感器在灵敏度和性能上有所差异
- **输出格式**：YUV422、RAW12 或其他格式会影响后端处理流程
- **结构尺寸**：结合应用中的安装空间限制进行选择

## 新一代机器人摄像头 {#new-generation-robotic-cameras}

<div style={{overflowX: 'auto'}}>
| 序号 | 产品 | 传感器 | 分辨率 | 帧率 | 输出数据 | 下载 |
|:---|:-----------------------------|:----------------------|:--------------|:----------|:--------------|:-----|
| 1 | S56D | 5MP 2.25µm × 2 | 2560(H) × 1984(V) | 30fps | RAW10 | [📥 下载](/zh-Hans/docs/4_0_Resources?model=Astra%20S56D) |
| 2 | S56Y | 5MP 2.25µm × 2 | 2400(H) × 1800(V) | 30fps | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=Astra%20S56Y) |
| 3 | S36A | 2.95MP 3µm × 2 | 1920(H) × 1536(V) | 30fps | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=Astra%20S36A) |
| 4 | SYW2G | 2MP 3µm | 1920(H) × 1200(V) | 30fps | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SYW2G) |
| 5 | SYF2G | 2MP 3µm | 1920(H) × 1200(V) | 30fps | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SYF2G) |
| 6 | SYF3L | 2.95MP 3µm | 1920(H) × 1536(V) | 30fps | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SYF3L) |
| 7 | M3A（新线束版） | 2.95MP 3µm | 1920(H) × 1536(V) | 30fps（最高 60fps） | YUV422 8bit | [📥 下载](/zh-Hans/docs/4_0_Resources?model=M3A) |
| 8 | SHW5G | 5MP 2.25µm RGGB | 2560(H) × 1984(V) | 最高 60fps（全局曝光）<br/>最高 50fps（卷帘曝光） | RAW10 | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SHW5G) |
| 9 | SHF5G | 5MP 2.25µm RGGB | 2560(H) × 1984(V) | 最高 60fps（全局曝光）<br/>最高 50fps（卷帘曝光） | RAW10 | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SHF5G) |
</div>

S56D、S56Y 和 S36A 的分辨率与帧率均为每目输出规格。

更多规格对比见[机器人摄像头选型指南](/zh-Hans/docs/6_4_Robotic_Camera/Overview)。

## 产品表

<div style={{overflowX: 'auto'}}>
| 序号 | 产品 | 传感器 | 分辨率 | 帧率 | 输出数据 | 产品链接 | 下载 |
|:---|:-----------------------------|:----------------------|:--------------|:----------|:--------------|:-----|:-----|
| 1 | SG1-OX01F10C-GMSL-Hxxx | OMNIVISION OX01F10 RGGB | 1280H*720V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG1-OX01F10C-GMSL-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG1-OX01F10C-GMSL-Hxxx) |
| 2 | SG1S-OX01F10C-G1G-Hxxx | OMNIVISION OX01F10 RGGB | 1280H*960V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG1S-OX01F10C-G1G-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG1S-OX01F10C-G1G-Hxxx) |
| 3 | SG2-AR0231C-0202-GMSL-Hxxx | ONSEMI AR0231 RGGB | 1920H*1080V | 22fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-AR0231C-0202-GMSL-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG2-AR0231C-0202-GMSL-Hxxx) |
| 4 | SG2-AR0233C-5200-G2A-Hxxx | ONSEMI AR0233 RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-AR0233C-5200-G2A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG2-AR0233C-5200-G2A-Hxxx) |
| 5 | SG2-IMX390C-5200-G2A-Hxxx | SONY IMX390 RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-IMX390C-5200-G2A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG2-IMX390C-5200-G2A-Hxxx) |
| 6 | SG2S-OX03CC-G2F-Hxxx | OMNIVISION OX03C10 RGGB | 1920H*1080V | MAX 60fps | MIPI / RAW 12 | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG2S-OX03CC-G2F-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG2S-OX03CC-G2F-Hxxx) |
| 7 | SH2-N1B60-G2A-Hxxx | ONSEMI AR0233 RGGB | 1920H*1080V | 60fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SH2-N1B60-G2A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SH2-N1B60-G2A-Hxxx) |
| 8 | SN2M4EFGD | 2M RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SN2M4EFGD_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SN2M4EFGD) |
| 9 | SH3-S11A60-G2A-Hxxx | SONY ISX031 RGGB | 1920H*1536V | 60fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SH3-S11A60-G2A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SH3-S11A60-G2A-Hxxx) |
| 10 | SG3S11AFxK | SONY ISX031 RGGB | 1920H*1536V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S11AFxK.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG3S11AFxK) |
| 11 | SG3S-OX03JC-G2F-Hxxx | OMNIVISION OX03J10 RGGB | 1920H*1536V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S-OX03JC-G2F-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG3S-OX03JC-G2F-Hxxx) |
| 12 | SG3S-IMX623C-G2F-Hxxx | SONY IMX623 RGGB | 1920H*1536V | MAX 60fps | MIPI / RAW 12 | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S-IMX623C-G2F-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG3S-IMX623C-G2F-Hxxx) |
| 13 | SG5-IMX490C-5300-GMSL2-Hxxx | SONY IMX490 RGGB | 2880H*1860V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG5-IMX490C-5300-GMSL2-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG5-IMX490C-5300-GMSL2-Hxxx) |
| 14 | SG8S-AR0820C-5300-G2A-Hxxx | ONSEMI AR0820 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG8S-AR0820C-5300-G2A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG8S-AR0820C-5300-G2A-Hxxx) |
| 15 | SG8-IMX728C-G2G-Hxxx | SONY IMX728 RGGB | 3840H*2160V | MAX 30fps | MIPI / RAW 12 | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-IMX728C-G2G-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG8-IMX728C-G2G-Hxxx) |
| 16 | SG8-ISX028C-G2G-Hxxx | SONY ISX028 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-ISX028C-G2G-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG8-ISX028C-G2G-Hxxx) |
| 17 | SG8-IMX728C-G3A-Hxxx | SONY IMX728 RGGB | 3840H*2160V | MAX 40fps | MIPI / RAW 12 | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-IMX728C-G3A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG8-IMX728C-G3A-Hxxx) |
| 18 | SG17-IMX735C-G3A-Hxxx | SONY IMX735 RGGB | 3000Hx5760V <br/> 3000Hx4000V <br/> 2160Hx3840V | MAX 45fps | MIPI / RAW 12 | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG17-IMX735C-G3A-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG17-IMX735C-G3A-Hxxx) |
| 19 | SG8-OX08DC-5300-G2G-Hxxx | OMNIVSION 8.3MP OX08D10 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 规格书](/zh-Hans/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-OX08DC-5300-G2G-Hxxx_en.pdf) | [📥 下载](/zh-Hans/docs/4_0_Resources?model=SG8-OX08DC-5300-G2G-Hxxx) |
</div>

## 传感器厂商对比

我们的 GMSL 摄像头采用三家主流厂商的图像传感器：

- **Sony**: 优秀的低照度性能和宽动态范围
- **OMNIVISION**: 具备良好综合性能的高性价比方案
- **ONSEMI**: 面向车载和工业应用的均衡性能

## 集成资源

选定摄像头后，可参考以下资源：

<!-- - [快速入门指南](./Getting_Started/index) -->
- <a href="./List_of_Platform_Compatible_with_Camera" target="_blank" rel="noopener noreferrer">平台兼容性列表</a>
- <a href="./Getting_Camera_Information" target="_blank" rel="noopener noreferrer">获取摄像头信息</a>
- [产品出口认证清单（CE / FCC / PSE / 澳洲 / KC / RoHS）](/zh-Hans/docs/4_1_Product_Certifications)

:::tip
- 所有产品页面均提供可下载的数据手册、3D 模型和 SerDes 配置文件
- 所有摄像头均支持 GMSL/GMSL2 协议，可实现可靠的高速数据传输
- 表格支持横向滚动，便于在移动设备上查看
:::
