---
sidebar_position: 1
sidebar_label: HDC EGO H4
title: HDC EGO H4 Head-Mounted 4-Camera Data Collection Device
description: "HDC EGO H4 head-mounted egocentric data collection device: four global shutter cameras, 270° horizontal coverage, 400 Hz IMU and synchronized recording, about 350 g"
keywords: [HDC EGO H4, HDC EGO, head-mounted, four-camera, egocentric, first-person, data collection, embodied AI, synchronization, MCAP, IMU]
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

# HDC EGO H4 Head-Mounted 4-Camera Data Collection Device

{/* 2026-12-01 用户要求暂时隐藏正面斜视图 hdc_ego_h4_hero_v2.jpg，恢复时改回左右两栏：
  <img src={`${IMG}/hdc_ego_h4_hero_v2.jpg`} alt="HDC EGO H4 front three-quarter view" style={{display: 'block', width: '100%'}} />
*/}
<div style={{background: '#fff', borderRadius: 8, padding: 12, textAlign: 'center'}}>
  <img src={`${IMG}/hdc_ego_h4_side_v2.jpg`} alt="HDC EGO H4 side view" style={{width: '100%', maxWidth: '440px'}} />
</div>

**Put it on and start collecting — take embodied AI data collection into real-world scenes.**

HDC EGO H4 is a head-mounted, four-camera egocentric data collection device developed by SENSING. A front stereo pair and one camera on each side — all color global shutter cameras — cover 270° horizontally and record what the wearer sees, together with head pose from the IMU and sound from the microphone. At about 350 g, it is comfortable for long sessions. Data is recorded offline to the Micro SD card in the device, ready for 3D reconstruction, data annotation and spatial perception.

<div style={{display: 'flex', flexWrap: 'wrap', gap: 12, margin: '20px 0'}}>
  <Stat value="4" label="Global shutter cameras" />
  <Stat value="270°" label="Horizontal coverage" />
  <Stat value="< 1 ms" label="Multi-camera sync" />
  <Stat value="350 g" label="Device weight" />
  <Stat value="400 Hz" label="IMU sampling rate" />
  <Stat value="< 5 W" label="Typical power" />
</div>

## Why Egocentric Data Collection

| Approach | Limitation |
|-|-|
| Fixed cameras / motion capture studio | Hand details are hard to see, and the setting is far from real environments |
| Robot teleoperation | High hardware cost and low output per operator |
| Simulation | Sim-to-real gap |
| **HDC EGO H4** | **Records exactly what the wearer sees, works in real homes, factories, hospitals and stores, and scales out with many devices in parallel** |

## What's in a Recording

Each recording is saved as an `.mcap` file containing:

| Data | Details |
|-|-|
| **Four image streams** | 1600 × 1200 @ 30 fps, color, global shutter with no rolling-shutter distortion in motion; H.265 encoded |
| **IMU** | 6-axis, 400 Hz, for head pose |
| **Audio** | Microphone audio, for voice commands and ambient sound analysis |
| **Timestamps** | Every image frame and every IMU sample is timestamped |
| **Camera intrinsics** | Stored in the EEPROM of each camera |

## Synchronization Accuracy

The cameras support external trigger synchronization, keeping the offset between camera streams **below 1 ms**.

We verify synchronization by filming an LED timing panel (the next LED lights up every 1 ms) and comparing two camera streams frame by frame in Foxglove Studio. In the same frame, both cameras capture exactly the same lit LED position, so the exposure timing difference is below the 1 ms resolution of the panel.

<video src={`${EGO}/%E7%9B%B8%E6%9C%BA%E5%90%8C%E6%AD%A5%E7%B2%BE%E5%BA%A6-%E7%A7%91%E5%AD%A6%E7%9A%84%E8%A7%86%E9%A2%91%E8%AF%81%E6%98%8E.mp4`} controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 16}} />

## Device Overview

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/hdc_ego_h4_parts_en.png`} alt="HDC EGO H4 parts" style={{display: 'block', width: '100%'}} />
</div>

| Part | Description |
|-|-|
| **Four cameras** | Front stereo pair plus one camera on each side; per-camera FOV H160° × V120° |
| **Capture button** | Starts / stops recording, with a voice prompt |
| **Volume up/down buttons** | Adjust the voice prompt volume |
| **Indicator light** | Shows power and recording status |
| **TF card slot** | Micro SD card for recordings (128 GB) |
| **Type-C port** | Power input from a power bank |

## From Collection to Training

| Step | What happens |
|-|-|
| **1. Collect** | Power the device from a power bank, then press the capture button to start / stop recording, with voice prompts; data is written straight to the Micro SD card |
| **2. Check on site** | When needed, connect a Windows PC to the device's Wi-Fi hotspot and use the DAQTool host software to preview all four streams live, enter session information and check device status |
| **3. Retrieve data** | Remove the Micro SD card and copy the recordings |
| **4. Review** | Open the `.mcap` file in Foxglove Studio to inspect images and IMU data frame by frame |
| **5. Feed into training** | MCAP is the default storage format of ROS 2 rosbag2 and has official C++ / Python SDKs, so it plugs directly into your own data pipeline |

For step-by-step instructions, see the [HDC EGO H4 User Manual](/docs/6_3_Data_Collection_Device/HDC-EGO-H4/User_Manual).

## Applications

| Application | What is captured |
|-|-|
| **Embodied AI / VLA training** | First-person views and head pose of real manipulation tasks, for imitation learning and world models |
| **3D reconstruction and spatial perception** | Wide-coverage, synchronized multi-view images with IMU data |
| **Data annotation** | Hand-object interaction footage from the wearer's viewpoint |
| **Workflow analysis** | Operator workflows and habits in factories, warehouses and service settings |

## H4 or H2?

| | **HDC EGO H4** | [HDC EGO H2](/docs/6_3_Data_Collection_Device/HDC-EGO-H2) |
|-|-|-|
| Form factor | Headband | Cap |
| Cameras | 4 (front stereo + 1 per side) | 2 (front stereo, 30° downward tilt) |
| Horizontal coverage | 270° | 160° |
| IMU | 6-axis, 400 Hz | 6-axis, 200 Hz |
| Weight | 350 g | 220 g |
| Storage | 128 GB Micro SD | 32 GB Micro SD |
| Power | Power bank via Type-C | Power bank via Type-C |
| Best for | Wide coverage, including both hands and the sides | Lightweight, all-day wear |

## Custom Cameras & Multi-Camera Options

For module-level integration or custom resolutions, fields of view and camera counts (2 / 4 / 5 / 6 cameras) beyond the standard device, SENSING offers custom cameras built for egocentric data collection:

- **[EGO Custom Stereo Camera](/docs/6_3_Data_Collection_Device/Ego-Stereo-Camera)**: front stereo pair with a 60 mm baseline and built-in 6-axis IMU (ISX031 / AR0234 / OG02B10 options).
- **[EGO Custom Mono Camera](/docs/6_3_Data_Collection_Device/Ego-Mono-Camera)**: side mono cameras with MIPI CSI-2 FPC interface (ISX031 / AR0234 / OG02B10 / AR0145 / OV9281 options).

## Technical Specifications

<details>
<summary>Show full technical specifications</summary>

| Category | Item | Value |
|-|-|-|
| **Physical** | Dimensions | 199 × 223 × 106 mm |
| | Weight | 350 g |
| | Cooling | Passive |
| **Cameras** | Count | 4 color cameras (front stereo pair + 1 per side) |
| | Shutter | Global shutter |
| | Resolution / frame rate | 1600 × 1200 @ 30 fps |
| | Output format | RAW |
| | Per-camera FOV | H160° × V120° |
| | Combined FOV | H270° × V120° |
| | Synchronization | External trigger sync, < 1 ms |
| | Intrinsics storage | Camera EEPROM |
| **Other sensors** | IMU | 6-axis, 400 Hz |
| | Audio | Microphone; speaker for voice prompts |
| **Storage and recording** | Storage | Micro SD, 128 GB, write speed > 20 MB/s |
| | Recording format | `.mcap` (H.265) |
| **Connectivity** | Wired | USB Type-C ×1 |
| | Wireless | Wi-Fi 6 (AP and STA modes), Bluetooth 5.4 |
| **Power** | Power supply | Power bank via Type-C (22.5 W or higher) |
| | Typical power consumption | < 5 W |
| **Environment** | Operating temperature | 0 ~ 60 ℃ |
| **Controls** | Buttons | Capture (start / stop recording), volume up, volume down |
| | LED | Power and recording status |
| **Software** | DAQTool (Windows) | Live preview, recording control, session information, device status |
| | Foxglove Studio | Play back and inspect `.mcap` files |

</details>

## Downloads

| File | Description |
|-|-|
| <a href={`${SRC}/HDC_EGO_H4_Spec_EN_V1.0.pdf`}>HDC_EGO_H4_Spec_EN_V1.0.pdf</a> | HDC EGO H4 spec sheet |

## Contact Us

:::note Contact information
- **Sales**: [Sales@sensing-world.com](mailto:Sales@sensing-world.com)
- **Technical support**: [support@sensing-world.com](mailto:support@sensing-world.com)
- **Phone**: +86-755-28990915
- **Website**: [www.sensing-world.com](https://sensing-world.com/)

**Business hours**: Monday - Friday, 9:00 AM - 6:00 PM (GMT+8)
:::
