---
sidebar_position: 1
---

# GMSL Camera Selection Guide

## Introduction

GMSL (Gigabit Multimedia Serial Link) cameras are high-performance imaging solutions designed for demanding applications such as autonomous driving, robotics, and industrial automation. These cameras utilize SerDes technology to transmit high-resolution video, control signals, and power over a single coaxial cable at distances up to 15 meters.

## Selection Criteria

When selecting a GMSL camera for your application, consider these key factors:

- **Resolution**: Match the resolution to your specific requirements (720p to 4K)
- **Frame Rate**: Higher frame rates capture faster movements but require more bandwidth
- **Sensor Type**: Different manufacturers offer varying levels of sensitivity and performance
- **Output Format**: YUV422, RAW12, or other formats affect downstream processing
- **Physical Form Factor**: Consider mounting constraints in your application

## New-Generation Robotic Cameras {#new-generation-robotic-cameras}

<div style={{overflowX: 'auto'}}>
| No. | Products | Sensor | Resolution | Frame Rate | Output Data | Downloads |
|:---|:-----------------------------|:----------------------|:--------------|:----------|:--------------|:-----|
| 1 | S56D | 5MP 2.25µm × 2 | 2560(H) × 1984(V) | 30fps | RAW10 | [📥 Download](/docs/4_0_Resources?model=Astra%20S56D) |
| 2 | S56Y | 5MP 2.25µm × 2 | 2400(H) × 1800(V) | 30fps | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=Astra%20S56Y) |
| 3 | S36A | 2.95MP 3µm × 2 | 1920(H) × 1536(V) | 30fps | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=Astra%20S36A) |
| 4 | SYW2G | 2MP 3µm | 1920(H) × 1200(V) | 30fps | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=SYW2G) |
| 5 | SYF2G | 2MP 3µm | 1920(H) × 1200(V) | 30fps | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=SYF2G) |
| 6 | SYF3L | 2.95MP 3µm | 1920(H) × 1536(V) | 30fps | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=SYF3L) |
| 7 | M3A (revised cable harness) | 2.95MP 3µm | 1920(H) × 1536(V) | 30fps (max 60fps) | YUV422 8bit | [📥 Download](/docs/4_0_Resources?model=M3A) |
| 8 | SHW5G | 5MP 2.25µm RGGB | 2560(H) × 1984(V) | Up to 60fps (global) <br/> Up to 50fps (rolling) | RAW10 | [📥 Download](/docs/4_0_Resources?model=SHW5G) |
| 9 | SHF5G | 5MP 2.25µm RGGB | 2560(H) × 1984(V) | Up to 60fps (global) <br/> Up to 50fps (rolling) | RAW10 | [📥 Download](/docs/4_0_Resources?model=SHF5G) |
</div>

Resolution and frame rate are per eye for S56D, S56Y, and S36A.

See the [robotic camera selection guide](/docs/6_4_Robotic_Camera/Overview) for a specification comparison.

## Product Table

<div style={{overflowX: 'auto'}}>
| No. | Products | Sensor | Resolution | Frame Rate | Output Data | Product Links | Downloads |
|:---|:-----------------------------|:----------------------|:--------------|:----------|:--------------|:-----|:-----|
| 1 | SG1-OX01F10C-GMSL-Hxxx | OMNIVISION OX01F10 RGGB | 1280H*720V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG1-OX01F10C-GMSL-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG1-OX01F10C-GMSL-Hxxx) |
| 2 | SG1S-OX01F10C-G1G-Hxxx | OMNIVISION OX01F10 RGGB | 1280H*960V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG1S-OX01F10C-G1G-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG1S-OX01F10C-G1G-Hxxx) |
| 3 | SG2-AR0231C-0202-GMSL-Hxxx | ONSEMI AR0231 RGGB | 1920H*1080V | 22fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-AR0231C-0202-GMSL-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG2-AR0231C-0202-GMSL-Hxxx) |
| 4 | SG2-AR0233C-5200-G2A-Hxxx | ONSEMI AR0233 RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-AR0233C-5200-G2A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG2-AR0233C-5200-G2A-Hxxx) |
| 5 | SG2-IMX390C-5200-G2A-Hxxx | SONY IMX390 RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG2-IMX390C-5200-G2A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG2-IMX390C-5200-G2A-Hxxx) |
| 6 | SG2S-OX03CC-G2F-Hxxx | OMNIVISION OX03C10 RGGB | 1920H*1080V | MAX 60fps | MIPI / RAW 12 | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG2S-OX03CC-G2F-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG2S-OX03CC-G2F-Hxxx) |
| 7 | SH2-N1B60-G2A-Hxxx | ONSEMI AR0233 RGGB | 1920H*1080V | 60fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SH2-N1B60-G2A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SH2-N1B60-G2A-Hxxx) |
| 8 | SN2M4EFGD | 2M RGGB | 1920H*1080V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SN2M4EFGD_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SN2M4EFGD) |
| 9 | SH3-S11A60-G2A-Hxxx | SONY ISX031 RGGB | 1920H*1536V | 60fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SH3-S11A60-G2A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SH3-S11A60-G2A-Hxxx) |
| 10 | SG3S11AFxK | SONY ISX031 RGGB | 1920H*1536V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S11AFxK.pdf) | [📥 Download](/docs/4_0_Resources?model=SG3S11AFxK) |
| 11 | SG3S-OX03JC-G2F-Hxxx | OMNIVISION OX03J10 RGGB | 1920H*1536V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S-OX03JC-G2F-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG3S-OX03JC-G2F-Hxxx) |
| 12 | SG3S-IMX623C-G2F-Hxxx | SONY IMX623 RGGB | 1920H*1536V | MAX 60fps | MIPI / RAW 12 | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG3S-IMX623C-G2F-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG3S-IMX623C-G2F-Hxxx) |
| 13 | SG5-IMX490C-5300-GMSL2-Hxxx | SONY IMX490 RGGB | 2880H*1860V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG5-IMX490C-5300-GMSL2-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG5-IMX490C-5300-GMSL2-Hxxx) |
| 14 | SG8S-AR0820C-5300-G2A-Hxxx | ONSEMI AR0820 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG8S-AR0820C-5300-G2A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG8S-AR0820C-5300-G2A-Hxxx) |
| 15 | SG8-IMX728C-G2G-Hxxx | SONY IMX728 RGGB | 3840H*2160V | MAX 30fps | MIPI / RAW 12 | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-IMX728C-G2G-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG8-IMX728C-G2G-Hxxx) |
| 16 | SG8-ISX028C-G2G-Hxxx | SONY ISX028 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-ISX028C-G2G-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG8-ISX028C-G2G-Hxxx) |
| 17 | SG8-IMX728C-G3A-Hxxx | SONY IMX728 RGGB | 3840H*2160V | MAX 40fps | MIPI / RAW 12 | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-IMX728C-G3A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG8-IMX728C-G3A-Hxxx) |
| 18 | SG17-IMX735C-G3A-Hxxx | SONY IMX735 RGGB | 3000Hx5760V <br/> 3000Hx4000V <br/> 2160Hx3840V | MAX 45fps | MIPI / RAW 12 | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG17-IMX735C-G3A-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG17-IMX735C-G3A-Hxxx) |
| 19 | SG8-OX08DC-5300-G2G-Hxxx | OMNIVSION 8.3MP OX08D10 RGGB | 3840H*2160V | 30fps | YUV422@8bit | [📄 Datasheet](/pdf-viewer?file=datasheet/huojiaDatasheet/SG8-OX08DC-5300-G2G-Hxxx_en.pdf) | [📥 Download](/docs/4_0_Resources?model=SG8-OX08DC-5300-G2G-Hxxx) |
</div>

## Sensor Manufacturer Comparison

Our GMSL cameras feature image sensors from three leading manufacturers:

- **Sony**: Excellent low-light performance and wide dynamic range
- **OMNIVISION**: Cost-effective solutions with solid overall performance
- **ONSEMI**: Well-balanced performance for automotive and industrial applications

## Integration Resources

After selecting your camera, refer to these resources:

<!-- - [Getting Started Guide](./Getting_Started/index.md) -->
- <a href="./List_of_Platform_Compatible_with_Camera" target="_blank" rel="noopener noreferrer">Platform Compatibility List</a>
- <a href="./Getting_Camera_Information" target="_blank" rel="noopener noreferrer">Getting Camera Information</a>
- [Product Certifications (CE / FCC / PSE / RCM / KC / RoHS)](/docs/4_1_Product_Certifications)

:::tip
- All product pages feature downloadable datasheets, 3D models, and SerDes configuration files
- All cameras support GMSL/GMSL2 protocol for reliable high-speed data transmission
- Table supports horizontal scrolling for better viewing on mobile devices
:::
