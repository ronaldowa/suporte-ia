import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TelegramApiClient } from './telegram-api.client.js';
import { TelegramService } from './telegram.service.js';

const DEFAULT_POLL_TIMEOUT_SECONDS = 25;
const ERROR_RETRY_DELAY_MS = 2_000;

@Injectable()
export class TelegramPollingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramPollingService.name);
  private running = false;
  private offset: number | undefined;
  private abortController: AbortController | null = null;
  private loopPromise: Promise<void> | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly telegramApiClient: TelegramApiClient,
    private readonly telegramService: TelegramService,
  ) {}

  onModuleInit(): void {
    if (!this.isPollingEnabled()) {
      this.logger.log(
        'Long Polling do Telegram desabilitado (requer TELEGRAM_BOT_TOKEN e TELEGRAM_POLLING_ENABLED=true).',
      );
      return;
    }

    this.start();
  }

  async onModuleDestroy(): Promise<void> {
    await this.stop();
  }

  isPollingEnabled(): boolean {
    const token = this.configService.get<string>('TELEGRAM_BOT_TOKEN')?.trim();
    const enabled = this.configService.get<string>('TELEGRAM_POLLING_ENABLED');
    return Boolean(token) && enabled === 'true';
  }

  isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) {
      return;
    }

    this.running = true;
    this.abortController = new AbortController();
    this.logger.log('Iniciando Long Polling do Telegram.');
    this.loopPromise = this.pollLoop();
  }

  async stop(): Promise<void> {
    if (!this.running) {
      return;
    }

    this.running = false;
    this.abortController?.abort();

    if (this.loopPromise) {
      await this.loopPromise;
      this.loopPromise = null;
    }

    this.abortController = null;
    this.logger.log('Long Polling do Telegram encerrado.');
  }

  private async pollLoop(): Promise<void> {
    while (this.running) {
      try {
        const updates = await this.telegramApiClient.getUpdates({
          offset: this.offset,
          timeout: DEFAULT_POLL_TIMEOUT_SECONDS,
          signal: this.abortController?.signal,
        });

        for (const update of updates) {
          if (!this.running) {
            break;
          }
          try {
            await this.telegramService.handleUpdate(update);
            this.offset = Math.max(this.offset ?? 0, update.update_id + 1);
          } catch (error) {
            const errorType =
              error instanceof Error ? error.name : 'UnknownError';
            this.logger.error(
              `Falha ao processar update ${update.update_id} (operação: handleUpdate, tipo: ${errorType}).`,
            );
            if (this.running) {
              await this.delay(ERROR_RETRY_DELAY_MS);
            }
            break;
          }
        }
      } catch (error) {
        if (!this.running) {
          break;
        }
        const errorType =
          error instanceof Error ? error.name : 'UnknownError';
        this.logger.warn(
          `Falha no ciclo de Long Polling do Telegram (operação: getUpdates, tipo: ${errorType}).`,
        );
        await this.delay(ERROR_RETRY_DELAY_MS);
      }
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, ms);
      this.abortController?.signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  }
}
