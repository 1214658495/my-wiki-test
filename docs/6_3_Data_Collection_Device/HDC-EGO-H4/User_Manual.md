---
sidebar_position: 2
sidebar_label: User Manual
title: HDC EGO H4 User Manual
description: How to power on, record, connect DAQTool over Wi-Fi, export data and play back recordings in Foxglove Studio with the HDC EGO H4 head-mounted four-camera data collection device
keywords: [HDC EGO H4, user manual, DAQTool, EGOTool, Foxglove, MCAP, SD card]
---

import AnnotatedImage from '@site/src/components/AnnotatedImage';

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/img';
export const SRC = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/HDC-EGO/source';
export const EGO_IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/Ego-6/img';
export const EGO_SRC = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_3_Data_Collection_Device/Ego-6/source';

# HDC EGO H4 User Manual

This manual is for device operators. A single **Windows PC** (with DAQTool and Foxglove Studio installed) is all you need to record, view and export data — **no command line, Python or Linux required**.

## Package Contents

| No. | Item |
|-|-|
| 1 | HDC EGO H4 device (a Micro SD card is pre-installed) |
| 2 | Type-C power cable |
| 3 | 22.5 W PD power bank |

:::tip You will also need
- A Windows PC with Wi-Fi, **DAQTool** and **Foxglove Studio** installed
- A card reader (for exporting data)
:::

## Getting to Know the Device

HDC EGO H4 is a head-mounted four-camera data collection device: a front stereo pair, one camera on each side and a head pose sensor (IMU). It is powered through a Type-C cable and records data offline to the built-in SD card.

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/hdc_ego_h4_parts_en.png`} alt="HDC EGO H4 parts" style={{display: 'block', width: '100%'}} />
</div>

| Part | Description |
|-|-|
| **Four cameras** | Two front-facing lenses (stereo) plus one lens on each side, capturing 4 video streams at 1600 × 1200 @ 30 fps. Keep the lenses clean and unobstructed while wearing the device. |
| **Head pose sensor (IMU)** | 6-axis. Records head orientation and rotation. No operation needed. |
| **Capture button** | Starts / stops recording, with a voice prompt. |
| **Indicator light** | Next to the capture button. Lights up when powered on; **blinks green while recording**. |
| **Volume up/down buttons** | Next to the capture button. Adjust the voice prompt volume. |
| **TF card slot** | On the side of the device. Recordings are saved to the Micro SD card (pre-installed at the factory) as `.mcap` files. |
| **Type-C port** | On the side of the device, **for power**. The device powers on as soon as it is connected to a USB power source (22.5 W or higher). |

Device status (software version, temperature, SD card usage, etc.) can be viewed in DAQTool.

## SD Card Selection and Preparation

A Micro SD card is included with the device, and **an SD card must be inserted to record**. If you replace it, note the following:

- **File system**: format as **exFAT**.
- **Speed**: write speed above **20 MB/s**.
- **Choosing a card**: counterfeit and low-grade cards are common. **Fake or incompatible cards can cause the device not to record or not to show free space.** Tested and working: **MoveSpeed A1 V30**, **Biwin**. Buy from reputable sellers.
- **Verify real capacity (recommended)**: before first use, check new cards with **H2testw** on Windows to confirm the real capacity.

## Power On, Record and Power Off

1. Make sure the SD card is inserted.
2. Connect the device's Type-C cable to a **USB power source** — a charger or power bank rated **22.5 W or higher**. **The device powers on as soon as it has power**, and the indicator light comes on.
3. (Optional) Connect a Windows PC to the device and open DAQTool for live preview — see [Connecting DAQTool](#connecting-daqtool).
4. Press the capture button to start recording; a voice prompt confirms it and the indicator light blinks green. You can also click **Start Recording** in DAQTool.
5. When finished, press the capture button again to stop recording. Wait until the recording is saved, then disconnect the power.

:::warning Always stop recording before powering off
Stop recording and wait until the file is saved before disconnecting the USB power. **Never cut power while recording**, or the data being written may be lost.
:::

## Connecting DAQTool

HDC EGO H4 uses the Windows host software DAQTool for live preview and recording control.

### Install DAQTool

- Download the package from [Downloads](#downloads).
- Unzip it — no installation needed — and double-click the `.exe` file to run it.
- DAQTool offers both **English and Simplified Chinese** interfaces. Switch languages from the drop-down in the top-right corner of the window.

### Connect over Wi-Fi

The device currently connects to the PC through its **Wi-Fi hotspot**.

1. Power on the device. It broadcasts a **Wi-Fi hotspot** named like **`EgoH4-AP-XXXX`** (XXXX is the last 4 digits of the device number).
2. On the Windows PC, open the Wi-Fi list, select this network and enter the password **`88888888`**. If Windows reports "No Internet", ignore it and stay connected.
3. Open DAQTool, check the device IP (`192.168.50.1`) and port (`58889`) on the **Communication** tab, then click the connect button. Once connected the button reads **Disconnect**; click it again to disconnect.

## Live Preview and Recording

Once connected, DAQTool shows the four live camera views and the device status. The video below walks through the DAQTool interface:

<video src={`${SRC}/DAQTool_H4_UI_en.mp4`} poster={`${IMG}/daqtool_h4_en.jpg`} controls muted playsInline preload="metadata" style={{width: '100%', borderRadius: 8, marginBottom: 16}} />

### DAQTool Interface Glossary

<AnnotatedImage
  src={`${IMG}/daqtool_h4_en.jpg`}
  alt="DAQTool main window with HDC EGO H4"
  items={[
    {box: [1.2, 6.7, 72.8, 91.3], text: 'Live view of the four cameras (View 1 ~ 4)'},
    {box: [83.2, 0.7, 6.1, 2.8], text: 'Interface language: English / Simplified Chinese'},
    {box: [75.7, 5.6, 16.3, 2.6], text: 'Communication / Start Stream tabs'},
    {box: [75.7, 9.3, 23.2, 6], text: 'Device IP (selectable from the drop-down) and port 58889'},
    {box: [75.8, 16.9, 23.1, 3.5], text: 'Connect / Disconnect'},
    {box: [75.8, 31.9, 10.9, 3.5], text: 'Start / stop recording'},
    {box: [88, 31.9, 10.9, 3.5], text: 'Set System Time'},
    {box: [75.7, 37, 21.5, 2.6], text: 'Tabs: Storage Settings / Factory Capture / Log'},
    {box: [76, 41, 22.7, 3.4], text: 'Recorded views: All, or channels 1 ~ 4 individually'},
    {box: [76, 45.1, 22.7, 3.2], text: 'Record IMU / Record Audio'},
    {box: [76, 49.1, 22.7, 3.1], text: 'Recording resolution: width × height (default 1600 × 1200)'},
    {box: [76, 53, 22.7, 3.2], text: 'Bitrate (Kbps) / FPS'},
    {box: [76, 56.9, 22.7, 3.2], text: 'Segment time: recordings are split into a new file every N minutes'},
    {box: [76, 60.8, 22.7, 3.3], text: 'Codec (H.265) / Container'},
    {box: [76, 65.7, 22.8, 3.3], text: 'Save the storage settings'},
    {box: [75.2, 71.3, 24.1, 27], text: 'Device information: device name, software version, device SN, battery level, temperature, SD card used, system time'},
  ]}
/>

There are two ways to **control recording**:

1. Press the **capture button** on the device to start / stop recording; a voice prompt confirms each action.
2. Once DAQTool is connected, click **Start Recording**.

DAQTool tabs:

| Tab | Description |
|-|-|
| **Storage Settings** | Select which views (1 ~ 4) to record and whether to record the IMU and audio; set the recording resolution (default 1600 × 1200), bitrate, frame rate, segment time, codec (H.265) and container (Foxglove / H265 / MP4 / ros2bag), then click **Save**. |
| **Factory Capture** | Enter task, location, notes and operator, then click **Apply**. The information is written into the **next** recording. |
| **Log** | View the device log. |

:::info
Live preview is only for **checking the image, focus and framing** — it is not saved. The recording on the SD card is the source of truth.
:::

## Exporting Data to a PC

Recordings are saved to the SD card as **`.mcap`** files.

1. After stopping the recording, disconnect the power and take out the SD card.
2. Connect the SD card to a Windows PC with a **card reader**.
3. Copy the **`.mcap`** files to the PC. We recommend one folder per recording session.

:::tip
After copying and checking the data, **delete the exported recordings from the SD card** to free up space for new recordings.
:::

## Viewing Recordings in Foxglove Studio

`.mcap` files are viewed with **Foxglove Studio** — no command line needed.

:::note
The Foxglove screenshots below were taken with the Chinese interface. The English interface has the same layout.
:::

1. Download and install the Foxglove Studio desktop app from [foxglove.dev](https://foxglove.dev/download). You need to **sign up and sign in with an email address** the first time you use it.
2. On the framework selection screen, choose **ROS 2**:

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_framework.png`}
  alt="Select ROS 2 in Foxglove"
  maxWidth={720}
  items={[{box: [43, 28.6, 14.6, 23.6], text: 'Select ROS 2'}]}
/>

3. Switch to the tab for playing back recorded data, click **Open** and select the copied `.mcap` file (or drag the file into the window):

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_open.png`}
  alt="Open an MCAP file in Foxglove"
  maxWidth={720}
  items={[
    {box: [18.8, 19.8, 15.8, 9.2], text: 'Switch to the recorded-data playback tab'},
    {box: [56.5, 86.2, 10, 8.4], text: 'Click Open and select the .mcap file'},
  ]}
/>

4. **Import the layout file** `Ego-Foxglove-Layout.json` (see [Downloads](#downloads)) to get a preset panel layout: click the layout button at the top right and choose **Import from file…**:

<AnnotatedImage
  src={`${EGO_IMG}/ego6_foxglove_import_layout.png`}
  alt="Import a layout file in Foxglove"
  maxWidth={520}
  items={[
    {box: [71.5, 6.8, 19.2, 7.6], text: 'Click the layout button at the top right'},
    {box: [41, 31, 49.8, 7.2], text: 'Choose Import from file… and select Ego-Foxglove-Layout.json'},
  ]}
/>

5. After importing, the camera views and the IMU time series (acceleration, angular velocity, etc.) appear.

:::note
- Foxglove Studio decodes H.265 natively; no plugin is needed.
- You can skip the layout file, but you will need to add panels manually.
- Foxglove Studio is for **recorded** `.mcap` files; use DAQTool for the live view.
:::

## EGO APP for Phones

Besides DAQTool on Windows, you can connect to the device from an Android phone or iPhone with the **EGO APP** to check device status, preview live video, record, configure Wi-Fi / Bluetooth and run maintenance such as OTA updates and time calibration.

- The device hotspot uses the **5 GHz** band only, so the phone must support 5 GHz Wi-Fi.
- See the <a href={`${SRC}/EGO_APP_User_Guide_V1.1_CN.pdf`}>EGO APP User Guide V1.1</a> (in Chinese) for details.

## Troubleshooting

| Symptom | What to do |
|-|-|
| DAQTool cannot connect to the device | Make sure the device is powered on. Select `EgoH4-AP-XXXX` manually in the Windows Wi-Fi list, ignore the "No Internet" warning and stay connected, then connect again in DAQTool. |
| No recording after inserting a card / no free space shown | Usually a **fake or incompatible card**. Use a tested card (MoveSpeed A1 V30, Biwin), verify its real capacity with H2testw and format it as exFAT. |
| Live preview flickers or stutters | Live decoding cannot keep up. **This is not a device fault**; recordings do not drop frames. |
| No image in Foxglove after opening a file | Make sure you opened the `.mcap` file itself and that Foxglove Studio is a recent version (with H.265 support). |
| Very long recordings play back slowly or use a lot of memory | Keep individual recordings short, or split them by session. |
| Not sure whether the device is on | Check the indicator light; if it is on, the device is powered. |
| Powering off | **Stop recording and wait until it is saved before disconnecting the power. Never cut power while recording.** |

## Downloads

| File | Size | Description |
|-|-|-|
| <a href={`${EGO_SRC}/EGOTool_V1.0.5.zip`}>EGOTool_V1.0.5.zip</a> | ~69 MB | Host software for Windows. Unzip and double-click the `.exe` file |
| <a href={`${EGO_SRC}/Ego-Foxglove-Layout.json`}>Ego-Foxglove-Layout.json</a> | ~7 KB | Foxglove Studio layout file, imported via Import from file… |
| <a href={`${SRC}/EGO_APP_User_Guide_V1.1_CN.pdf`}>EGO_APP_User_Guide_V1.1_CN.pdf</a> | ~1.7 MB | EGO APP user guide for Android and iOS (in Chinese) |
| <a href={`${SRC}/HDC_EGO_H4_Spec_EN_V1.0.pdf`}>HDC_EGO_H4_Spec_EN_V1.0.pdf</a> | ~2.4 MB | HDC EGO H4 spec sheet |

If you have trouble downloading, contact technical support: [support@sensing-world.com](mailto:support@sensing-world.com).

## Glossary

- **Egocentric data collection**: recording from the wearer's first-person viewpoint.
- **MCAP**: the native recording container of Foxglove, with built-in message schemas.
- **IMU**: inertial measurement unit, used here for head pose.
