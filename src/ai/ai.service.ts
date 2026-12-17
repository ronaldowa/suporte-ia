
import { Injectable } from '@nestjs/common';
import { AiAnalysis } from './interfaces/ai-analysis.interface.js';

@Injectable()
export class AiService {
  analyze(mensagem: string, historico: string[]): AiAnalysis {
    const texto = `${mensagem} ${historico.join(' ')}`.toLowerCase();

    const informacoes = historico.filter(
      (item) => item.trim().length > 0,
    );

    const resumo =
      informacoes.length > 0
        ? `Histórico: ${informacoes.join(' ')} Mensagem atual: ${mensagem}`
        : `Cliente relata: ${mensagem}`;

    // Problemas relacionados à entrega.
    const termosEntrega = [
      'atrasado',
      'atrasada',
      'entrega',
      'não chegou',
      'nao chegou',
      'prazo venceu',
      'pedido não recebido',
      'pedido nao recebido',
    ];

    if (termosEntrega.some((termo) => texto.includes(termo))) {
      return {
        categoria: 'ENTREGA',
        confianca: 0.96,
        justificativa: 'A mensagem ou o histórico indicam um problema de entrega.',
        resumo,
      };
    }

    // Problemas relacionados a pagamentos.
    if (
      texto.includes('pagamento') ||
      texto.includes('cobrança') ||
      texto.includes('cobranca')
    ) {
      return {
        categoria: 'PAGAMENTO',
        confianca: 0.95,
        justificativa: 'A mensagem menciona pagamento ou cobrança.',
        resumo,
      };
    }

    return {
      categoria: 'OUTROS',
      confianca: 0.5,
      justificativa: 'Não foi possível identificar uma categoria específica.',
      resumo,
    };
  }
}
