---
sidebar_position: 5
title: 摄像头内参
description: GMSL 摄像头内参快速入口：SN 查询、在线下载与飞书实时完整指南
---

# 摄像头内参

本页提供摄像头内参的快速入口。所有型号的内参读取手册、OTP 数据格式定义、相机模型说明、多路 I2C 地址映射及最新 Q&amp;A 均在飞书文档中持续更新维护。

<div className="intrinsic-banner">
  <p className="intrinsic-banner__eyebrow">官方实时维护 · 飞书文档</p>
  <p className="intrinsic-banner__title">森云相机内参相关 Q&amp;A（实时完整版）</p>
  <p className="intrinsic-banner__desc">
    查看单目与双目各型号 I2C 读取说明、OTP 数据格式表、针孔与鱼眼模型公式、双目外参定义、数据转换代码及去畸变示例。
  </p>
  <div className="intrinsic-actions">
    <a className="intrinsic-btn intrinsic-btn--primary" href="https://autosensee.feishu.cn/docx/RYEJdbckXom7kwxAGL3ccfgZnPf" target="_blank" rel="noopener noreferrer">
      打开飞书完整指南 ↗
    </a>
    <a className="intrinsic-btn intrinsic-btn--secondary" href="/zh-Hans/docs/4_0_Resources">
      按 SN 在线下载内参 →
    </a>
  </div>
  <p className="intrinsic-banner__meta">支持外部客户免登录直接查看，内容随新产品与新问题实时更新。</p>
</div>

## 初次使用 3 步上手

<div className="intrinsic-card-grid intrinsic-card-grid--three">
  <article className="intrinsic-card">
    <span className="intrinsic-card__badge">Step 1</span>
    <h3>看标签确认年份</h3>
    <p>常规 GMSL 摄像头自 <strong>2023 年（SN 年份字母 F 起）</strong>默认出厂标定内参。</p>
  </article>
  <article className="intrinsic-card intrinsic-card--highlight">
    <span className="intrinsic-card__badge">Step 2 · 最推荐</span>
    <h3>按 SN 在线下载</h3>
    <p>前往产品资源页切换 <strong>Search by SN</strong>，输入完整 SN 码直接下载 <code>.txt</code> 文件。</p>
    <div className="intrinsic-card__footer">
      <a href="/zh-Hans/docs/4_0_Resources">立即前往查询 →</a>
    </div>
  </article>
  <article className="intrinsic-card">
    <span className="intrinsic-card__badge">Step 3</span>
    <h3>读硬件与看模型</h3>
    <p>需从摄像头 I2C 读取或查看模型、外参与代码说明，直接查阅飞书实时指南。</p>
    <div className="intrinsic-card__footer">
      <a href="https://autosensee.feishu.cn/docx/RYEJdbckXom7kwxAGL3ccfgZnPf" target="_blank" rel="noopener noreferrer">打开飞书指南 ↗</a>
    </div>
  </article>
</div>

## 如何识别机身 SN 码与出厂年份

查看摄像头机身白色标签上的 **SN 码**，取短横线 `-` 后的**首位字母**判断出厂年份（例如 `H190S-E01220525` 中的年份字母为 `E`，表示 2022 年；前面的 `H190S` 为镜头视场角规格）：

<div className="intrinsic-sn-layout">
  <figure className="intrinsic-sn-photo">
    <img src="https://sgword-service.oss-cn-heyuan.aliyuncs.com/wiki-images/1_0_Camera/1_1_Serdes_Camera/SN/SN_code.png" alt="摄像头标签 SN 码与产品型号示意" />
    <figcaption>标签示例：型号 <code>SG3-ISX031C-GMSL2-H190S</code>，SN <code>H190S-E01220525</code></figcaption>
  </figure>
  <div>

| SN 年份字母 | 生产年份 | 出厂内参状态 |
|---|---|---|
| `D` / `E` | 2021 / 2022 | 默认未标定（按需标定） |
| `F` | 2023 | **默认已标定** |
| `G` | 2024 | **默认已标定** |
| `H` | 2025 | **默认已标定** |
| `I` 及后续字母 | 2026 起 | **默认已标定** |

  </div>
</div>

## 飞书实时文档目录速览

点击上方链接进入飞书文档，可查看持续更新的全部技术细节：

- **单目与双目各型号 I2C 内参读取手册**与 **OTP 数据格式定义表**
- **相机模型与使用**：针孔模型（K1–K6 + P1/P2）与鱼眼模型（K1–K4）区分及 OpenCV 适配
- **第三方平台与多摄像头读取**：Linux `i2c-tools` 命令及多路 EEPROM 地址重映射
- **原始数据解析**：`fx / fy`、`float` 焦距与 SN 码 ASCII 转换代码及工具
- **双目内参、外参 FAQ 与去畸变 Demo**：旋转矩阵 `R`、基线 `T` 约定及示例工程下载

:::tip 找不到文件或对应型号？
请将**摄像头完整型号**与**机身 SN 码**发送至 [support@sensing-world.com](mailto:support@sensing-world.com)，由森云技术支持协助处理。
:::
