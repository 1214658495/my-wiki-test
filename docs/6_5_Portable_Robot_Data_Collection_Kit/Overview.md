---
sidebar_position: 1
sidebar_label: Overview
title: Portable Robot Data Collection Kit
description: "Portable multi-camera data collection on a PC: GMSL cameras are converted to USB 3.0 by PANDA PG2 and open as standard UVC devices on Windows and Ubuntu"
keywords: [Portable Robot Data Collection Kit, PANDA PG2, GMSL to USB, UVC, multi-camera, data collection, robotics, SensingCaptureV3, V4L2]
---

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/img';

# Portable Robot Data Collection Kit

<div style={{background: '#fff', borderRadius: 8, padding: 12, textAlign: 'center'}}>
  <img src={`${IMG}/kit_overview.png`} alt="Portable Robot Data Collection Kit: power adapter, USB hub, two PANDA PG2 converters and two GMSL cameras" style={{width: '100%'}} />
</div>

**Bring robot cameras to any laptop — no embedded platform, no driver development.**

The Portable Robot Data Collection Kit connects SENSING GMSL robot cameras directly to a PC. Each camera is converted to USB 3.0 by a **PANDA PG2** GMSL-to-USB converter and appears on the computer as a standard USB camera (`SENSING_USB3_CAMERA`). Multiple PANDA PG2 units are connected to the PC through an externally powered USB hub, so you can preview, record and test multiple cameras at the same time on Windows or Ubuntu.

It is designed for quick camera evaluation, multi-camera data collection in the lab or in the field, and checking image quality and frame drops before integrating cameras into a robot platform.

## Highlights

| Feature | Description |
|-|-|
| **Plug and play on Windows** | Each PANDA PG2 is a standard UVC device; the built-in Windows Camera app can open it directly |
| **Multi-camera on one PC** | Connect several PANDA PG2 units through a USB hub; the example uses two cameras configured as one master and one slave |
| **Ready-made tools** | Panda Camera Viewer (Python) with frame-drop test, the SensingCaptureV3 host software, and Ubuntu init and preview scripts |
| **Works on Ubuntu** | Opens through the standard V4L2 / `uvcvideo` driver; use guvcview or the reference OpenCV script |
| **Portable** | A laptop, a USB hub and a power adapter are all you need on site |

## System Composition

Example: two cameras, one master and one slave.

| Item | Quantity | Description |
|-|-|-|
| [PANDA PG2](/docs/3_5_PANDA/Getting_Started/PANDA) GMSL-to-USB converter | 2 | Converts GMSL camera video to USB 3.0 |
| SHW5G-L camera | 2 | GMSL robot camera |
| Coaxial cable | 2 | Connects each camera to a PANDA PG2 |
| USB 3.0 hub with external power | 1 | Connects all PANDA PG2 units to the PC. **External power is required**; without it the hub may not be able to drive two PANDA PG2 units |
| Power adapter | 1 | Powers the USB hub |
| PC | 1 | Windows 7 / 10 / 11, or Ubuntu |

## Connection

```text
SHW5G-L camera ──coax──► PANDA PG2 (master) ──USB 3.0──┐
                                                       ├──► USB hub (external power) ──► PC
SHW5G-L camera ──coax──► PANDA PG2 (slave)  ──USB 3.0──┘
```

The overview image above shows the complete setup: power adapter → USB hub → two PANDA PG2 → two cameras.

## Software Options

| OS | Tool | Use |
|-|-|-|
| Windows | Built-in Camera app | Quick check that a single camera outputs images |
| Windows | Panda Camera Viewer (`panda_demo.zip`) | Open all cameras at once, show real-time frame rate, optional frame-drop test |
| Windows | [SensingCaptureV3](https://github.com/SENSING-Technology/SensingCaptureV3) | SENSING host software: multi-camera preview, snapshot, recording and device information |
| Ubuntu | `init_camera.py` (`panda_demo_linux.tar.xz`) | Initializes all connected PANDA devices and lists the `/dev/videoX` nodes |
| Ubuntu | guvcview | Graphical preview of a V4L2 node |
| Ubuntu | `view_camera.py` | Reference OpenCV preview script |

The reference scripts open each camera at **1280 × 800 @ 60 fps** by default.

## Downloads

| File | Description | Download |
|-|-|-|
| `panda_demo.zip` | Windows: Panda Camera Viewer, `start.bat` and README | [📥 Download](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo.zip) |
| `panda_demo_linux.tar.xz` | Ubuntu: `init_camera.py`, `view_camera.py` and README | [📥 Download](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo_linux.tar.xz) |
| SensingCaptureV3 | Windows host software | [GitHub](https://github.com/SENSING-Technology/SensingCaptureV3) |

## Applications

- Fast evaluation of robot cameras on a laptop before platform integration
- Multi-camera data collection for embodied AI and robotics, in the lab or on site
- Frame-rate and frame-drop testing of multi-camera links
- Demonstrations and training where a full embedded platform is not available

## Next Steps

- Follow the [User Manual](/docs/6_5_Portable_Robot_Data_Collection_Kit/User_Manual) to connect the kit and open the cameras on Windows or Ubuntu.
- See [PANDA PG2](/docs/3_5_PANDA/Getting_Started/PANDA) for converter specifications and interfaces.
