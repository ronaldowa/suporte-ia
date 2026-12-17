import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

/**
 * Define e valida os dados necessários para abrir um chamado.
 */
export class CreateTicketDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'O nome do cliente não pode conter apenas espaços.',
  })
  cliente: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'A mensagem não pode conter apenas espaços.',
  })
  mensagem: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  historico?: string[];
}