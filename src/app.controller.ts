import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';


/**
 * Controller responsável pelas rotas básicas da aplicação.
 *
 * Responsabilidade:
 * Receber requisições HTTP e delegar a execução ao AppService.
 *
 * Arquitetura:
 * Camada de apresentação (Controller).
 *
 * Regra arquitetural:
 * Este componente não deve conter regras de negócio.
 */
@Controller()
export class AppController {
  /**
   * Cria uma instância do controller.
   *
   * @param appService Serviço responsável pela lógica da aplicação.
   */
  constructor(private readonly appService: AppService) {}

  /**
   * Retorna a mensagem inicial da aplicação.
   *
   * @returns Mensagem de boas-vindas.
   */
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}

