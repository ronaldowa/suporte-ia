
import { ConfigService } from '@nestjs/config';
import { ChatOpenAI } from '@langchain/openai';

export const AI_MODEL = Symbol('AI_MODEL');

export const aiModelProvider = {
  provide: AI_MODEL,
  inject: [ConfigService],

  useFactory: (config: ConfigService): ChatOpenAI => {
    return new ChatOpenAI({
      model: config.getOrThrow<string>('OPENAI_MODEL'),
      apiKey: config.getOrThrow<string>('OPENAI_API_KEY'),
    });
  },
};
