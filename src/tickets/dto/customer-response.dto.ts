
import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

/**
 * Define e valida a resposta complementar do cliente
 * durante a investigação do chamado.
 */
export class CustomerResponseDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'A resposta não pode conter apenas espaços.',
  })
  resposta: string;
}
