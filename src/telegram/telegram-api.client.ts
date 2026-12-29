import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  GetUpdatesParams,
  SendMessageParams,
  TelegramApiResponse,
  TelegramMessage,
  TelegramUpdate,
} from './interfaces/telegram.interface.js';

const DEFAULT_API_BASE_URL = 'https://api.telegram.org';
const DEFAULT_REQUEST_TIMEOUT_MS = 35_000;

@Injectable()
export class TelegramApiClient {
  private readonly logger = new Logger(TelegramApiClient.name);

  constructor(private readonly configService: ConfigService) {}

  private getToken(): string {
    const token = this.configService.get<string>('TELEGRAM_BOT_TOKEN')?.trim();
    if (!token) {
      throw new Error('TELEGRAM_BOT_TOKEN não está configurado.');
    }
    return token;
  }

  private getBaseUrl(): string {
    return (
      this.configService.get<string>('TELEGRAM_API_BASE_URL')?.trim() ||
      DEFAULT_API_BASE_URL
    ).replace(/\/+$/, '');
  }

  private buildUrl(method: string): string {
    return `${this.getBaseUrl()}/bot${this.getToken()}/${method}`;
  }

  private sanitizeErrorMessage(message: string, token?: string): string {
    let sanitized = message.replace(/\/bot[^/\s]+\//g, '/bot[REDACTED]/');
    if (token) {
      sanitized = sanitized.split(token).join('[REDACTED]');
    }
    return sanitized;
  }

  private createTimeoutSignal(
    timeoutMs: number,
    externalSignal?: AbortSignal,
  ): { signal: AbortSignal; cleanup: () => void } {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new Error(`Telegram API request timeout after ${timeoutMs}ms`));
    }, timeoutMs);

    const onExternalAbort = () => {
      controller.abort(externalSignal?.reason);
    };

    if (externalSignal) {
      if (externalSignal.aborted) {
        clearTimeout(timer);
        controller.abort(externalSignal.reason);
      } else {
        externalSignal.addEventListener('abort', onExternalAbort, { once: true });
      }
    }

    return {
      signal: controller.signal,
      cleanup: () => {
        clearTimeout(timer);
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
      },
    };
  }

  private async request<T>(
    method: string,
    body: Record<string, unknown>,
    timeoutMs: number,
    externalSignal?: AbortSignal,
  ): Promise<T> {
    const token = this.getToken();
    const { signal, cleanup } = this.createTimeoutSignal(timeoutMs, externalSignal);

    try {
      const response = await fetch(this.buildUrl(method), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal,
      });

      let payload: TelegramApiResponse<T> | null = null;
      try {
        payload = (await response.json()) as TelegramApiResponse<T>;
      } catch {
        // payload remains null if response body is not JSON
      }

      if (!response.ok) {
        const description = this.sanitizeErrorMessage(
          payload?.description ?? `HTTP ${response.status}`,
          token,
        );
        throw new Error(
          `Erro HTTP na Telegram Bot API (${method}): ${response.status} - ${description}`,
        );
      }

      if (!payload || !payload.ok || payload.result === undefined) {
        const description = this.sanitizeErrorMessage(
          payload?.description ?? 'Resposta inválida da API',
          token,
        );
        throw new Error(
          `Erro na Telegram Bot API (${method}): ${description}`,
        );
      }

      return payload.result;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw error;
      }
      const rawMessage = error instanceof Error ? error.message : String(error);
      const safeMessage = this.sanitizeErrorMessage(rawMessage, token);
      this.logger.warn(`Falha na chamada ${method}: ${safeMessage}`);
      throw error instanceof Error && safeMessage === rawMessage
        ? error
        : new Error(safeMessage);
    } finally {
      cleanup();
    }
  }

  async getUpdates(params: GetUpdatesParams = {}): Promise<TelegramUpdate[]> {
    const { signal, ...payload } = params;
    const body: Record<string, unknown> = {
      timeout: payload.timeout ?? 25,
      allowed_updates: payload.allowed_updates ?? ['message'],
    };

    if (payload.offset !== undefined) {
      body.offset = payload.offset;
    }
    if (payload.limit !== undefined) {
      body.limit = payload.limit;
    }

    const requestTimeoutMs = ((payload.timeout ?? 25) + 10) * 1000;
    return this.request<TelegramUpdate[]>('getUpdates', body, requestTimeoutMs, signal);
  }

  async sendMessage(params: SendMessageParams): Promise<TelegramMessage> {
    const { signal, chat_id, text } = params;
    return this.request<TelegramMessage>(
      'sendMessage',
      { chat_id, text },
      DEFAULT_REQUEST_TIMEOUT_MS,
      signal,
    );
  }
}
