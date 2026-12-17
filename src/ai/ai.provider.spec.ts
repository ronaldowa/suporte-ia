
import { ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';
import { aiModelProvider, AI_MODEL } from './ai.provider.js';

vi.mock('@langchain/openai', () => ({
  ChatOpenAI: vi.fn().mockImplementation(function (this: object, options) {
    Object.assign(this, { options });
  }),
}));

describe('aiModelProvider', () => {
  it('deve utilizar as configurações e criar o modelo OpenAI', () => {
    const configMock = {
      getOrThrow: vi.fn((key: string) => {
        const configuracoes: Record<string, string> = {
          OPENAI_MODEL: 'modelo-de-teste',
          OPENAI_API_KEY: 'chave-ficticia-de-teste',
        };

        return configuracoes[key];
      }),
    };

    const resultado = aiModelProvider.useFactory(
      configMock as unknown as ConfigService,
    );

    expect(aiModelProvider.provide).toBe(AI_MODEL);
    expect(aiModelProvider.inject).toEqual([ConfigService]);

    expect(configMock.getOrThrow).toHaveBeenCalledWith('OPENAI_MODEL');
    expect(configMock.getOrThrow).toHaveBeenCalledWith('OPENAI_API_KEY');

    expect(ChatOpenAI).toHaveBeenCalledWith({
      model: 'modelo-de-teste',
      apiKey: 'chave-ficticia-de-teste',
    });

    expect(resultado).toBeDefined();
  });
});
