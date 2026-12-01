---
sidebar_position: 2
sidebar_label: 使用说明
title: HDC EGO H4 使用说明
description: HDC EGO H4 头戴式四目数采设备的供电、录制、通过 Wi-Fi 连接 DAQTool 上位机、导出数据以及在 Foxglove Studio 中回放的操作说明
keywords: [HDC EGO H4, 使用说明, DAQTool, EGOTool, Foxglove, MCAP, SD 卡]
---

import AnnotatedImage from '@site/src/components/AnnotatedImage';

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/img';
export const SRC = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/source';
export const EGO_IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/Ego-6/img';
export const EGO_SRC = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/Ego-6/source';

# HDC EGO H4 使用说明

本说明面向设备操作者。一台 **Windows 电脑**（装好 DAQTool 与 Foxglove Studio）即可完成全部采集、查看与取数，**无需任何命令行、Python 或 Linux 操作**。

## 产品清单

| 序号 | 物品 |
|-|-|
| 1 | HDC EGO H4 设备（出厂已插入一张 Micro SD 卡） |
| 2 | Type-C 供电线 |
| 3 | 22.5 W PD 充电宝 |

:::tip 另需准备
- 一台带 Wi-Fi、装好 **DAQTool** 与 **Foxglove Studio** 的 Windows 电脑
- 一个读卡器（用于导出数据）
:::

## 认识设备

HDC EGO H4 是一台头戴式四目采集设备：前置双目 + 左右侧各一路摄像头，以及一颗头部姿态传感器（IMU）。设备通过 Type-C 线供电，数据脱机录制到内置 SD 卡。

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/hdc_ego_h4_parts_zh.png`} alt="HDC EGO H4 部件说明" style={{display: 'block', width: '100%'}} />
</div>

| 部件 | 说明 |
|-|-|
| **4 路摄像头** | 朝前的两个镜头（双目）+ 左右侧各一个镜头，以 1600 × 1200 @ 30 fps 采集四路视频。佩戴时保持镜头清洁、不被遮挡。 |
| **头部姿态传感器（IMU）** | 六轴，记录头部姿态（朝向 / 转动），无需操作。 |
| **采集按键** | 开始 / 停止录制，并有语音提示。 |
| **指示灯** | 位于采集按键旁，通电后亮起；**录制中为闪烁的绿色**。 |
| **音量加减键** | 位于采集按键一侧，调节语音提示音量。 |
| **TF 卡槽** | 位于设备侧部，录制数据以 `.mcap` 文件保存在 Micro SD 卡上，出厂已插入一张卡。 |
| **Type-C 接口** | 位于设备侧部，**负责供电**。接上 USB 电源（22.5 W 以上）即开机工作。 |

设备的运行状态（软件版本、温度、SD 卡用量等）可在 DAQTool 上位机中查看。

## SD 卡选择与准备

设备随附一张 Micro SD 卡，**必须插入 SD 卡才能录制**。如需更换，请注意：

- **文件系统**：格式化为 **exFAT**。
- **速率**：写入速率大于 **20 MB/s**。
- **选卡**：市面上假卡、劣质卡较多，**假卡或不兼容的卡会导致无法录制、看不到剩余空间**。实测可用：**移速 A1 V30**、**Biwin（佰维）**，请在正规渠道购买。
- **验真容量（推荐）**：新卡首次使用前，在 Windows 上用 **H2testw** 验证真实容量。

## 供电、录制与断电

1. 确认已插入 SD 卡。
2. 用 Type-C 线把设备接到 **USB 电源**：充电头或充电宝均可，输出功率需 **22.5 W 以上**。**通电即开机**，指示灯亮起。
3. （可选）用 Windows 电脑连接设备并打开 DAQTool 实时预览，见 [连接 DAQTool](#连接-daqtool)。
4. 按采集按键开始录制，会有语音提示，指示灯闪烁绿色。也可以点击 DAQTool 中的「开始录制」。
5. 采集结束后，再次按下采集按键结束录制。待录制停止并保存后，再断开电源。

:::warning 务必先停止录制，再断开电源
先结束录制并等待文件保存完成，再拔掉 USB 电源。**切勿在录制中直接断电**，否则正在写入的数据可能丢失。
:::

## 连接 DAQTool

HDC EGO H4 通过 Windows 上位机 DAQTool 做实时预览和录制控制。

### 安装 DAQTool

- 从 [附件下载](#附件下载) 获取安装包。
- 下载后直接解压，无需安装，双击 `.exe` 文件即可打开。
- DAQTool 提供**简体中文与英文**界面，可在窗口右上角的下拉框中切换。

### 通过 Wi-Fi 连接

设备目前通过 **Wi-Fi 热点**与电脑连接。

1. 给设备通电。设备会广播一个 **Wi-Fi 热点**，名称形如 **`EgoH4-AP-XXXX`**（XXXX 为设备编号后 4 位）。
2. 在 Windows 电脑的 Wi-Fi 列表中找到该热点，输入密码 **`88888888`** 连接。如果提示「无 Internet」，忽略并保持连接即可。
3. 打开 DAQTool，在「**通信**」页确认设备 IP（`192.168.50.1`）与端口（`58889`）后，点击连接按钮。连接成功后按钮显示为「设备关闭」，再次点击即断开。

## 实时预览与录制

连接成功后，DAQTool 显示四路摄像头的实时画面与设备状态。下面的视频演示了 DAQTool 的界面：

<video src={`${SRC}/DAQTool_H4_UI_zh.mp4`} poster={`${IMG}/daqtool_h4_zh.jpg`} controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 16}} />

### DAQTool 界面说明

<AnnotatedImage
  src={`${IMG}/daqtool_h4_zh.jpg`}
  alt="DAQTool 主界面（HDC EGO H4）"
  items={[
    {box: [1.2, 6.7, 72.8, 91.3], text: '四路摄像头实时画面（画面 1 ~ 4）'},
    {box: [83.2, 0.7, 6.1, 2.8], text: '界面语言：简体中文 / English'},
    {box: [75.7, 5.6, 6.9, 2.6], text: '「通信」/「拉流」页'},
    {box: [75.7, 9.3, 23.2, 6], text: '设备 IP（可下拉选择）与端口 58889'},
    {box: [75.8, 16.9, 23.1, 3.5], text: '连接 / 断开设备'},
    {box: [75.8, 31.9, 10.9, 3.5], text: '开始 / 结束录制'},
    {box: [88, 31.9, 10.9, 3.5], text: '设置系统时间'},
    {box: [75.7, 37, 14.3, 2.6], text: '功能页：存储设置 / 工厂采集 / 日志'},
    {box: [76, 41, 22.7, 3.4], text: '录制画面：全选，或单独勾选第 1 ~ 4 路'},
    {box: [76, 45.1, 22.7, 3.2], text: '是否录制 IMU / 是否录制声音'},
    {box: [76, 49.1, 22.7, 3.1], text: '录制分辨率：宽 × 高（默认 1600 × 1200）'},
    {box: [76, 53, 22.7, 3.2], text: '码率（Kbps）/ 帧率'},
    {box: [76, 56.9, 22.7, 3.2], text: '分包时间：录制文件按设定的分钟数自动分段保存'},
    {box: [76, 60.8, 22.7, 3.3], text: '编码类型（H.265）/ 封装格式'},
    {box: [76, 65.7, 22.8, 3.3], text: '保存存储设置'},
    {box: [75.2, 71.3, 24.1, 27], text: '设备信息：设备名称、软件版本、设备 SN、电量、温度、SD 卡用量、系统时间'},
  ]}
/>

**录制控制有两种方式：**

1. 按设备上的**采集按键**开始 / 结束录制，会有对应的语音提示。
2. DAQTool 连接设备后，点击「开始录制」。

DAQTool 功能页：

| 功能页 | 说明 |
|-|-|
| **存储设置** | 勾选需要录制的画面（1 ~ 4 路）以及是否录制 IMU 与声音；设置录制分辨率（默认 1600 × 1200）、码率、帧率、分包时间、编码类型（H.265）与封装格式（Foxglove / H265 / MP4 / ros2bag），修改后点击「保存」。 |
| **工厂采集** | 填写「采集任务 / 采集地址 / 备注 / 采集者」，点击「设置」后，信息将写入**下一次**录制的文件。 |
| **日志** | 查看设备运行日志。 |

<div style={{textAlign: 'center', marginBottom: 16}}>
  <img src={`${IMG}/daqtool_factory_capture_zh.png`} alt="DAQTool 工厂采集页" style={{width: '100%', maxWidth: 360, borderRadius: 8}} />
</div>

:::info
实时预览仅用于**确认画面、对焦与构图**，不会保存数据；数据以 SD 卡上的录制为准。
:::

## 取出数据到电脑

录制文件是 **`.mcap`** 文件，保存在 SD 卡上。

1. 结束录制并断电后，取出 SD 卡。
2. 用**读卡器**把 SD 卡接到 Windows 电脑。
3. 把卡里的 **`.mcap`** 文件复制到电脑，建议按录制场次分目录存放。

:::tip
拷贝并确认数据完好后，**请删除 SD 卡上已导出的录制文件**，以便腾出空间录制新数据。
:::

## 在 Foxglove Studio 查看录制

Windows 上用 **Foxglove Studio** 直接打开 `.mcap`，**无需任何命令行**。

1. 从 [foxglove.dev](https://foxglove.dev/download) 下载并安装 Foxglove Studio 桌面版。首次使用需要**用邮箱注册并登录**。
2. 在框架选择界面选择 **ROS 2**：

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_framework.png`}
  alt="在 Foxglove 中选择 ROS 2"
  maxWidth={720}
  items={[{box: [43, 28.6, 14.6, 23.6], text: '选择 ROS 2'}]}
/>

3. 切换到回放已录制数据的页签，点击「打开」并选择复制出来的 `.mcap` 文件（也可以直接把文件拖进窗口）：

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_open.png`}
  alt="在 Foxglove 中打开 MCAP 文件"
  maxWidth={720}
  items={[
    {box: [18.8, 19.8, 15.8, 9.2], text: '切换到回放已录制数据的页签'},
    {box: [56.5, 86.2, 10, 8.4], text: '点击「打开」，选择 .mcap 文件'},
  ]}
/>

4. **导入布局文件** `Ego-Foxglove-Layout.json`（见 [附件下载](#附件下载)），一键得到预设面板布局：点击右上角的布局按钮，选择「从文件导入…」：

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_import_layout.png`}
  alt="在 Foxglove 中导入布局文件"
  maxWidth={520}
  items={[
    {box: [71.5, 6.8, 19.2, 7.6], text: '点击右上角的布局按钮'},
    {box: [41, 31, 49.8, 7.2], text: '选择「从文件导入…」，选中 Ego-Foxglove-Layout.json'},
  ]}
/>

5. 导入后即可看到各路摄像头画面与 IMU 时间序列（加速度、角速度等）。

:::note
- Foxglove Studio 原生支持 H.265 解码，无需额外插件。
- 不导入布局也能用，只是需要自己手动添加面板。
- Foxglove Studio 用于查看**已录好**的 `.mcap` 文件；实时画面请用 DAQTool 查看。
:::

## 手机 EGO APP

除了 Windows 上的 DAQTool，也可以用安卓手机或 iPhone 上的 **EGO APP** 连接设备，查看设备状态、实时预览、录制，配置 Wi-Fi / 蓝牙，并进行 OTA 升级、时间校准等维护操作。

- 设备热点固定使用 **5 GHz** 频段，手机需要支持 5 GHz Wi-Fi。
- 详细操作见 <a href={`${SRC}/EGO_APP_User_Guide_V1.1_CN.pdf`}>EGO APP 使用说明书 V1.1</a>。

## 常见问题

| 现象 | 处理 |
|-|-|
| 上位机连不上设备 | 确认设备已通电；在系统 Wi-Fi 列表中手动选择 `EgoH4-AP-XXXX`，忽略「无 Internet」提示并保持连接，再回到 DAQTool 连接设备。 |
| 插卡后不录制 / 看不到剩余空间 | 多半是**假卡或不兼容卡**。换用实测可用卡（移速 A1 V30、Biwin），先用 H2testw 验真容量，并格式化为 exFAT。 |
| 预览画面忽明忽暗 / 卡顿 | 实时解码跟不上导致，**不是设备故障**；以录制文件为准（录制不丢帧）。 |
| Foxglove 打开文件后没画面 | 确认打开的是 `.mcap` 文件本身；确认 Foxglove Studio 为较新版本（支持 H.265）。 |
| 录得很长的文件回放卡顿 / 占内存高 | 单个文件尽量录短一些，或分场次录制。 |
| 不确定是否开机 | 看指示灯是否亮起，亮起即已通电开机。 |
| 关机 / 断电 | **先结束录制，待录制停止保存后再断开电源；切勿在录制中直接断电。** |

## 附件下载

| 文件 | 大小 | 说明 |
|-|-|-|
| <a href={`${EGO_SRC}/EGOTool_V1.0.5.zip`}>EGOTool_V1.0.5.zip</a> | 约 69 MB | Windows 上位机，解压后双击 `.exe` 文件运行 |
| <a href={`${EGO_SRC}/Ego-Foxglove-Layout.json`}>Ego-Foxglove-Layout.json</a> | 约 7 KB | Foxglove Studio 布局文件，通过「从文件导入…」导入 |
| <a href={`${SRC}/EGO_APP_User_Guide_V1.1_CN.pdf`}>EGO_APP_User_Guide_V1.1_CN.pdf</a> | 约 1.7 MB | EGO APP 使用说明书（安卓与 iOS 版） |
| <a href={`${SRC}/HDC_EGO_H4_Spec_CN_V1.0.pdf`}>HDC_EGO_H4_Spec_CN_V1.0.pdf</a> | 约 2.4 MB | HDC EGO H4 规格书 |

下载遇到问题，请联系技术支持：[support@sensing-world.com](mailto:support@sensing-world.com)。

## 术语

- **Egocentric（第一人称）采集**：从佩戴者第一视角采集。
- **MCAP**：Foxglove 原生录制容器格式，自带消息 schema。
- **IMU**：惯性测量单元，本机用于记录头部姿态。
