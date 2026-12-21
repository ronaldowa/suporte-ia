
import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { TicketStateMachineService } from './ticket-state-machine.service.js';

describe('TicketStateMachineService', () => {
  const service = new TicketStateMachineService();

  describe('canTransition', () => {
    it('deve permitir RECEBIDO -> EM_ANALISE', () => {
      expect(service.canTransition('RECEBIDO', 'EM_ANALISE')).toBe(true);
    });

    it('deve permitir EM_ANALISE -> AGUARDANDO_RESPOSTA_CLIENTE', () => {
      expect(
        service.canTransition(
          'EM_ANALISE',
          'AGUARDANDO_RESPOSTA_CLIENTE',
        ),
      ).toBe(true);
    });

    it('deve permitir AGUARDANDO_RESPOSTA_CLIENTE -> EM_ANALISE', () => {
      expect(
        service.canTransition(
          'AGUARDANDO_RESPOSTA_CLIENTE',
          'EM_ANALISE',
        ),
      ).toBe(true);
    });

    it('deve permitir EM_ANALISE -> AGUARDANDO_REVISAO_HUMANA', () => {
      expect(
        service.canTransition(
          'EM_ANALISE',
          'AGUARDANDO_REVISAO_HUMANA',
        ),
      ).toBe(true);
    });

    it('deve permitir EM_ANALISE -> TRIAGEM_MANUAL', () => {
      expect(
        service.canTransition('EM_ANALISE', 'TRIAGEM_MANUAL'),
      ).toBe(true);
    });

    it('deve permitir classificação manual após triagem manual', () => {
      expect(
        service.canTransition(
          'TRIAGEM_MANUAL',
          'CLASSIFICADO_MANUALMENTE',
        ),
      ).toBe(true);
    });

    it('deve permitir atribuição após aprovação humana', () => {
      expect(service.canTransition('APROVADO', 'ATRIBUIDO')).toBe(true);
    });

    it('deve permitir atribuição após correção humana', () => {
      expect(service.canTransition('CORRIGIDO', 'ATRIBUIDO')).toBe(true);
    });

    it('deve permitir atribuição após classificação manual', () => {
      expect(
        service.canTransition(
          'CLASSIFICADO_MANUALMENTE',
          'ATRIBUIDO',
        ),
      ).toBe(true);
    });

    it('não deve permitir atribuição antes da revisão humana', () => {
      expect(
        service.canTransition(
          'AGUARDANDO_REVISAO_HUMANA',
          'ATRIBUIDO',
        ),
      ).toBe(false);
    });

    it('não deve permitir atribuição diretamente após triagem manual', () => {
      expect(
        service.canTransition('TRIAGEM_MANUAL', 'ATRIBUIDO'),
      ).toBe(false);
    });

    it('não deve permitir transição após conclusão', () => {
      expect(service.canTransition('CONCLUIDO', 'ATRIBUIDO')).toBe(false);
    });
  });

  describe('transition', () => {
    it('deve retornar o próximo estado quando a transição for válida', () => {
      expect(
        service.transition('RECEBIDO', 'EM_ANALISE'),
      ).toBe('EM_ANALISE');
    });

    it('deve lançar BadRequestException quando a transição for inválida', () => {
      expect(() =>
        service.transition(
          'AGUARDANDO_REVISAO_HUMANA',
          'ATRIBUIDO',
        ),
      ).toThrow(BadRequestException);
    });

    it('deve bloquear conclusão sem passar pela etapa de aprovação da resposta', () => {
      expect(() =>
        service.transition('ATRIBUIDO', 'CONCLUIDO'),
      ).toThrow(BadRequestException);
    });
  });
});
