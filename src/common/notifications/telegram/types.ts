export type Severity = 'info' | 'warning' | 'error' | 'critical';

export interface ErrorPayload {
  message: string;
  severity?: Severity;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  stack?: string;
  timestamp: string; // ISO 8601
  meta?: Record<string, unknown>;
}

export interface TelegramConfig {
  botToken: string; // dari @BotFather
  chatId: string | number; // group chat id (negatif)
}
