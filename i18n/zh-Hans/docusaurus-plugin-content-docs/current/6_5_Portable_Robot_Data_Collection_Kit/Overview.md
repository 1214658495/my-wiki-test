---
sidebar_position: 1
sidebar_label: 方案概述
title: 便携式机器人数采套件
description: "在 PC 上便捷地进行多路数据采集：PANDA PG2 将 GMSL 摄像头转为 USB 3.0，在 Windows 和 Ubuntu 上作为标准 UVC 设备直接打开"
keywords: [便携式机器人数采套件, Portable Robot Data Collection Kit, PANDA PG2, GMSL 转 USB, UVC, 多路摄像头, 数据采集, 机器人, SensingCaptureV3, V4L2]
---

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/img';

# 便携式机器人数采套件

<div style={{background: '#fff', borderRadius: 8, padding: 12, textAlign: 'center'}}>
  <img src={`${IMG}/kit_overview.png`} alt="便携式机器人数采套件：电源适配器、USB Hub、两台 PANDA PG2 与两个 GMSL 摄像头" style={{width: '100%'}} />
</div>

**一台笔记本即可接入机器人摄像头——无需嵌入式平台，无需驱动开发。**

便携式机器人数采套件（Portable Robot Data Collection Kit）把森云智能 GMSL 机器人摄像头直接接到 PC 上。每路摄像头经 **PANDA PG2** GMSL 转 USB 采集盒转换为 USB 3.0，在电脑上识别为标准 USB 摄像头（`SENSING_USB3_CAMERA`）。多台 PANDA PG2 通过外接供电的 USB Hub 接入 PC，即可在 Windows 或 Ubuntu 上同时预览、录制和测试多路摄像头。

适用于摄像头快速评估、实验室或现场的多路数据采集，以及在集成到机器人平台之前检查画质和丢帧情况。

## 方案亮点

| 特点 | 说明 |
|-|-|
| **Windows 即插即用** | PANDA PG2 为标准 UVC 设备，Windows 自带的「相机」应用即可直接打开 |
| **一台 PC 多路采集** | 多台 PANDA PG2 经 USB Hub 接入；示例为两路摄像头，一主一从 |
| **现成工具** | Panda Camera Viewer（Python，支持丢帧率测试）、SensingCaptureV3 上位机，以及 Ubuntu 初始化与预览脚本 |
| **支持 Ubuntu** | 通过标准 V4L2 / `uvcvideo` 驱动打开，可使用 guvcview 或参考 OpenCV 脚本 |
| **便于携带** | 现场只需一台笔记本、一个 USB Hub 和一个电源适配器 |

## 方案组成

示例：两路摄像头，一主一从。

| 设备 | 数量 | 说明 |
|-|-|-|
| [PANDA PG2](/zh-Hans/docs/3_5_PANDA/Getting_Started/PANDA) GMSL 转 USB 采集盒 | 2 | 将 GMSL 摄像头视频转换为 USB 3.0 |
| SHW5G-L 摄像头 | 2 | GMSL 机器人摄像头 |
| 同轴线 | 2 | 连接摄像头与 PANDA PG2 |
| 外接供电的 USB 3.0 Hub | 1 | 将所有 PANDA PG2 接入 PC。**必须外接供电**，否则可能带不动 2 台 PANDA PG2 |
| 电源适配器 | 1 | 为 USB Hub 供电 |
| PC | 1 | Windows 7 / 10 / 11 或 Ubuntu |

## 连接方式

```text
SHW5G-L 摄像头 ──同轴线──► PANDA PG2（主）──USB 3.0──┐
                                                     ├──► USB Hub（外接供电）──► PC
SHW5G-L 摄像头 ──同轴线──► PANDA PG2（从）──USB 3.0──┘
```

上方整体展示图即完整连接：电源适配器 → USB Hub → 两台 PANDA PG2 → 两个摄像头。

## 软件选择

| 系统 | 工具 | 用途 |
|-|-|-|
| Windows | 系统自带「相机」应用 | 快速确认单路摄像头出图 |
| Windows | Panda Camera Viewer（`panda_demo.zip`） | 一键打开全部摄像头，显示实时帧率，可选丢帧率测试 |
| Windows | [SensingCaptureV3](https://github.com/SENSING-Technology/SensingCaptureV3) | 森云上位机：多路预览、拍照、录像及设备信息查看 |
| Ubuntu | `init_camera.py`（`panda_demo_linux.tar.xz`） | 初始化所有已连接的 PANDA 设备并列出 `/dev/videoX` 节点 |
| Ubuntu | guvcview | 图形界面预览 V4L2 节点 |
| Ubuntu | `view_camera.py` | 基于 OpenCV 的参考预览脚本 |

参考脚本默认以 **1280 × 800 @ 60fps** 打开每路摄像头。

## 下载

| 文件 | 说明 | 下载 |
|-|-|-|
| `panda_demo.zip` | Windows：Panda Camera Viewer、`start.bat` 与使用说明 | [📥 下载](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo.zip) |
| `panda_demo_linux.tar.xz` | Ubuntu：`init_camera.py`、`view_camera.py` 与使用说明 | [📥 下载](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo_linux.tar.xz) |
| SensingCaptureV3 | Windows 上位机 | [GitHub](https://github.com/SENSING-Technology/SensingCaptureV3) |

## 应用场景

- 集成到平台之前，在笔记本上快速评估机器人摄像头
- 面向具身智能与机器人的多路数据采集，实验室与现场均可
- 多路链路的帧率与丢帧测试
- 不具备完整嵌入式平台时的演示与培训

## 下一步

- 按照[使用说明](/zh-Hans/docs/6_5_Portable_Robot_Data_Collection_Kit/User_Manual)连接套件，并在 Windows 或 Ubuntu 上打开摄像头。
- PANDA PG2 的规格与接口见 [PANDA PG2](/zh-Hans/docs/3_5_PANDA/Getting_Started/PANDA)。
