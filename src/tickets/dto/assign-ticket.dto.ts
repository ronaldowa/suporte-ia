import {
  IsNotEmpty,
  IsString,
  Matches,
} from 'class-validator';

/**
 * Define e valida os dados necessários para atribuir um chamado.
 */
export class AssignTicketDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, {
    message: 'O responsável não pode conter apenas espaços.',
  })
  responsavel!: string;
}
