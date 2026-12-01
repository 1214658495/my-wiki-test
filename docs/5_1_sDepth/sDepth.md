---
sidebar_position: 2
title: Getting Started with sDepth
---

# Getting Started with sDepth

## Overview

sDepth uses neural networks to generate high-fidelity depth maps from stereo images and keeps depth estimation reliable in demanding conditions. Compared with traditional stereo matching, sDepth delivers better accuracy in texture-poor regions and low-light environments, making it a good fit for autonomous robots, Augmented Reality (AR), and large-scale 3D reconstruction, where robust depth perception is critical.

The sDepth SDK runs the sDepth stereo depth model on NVIDIA Jetson AGX Thor and drives SENSING stereo GMSL2 cameras to output depth and disparity in real time. It covers camera capture, stereo frame pairing, rectification, depth inference, and visualization, lowering the barrier to developing and integrating stereo depth applications.

| Item | Details |
|------|---------|
| Driver, SDK, and full guide | [SENSING-Technology/sDepth](https://github.com/SENSING-Technology/sDepth) on GitHub, see [readme_en.txt](https://github.com/SENSING-Technology/sDepth/blob/master/readme_en.txt) |
| Edge platform | NVIDIA Jetson AGX Thor Developer Kit (TRD1_G2A interface board) |
| Software environment | JetPack 7.2 / L4T R39.2, CUDA 13.2, TensorRT 10.16, OpenCV 4.8 |
| Validated cameras | S56C and S36 stereo GMSL2 cameras (one SDK, switched with `--camera`) |
| Capture backends | SIPL (recommended), V4L2, and Argus; `backend=auto` detects the installed driver package |
| Model input | 640 × 480 after rectification, shared by all validated cameras |

## Validated Cameras

| Camera | Output Format | Resolution @ Frame Rate | Data Path | Calibration Model |
|--------|---------------|-------------------------|-----------|-------------------|
| S56C | RAW10 | 2560 × 1984 @ 30fps | Hardware ISP → BGR | Fisheye (4 coefficients) |
| S36 | YUV422 (UYVY) | 1920 × 1536 @ 30fps | ICP pass-through → BGR (built-in ISP/AE) | Pinhole rational (8 coefficients) |

:::info
Adaptation and validation for the new-generation S56D, S56Y, and S36A stereo cameras are in progress.
:::

- Both validated cameras share the same depth engine, so switching camera models does not require a different model.
- Each stereo camera ships with its own calibration `.txt` file named after the module serial number. It must not be used with other cameras.
- S36 can only be connected to CAM0 / CAM2 / CAM4 / CAM6. Each stereo camera occupies the selected port and the next adjacent port.

---

## Performance

### Real-time Inference

The data below was measured indoors with randomly collected scenes and more than 3 minutes of real-time inference. Values are averaged per second.

| Platform | Capture Framework | Model Resolution | FPS | CPU Avg (%) | GPU Avg (%) |
|----------|-------------------|------------------|-----|-------------|-------------|
| Jetson AGX Thor (128GB, JetPack 7.2) | Argus / SIPL | 640 × 480 | 30 | 17.8 | 25.32 |

:::note
The camera output is limited to 30fps, so model inference on Jetson AGX Thor is shown at 30fps.
:::

Measured with S56C on Jetson AGX Thor (JetPack 7.2):

- Inference sustained at 30.0fps, 15.3 ms per frame
- Left/right hardware timestamp difference of 0.008–0.019 ms
- 1500+ frames over 90 seconds of continuous running with zero errors

### Ranging Accuracy

Tests were conducted indoors with a laser rangefinder. Each distance was measured 10 times and compared with the actual value.

| Actual Distance (cm) | Model Depth (cm) | Absolute Error (cm) | Relative Error (%) |
|----------------------|------------------|---------------------|--------------------|
| 30.00 | 29.90 | 0.10 | 0.33 |
| 50.00 | 50.10 | 0.10 | 0.20 |
| 100.00 | 99.80 | 0.20 | 0.20 |
| 150.00 | 149.15 | 0.85 | 0.57 |
| 200.00 | 199.40 | 0.60 | 0.30 |
| 250.00 | 251.30 | 1.30 | 0.52 |
| 300.00 | 296.60 | 3.40 | 1.13 |
| 350.00 | 344.10 | 5.90 | 1.69 |

:::note
Tested on Jetson AGX Thor (128GB, JetPack 7.2) with an S36 camera, indoors.
:::

### Depth Preview

![sDepth real-time depth preview](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/5_1_sDepth/sDepth/img/sDepth_Depth_Demo.png?x-oss-process=image/format,webp)

The left side shows the left camera image and the right side shows the depth map with color mapping mode 3. Captured on Jetson AGX Thor (128GB, JetPack 7.2) with an S36 camera.

### Demo Video

<video src="https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/5_1_sDepth/sDepth/source/sDepth.mp4" controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 8}} />

Real-time demo on Jetson AGX Thor (128GB, JetPack 7.2) with an S36 camera.

---

## SDK Architecture

The SDK has two layers: open source code and a prebuilt closed-source inference library, connected through the C interface in `include/sdepth_api.h`.

| Layer | Content |
|-------|---------|
| Open source (`src/`) | Camera capture, camera profiles (`config/cameras/*.json`), stereo frame pairing based on hardware timestamps, rectification, depth visualization |
| Closed-source library (`lib/libsdepth.so`) | Model decryption, license verification, sDepth TensorRT inference core (FP16) |
| Encrypted model (`my_device/`) | `sDepth.enc` and `sDepth.license`, generated for each Jetson AGX Thor device |

### File Structure

```
sDepth/
├── CMakeLists.txt
├── setup_env.sh              # One-step environment setup script
├── readme.txt / readme_en.txt
├── config/
│   └── cameras/              # Camera profiles (s56c.json, s36.json)
├── encrypt_output/           # Runtime directory
│   ├── stereo_depth_app      # Depth application (prebuilt)
│   ├── device_finger         # Device fingerprint tool
│   ├── sdepth_calib_convert  # Calibration txt → json converter
│   ├── vendor_public.pem     # Vendor public key
│   ├── <SN>.txt              # Stereo calibration file (shipped with the camera)
│   └── my_device/            # Encrypted model (delivered per device)
│       ├── sDepth.enc
│       └── sDepth.license
├── include/
│   ├── sdepth_api.h          # Closed-source library C interface
│   └── ...
├── lib/
│   └── libsdepth.so          # Prebuilt closed-source inference library
├── sipl/                     # SIPL camera interface and platform configs
├── src/                      # Open source: capture, rectification, visualization, main program
├── examples/
│   ├── simple_pipeline.cpp   # Secondary development example
│   └── capture_only.cpp
└── third_party/
    └── jetson_sipl/          # SIPL headers (only needed for source builds)
```

`<SN>.txt` and `my_device/` are not in the repository. They are provided with the camera and after device fingerprint registration.

---

## Environment Requirements

The SDK is delivered for a fixed environment: Jetson AGX Thor Developer Kit (TRD1_G2A), JetPack 7.2 / L4T R39.2, CUDA 13.2, TensorRT 10.16, and OpenCV 4.8 from the NVIDIA Jetson apt source.

Camera drivers are available in [nvidia-jetson-camera-drivers](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers). Two mutually exclusive driver packages are available for JetPack 7.2 / L4T R39.2. Install only one on a device:

| Driver Package | S36 (YUV) | S56C (RAW) |
|----------------|-----------|------------------|
| [SIPL user-space driver](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers/tree/main/Jetson%20AGX%20Thor%20Devkit/TRD1_G2A/JetPack7.2/TRD1_G2A_AGX_THOR_SIPL_JP7.2_L4TR39.2) (recommended) | SIPL (ICP) | SIPL (ISP) |
| [GMSL2x8 kernel driver](https://github.com/SENSING-Technology/nvidia-jetson-camera-drivers/tree/main/Jetson%20AGX%20Thor%20Devkit/TRD1_G2A/JetPack7.2/TRD1_G2A_GMSL2x8_JP7.2_L4TR39.2) | V4L2 (`/dev/videoN`) | Argus (`nvarguscamerasrc`) |

:::caution
- Do not run `sudo apt install nvidia-jetpack`. It upgrades the firmware and overwrites the camera drivers.
- Do not run `apt autoremove`. It may remove required CUDA / TensorRT packages.
- Switching between the two driver packages on the same device requires reflashing JetPack 7.2 / L4T R39.2.
:::

---

## Quick Start

The steps below use the prebuilt programs in `encrypt_output/` on the Jetson AGX Thor, with an S56C camera on CAM0. `<SDK>` is the SDK root directory and `<SN>` is the camera serial number.

```bash
# 1. Install the SIPL camera driver, then reboot and enable maximum performance
cd ~/TRD1_G2A_AGX_THOR_SIPL_JP7.2_L4TR39.2
sudo ./install.sh && sudo reboot
sudo nvpmodel -m 0 && sudo jetson_clocks

# 2. Install dependencies
sudo bash <SDK>/setup_env.sh

# 3. Capture test (no model required)
cd <SDK>/encrypt_output
sudo ./stereo_depth_app --camera s56c --port cam0 --capture-test 3 --no-vis

# 4. Copy the calibration file <SN>.txt shipped with the camera to encrypt_output/

# 5. Generate the device fingerprint and send my_device.finger to SENSING
sudo ./device_finger --vendor-pub vendor_public.pem --out my_device.finger

# 6. Place the received encrypted model in encrypt_output/my_device/

# 7. Run depth inference
sudo ./stereo_depth_app --camera s56c --port cam0 \
  --calib <SN>.txt \
  --model my_device/sDepth.enc \
  --license my_device/sDepth.license \
  --pubkey vendor_public.pem
```

For S36, use `--camera s36 --port cam2`. Add `--no-vis` when no display is connected.

:::caution
The encrypted model and license are bound to the Jetson AGX Thor device, not the camera. Changing cameras does not require a new model, but a new Jetson AGX Thor requires repeating steps 5 and 6.
:::

### Display Settings

The preview window shows the left camera image on the left and the depth color map on the right, with FPS in the top-left corner. Click any point to display its depth in meters.

| Key | Function |
|-----|----------|
| `Ctrl` + `C` | Exit depth mode |
| `1` | Linear normalization + TURBO (original mapping) |
| `2` | Logarithmic normalization + TURBO (enhances distant depth levels) |
| `3` | Adaptive piecewise linear normalization + TURBO (optimizes levels across the full range) |

---

## Full Documentation

For detailed usage, see [readme_en.txt](https://github.com/SENSING-Technology/sDepth/blob/master/readme_en.txt) in the sDepth repository:

- Source build and SIPL header setup
- Complete `stereo_depth_app` command-line parameters
- Camera profiles (`config/cameras/*.json`) and port masks
- Calibration file format and the `sdepth_calib_convert` tool
- Secondary development API (`sdepth_api.h`) and examples
- Encryption and licensing mechanism
- FAQ and critical warnings
