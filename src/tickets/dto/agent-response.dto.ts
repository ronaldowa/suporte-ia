import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

/**
 * Define e valida a mensagem enviada por um atendente humano.
 */
export class AgentResponseDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'A mensagem não pode conter apenas espaços.',
  })
  mensagem!: string;
}
