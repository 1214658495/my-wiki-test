import React, { useEffect, useRef, useState } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { ChatEventType, COZE_CN_BASE_URL, CozeAPI, RoleType } from '@coze/api';
import styles from './styles.module.css';

const COZE_BOT_ID = '7610354374371622946';
const VISITOR_ID_KEY = 'sensing_wiki_user_id';
const COZE_TOKEN_API_URL = 'https://ai-api.sensing-world.com/api/coze';

const TEXT = {
  en: {
    subtitle: 'Ask about camera specs, Jetson/Qualcomm bring-up, calibration, or troubleshooting. Beta responses may be inaccurate.',
    headerHint: 'Beta · Verify critical specs against official datasheets',
    quickQuestions: [
      'What are the key features of SENSING GMSL2 cameras?',
      'How to bring up GMSL2 cameras on NVIDIA Jetson?',
      'How to download or read camera factory intrinsic parameters?',
      'How to configure multi-camera hardware trigger synchronization?',
    ],
    inputPlaceholder: 'Ask about specs, setup, calibration, or troubleshooting...',
    sendBtn: 'Send',
    stopBtn: 'Stop',
    generating: 'Retrieving knowledge & generating',
    thinking: 'Thinking & searching docs',
    stoppedHint: '(Generation stopped)',
    newChatAria: 'Start a new chat',
    newChatTitle: 'Start a new chat',
    copyAnswer: 'Copy',
    copyCode: 'Copy',
    copied: 'Copied',
    retry: 'Retry',
    assistantLabel: 'Wiki AI',
    emptyAnswer: 'I am sorry, but I could not retrieve an answer. Please try rephrasing your question.',
    serviceUnavailable: 'Wiki AI service is temporarily unavailable. Please try again later, use the top search bar, or contact support@sensing-world.com.',
    tokenError: 'Unable to obtain a secure session token from the server. Please try again later.',
    requestFailed: 'Request failed. Please check your network and try again.',
    footerHint: 'Enter to send · Shift + Enter for new line',
  },
  'zh-Hans': {
    subtitle: '可询问摄像头规格选型、Jetson/高通平台适配、出厂内参与排障问题。当前为 Beta 阶段，关键参数请以规格书为准。',
    headerHint: 'Beta 测试中 · 关键规格请以官方规格书为准',
    quickQuestions: [
      'GMSL2 摄像头有哪些主要特点与适用场景？',
      'Jetson 平台如何快速接入 GMSL2 摄像头？',
      '如何下载或通过 I2C 读取摄像头出厂内参？',
      '多路摄像头硬件触发同步怎么配置？',
    ],
    inputPlaceholder: '输入型号、平台适配、内参标定或排障问题…',
    sendBtn: '发送',
    stopBtn: '停止',
    generating: '正在检索知识库并生成回答',
    thinking: '正在深度思考与检索文档',
    stoppedHint: '（已停止生成）',
    newChatAria: '开始新对话',
    newChatTitle: '开始新对话',
    copyAnswer: '复制回答',
    copyCode: '复制',
    copied: '已复制',
    retry: '重试',
    assistantLabel: 'Wiki AI',
    emptyAnswer: '抱歉，暂时未能获取到有效回答，请换一种问法再试。',
    serviceUnavailable: 'Wiki AI 服务暂时不可用，请稍后重试；您也可以直接使用右上角站内搜索，或联系 support@sensing-world.com。',
    tokenError: '暂时无法从服务器获取会话凭证（Token），请稍后重试。',
    requestFailed: '请求失败，请检查网络连接后重试。',
    footerHint: 'Enter 发送 · Shift + Enter 换行',
  },
};

function ensureVisitorId() {
  try {
    let visitorId = window.localStorage.getItem(VISITOR_ID_KEY);
    if (!visitorId) {
      visitorId = 'user_' + Math.random().toString(36).substring(2, 15);
      window.localStorage.setItem(VISITOR_ID_KEY, visitorId);
    }
    return visitorId;
  } catch {
    return 'user_' + Math.random().toString(36).substring(2, 15);
  }
}

async function fetchCozeToken(visitorId) {
  try {
    const query = new URLSearchParams({
      visitorId,
      userId: visitorId,
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(`${COZE_TOKEN_API_URL}?${query.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!response.ok) {
      console.error('Coze token API HTTP error:', response.status);
      return null;
    }
    const data = await response.json();
    if (data?.token) return data.token;
    if (data?.access_token) return data.access_token;
    if (data?.success && data?.data?.token) return data.data.token;
    return null;
  } catch (error) {
    console.error('Failed to fetch Coze token:', error);
    return null;
  }
}

function createCozeClient(tokenErrorMsg) {
  if (typeof CozeAPI !== 'function') {
    throw new Error('Coze SDK initialization failed.');
  }
  return new CozeAPI({
    token: async () => {
      const token = await fetchCozeToken(ensureVisitorId());
      if (!token) {
        throw new Error(tokenErrorMsg);
      }
      return token;
    },
    baseURL: COZE_CN_BASE_URL,
    allowPersonalAccessTokenInBrowser: true,
  });
}

function isSafeHref(url) {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('mailto:')
  );
}

function trimUrlPunctuation(url) {
  return url.replace(/[),.;，。；）]+$/, '');
}

function normalizeUrlToken(rawUrl) {
  const matched = rawUrl.match(/[),.;，。；）]+$/);
  const trailing = matched ? matched[0] : '';
  const href = trimUrlPunctuation(rawUrl);
  return { href, trailing };
}

function renderInlineContent(text, keyPrefix) {
  const pattern =
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)|\*\*(.+?)\*\*|`([^`]+)`|(https?:\/\/[^\s]+)/g;
  const nodes = [];
  let lastIndex = 0;
  let matchedAny = false;

  for (const match of text.matchAll(pattern)) {
    matchedAny = true;
    const matchIndex = match.index || 0;
    if (matchIndex > lastIndex) {
      nodes.push(
        <React.Fragment key={`${keyPrefix}-t-${lastIndex}`}>
          {text.slice(lastIndex, matchIndex)}
        </React.Fragment>
      );
    }

    if (match[1] && match[2]) {
      const href = trimUrlPunctuation(match[2]);
      if (isSafeHref(href)) {
        const isExternal = href.startsWith('http://') || href.startsWith('https://');
        nodes.push(
          <a
            key={`${keyPrefix}-mdlink-${matchIndex}`}
            href={href}
            className={styles.mdLink}
            target={isExternal ? '_blank' : undefined}
            rel={isExternal ? 'noopener noreferrer' : undefined}
          >
            {match[1]}
          </a>
        );
      } else {
        nodes.push(match[1]);
      }
    } else if (match[3]) {
      nodes.push(<strong key={`${keyPrefix}-b-${matchIndex}`}>{match[3]}</strong>);
    } else if (match[4]) {
      nodes.push(
        <code key={`${keyPrefix}-c-${matchIndex}`} className={styles.mdInlineCode}>
          {match[4]}
        </code>
      );
    } else if (match[5]) {
      const { href, trailing } = normalizeUrlToken(match[5]);
      if (isSafeHref(href)) {
        nodes.push(
          <a
            key={`${keyPrefix}-url-${matchIndex}`}
            href={href}
            className={styles.mdLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            {href}
          </a>
        );
      } else {
        nodes.push(href);
      }
      if (trailing) {
        nodes.push(
          <React.Fragment key={`${keyPrefix}-tr-${matchIndex}`}>{trailing}</React.Fragment>
        );
      }
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(
      <React.Fragment key={`${keyPrefix}-tail-${lastIndex}`}>
        {text.slice(lastIndex)}
      </React.Fragment>
    );
  }

  return matchedAny ? nodes : text;
}

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
  if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line) {
  const trimmed = line.trim();
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(trimmed);
}

function CodeBlock({ lang, code, copyLabel, copiedLabel }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={styles.codeBlockWrap}>
      <div className={styles.codeBlockHeader}>
        <span className={styles.codeLang}>{lang || 'text'}</span>
        <button type="button" className={styles.copyCodeBtn} onClick={handleCopy}>
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      <pre className={styles.codePre}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function AssistantMarkdown({ content, copyLabel, copiedLabel }) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1; // consume closing ```
      blocks.push(
        <CodeBlock
          key={`code-${i}`}
          lang={lang}
          code={codeLines.join('\n')}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
        />
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className={styles.mdHr} />);
      i += 1;
      continue;
    }

    // Heading
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const levelClass =
        level === 1
          ? styles.mdH1
          : level === 2
          ? styles.mdH2
          : level === 3
          ? styles.mdH3
          : styles.mdH4;
      blocks.push(
        <div key={`h-${i}`} className={`${styles.mdHeading} ${levelClass}`}>
          {renderInlineContent(headingMatch[2], `h-${i}`)}
        </div>
      );
      i += 1;
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      const rows = [];
      let cursor = i + 2;
      while (cursor < lines.length && lines[cursor].trim().includes('|')) {
        rows.push(splitTableRow(lines[cursor]));
        cursor += 1;
      }
      blocks.push(
        <div key={`tbl-${i}`} className={styles.tableWrap}>
          <table className={styles.mdTable}>
            <thead>
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={`th-${i}-${hIdx}`}>{renderInlineContent(h, `th-${i}-${hIdx}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr key={`tr-${i}-${rIdx}`}>
                  {headers.map((_, cIdx) => (
                    <td key={`td-${i}-${rIdx}-${cIdx}`}>
                      {renderInlineContent(row[cIdx] || '', `td-${i}-${rIdx}-${cIdx}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = cursor;
      continue;
    }

    // Blockquote
    if (/^>\s?/.test(trimmed)) {
      const quoteLines = [];
      let cursor = i;
      while (cursor < lines.length && /^>\s?/.test(lines[cursor].trim())) {
        quoteLines.push(lines[cursor].trim().replace(/^>\s?/, ''));
        cursor += 1;
      }
      blocks.push(
        <blockquote key={`bq-${i}`} className={styles.mdBlockquote}>
          {quoteLines.map((qLine, qIdx) => (
            <p key={`bqp-${i}-${qIdx}`} className={styles.mdParagraph}>
              {renderInlineContent(qLine, `bqp-${i}-${qIdx}`)}
            </p>
          ))}
        </blockquote>
      );
      i = cursor;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items = [];
      let cursor = i;
      while (cursor < lines.length && /^[-*•]\s+/.test(lines[cursor].trim())) {
        items.push(lines[cursor].trim().replace(/^[-*•]\s+/, ''));
        cursor += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className={styles.mdList}>
          {items.map((itemText, idx) => (
            <li key={`uli-${i}-${idx}`}>{renderInlineContent(itemText, `uli-${i}-${idx}`)}</li>
          ))}
        </ul>
      );
      i = cursor;
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      let cursor = i;
      while (cursor < lines.length && /^\d+\.\s+/.test(lines[cursor].trim())) {
        items.push(lines[cursor].trim().replace(/^\d+\.\s+/, ''));
        cursor += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className={styles.mdList}>
          {items.map((itemText, idx) => (
            <li key={`oli-${i}-${idx}`}>{renderInlineContent(itemText, `oli-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      i = cursor;
      continue;
    }

    // Regular paragraph
    blocks.push(
      <p key={`p-${i}`} className={styles.mdParagraph}>
        {renderInlineContent(line, `p-${i}`)}
      </p>
    );
    i += 1;
  }

  return <div className={styles.mdContent}>{blocks}</div>;
}

export default function AIHomePanel() {
  const { i18n } = useDocusaurusContext();
  const isZh = i18n?.currentLocale === 'zh-Hans';
  const t = TEXT[isZh ? 'zh-Hans' : 'en'];

  const [prompt, setPrompt] = useState('');
  const [conversationId, setConversationId] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [messages, setMessages] = useState([]);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const clientRef = useRef(null);
  const abortRef = useRef(null);
  const textareaRef = useRef(null);
  const bottomRef = useRef(null);
  const isComposingRef = useRef(false);

  useEffect(() => {
    document.body.classList.add('ai-home-page');
    return () => {
      document.body.classList.remove('ai-home-page');
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0 || isSending) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, isSending]);

  const adjustTextareaHeight = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 150);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 150 ? 'auto' : 'hidden';
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const sendMessage = async (rawContent, isRetry = false) => {
    const content = rawContent.trim();
    if (!content || isSending) return;

    if (!isRetry) {
      setMessages((prev) => [...prev, { role: 'user', content }]);
      setPrompt('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.overflowY = 'hidden';
      }
    } else {
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        return last?.isError ? prev.slice(0, -1) : prev;
      });
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsSending(true);
    setStatusLabel(t.generating);

    let streamedText = '';
    let hasInsertedAssistant = false;

    const upsertStreamingAssistant = (nextContent, extra = {}) => {
      if (!hasInsertedAssistant) {
        hasInsertedAssistant = true;
        setMessages((prev) => [...prev, { role: 'assistant', content: nextContent, streaming: true, ...extra }]);
      } else {
        setMessages((prev) => {
          const copy = prev.slice();
          copy[copy.length - 1] = { ...copy[copy.length - 1], content: nextContent, ...extra };
          return copy;
        });
      }
    };

    try {
      if (!clientRef.current) {
        clientRef.current = createCozeClient(t.tokenError);
      }

      const stream = await clientRef.current.chat.stream(
        {
          bot_id: COZE_BOT_ID,
          user_id: ensureVisitorId(),
          conversation_id: conversationId || undefined,
          additional_messages: [{ role: RoleType.User, content, content_type: 'text' }],
        },
        { signal: controller.signal }
      );

      for await (const part of stream) {
        if (controller.signal.aborted) break;

        if (part.data?.conversation_id) {
          setConversationId(part.data.conversation_id);
        }

        if (part.event === ChatEventType.CONVERSATION_MESSAGE_DELTA) {
          const msg = part.data;
          if (msg?.reasoning_content && !streamedText) {
            setStatusLabel(t.thinking);
          }
          if (msg?.type === 'answer' && msg?.content) {
            streamedText += msg.content;
            upsertStreamingAssistant(streamedText, { streaming: true });
          }
        } else if (part.event === ChatEventType.CONVERSATION_CHAT_FAILED) {
          console.error('Coze chat failed:', part.data?.last_error);
          throw new Error(t.serviceUnavailable);
        } else if (part.event === ChatEventType.ERROR) {
          console.error('Coze stream error:', part.data);
          throw new Error(t.serviceUnavailable);
        }
      }

      if (streamedText.trim()) {
        upsertStreamingAssistant(streamedText.trim(), { streaming: false });
      } else if (!controller.signal.aborted) {
        upsertStreamingAssistant(t.emptyAnswer, { streaming: false });
      }
    } catch (error) {
      const aborted =
        controller.signal.aborted ||
        error?.name === 'AbortError' ||
        error?.name === 'CanceledError' ||
        error?.code === 'ERR_CANCELED';

      if (aborted) {
        if (streamedText.trim()) {
          upsertStreamingAssistant(`${streamedText.trim()}\n\n${t.stoppedHint}`, { streaming: false });
        } else {
          upsertStreamingAssistant(t.stoppedHint, { streaming: false });
        }
      } else {
        const errorMessage = error instanceof Error ? error.message : t.requestFailed;
        upsertStreamingAssistant(`⚠️ ${errorMessage}`, {
          streaming: false,
          isError: true,
          retryPrompt: content,
        });
        console.error(error);
      }
    } finally {
      abortRef.current = null;
      setIsSending(false);
      setStatusLabel('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    await sendMessage(prompt);
  };

  const handleKeyDown = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !isComposingRef.current &&
      !event.nativeEvent.isComposing &&
      event.keyCode !== 229
    ) {
      event.preventDefault();
      sendMessage(prompt);
    }
  };

  const handleNewChat = () => {
    if (messages.length === 0 || isSending) return;
    setMessages([]);
    setPrompt('');
    setConversationId('');
    setCopiedIndex(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleCopyMessage = async (content, index) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex((cur) => (cur === index ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const hasStartedChat = messages.length > 0 || isSending;
  const canCreateNewChat = messages.length > 0 && !isSending;

  return (
    <section className={styles.panel}>
      <div className={styles.inner}>
        {!hasStartedChat ? (
          <div className={styles.welcome}>
            <h1 className={styles.welcomeTitle}>
              Wiki <span className={styles.brandAccent}>AI</span>
              <span className={styles.betaBadge}>BETA</span>
            </h1>
            <p className={styles.welcomeSubtitle}>{t.subtitle}</p>
            <div className={styles.quickGrid}>
              {t.quickQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  className={styles.quickCard}
                  onClick={() => sendMessage(question)}
                  disabled={isSending}
                >
                  <span>{question}</span>
                  <span className={styles.quickArrow} aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.messagesWrap}>
            <div className={styles.chatHeader}>
              <h1 className={styles.chatHeaderTitle}>
                Wiki <span className={styles.brandAccent}>AI</span>
                <span className={styles.betaBadge}>BETA</span>
              </h1>
              <span className={styles.chatHeaderHint}>{t.headerHint}</span>
            </div>

            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`${styles.messageRow} ${
                  item.role === 'user' ? styles.messageRowUser : styles.messageRowAssistant
                }`}
              >
                {item.role === 'user' ? (
                  <div className={`${styles.bubble} ${styles.bubbleUser}`}>{item.content}</div>
                ) : (
                  <div
                    className={`${styles.bubble} ${styles.bubbleAssistant} ${
                      item.isError ? styles.bubbleError : ''
                    }`}
                  >
                    <div className={styles.assistantMeta}>
                      <span>{t.assistantLabel}</span>
                    </div>
                    <AssistantMarkdown
                      content={item.content}
                      copyLabel={t.copyCode}
                      copiedLabel={t.copied}
                    />
                    {!item.streaming && (
                      <div className={styles.assistantActions}>
                        {!item.isError && (
                          <button
                            type="button"
                            className={styles.smallActionBtn}
                            onClick={() => handleCopyMessage(item.content, index)}
                          >
                            {copiedIndex === index ? t.copied : t.copyAnswer}
                          </button>
                        )}
                        {item.isError && item.retryPrompt && (
                          <button
                            type="button"
                            className={styles.smallActionBtn}
                            onClick={() => sendMessage(item.retryPrompt, true)}
                          >
                            {t.retry}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isSending && !messages[messages.length - 1]?.streaming && (
              <div className={`${styles.messageRow} ${styles.messageRowAssistant}`}>
                <div className={styles.thinkingBubble}>
                  <span>{statusLabel || t.generating}</span>
                  <span className={styles.dots} aria-hidden="true">
                    <span>.</span>
                    <span>.</span>
                    <span>.</span>
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}

        <div className={styles.composerDock}>
          <div className={styles.composerRow}>
            <button
              type="button"
              onClick={handleNewChat}
              disabled={!canCreateNewChat}
              aria-label={t.newChatAria}
              title={t.newChatTitle}
              className={`${styles.newChatBtn} ${canCreateNewChat ? styles.newChatBtnActive : ''}`}
            >
              <svg viewBox="0 0 24 24" width="21" height="21" fill="none" aria-hidden="true">
                <path
                  d="M6.2 6.5h8.3a2.2 2.2 0 0 1 2.2 2.2v5a2.2 2.2 0 0 1-2.2 2.2H9.7l-2.4 2.1v-2.1H6.2A2.2 2.2 0 0 1 4 13.7v-5a2.2 2.2 0 0 1 2.2-2.2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M7.6 10.1h5.6M7.6 12.4h4.3"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="17.6" cy="6.8" r="3.2" fill="currentColor" />
                <path
                  d="M17.6 5.6v2.4M16.4 6.8h2.4"
                  stroke="var(--ifm-background-surface-color)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                />
              </svg>
            </button>

            <form onSubmit={handleSubmit} className={styles.composerForm}>
              <textarea
                ref={textareaRef}
                rows={1}
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  adjustTextareaHeight(e.target);
                }}
                onCompositionStart={() => {
                  isComposingRef.current = true;
                }}
                onCompositionEnd={() => {
                  isComposingRef.current = false;
                }}
                onKeyDown={handleKeyDown}
                placeholder={t.inputPlaceholder}
                className={styles.composerInput}
              />
              {isSending ? (
                <button type="button" onClick={handleStop} className={styles.stopBtn}>
                  {t.stopBtn}
                </button>
              ) : (
                <button type="submit" disabled={!prompt.trim()} className={styles.sendBtn}>
                  {t.sendBtn}
                </button>
              )}
            </form>
          </div>
          <div className={styles.composerFoot}>{t.footerHint}</div>
        </div>
      </div>
    </section>
  );
}
