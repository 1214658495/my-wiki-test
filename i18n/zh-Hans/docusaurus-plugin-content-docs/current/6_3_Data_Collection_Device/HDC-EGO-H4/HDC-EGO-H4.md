---
sidebar_position: 1
sidebar_label: HDC EGO H4
title: HDC EGO H4 头戴式四目数采设备
description: HDC EGO H4 头戴式四目第一人称数采设备：4 路全局曝光摄像头、270° 水平覆盖、400 Hz IMU 与同步录制，整机约 350 g
keywords: [HDC EGO H4, HDC EGO, 头戴式, 四目, 第一人称, Egocentric, 数据采集, 具身智能, 同步, MCAP, IMU]
---

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/img';
export const SRC = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/source';
export const EGO = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/Ego-6/source';

export const Stat = ({value, label}) => (
  <div style={{flex: '1 1 140px', padding: '14px 12px', border: '1px solid var(--ifm-color-emphasis-300)', borderRadius: 8, textAlign: 'center'}}>
    <div style={{fontSize: '1.6rem', fontWeight: 700, color: 'var(--ifm-color-primary)', lineHeight: 1.2}}>{value}</div>
    <div style={{fontSize: '0.85rem', color: 'var(--ifm-color-emphasis-700)', marginTop: 4}}>{label}</div>
  </div>
);

# HDC EGO H4 头戴式四目数采设备

{/* 2026-12-01 用户要求暂时隐藏正面斜视图 hdc_ego_h4_hero_v2.jpg，恢复时改回左右两栏：
  <img src={`${IMG}/hdc_ego_h4_hero_v2.jpg`} alt="HDC EGO H4 正面" style={{display: 'block', width: '100%'}} />
*/}
<div style={{background: '#fff', borderRadius: 8, padding: 12, textAlign: 'center'}}>
  <img src={`${IMG}/hdc_ego_h4_side_v2.jpg`} alt="HDC EGO H4 侧面" style={{width: '100%', maxWidth: '440px'}} />
</div>

**戴上即可采集，把具身智能训练数据的采集带进真实场景。**

HDC EGO H4 是森云智能自研的头戴式四目第一人称数据采集设备。前置双目与左右两侧各 1 路摄像头均为彩色全局曝光摄像头，水平覆盖 270°，与 IMU、麦克风同步记录佩戴者看到的画面、头部姿态和声音。整机约 350 g，长时间佩戴无负担。数据脱机录制到设备内的 Micro SD 卡，可用于三维重建、数据标注及空间感知等场景。

<div style={{display: 'flex', flexWrap: 'wrap', gap: 12, margin: '20px 0'}}>
  <Stat value="4 路" label="全局曝光摄像头" />
  <Stat value="270°" label="水平覆盖" />
  <Stat value="< 1 ms" label="多路同步" />
  <Stat value="350 g" label="整机重量" />
  <Stat value="400 Hz" label="IMU 采样率" />
  <Stat value="< 5 W" label="典型功耗" />
</div>

## 为什么用第一人称采集

| 采集方式 | 局限 |
|-|-|
| 固定机位 / 动捕实验室 | 看不到手部细节，场景脱离真实环境 |
| 真机遥操作 | 设备成本高，单人产能低 |
| 仿真数据 | 存在 Sim-to-Real 鸿沟 |
| **HDC EGO H4** | **佩戴者看到什么就录什么，可进入家庭、工厂、医院、商场等真实环境，多台设备并行采集** |

## 一段录制里有什么

每次录制保存为 `.mcap` 文件，包含以下数据：

| 数据 | 说明 |
|-|-|
| **4 路图像** | 1600 × 1200 @ 30 fps，彩色，全局曝光，运动中无果冻效应；H.265 编码 |
| **IMU** | 六轴，400 Hz，记录头部姿态 |
| **音频** | 麦克风音频，可用于语音指令与环境声分析 |
| **时间戳** | 每帧图像与每个 IMU 采样都带时间戳 |
| **相机内参** | 存储在每路摄像头的 EEPROM 中 |

## 同步精度

摄像头支持外触发同步，各路画面之间的同步偏差**小于 1 ms**。

我们用 LED 计时面板（每 1 ms 点亮下一颗 LED）作为拍摄对象，在 Foxglove Studio 中逐帧对比两路画面：同一帧中，两路摄像头拍到的 LED 点亮位置完全相同，曝光时刻差异小于 1 ms 刻度。

<video src={`${EGO}/%E7%9B%B8%E6%9C%BA%E5%90%8C%E6%AD%A5%E7%B2%BE%E5%BA%A6-%E7%A7%91%E5%AD%A6%E7%9A%84%E8%A7%86%E9%A2%91%E8%AF%81%E6%98%8E.mp4`} controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 16}} />

## 设备外观

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/hdc_ego_h4_parts_zh.png`} alt="HDC EGO H4 部件说明" style={{display: 'block', width: '100%'}} />
</div>

| 部件 | 说明 |
|-|-|
| **4 路摄像头** | 前置双目 + 左右侧各 1 路；单路视场角 H160° × V120° |
| **采集按键** | 开始 / 停止录制，带语音提示 |
| **音量加减键** | 调节语音提示音量 |
| **指示灯** | 显示电源、采集等状态 |
| **TF 卡槽** | 存放录制数据的 Micro SD 卡（128 GB） |
| **Type-C 接口** | 接充电宝供电 |

## 从采集到训练

| 步骤 | 做什么 |
|-|-|
| **1. 佩戴采集** | 接充电宝供电，按采集键开始 / 停止录制，带语音提示；数据直接写入设备内的 Micro SD 卡 |
| **2. 现场检查** | 需要时让 Windows 电脑连接设备的 Wi-Fi 热点，用 DAQTool 上位机实时预览四路画面、录入采集信息、查看设备状态 |
| **3. 数据回收** | 取出 Micro SD 卡拷贝录制文件 |
| **4. 回放检查** | 用 Foxglove Studio 打开 `.mcap`，逐帧查看图像与 IMU |
| **5. 进入训练流程** | MCAP 是 ROS 2 rosbag2 的默认存储格式，提供 C++ / Python 等官方 SDK，可直接读入自有数据管线 |

操作细节见 [HDC EGO H4 使用说明](/zh-Hans/docs/6_3_Data_Collection_Device/HDC-EGO-H4/User_Manual)。

## 应用场景

| 场景 | 采集内容 |
|-|-|
| **具身智能 / VLA 训练** | 真实操作过程的第一视角画面与头部姿态，用于模仿学习与世界模型 |
| **三维重建与空间感知** | 大范围覆盖、同步的多视角图像与 IMU 数据 |
| **数据标注** | 佩戴者视角下的手物交互画面 |
| **作业流程分析** | 工厂、仓储、服务场景中的操作流程与行为习惯 |

## 选 H4 还是 H2？

| | **HDC EGO H4** | [HDC EGO H2](/zh-Hans/docs/6_3_Data_Collection_Device/HDC-EGO-H2) |
|-|-|-|
| 外形 | 头环式 | 帽式 |
| 摄像头 | 4 路（前置双目 + 左右各 1 路） | 2 路（前置双目，向下倾斜 30°） |
| 水平覆盖 | 270° | 160° |
| IMU | 六轴，400 Hz | 六轴，200 Hz |
| 重量 | 350 g | 220 g |
| 存储 | 128 GB Micro SD | 32 GB Micro SD |
| 供电 | Type-C 接充电宝 | Type-C 接充电宝 |
| 适合 | 需要大范围覆盖，包括双手和两侧 | 轻量化、长时间佩戴 |

## 配套定制摄像头与多目方案

如需在整机之外进行摄像头集成，或定制不同分辨率、视场角与机位配置（2 / 4 / 5 / 6 目），森云智能提供面向第一人称数采设备的定制摄像头：

- **[EGO 视角定制化双目摄像头](/zh-Hans/docs/6_3_Data_Collection_Device/Ego-Stereo-Camera)**：前置双目，60 mm 基线并内置六轴 IMU，提供 ISX031 / AR0234 / OG02B10 方案。
- **[EGO 视角定制化单目摄像头](/zh-Hans/docs/6_3_Data_Collection_Device/Ego-Mono-Camera)**：侧向单目，MIPI CSI-2 FPC 直连，提供 ISX031 / AR0234 / OG02B10 / AR0145 / OV9281 方案。

## 技术规格

<details>
<summary>展开查看完整技术规格</summary>

| 类别 | 参数项 | 参数值 |
|-|-|-|
| **物理** | 尺寸 | 199 × 223 × 106 mm |
| | 重量 | 350 g |
| | 散热方式 | 被动散热 |
| **摄像头** | 数量 | 4 路彩色摄像头（前置双目 + 左右各 1 路） |
| | 曝光方式 | 全局曝光 |
| | 分辨率 / 帧率 | 1600 × 1200 @ 30 fps |
| | 输出格式 | RAW |
| | 单路视场角 | H160° × V120° |
| | 总视场角 | H270° × V120° |
| | 同步 | 支持外触发同步，< 1 ms |
| | 内参存储 | 摄像头 EEPROM |
| **其他传感器** | IMU | 六轴，400 Hz |
| | 音频 | 麦克风；扬声器用于语音提示 |
| **存储与录制** | 存储 | Micro SD，128 GB，写入速率大于 20 MB/s |
| | 录制格式 | `.mcap`（H.265 编码） |
| **通信** | 有线 | USB Type-C ×1 |
| | 无线 | Wi-Fi 6（支持 AP 与 STA 模式）、蓝牙 5.4 |
| **电源** | 供电方式 | Type-C 接充电宝（22.5 W 以上） |
| | 典型功耗 | < 5 W |
| **环境** | 工作温度 | 0 ~ 60 ℃ |
| **按键与指示** | 按键 | 采集键（开始 / 停止录制）、音量加、音量减 |
| | LED | 显示电源、采集等状态 |
| **配套软件** | DAQTool（Windows） | 实时预览、录制控制、采集信息录入、设备状态 |
| | Foxglove Studio | 回放与查看 `.mcap` |

</details>

## 资料下载

| 文件 | 说明 |
|-|-|
| <a href={`${SRC}/HDC_EGO_H4_Spec_CN_V1.0.pdf`}>HDC_EGO_H4_Spec_CN_V1.0.pdf</a> | HDC EGO H4 规格书 |

## 联系我们

:::note 联系方式
- **销售咨询**：[Sales@sensing-world.com](mailto:Sales@sensing-world.com)
- **技术支持**：[support@sensing-world.com](mailto:support@sensing-world.com)
- **电话**：+86-755-28990915
- **官网**：[www.sensing-world.com](https://sensing-world.com/)

**工作时间**：周一至周五，9:00 - 18:00（GMT+8）
:::
