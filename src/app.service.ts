
import { Injectable } from '@nestjs/common';

/**
 * Serviço principal da aplicação.
 *
 * Responsabilidade:
 * Concentrar operações e regras da camada de serviço.
 *
 * Arquitetura:
 * Camada de aplicação (Service).
 *
 * Diretriz:
 * Controllers devem delegar a execução das operações
 * para os serviços, evitando concentrar regras de negócio
 * na camada HTTP.
 */
@Injectable()
export class AppService {
  /**
   * Retorna a mensagem inicial da aplicação.
   *
   * @returns Mensagem de boas-vindas.
   */
  getHello(): string {
    return 'Hello World!';
  }
}
