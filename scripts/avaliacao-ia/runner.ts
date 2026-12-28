
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

import { NestFactory } from '@nestjs/core';

import { InvestigationService } from '../../src/ai/investigation.service.js';
import { RoutingService } from '../../src/routing/routing.service.js';

import { evaluateDataset } from './evaluator.js';
import { EvaluationModule } from './evaluation.module.js';

import type { EvaluationDataset } from './types.js';

async function main(): Promise<void> {
  const datasetPath = resolve(
    process.cwd(),
    'docs/avaliacao-ia/dataset-avaliacao.json',
  );

  const datasetContent = await readFile(datasetPath, 'utf-8');

  const dataset = JSON.parse(
    datasetContent,
  ) as EvaluationDataset;

  if (
    !Array.isArray(dataset.casos) ||
    dataset.casos.length === 0
  ) {
    throw new Error(
      'Dataset inválido: nenhum caso de avaliação encontrado.',
    );
  }

  const app = await NestFactory.createApplicationContext(
    EvaluationModule,
    {
      logger: false,
    },
  );

  try {
    const investigationService = app.get(InvestigationService);
    const routingService = app.get(RoutingService);

    const resultado = await evaluateDataset(
      dataset,
      (
        mensagem,
        historico,
        perguntasRealizadas,
        perguntasAnteriores,
      ) =>
        investigationService.decide(
          mensagem,
          historico,
          perguntasRealizadas,
          perguntasAnteriores,
        ),
      routingService,
    );

    const executadoEm = new Date();

    const documentoResultado = {
      projeto: 'Suporte IA',
      versaoDataset: dataset.versao,
      executadoEm: executadoEm.toISOString(),
      totalCasosDataset: dataset.casos.length,
      resultado,
    };

    const diretorioResultados = resolve(
      process.cwd(),
      'docs/avaliacao-ia/resultados',
    );

    await mkdir(diretorioResultados, {
      recursive: true,
    });

    const nomeArquivo = `execucao-${executadoEm
      .toISOString()
      .replace(/[:.]/g, '-')}.json`;

    const caminhoResultado = resolve(
      diretorioResultados,
      nomeArquivo,
    );

    await writeFile(
      caminhoResultado,
      JSON.stringify(documentoResultado, null, 2),
      'utf-8',
    );

    console.log('Avaliação concluída.');
    console.log(`Casos avaliados: ${resultado.totalCasos}`);
    console.log(`Arquivo gerado: ${caminhoResultado}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  const mensagem =
    error instanceof Error
      ? error.message
      : String(error);

  console.error('Erro durante a avaliação:', mensagem);

  process.exitCode = 1;
});
