
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { TicketAnalysisResult } from '../interfaces/ticket.interface.js';
import { TicketsRepository } from './tickets.repository.js';

@Injectable()
export class JsonTicketsRepository extends TicketsRepository {
  private readonly dataDirectory = join(process.cwd(), 'data');
  private readonly filePath = join(
    this.dataDirectory,
    'tickets.json',
  );

  private writeQueue: Promise<void> = Promise.resolve();

  async create(ticket: TicketAnalysisResult): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const tickets = await this.readAll();

      if (tickets.some((item) => item.ticket.id === ticket.ticket.id)) {
        throw new InternalServerErrorException(
          'Já existe um chamado com este identificador.',
        );
      }

      tickets.push(ticket);
      await this.writeAll(tickets);
    });

    this.writeQueue = operation.catch(() => undefined);

    await operation;
  }

  async update(ticket: TicketAnalysisResult): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const tickets = await this.readAll();

      const index = tickets.findIndex(
        (item) => item.ticket.id === ticket.ticket.id,
      );

      if (index === -1) {
        throw new InternalServerErrorException(
          'Não foi possível atualizar o chamado: registro não encontrado.',
        );
      }

      tickets[index] = ticket;

      await this.writeAll(tickets);
    });

    this.writeQueue = operation.catch(() => undefined);

    await operation;
  }

  async findById(
    id: string,
  ): Promise<TicketAnalysisResult | null> {
    await this.writeQueue;

    const tickets = await this.readAll();

    return tickets.find((item) => item.ticket.id === id) ?? null;
  }

  async findAll(): Promise<TicketAnalysisResult[]> {
    await this.writeQueue;

    return this.readAll();
  }

  private async readAll(): Promise<TicketAnalysisResult[]> {
    try {
      await mkdir(this.dataDirectory, { recursive: true });

      const content = await readFile(this.filePath, 'utf-8');
      const parsed: unknown = JSON.parse(content);

      if (!Array.isArray(parsed)) {
        throw new Error(
          'O arquivo de persistência não contém uma lista de chamados.',
        );
      }

      return parsed as TicketAnalysisResult[];
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        'code' in error &&
        error.code === 'ENOENT'
      ) {
        await this.writeAll([]);
        return [];
      }

      throw new InternalServerErrorException(
        'Não foi possível ler os chamados armazenados em JSON.',
      );
    }
  }

  private async writeAll(
    tickets: TicketAnalysisResult[],
  ): Promise<void> {
    await mkdir(this.dataDirectory, { recursive: true });

    const temporaryPath = join(
      this.dataDirectory,
      `tickets.${randomUUID()}.tmp`,
    );

    try {
      await writeFile(
        temporaryPath,
        JSON.stringify(tickets, null, 2),
        'utf-8',
      );

      await rename(temporaryPath, this.filePath);
    } catch {
      throw new InternalServerErrorException(
        'Não foi possível salvar os chamados no arquivo JSON.',
      );
    }
  }
}
