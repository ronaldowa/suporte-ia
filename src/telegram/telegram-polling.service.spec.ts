import { ConfigService } from '@nestjs/config';
import { describe, expect, it, vi } from 'vitest';
import type { TelegramApiClient } from './telegram-api.client.js';
import type { TelegramService } from './telegram.service.js';
import { TelegramPollingService } from './telegram-polling.service.js';

describe('TelegramPollingService', () => {
  it('não deve iniciar polling quando não configurado', () => {
    const configService = {
      get: vi.fn((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') return undefined;
        if (key === 'TELEGRAM_POLLING_ENABLED') return 'false';
        return undefined;
      }),
    };
    const apiClient = { getUpdates: vi.fn() };
    const telegramService = { handleUpdate: vi.fn() };

    const polling = new TelegramPollingService(
      configService as unknown as ConfigService,
      apiClient as unknown as TelegramApiClient,
      telegramService as unknown as TelegramService,
    );

    polling.onModuleInit();

    expect(polling.isPollingEnabled()).toBe(false);
    expect(polling.isRunning()).toBe(false);
    expect(apiClient.getUpdates).not.toHaveBeenCalled();
  });

  it('deve iniciar, processar updates, avançar offset e encerrar com segurança', async () => {
    const configService = {
      get: vi.fn((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') return 'fake-token';
        if (key === 'TELEGRAM_POLLING_ENABLED') return 'true';
        return undefined;
      }),
    };

    const getUpdates = vi
      .fn()
      .mockResolvedValueOnce([{ update_id: 100 }])
      .mockImplementationOnce(
        ({ signal }: { signal?: AbortSignal }) =>
          new Promise((_, reject) => {
            signal?.addEventListener('abort', () => {
              const err = new Error('aborted');
              err.name = 'AbortError';
              reject(err);
            });
          }),
      );

    const handleUpdate = vi.fn().mockResolvedValue(undefined);

    const polling = new TelegramPollingService(
      configService as unknown as ConfigService,
      { getUpdates } as unknown as TelegramApiClient,
      { handleUpdate } as unknown as TelegramService,
    );

    polling.onModuleInit();
    expect(polling.isRunning()).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(handleUpdate).toHaveBeenCalledWith({ update_id: 100 });
    expect(getUpdates).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ offset: 101 }),
    );

    await polling.onModuleDestroy();
    expect(polling.isRunning()).toBe(false);
  });

  it('não deve avançar offset quando handleUpdate falhar e deve recuperar na próxima tentativa', async () => {
    vi.useFakeTimers();
    try {
      const configService = {
        get: vi.fn((key: string) => {
          if (key === 'TELEGRAM_BOT_TOKEN') return 'fake-token';
          if (key === 'TELEGRAM_POLLING_ENABLED') return 'true';
          return undefined;
        }),
      };

      const getUpdates = vi
        .fn()
        .mockResolvedValueOnce([{ update_id: 200 }])
        .mockResolvedValueOnce([{ update_id: 200 }])
        .mockImplementationOnce(
          ({ signal }: { signal?: AbortSignal }) =>
            new Promise((_, reject) => {
              signal?.addEventListener('abort', () => {
                const err = new Error('aborted');
                err.name = 'AbortError';
                reject(err);
              });
            }),
        );

      const handleUpdate = vi
        .fn()
        .mockRejectedValueOnce(new Error('segredo-do-cliente-ou-token'))
        .mockResolvedValueOnce(undefined);

      const polling = new TelegramPollingService(
        configService as unknown as ConfigService,
        { getUpdates } as unknown as TelegramApiClient,
        { handleUpdate } as unknown as TelegramService,
      );

      const errorLogSpy = vi
        .spyOn(
          (polling as unknown as { logger: { error: (msg: string) => void } })
            .logger,
          'error',
        )
        .mockImplementation(() => undefined);

      polling.onModuleInit();
      await vi.advanceTimersByTimeAsync(10);

      // Primeira tentativa falhou: offset não avançou e log não vazou mensagem bruta
      expect(handleUpdate).toHaveBeenCalledTimes(1);
      expect((polling as unknown as { offset?: number }).offset).toBeUndefined();
      expect(errorLogSpy).toHaveBeenCalledTimes(1);
      expect(errorLogSpy.mock.calls[0][0]).toContain('update 200');
      expect(errorLogSpy.mock.calls[0][0]).not.toContain(
        'segredo-do-cliente-ou-token',
      );

      // Avança o delay de retry: polling busca novamente sem avançar offset e recupera
      await vi.advanceTimersByTimeAsync(2_010);

      expect(getUpdates).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({ offset: undefined }),
      );
      expect(handleUpdate).toHaveBeenCalledTimes(2);
      expect(getUpdates).toHaveBeenNthCalledWith(
        3,
        expect.objectContaining({ offset: 201 }),
      );

      await polling.onModuleDestroy();
      expect(polling.isRunning()).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
