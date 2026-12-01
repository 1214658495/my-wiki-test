---
sidebar_position: 2
title: sDepth 快速入门
---

# sDepth 快速入门

## 概述

sDepth 利用神经网络从双目图像中生成高保真深度图，在苛刻条件下也能保持可靠的深度估计。与传统双目匹配方法相比，sDepth 在弱纹理区域和低光环境中精度更高，适用于自主机器人、增强现实（AR）和大规模 3D 重建等对深度感知稳定性要求较高的场景。

sDepth SDK 在 NVIDIA Jetson AGX Thor 上运行 sDepth 双目深度模型，驱动 SENSING 双目 GMSL2 摄像头并实时输出深度和视差结果。SDK 覆盖摄像头采集、双目帧配对、立体校正、深度推理和可视化，降低双目深度应用的开发与集成门槛。

| 项目 | 说明 |
|------|------|
| 驱动、SDK 与完整说明 | GitHub 仓库 [SENSING-Technology/sDepth](https://github.com/SENSING-Technology/sDepth)，详见 [readme.txt](https://github.com/SENSING-Technology/sDepth/blob/master/readme.txt) |
| 边缘平台 | NVIDIA Jetson AGX Thor 开发套件（TRD1_G2A 转接板） |
| 软件环境 | JetPack 7.2 / L4T R39.2、CUDA 13.2、TensorRT 10.16、OpenCV 4.8 |
| 已验证摄像头 | S56C、S36 双目 GMSL2 摄像头（同一套 SDK，通过 `--camera` 切换） |
| 采集后端 | SIPL（推荐）、V4L2、Argus；`backend=auto` 可自动识别已安装的驱动包 |
| 模型输入 | 校正后 640 × 480，所有已验证摄像头共用 |

## 已验证摄像头

| 摄像头 | 输出格式 | 分辨率 @ 帧率 | 数据通路 | 标定模型 |
|--------|----------|---------------|----------|----------|
| S56C | RAW10 | 2560 × 1984 @ 30fps | 硬件 ISP → BGR | 鱼眼（4 个系数） |
| S36 | YUV422（UYVY） | 1920 × 1536 @ 30fps | ICP 直通 → BGR（摄像头内置 ISP/AE） | 针孔 rational（8 个系数） |

:::info
新一代 S56D、S56Y、S36A 双目摄像头的适配验证正在进行中。
:::

- 所有已验证摄像头共用同一个深度引擎，切换型号无需更换模型。
- 每台双目摄像头随附一份以模组序列号命名的标定 `.txt` 文件，不能与其他摄像头混用。
- S36 只能接 CAM0 / CAM2 / CAM4 / CAM6。每台双目摄像头占用所选接口及相邻的下一个接口。

---

## 性能

### 实时推理

以下数据在室内环境下测得，使用随机采集的场景，实时推理时间超过 3 分钟，数值为每秒平均资源占用和平均帧率。

| 算力平台 | 采集框架 | 模型分辨率 | FPS | CPU 平均利用率（%） | GPU 平均利用率（%） |
|----------|----------|------------|-----|---------------------|---------------------|
| Jetson AGX Thor（128GB，JetPack 7.2） | Argus / SIPL | 640 × 480 | 30 | 17.8 | 25.32 |

:::note
摄像头输出帧率为 30fps，因此 Jetson AGX Thor 上的模型推理速度显示为 30fps。
:::

S56C 搭配 Jetson AGX Thor（JetPack 7.2）实测：

- 推理稳定在 30.0fps，单帧 15.3 ms
- 左右帧硬件时间戳差 0.008～0.019 ms
- 连续运行 90 秒、1500 帧以上无错误

### 测距精度

测试在室内环境下进行，使用激光测距仪在每个距离测量 10 次，并与实际值比较。

| 实际距离（cm） | 模型深度（cm） | 绝对误差（cm） | 相对误差（%） |
|----------------|----------------|----------------|---------------|
| 30.00 | 29.90 | 0.10 | 0.33 |
| 50.00 | 50.10 | 0.10 | 0.20 |
| 100.00 | 99.80 | 0.20 | 0.20 |
| 150.00 | 149.15 | 0.85 | 0.57 |
| 200.00 | 199.40 | 0.60 | 0.30 |
| 250.00 | 251.30 | 1.30 | 0.52 |
| 300.00 | 296.60 | 3.40 | 1.13 |
| 350.00 | 344.10 | 5.90 | 1.69 |

:::note
测试条件：Jetson AGX Thor（128GB，JetPack 7.2）搭载 S36 摄像头，室内环境。
:::

### 深度效果

![sDepth 实时深度效果](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/5_1_sDepth/sDepth/img/sDepth_Depth_Demo.png?x-oss-process=image/format,webp)

左侧为左目画面，右侧为深度图，颜色映射为模式 3。拍摄条件：Jetson AGX Thor（128GB，JetPack 7.2）搭载 S36 摄像头。

### 演示视频

<video src="https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/5_1_sDepth/sDepth/source/sDepth.mp4" controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 8}} />

实时演示条件：Jetson AGX Thor（128GB，JetPack 7.2）搭载 S36 摄像头。

---

## SDK 架构

SDK 分为开放源码和预编译闭源推理库两层，通过 `include/sdepth_api.h` 的 C 接口衔接。

| 层级 | 内容 |
|------|------|
| 开放源码（`src/`） | 摄像头采集、摄像头型号配置（`config/cameras/*.json`）、基于硬件时间戳的双目帧配对、立体校正、深度可视化 |
| 闭源库（`lib/libsdepth.so`） | 模型解密、license 验签、sDepth TensorRT 推理核心（FP16） |
| 加密模型（`my_device/`） | `sDepth.enc` 和 `sDepth.license`，按每台 Jetson AGX Thor 单独生成 |

### 文件结构

```
sDepth/
├── CMakeLists.txt
├── setup_env.sh              # 一键环境安装脚本
├── readme.txt / readme_en.txt
├── config/
│   └── cameras/              # 摄像头型号配置（s56c.json、s36.json）
├── encrypt_output/           # 运行目录
│   ├── stereo_depth_app      # 深度应用主程序（预编译）
│   ├── device_finger         # 设备指纹生成工具
│   ├── sdepth_calib_convert  # 标定 txt → json 转换工具
│   ├── vendor_public.pem     # 厂商公钥
│   ├── <SN>.txt              # 双目标定文件（随摄像头发货）
│   └── my_device/            # 加密模型（按设备单独交付）
│       ├── sDepth.enc
│       └── sDepth.license
├── include/
│   ├── sdepth_api.h          # 闭源库 C 接口
│   └── ...
├── lib/
│   └── libsdepth.so          # 预编译闭源推理库
├── sipl/                     # SIPL 摄像头接口层及平台配置
├── src/                      # 开放源码：采集、校正、可视化、主程序
├── examples/
│   ├── simple_pipeline.cpp   # 二次开发示例
│   └── capture_only.cpp
└── third_party/
    └── jetson_sipl/          # SIPL 头文件（仅源码编译需要）
```

`<SN>.txt` 和 `my_device/` 不在仓库中，分别随摄像头发货和在设备指纹登记后交付。

---

## 环境要求

SDK 按固定环境交付：Jetson AGX Thor 开发套件（TRD1_G2A）、JetPack 7.2 / L4T R39.2、CUDA 13.2、TensorRT 10.16，以及 NVIDIA Jetson apt 源的 OpenCV 4.8。

摄像头驱动见 [nvidia-jetson-camera-drivers](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers)。JetPack 7.2 / L4T R39.2 下有两个互斥的驱动包，同一台设备只安装其一：

| 驱动包 | S36（YUV） | S56C（RAW） |
|--------|------------|-------------------|
| [SIPL 用户态驱动包](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers/tree/main/Jetson%20AGX%20Thor%20Devkit/TRD1_G2A/JetPack7.2/TRD1_G2A_AGX_THOR_SIPL_JP7.2_L4TR39.2)（推荐） | SIPL（ICP） | SIPL（ISP） |
| [GMSL2x8 内核驱动包](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers/tree/main/Jetson%20AGX%20Thor%20Devkit/TRD1_G2A/JetPack7.2/TRD1_G2A_GMSL2x8_JP7.2_L4TR39.2) | V4L2（`/dev/videoN`） | Argus（`nvarguscamerasrc`） |

:::caution
- 严禁执行 `sudo apt install nvidia-jetpack`，否则会升级固件并覆盖摄像头驱动。
- 严禁执行 `apt autoremove`，否则可能误删 CUDA / TensorRT 关键包。
- 同一台设备在两个驱动包之间切换，需要重新刷机到 JetPack 7.2 / L4T R39.2。
:::

---

## 快速开始

以下步骤在 Jetson AGX Thor 上执行，直接使用 `encrypt_output/` 中的预编译程序，示例为 S56C 接 CAM0。`<SDK>` 为 SDK 根目录，`<SN>` 为摄像头序列号。

```bash
# 1. 安装 SIPL 摄像头驱动，重启后设置最大性能模式
cd ~/TRD1_G2A_AGX_THOR_SIPL_JP7.2_L4TR39.2
sudo ./install.sh && sudo reboot
sudo nvpmodel -m 0 && sudo jetson_clocks

# 2. 安装环境依赖
sudo bash <SDK>/setup_env.sh

# 3. 采集自检（不需要模型）
cd <SDK>/encrypt_output
sudo ./stereo_depth_app --camera s56c --port cam0 --capture-test 3 --no-vis

# 4. 将随摄像头发货的标定文件 <SN>.txt 拷贝到 encrypt_output/

# 5. 生成设备指纹，并将 my_device.finger 发送给森云
sudo ./device_finger --vendor-pub vendor_public.pem --out my_device.finger

# 6. 将收到的加密模型放到 encrypt_output/my_device/

# 7. 运行深度推理
sudo ./stereo_depth_app --camera s56c --port cam0 \
  --calib <SN>.txt \
  --model my_device/sDepth.enc \
  --license my_device/sDepth.license \
  --pubkey vendor_public.pem
```

S36 改用 `--camera s36 --port cam2`。无显示器时加 `--no-vis`。

:::caution
加密模型和 license 绑定的是 Jetson AGX Thor 设备，与摄像头无关。更换摄像头无需重新生成模型；更换 Jetson AGX Thor 时，需要重新执行第 5、6 步。
:::

### 画面显示设置

预览窗口左半为左目画面，右半为深度伪彩图，左上角显示 FPS。鼠标左键点击画面任意位置，可显示该点深度值（米）。

| 按键 | 功能 |
|------|------|
| `Ctrl` + `C` | 退出深度模式 |
| `1` | 普通线性归一化 + TURBO（原始方式） |
| `2` | 对数归一化 + TURBO（增强远处层次感） |
| `3` | 自适应分段线性归一化 + TURBO（优化全范围层次感） |

---

## 完整说明

详细使用方法见 sDepth 仓库中的 [readme.txt](https://github.com/SENSING-Technology/sDepth/blob/master/readme.txt)，包括：

- 源码编译与 SIPL 头文件准备
- `stereo_depth_app` 完整命令行参数
- 摄像头型号配置（`config/cameras/*.json`）与接口掩码
- 标定文件格式及 `sdepth_calib_convert` 转换工具
- 二次开发接口（`sdepth_api.h`）与示例
- 加密与授权机制
- 常见问题与重要注意事项
