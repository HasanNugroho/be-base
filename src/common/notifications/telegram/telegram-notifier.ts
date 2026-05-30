import { ErrorPayload, Severity, TelegramConfig } from './types';

const SEVERITY_ICON: Record<Severity, string> = {
  info: 'ℹ️',
  warning: '⚠️',
  error: '🔴',
  critical: '🚨',
};

/**
 * Format error payload menjadi pesan Telegram (HTML mode).
 */
function formatMessage(payload: ErrorPayload): string {
  const icon = SEVERITY_ICON[payload.severity ?? 'error'];
  const time = new Date(payload.timestamp).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
  const env = (process.env.NODE_ENV ?? 'development').toUpperCase();

  const stackLine = payload.stack
    ? `\n\n<b>Stack trace:</b>\n<pre>${escapeHtml(trimStack(payload.stack))}</pre>`
    : '';

  const metaLine = payload.meta
    ? `\n<b>Meta:</b> <code>${escapeHtml(JSON.stringify(payload.meta))}</code>`
    : '';

  return [
    `${icon} <b>[${env}] ${escapeHtml(payload.severity?.toUpperCase() ?? 'ERROR')}</b>`,
    ``,
    `<b>Message:</b> ${escapeHtml(payload.message)}`,
    `<b>Endpoint:</b> <code>${escapeHtml(payload.endpoint ?? '-')}</code>`,
    `<b>Method:</b> <code>${escapeHtml(payload.method ?? '-')}</code>`,
    `<b>Status:</b> <code>${payload.statusCode ?? '-'}</code>`,
    `<b>Time:</b> ${time}`,
    metaLine,
    stackLine,
  ].join('\n');
}

function trimStack(stack: string, maxLines = 8): string {
  return stack.split('\n').slice(0, maxLines).join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Kirim notifikasi error ke Telegram group.
 */
export async function sendTelegramNotification(
  payload: ErrorPayload,
  config: TelegramConfig,
): Promise<void> {
  const url = `https://api.telegram.org/bot${config.botToken}/sendMessage`;
  const text = formatMessage(payload);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: config.chatId, // group chat id (angka negatif, misal -100xxxxxxxx)
      text,
      parse_mode: 'HTML',
      // nonaktifkan link preview agar notif ringkas
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    // Jangan throw — logging saja agar error notifier tidak menghancurkan request
    console.error('[TelegramNotifier] Failed to send:', res.status, body);
  }
}

/**
 * Get Telegram config from environment variables.
 * Returns null if not configured.
 */
export function getTelegramConfig(): TelegramConfig | null {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!botToken || !chatId) {
    return null;
  }

  return {
    botToken,
    chatId,
  };
}
