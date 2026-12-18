---
sidebar_position: 5
title: Camera Intrinsic Parameters
description: Quick portal for GMSL camera intrinsic parameters, SN lookup, and the live Feishu reference guide
---

# Camera Intrinsic Parameters

Use this page as a quick starting point for SENSING camera intrinsics. All model-specific I2C readout manuals, OTP data format tables, camera model details, multi-camera remapping guides, and Q&amp;A are maintained live on Feishu.

<div className="intrinsic-banner">
  <p className="intrinsic-banner__eyebrow">Live Documentation · Feishu Reference</p>
  <p className="intrinsic-banner__title">SENSING Camera Intrinsic Parameters Q&amp;A (Live Edition)</p>
  <p className="intrinsic-banner__desc">
    Access monocular &amp; binocular I2C readout manuals, OTP format tables, pinhole/fisheye model formulas, stereo extrinsics, conversion code, and undistortion demos.
  </p>
  <div className="intrinsic-actions">
    <a className="intrinsic-btn intrinsic-btn--primary" href="https://autosensee.feishu.cn/docx/RYEJdbckXom7kwxAGL3ccfgZnPf" target="_blank" rel="noopener noreferrer">
      Open Live Feishu Guide ↗
    </a>
    <a className="intrinsic-btn intrinsic-btn--secondary" href="/docs/4_0_Resources">
      Download by SN Online →
    </a>
  </div>
  <p className="intrinsic-banner__meta">
    Publicly viewable without sign-in. Note: this live Feishu guide is maintained in Chinese—use your browser's built-in translation or contact <a href="mailto:support@sensing-world.com">support@sensing-world.com</a> for English assistance.
  </p>
</div>

## 3-Step Quick Start

<div className="intrinsic-card-grid intrinsic-card-grid--three">
  <article className="intrinsic-card">
    <span className="intrinsic-card__badge">Step 1</span>
    <h3>Check the SN Year</h3>
    <p>Standard GMSL cameras from <strong>2023 onward (year code F+)</strong> are factory calibrated by default.</p>
  </article>
  <article className="intrinsic-card intrinsic-card--highlight">
    <span className="intrinsic-card__badge">Step 2 · Fastest</span>
    <h3>Download Online by SN</h3>
    <p>Open Product Resources, switch to <strong>Search by SN</strong>, and enter your full SN to download the <code>.txt</code> file.</p>
    <div className="intrinsic-card__footer">
      <a href="/docs/4_0_Resources">Go to Product Resources →</a>
    </div>
  </article>
  <article className="intrinsic-card">
    <span className="intrinsic-card__badge">Step 3</span>
    <h3>I2C Readout &amp; Models</h3>
    <p>For hardware I2C readout, model formulas, stereo extrinsics, and code examples, open the live Feishu guide.</p>
    <div className="intrinsic-card__footer">
      <a href="https://autosensee.feishu.cn/docx/RYEJdbckXom7kwxAGL3ccfgZnPf" target="_blank" rel="noopener noreferrer">Open Feishu Guide ↗</a>
    </div>
  </article>
</div>

## Identifying the SN Code &amp; Manufacturing Year

Check the white label on the camera housing and read the **first letter after the hyphen (`-`)** in the SN code (for example, `E` in `H190S-E01220525` indicates 2022, while `H190S` indicates the lens FOV option):

<div className="intrinsic-sn-layout">
  <figure className="intrinsic-sn-photo">
    <img src="https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/1_0_Camera/1_1_Serdes_Camera/SN/SN_code.png" alt="Camera label showing model name and SN code" />
    <figcaption>Example label: Model <code>SG3-ISX031C-GMSL2-H190S</code>, SN <code>H190S-E01220525</code></figcaption>
  </figure>
  <div>

| SN Year Code | Manufacturing Year | Factory Calibration Status |
|---|---|---|
| `D` / `E` | 2021 / 2022 | Not calibrated by default (on request) |
| `F` | 2023 | **Calibrated by default** |
| `G` | 2024 | **Calibrated by default** |
| `H` | 2025 | **Calibrated by default** |
| `I` and onward | 2026+ | **Calibrated by default** |

  </div>
</div>

## What's Inside the Live Feishu Guide

Open the Feishu guide above for all actively maintained technical documentation:

- **Model-specific I2C readout manuals** (monocular &amp; binocular) and **OTP data format tables**
- **Camera models**: Pinhole (`k1–k6`, `p1`, `p2`) vs. Fisheye (`k1–k4`) selection and OpenCV usage
- **Third-party platforms &amp; multi-camera readout**: Linux `i2c-tools` commands and EEPROM I2C remapping
- **Raw value decoding**: Converting `fx / fy`, focal length, and ASCII SN bytes
- **Stereo extrinsics &amp; demos**: Rotation matrix `R`, baseline `T`, and OpenCV undistortion samples

:::tip Can't find your SN or model?
Email your **full camera model** and **SN code** to [support@sensing-world.com](mailto:support@sensing-world.com) for technical support.
:::
