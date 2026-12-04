---
sidebar_position: 2
sidebar_label: User Manual
title: Portable Robot Data Collection Kit User Manual
description: How to connect the Portable Robot Data Collection Kit and open multiple cameras on Windows (Camera app, Panda Camera Viewer, SensingCaptureV3) and Ubuntu (init script, guvcview, OpenCV script)
keywords: [Portable Robot Data Collection Kit, user manual, PANDA PG2, SensingCaptureV3, guvcview, V4L2, v4l2-ctl, frame drop test]
---

export const IMG = 'https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/img';

# Portable Robot Data Collection Kit User Manual

This manual uses **two cameras (one master, one slave)** as an example. See the [Overview](/docs/6_5_Portable_Robot_Data_Collection_Kit/Overview) for the kit composition.

## 1. Connect the Hardware

| Item | Quantity |
|-|-|
| PANDA PG2 GMSL-to-USB converter | 2 |
| SHW5G-L camera | 2 |
| Coaxial cable | 2 |
| USB 3.0 hub with external power + power adapter | 1 |

<div style={{background: '#fff', borderRadius: 8, padding: 12, marginBottom: 16}}>
  <img src={`${IMG}/kit_overview.png`} alt="Kit connection" style={{display: 'block', width: '100%'}} />
</div>

1. Connect each camera to a PANDA PG2 with a coaxial cable.
2. Connect the power adapter to the USB hub.
3. Connect both PANDA PG2 units to the USB hub, then connect the hub to the PC.
4. Wait until the PC has detected **all** PANDA devices before opening the cameras.

:::warning
- The USB hub **must be externally powered**. Otherwise it may not be able to drive two PANDA PG2 units.
- Repeatedly unplugging and reconnecting may cause one of the PANDA devices not to be detected. Make sure the system has detected all PANDA devices before opening the cameras.
:::

## 2. Windows

### 2.1 Built-in Camera App

Each PANDA PG2 is a standard USB camera. Once connected, the built-in Windows **Camera** app can open it directly — a quick way to confirm the camera outputs images.

<img src={`${IMG}/win_builtin_camera.jpg`} alt="Live preview in the Windows Camera app" style={{maxWidth: '100%'}} />

### 2.2 Panda Camera Viewer (Reference Script)

Use the Python reference tool to open several cameras at once.

**Requirements:** Windows 7 / 10 / 11, Python 3.8 or newer (check **Add python.exe to PATH** during installation). `opencv-python` is installed automatically on first run.

1. Download [`panda_demo.zip`](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo.zip) and extract it. It contains `camera_viewer.py`, `start.bat` and `README.md`.
2. Double-click **`start.bat`**. The Panda Camera Viewer window lists all detected devices, e.g. `Cam 0  1280x800 @ 60fps  [Closed]`.

   <img src={`${IMG}/win_viewer_enum.png?v=20261204`} alt="Panda Camera Viewer device list" style={{maxWidth: '100%', width: 480}} />

3. Click **Open All** to open all cameras (or double-click a device row to open one).
4. To measure frame drops, check **Frame Drop Test** and set **Target FPS** (default 60). Each preview window shows the real-time frame rate and drop rate.

<img src={`${IMG}/win_viewer_result.jpg?v=20261204`} alt="Two camera previews with frame rate and drop rate" style={{maxWidth: '100%'}} />

| Button | Function |
|-|-|
| **Rescan** | Scan devices again |
| **Open** / **Close** | Open / close the selected device |
| **Open All** / **Close All** | Open / close all devices |

Close a preview with **Close** / **Close All**, the window's close button, or `ESC`.

### 2.3 SensingCaptureV3 Host Software

1. Download the host software from GitHub:

   ```text
   https://github.com/SENSING-Technology/SensingCaptureV3.git
   ```

2. Double-click **`SensingCaptureV3.exe`** in the downloaded folder.
3. Wait until **all** PANDA devices appear in the device list (`SENSING_USB3_CAMERA_0`, `SENSING_USB3_CAMERA_1`, each with a green status indicator).
4. Click **Open Camera** (打开相机) in the toolbar. The live images of both cameras are shown side by side.

<img src={`${IMG}/win_capture_result.jpg?v=20261204`} alt="SensingCaptureV3 showing two camera images" style={{maxWidth: '100%'}} />

## 3. Ubuntu

### 3.1 Install Dependencies and Initialize

1. Install the dependencies (Python 3.8 or newer is required):

   ```bash
   sudo apt install libusb-1.0-0 v4l-utils
   ```

2. Download [`panda_demo_linux.tar.xz`](https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/6_5_Portable_Robot_Data_Collection_Kit/Portable-Kit/source/panda_demo_linux.tar.xz) and extract it:

   ```bash
   tar -xJf panda_demo_linux.tar.xz
   cd panda_demo_linux
   ```

3. Connect the USB hub, wait until the connection is stable, then initialize the devices:

   ```bash
   sudo python3 init_camera.py --expect 2
   ```

   `--expect` is optional. If you know how many PANDA devices are connected, set it so the script waits for all of them. The script detects and initializes any number of cameras (1, 2, 4, 6, …) and prints the available `/dev/videoX` nodes.

### 3.2 Find the Video Nodes

```bash
v4l2-ctl --list-devices
```

Each `SENSING_USB3_CAMERA` entry is one PANDA device:

<img src={`${IMG}/ubuntu_list_devices.jpg`} alt="v4l2-ctl --list-devices output" style={{maxWidth: '100%', width: 560}} />

Each PANDA registers **two** video nodes, and only one of them carries images. Check a node with:

```bash
v4l2-ctl -d /dev/video0 --info
```

Look at **Device Caps**:

```text
# Image node — use this one to open the camera
Device Caps      : 0x04200001
        Video Capture
        Streaming
        Extended Pix Format

# Metadata node — cannot be used to open the camera
Device Caps      : 0x04a00000
        Metadata Capture
        Streaming
        Extended Pix Format
```

In the example, the image nodes are `/dev/video0` and `/dev/video2`.

### 3.3 Open with guvcview

```bash
sudo apt update
sudo apt install guvcview
```

```bash
guvcview -d /dev/video0
guvcview -d /dev/video2
```

<img src={`${IMG}/ubuntu_guvcview.jpg?v=20261204`} alt="Two cameras opened in guvcview" style={{maxWidth: '100%'}} />

### 3.4 Open with the Reference Script

The reference script requires Python 3.8 or newer and OpenCV:

```bash
python3 -m pip install --user --ignore-installed --no-deps --force-reinstall \
  "opencv-python==4.10.0.84"
```

Open each image node:

```bash
python3 view_camera.py -d /dev/video0
python3 view_camera.py -d /dev/video2
```

Press `q` or `ESC` to quit.

<img src={`${IMG}/ubuntu_script.jpg`} alt="Two cameras opened with view_camera.py" style={{maxWidth: '100%'}} />

:::note
The reference script only verifies that frames can be captured. It does not apply color correction, so a greenish image is expected.
:::

## 4. Troubleshooting

| Symptom | What to check |
|-|-|
| Only one PANDA device is detected | Use an externally powered USB hub. After repeated plugging, reconnect and wait until the system detects all PANDA devices before opening the cameras |
| `start.bat` reports "Python 3 not found" | Install Python 3 from [python.org](https://www.python.org/downloads/) and check **Add python.exe to PATH** |
| Panda Camera Viewer device list is empty | Check that the cameras appear in Windows Device Manager under **Cameras** or **Imaging devices** |
| Preview is black or shows no frame rate | Click **Rescan** and open the camera again |
| Ubuntu: a node cannot be opened | It is probably the metadata node; use the node whose Device Caps shows **Video Capture** |
