---
sidebar_position: 2
sidebar_label: 使用说明
title: 便携式机器人数采套件使用说明
description: 便携式机器人数采套件的连接方法，以及在 Windows（系统相机、Panda Camera Viewer、SensingCaptureV3）和 Ubuntu（初始化脚本、guvcview、OpenCV 脚本）上打开多路摄像头的步骤
keywords: [便携式机器人数采套件, 使用说明, PANDA PG2, SensingCaptureV3, guvcview, V4L2, v4l2-ctl, 丢帧率测试]
---

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/img';

# 便携式机器人数采套件使用说明

本说明以 **两路摄像头（一主一从）** 为例。套件组成见[方案概述](/zh-Hans/docs/6_5_Portable_Robot_Data_Collection_Kit/Overview)。

## 1. 连接硬件

| 设备 | 数量 |
|-|-|
| PANDA PG2 GMSL 转 USB 采集盒 | 2 |
| SHW5G-L 摄像头 | 2 |
| 同轴线 | 2 |
| 外接供电的 USB 3.0 Hub + 电源适配器 | 1 |

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/kit_overview.png`} alt="套件连接示意" style={{display: 'block', width: '100%'}} />
</div>

1. 用同轴线将每个摄像头接到一台 PANDA PG2。
2. 将电源适配器接到 USB Hub。
3. 将两台 PANDA PG2 接到 USB Hub，再将 Hub 接到 PC。
4. 等待系统识别到**全部** PANDA 设备后再打开摄像头。

:::warning
- USB Hub **必须外接供电**，否则可能带不动 2 台 PANDA PG2。
- 反复拔插可能导致识别不到全部 PANDA 设备。需要系统扫描到全部 PANDA 设备后再点亮。
:::

## 2. Windows 使用方式

### 2.1 系统自带相机应用

PANDA PG2 为标准 USB 摄像头，接好后可直接用 Windows 自带的「相机」应用打开，快速确认摄像头出图。

<img src={`${IMG}/win_builtin_camera.jpg`} alt="Windows 相机应用实时预览" style={{maxWidth: '100%'}} />

### 2.2 Panda Camera Viewer（参考脚本）

可使用 Python 参考工具同时打开多路摄像头。

**环境要求：** Windows 7 / 10 / 11，Python 3.8 及以上（安装时勾选 **Add python.exe to PATH**）。首次运行会自动安装 `opencv-python`。

1. 下载 [`panda_demo.zip`](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo.zip) 并解压，包含 `camera_viewer.py`（预览程序）、`start.bat`（启动脚本）和 `README.md`（使用说明）。
2. 双击 **`start.bat`**。Panda Camera Viewer 窗口会列出识别到的设备，如 `Cam 0  1280x800 @ 60fps  [Closed]`。

   <img src={`${IMG}/win_viewer_enum.png?v=20261204`} alt="Panda Camera Viewer 设备列表" style={{maxWidth: '100%', width: 480}} />

3. 点击 **Open All** 打开全部摄像头（也可双击某一行单独打开）。
4. 如需统计丢帧率，勾选 **Frame Drop Test** 并设置 **Target FPS**（默认 60），每个预览窗口会显示实时帧率和丢帧率。

<img src={`${IMG}/win_viewer_result.jpg?v=20261204`} alt="两路摄像头预览，显示帧率与丢帧率" style={{maxWidth: '100%'}} />

| 按钮 | 功能 |
|-|-|
| **Rescan** | 重新扫描设备 |
| **Open** / **Close** | 打开 / 关闭选中的设备 |
| **Open All** / **Close All** | 打开 / 关闭全部设备 |

关闭预览：点击 **Close** / **Close All**、窗口的关闭按钮，或在预览窗口按 `ESC`。

### 2.3 SensingCaptureV3 上位机

1. 从 GitHub 下载上位机：

   ```text
   https://github.com/SENSING-Technology/SensingCaptureV3.git
   ```

2. 在下载目录中双击 **`SensingCaptureV3.exe`**。
3. 等待设备列表识别出**全部** PANDA 设备（`SENSING_USB3_CAMERA_0`、`SENSING_USB3_CAMERA_1`，状态指示均为绿色）。
4. 点击工具栏中的 **打开相机**，两路摄像头画面并排显示。

<img src={`${IMG}/win_capture_result.jpg?v=20261204`} alt="SensingCaptureV3 显示两路摄像头画面" style={{maxWidth: '100%'}} />

## 3. Ubuntu 使用方式

### 3.1 安装依赖并初始化

1. 安装依赖（需要 Python 3.8 及以上）：

   ```bash
   sudo apt install libusb-1.0-0 v4l-utils
   ```

2. 下载 [`panda_demo_linux.tar.xz`](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo_linux.tar.xz) 并解压：

   ```bash
   tar -xJf panda_demo_linux.tar.xz
   cd panda_demo_linux
   ```

3. 接上 USB Hub，等待连接稳定后执行初始化：

   ```bash
   sudo python3 init_camera.py --expect 2
   ```

   `--expect` 可以不加；如果明确知道接了多少台 PANDA 设备，加上该参数可让脚本等待全部设备就绪。脚本支持任意数量的摄像头（1、2、4、6 路等），完成后会打印可用的 `/dev/videoX` 节点。

### 3.2 查看 video 节点

```bash
v4l2-ctl --list-devices
```

能读到 `SENSING_USB3_CAMERA` 即识别到 PANDA 设备：

<img src={`${IMG}/ubuntu_list_devices.jpg`} alt="v4l2-ctl --list-devices 输出" style={{maxWidth: '100%', width: 560}} />

每台 PANDA 会在系统中注册**两个**节点，只有一个能用来打开摄像头。可通过以下命令查看节点属性：

```bash
v4l2-ctl -d /dev/video0 --info
```

查看 **Device Caps** 一项：

```text
# 图像节点：用来打开摄像头
Device Caps      : 0x04200001
        Video Capture
        Streaming
        Extended Pix Format

# 元数据节点：不能用来打开摄像头
Device Caps      : 0x04a00000
        Metadata Capture
        Streaming
        Extended Pix Format
```

示例中的图像节点为 `/dev/video0` 和 `/dev/video2`。

### 3.3 使用 guvcview 打开

```bash
sudo apt update
sudo apt install guvcview
```

```bash
guvcview -d /dev/video0
guvcview -d /dev/video2
```

<img src={`${IMG}/ubuntu_guvcview.jpg?v=20261204`} alt="guvcview 打开两路摄像头" style={{maxWidth: '100%'}} />

### 3.4 使用参考脚本打开

参考脚本需要 Python 3.8 及以上，并依赖 OpenCV：

```bash
python3 -m pip install --user --ignore-installed --no-deps --force-reinstall \
  "opencv-python==4.10.0.84"
```

分别打开各图像节点：

```bash
python3 view_camera.py -d /dev/video0
python3 view_camera.py -d /dev/video2
```

按 `q` 或 `ESC` 退出。

<img src={`${IMG}/ubuntu_script.jpg`} alt="view_camera.py 打开两路摄像头" style={{maxWidth: '100%'}} />

:::note
参考脚本仅用于验证能否取到图像，未做颜色校正，画面偏绿属正常现象。
:::

## 4. 常见问题

| 现象 | 处理方法 |
|-|-|
| 只识别到一台 PANDA 设备 | 确认 USB Hub 外接供电；反复拔插后需重新连接，等系统扫描到全部 PANDA 设备再点亮 |
| `start.bat` 提示 "Python 3 not found" | 从 [python.org](https://www.python.org/downloads/) 安装 Python 3，并勾选 **Add python.exe to PATH** |
| Panda Camera Viewer 设备列表为空 | 在 Windows 设备管理器的「照相机」或「图像设备」下确认摄像头已被识别 |
| 预览黑屏或不显示帧率 | 点击 **Rescan** 后重新打开 |
| Ubuntu 下节点打不开 | 可能打开的是元数据节点，改用 Device Caps 显示 **Video Capture** 的节点 |
