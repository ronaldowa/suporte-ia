import { execFileSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { InvestigationService } from '../../src/ai/investigation.service.js';
import { RoutingService } from '../../src/routing/routing.service.js';

import { validateDataset } from './dataset-validator.js';
import { EvaluationModule } from './evaluation.module.js';
import { evaluateDataset, type InvestigationFunction } from './evaluator.js';
import { evaluateI03Summaries } from './summary-evaluator.js';
import type {
  EvaluationDataset,
  EvaluationResult,
  ExecutionMetadata,
  I03MetricsSummary,
} from './types.js';

export const PROTOCOL_VERSION = '1.6';
export const DEFAULT_DATASET_RELATIVE_PATH =
  'docs/avaliacao-ia/dataset-avaliacao.json';

export interface ExecutionDocument {
  metadata: ExecutionMetadata;
  projeto: string;
  versaoDataset: string;
  executadoEm: string;
  totalCasosDataset: number;
  i03: I03MetricsSummary;
  resultado: EvaluationResult;
}

export interface LoadedDataset {
  dataset: EvaluationDataset;
  datasetSha256: string;
}

export function resolveDatasetPath(argv: string[], cwd = process.cwd()): string {
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === '--dataset') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Argumento --dataset exige um caminho de arquivo.');
      }
      return resolve(cwd, next);
    }

    if (arg.startsWith('--dataset=')) {
      const value = arg.slice('--dataset='.length).trim();
      if (!value) {
        throw new Error('Argumento --dataset= exige um caminho de arquivo.');
      }
      return resolve(cwd, value);
    }
  }

  return resolve(cwd, DEFAULT_DATASET_RELATIVE_PATH);
}

export function computeSha256(content: Buffer): string {
  return createHash('sha256').update(content).digest('hex').toUpperCase();
}

export function getGitShortHash(cwd = process.cwd()): string {
  try {
    const output = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {
      cwd,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return output || 'desconhecido';
  } catch {
    return 'desconhecido';
  }
}

export function generateExecutionId(executadoEm: Date): string {
  const timestamp = executadoEm.toISOString().replace(/[:.]/g, '-');
  const suffix = randomUUID().slice(0, 8);
  return `execucao-${timestamp}-${suffix}`;
}

export async function loadAndValidateDataset(
  datasetPath: string,
): Promise<LoadedDataset> {
  const rawBuffer = await readFile(datasetPath);
  const datasetSha256 = computeSha256(rawBuffer);
  const dataset = JSON.parse(rawBuffer.toString('utf-8')) as EvaluationDataset;

  const validation = validateDataset(dataset);
  if (!validation.valid) {
    const details = validation.issues
      .map(
        (issue) =>
          `${issue.casoId ?? 'dataset'}.${issue.campo}: ${issue.mensagem}`,
      )
      .join(' | ');
    throw new Error(`Dataset inválido (ERRO_DE_DADOS): ${details}`);
  }

  return { dataset, datasetSha256 };
}

export function buildExecutionMetadata(params: {
  execucaoId: string;
  tipoExecucao: 'REAL' | 'MOCK';
  modelo: string;
  versaoCodigo: string;
  versaoProtocolo?: string;
  versaoDataset: string;
  datasetSha256: string;
  executadoEm: string;
  ambiente?: string;
  resultado: EvaluationResult;
}): ExecutionMetadata {
  const totalCasos = params.resultado.totalCasos;
  const totalFalhasExecucao = params.resultado.totalFalhasExecucao ?? 0;
  const totalViolacoesContrato = params.resultado.totalViolacoesContrato ?? 0;
  const totalFalhasTecnicas =
    params.resultado.totalFalhasTecnicas ??
    totalFalhasExecucao + totalViolacoesContrato;

  return {
    execucaoId: params.execucaoId,
    projeto: 'Suporte IA',
    tipoExecucao: params.tipoExecucao,
    modelo: params.modelo,
    versaoCodigo: params.versaoCodigo,
    versaoProtocolo: params.versaoProtocolo ?? PROTOCOL_VERSION,
    versaoDataset: params.versaoDataset,
    datasetSha256: params.datasetSha256,
    executadoEm: params.executadoEm,
    ambiente: params.ambiente ?? `node ${process.version}`,
    totalFalhasExecucao,
    taxaFalhaExecucao:
      params.resultado.taxaFalhaExecucao ??
      (totalCasos === 0
        ? 'não mensurado'
        : (totalFalhasExecucao / totalCasos) * 100),
    totalViolacoesContrato,
    taxaViolacaoContrato:
      params.resultado.taxaViolacaoContrato ??
      (totalCasos === 0
        ? 'não mensurado'
        : (totalViolacoesContrato / totalCasos) * 100),
    totalFalhasTecnicas,
    taxaFalhaTecnica:
      params.resultado.taxaFalhaTecnica ??
      (totalCasos === 0
        ? 'não mensurado'
        : (totalFalhasTecnicas / totalCasos) * 100),
  };
}

export async function runEvaluationFromLoadedDataset(params: {
  loaded: LoadedDataset;
  investigate: InvestigationFunction;
  routingService?: RoutingService;
  tipoExecucao: 'REAL' | 'MOCK';
  modelo: string;
  versaoCodigo?: string;
  executadoEm?: Date;
}): Promise<ExecutionDocument> {
  const { dataset, datasetSha256 } = params.loaded;

  const resultado = await evaluateDataset(
    dataset,
    params.investigate,
    params.routingService ?? new RoutingService(),
  );

  const i03 = evaluateI03Summaries(resultado.observacoes);
  const executadoEm = params.executadoEm ?? new Date();
  const execucaoId = generateExecutionId(executadoEm);
  const versaoCodigo = params.versaoCodigo ?? getGitShortHash();

  const metadata = buildExecutionMetadata({
    execucaoId,
    tipoExecucao: params.tipoExecucao,
    modelo: params.modelo,
    versaoCodigo,
    versaoDataset: dataset.versao,
    datasetSha256,
    executadoEm: executadoEm.toISOString(),
    resultado,
  });

  return {
    metadata,
    projeto: 'Suporte IA',
    versaoDataset: dataset.versao,
    executadoEm: metadata.executadoEm,
    totalCasosDataset: dataset.casos.length,
    i03,
    resultado,
  };
}

export async function runEvaluationFromFile(params: {
  datasetPath: string;
  investigate: InvestigationFunction;
  routingService?: RoutingService;
  tipoExecucao: 'REAL' | 'MOCK';
  modelo: string;
  versaoCodigo?: string;
  executadoEm?: Date;
}): Promise<ExecutionDocument> {
  const loaded = await loadAndValidateDataset(params.datasetPath);

  return runEvaluationFromLoadedDataset({
    loaded,
    investigate: params.investigate,
    routingService: params.routingService,
    tipoExecucao: params.tipoExecucao,
    modelo: params.modelo,
    versaoCodigo: params.versaoCodigo,
    executadoEm: params.executadoEm,
  });
}

async function main(): Promise<void> {
  // Resolve, lê e valida o dataset antes de inicializar o contexto NestJS.
  const datasetPath = resolveDatasetPath(process.argv.slice(2));
  const loaded = await loadAndValidateDataset(datasetPath);

  const app = await NestFactory.createApplicationContext(EvaluationModule, {
    logger: false,
  });

  try {
    const configService = app.get(ConfigService);
    const modelo =
      configService.get<string>('OPENAI_MODEL')?.trim() || 'nao-configurado';
    const investigationService = app.get(InvestigationService);
    const routingService = app.get(RoutingService);

    const documentoResultado = await runEvaluationFromLoadedDataset({
      loaded,
      investigate: (mensagem, historico, perguntasRealizadas, perguntasAnteriores) =>
        investigationService.decide(
          mensagem,
          historico,
          perguntasRealizadas,
          perguntasAnteriores,
        ),
      routingService,
      tipoExecucao: 'REAL',
      modelo,
    });

    const diretorioResultados = resolve(
      process.cwd(),
      'docs/avaliacao-ia/resultados',
    );
    await mkdir(diretorioResultados, { recursive: true });

    const caminhoResultado = resolve(
      diretorioResultados,
      `${documentoResultado.metadata.execucaoId}.json`,
    );

    await writeFile(
      caminhoResultado,
      JSON.stringify(documentoResultado, null, 2),
      'utf-8',
    );

    console.log('Avaliação concluída.');
    console.log(`Execução: ${documentoResultado.metadata.execucaoId}`);
    console.log(`Modelo: ${documentoResultado.metadata.modelo}`);
    console.log(`Dataset SHA-256: ${documentoResultado.metadata.datasetSha256}`);
    console.log(`Casos avaliados: ${documentoResultado.resultado.totalCasos}`);
    console.log(`Arquivo gerado: ${caminhoResultado}`);
  } finally {
    await app.close();
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error: unknown) => {
    const mensagem = error instanceof Error ? error.message : String(error);
    console.error('Erro durante a avaliação:', mensagem);
    process.exitCode = 1;
  });
}
