import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TelegramApiClient } from './telegram-api.client.js';

describe('TelegramApiClient', () => {
  let client: TelegramApiClient;
  let configService: { get: ReturnType<typeof vi.fn> };
  const fetchMock = vi.fn();

  beforeEach(() => {
    configService = {
      get: vi.fn((key: string) => {
        if (key === 'TELEGRAM_BOT_TOKEN') return 'fake-token';
        if (key === 'TELEGRAM_API_BASE_URL') return 'https://api.telegram.test';
        return undefined;
      }),
    };
    client = new TelegramApiClient(configService as unknown as ConfigService);
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('deve chamar getUpdates com offset e timeout e retornar updates', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        result: [{ update_id: 10, message: { message_id: 1, date: 1, chat: { id: 1, type: 'private' }, text: 'oi' } }],
      }),
    });

    const updates = await client.getUpdates({ offset: 10, timeout: 15 });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.telegram.test/botfake-token/getUpdates',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          timeout: 15,
          allowed_updates: ['message'],
          offset: 10,
        }),
      }),
    );
    expect(updates).toHaveLength(1);
    expect(updates[0].update_id).toBe(10);
  });

  it('deve chamar sendMessage corretamente', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        result: { message_id: 2, date: 1, chat: { id: 99, type: 'private' }, text: 'resposta' },
      }),
    });

    const message = await client.sendMessage({ chat_id: 99, text: 'resposta' });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.telegram.test/botfake-token/sendMessage',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ chat_id: 99, text: 'resposta' }),
      }),
    );
    expect(message.message_id).toBe(2);
  });

  it('deve lançar erro quando resposta HTTP não for ok', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ ok: false, description: 'Internal error' }),
    });

    await expect(client.sendMessage({ chat_id: 99, text: 'oi' })).rejects.toThrow(
      'Erro HTTP na Telegram Bot API (sendMessage): 500 - Internal error',
    );
  });

  it('deve lançar erro quando TELEGRAM_BOT_TOKEN não estiver configurado', async () => {
    configService.get.mockReturnValue(undefined);

    await expect(client.getUpdates()).rejects.toThrow(
      'TELEGRAM_BOT_TOKEN não está configurado.',
    );
  });

  it('deve sanitizar token e URL em mensagens de erro de rede', async () => {
    fetchMock.mockRejectedValueOnce(
      new Error('fetch failed: https://api.telegram.test/botfake-token/sendMessage'),
    );

    await expect(client.sendMessage({ chat_id: 99, text: 'oi' })).rejects.toThrow(
      'fetch failed: https://api.telegram.test/bot[REDACTED]/sendMessage',
    );
  });

  it('deve sanitizar token presente na description da resposta de erro da API', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({
        ok: false,
        description: 'Unauthorized for bot fake-token',
      }),
    });

    await expect(client.sendMessage({ chat_id: 99, text: 'oi' })).rejects.toThrow(
      'Erro HTTP na Telegram Bot API (sendMessage): 401 - Unauthorized for bot [REDACTED]',
    );
  });

  it('deve propagar AbortError sem registrar log de aviso', async () => {
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    fetchMock.mockRejectedValueOnce(abortError);

    const warnSpy = vi.spyOn(
      (client as unknown as { logger: { warn: (msg: string) => void } }).logger,
      'warn',
    );

    await expect(client.getUpdates()).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
