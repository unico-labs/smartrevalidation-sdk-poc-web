export type OutcomeKind = 'success' | 'failure' | 'warning' | 'error';

export interface ProcessOutcome {
  kind: OutcomeKind;
  title: string;
  message: string;
  processId?: string;
}

export interface CreateProcessParams {
  apiKey: string;
  bearerToken: string;
  subject: { code: string; name: string };
  externalUserId?: string;
  imageBase64?: string;
}

export interface CreateProcessResult {
  status: number;
  body: string;
}

// /api é reescrito pelo proxy do Vite para https://api.id.uat.unico.app (evita CORS).
// Em uma integração real essa chamada é feita pelo backend do cliente.
export async function createProcess(
  params: CreateProcessParams,
  log: (message: string) => void,
): Promise<CreateProcessResult> {
  const body: Record<string, unknown> = { subject: params.subject };
  if (params.externalUserId) body.externalUserId = params.externalUserId;
  if (params.imageBase64) body.imageBase64 = params.imageBase64;

  // O imageBase64 (JWT da selfie) é enorme; no log aparece só o tamanho.
  const bodyForLog = params.imageBase64
    ? { ...body, imageBase64: `<omitido, ${params.imageBase64.length} chars>` }
    : body;
  log(`POST /processes/v1 body: ${JSON.stringify(bodyForLog)}`);

  const response = await fetch('/api/processes/v1', {
    method: 'POST',
    headers: {
      APIKEY: params.apiKey,
      Authorization: `Bearer ${params.bearerToken}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.text() };
}

const isOk = (status: number) => status >= 200 && status <= 299;

interface ProcessResponse {
  id?: string;
  error?: { description?: string };
  silentAuth?: { result?: string };
  unicoId?: { result?: string };
  liveness?: number;
}

export type ProcessAction =
  | { type: 'outcome'; outcome: ProcessOutcome }
  | { type: 'openSelfie' }
  | { type: 'none' };

/**
 * Interpreta a resposta do CreateProcess (mesma regra do app iOS):
 * - silentAuth "no": fallback de biometria — abre a câmera de selfie, sem modal.
 * - Demais casos (silentAuth yes/inconclusive, unicoId da selfie, erro): fim do fluxo.
 */
export function interpretResponse(
  { status, body }: CreateProcessResult,
  log: (message: string) => void,
): ProcessAction {
  const outcome = (o: ProcessOutcome): ProcessAction => ({ type: 'outcome', outcome: o });
  const createError = (message: string, processId?: string) =>
    outcome({ kind: 'error', title: 'Não foi possível criar o processo', message, processId });

  let json: ProcessResponse;
  try {
    json = JSON.parse(body);
  } catch {
    return isOk(status) ? { type: 'none' } : createError(`HTTP ${status}`);
  }

  const processId = json.id;

  if (json.error) return createError(json.error.description ?? 'Erro desconhecido.', processId);
  if (!isOk(status)) return createError(`HTTP ${status}`, processId);

  const silentResult: string | undefined = json.silentAuth?.result;
  if (silentResult) {
    log(`SilentAuth resultado: ${silentResult}`);
    switch (silentResult.toLowerCase()) {
      case 'no':
        return { type: 'openSelfie' };
      case 'yes':
        return outcome({
          kind: 'success',
          title: 'Device validado',
          message: 'O SilentAuth validou este dispositivo silenciosamente, sem precisar de selfie.',
          processId,
        });
      case 'inconclusive':
        return outcome({
          kind: 'warning',
          title: 'Validação inconclusiva',
          message: 'Não foi possível determinar a validação silenciosa deste dispositivo.',
          processId,
        });
      default:
        return outcome({
          kind: 'warning',
          title: 'Resultado não reconhecido',
          message: `SilentAuth retornou "${silentResult}".`,
          processId,
        });
    }
  }

  // Processo criado com selfie: verificação de identidade (unicoId yes/no/inconclusive).
  const unicoIdResult: string | undefined = json.unicoId?.result;
  if (unicoIdResult) {
    switch (unicoIdResult.toLowerCase()) {
      case 'yes':
        return outcome({
          kind: 'success',
          title: 'Identidade confirmada',
          message: 'O rosto capturado corresponde à pessoa informada.',
          processId,
        });
      case 'no':
        return outcome({
          kind: 'failure',
          title: 'Identidade não confirmada',
          message: 'O rosto capturado não corresponde à pessoa informada.',
          processId,
        });
      case 'inconclusive':
        return outcome({
          kind: 'warning',
          title: 'Identidade inconclusiva',
          message: 'Não foi possível determinar se o rosto corresponde à pessoa informada.',
          processId,
        });
      default:
        return outcome({
          kind: 'warning',
          title: 'Resultado não reconhecido',
          message: `unicoId retornou "${unicoIdResult}".`,
          processId,
        });
    }
  }
  if (json.liveness === 2) {
    return outcome({
      kind: 'failure',
      title: 'Prova de vida não aprovada',
      message: 'A captura não foi reconhecida como uma pessoa real.',
      processId,
    });
  }
  return { type: 'none' };
}
