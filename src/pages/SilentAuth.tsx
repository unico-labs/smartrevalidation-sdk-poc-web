import { useEffect, useRef, useState } from 'react';
import { SelfieCameraTypes } from 'unico-webframe';
import ResultModal from '../components/ResultModal';
import { credentials, unicoCamera, unicoConfig } from '../lib/unico';
import {
  createProcess,
  interpretResponse,
  type ProcessOutcome,
} from '../lib/process';

const LOG_PLACEHOLDER = 'Logs aparecerão aqui...';

const inputClass =
  'h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#0057FF]';

const errorText = (error: unknown) => {
  const e = error as { message?: string; description?: string } | null;
  return e?.message ?? e?.description ?? String(error);
};

const SilentAuth = () => {
  const [externalUserId, setExternalUserId] = useState('');
  const [subjectCode, setSubjectCode] = useState('12345678901');
  const [subjectName, setSubjectName] = useState('John Doe');
  const [bearerToken, setBearerToken] = useState('');
  const [mainText, setMainText] = useState('Pronto para iniciar');
  const [logs, setLogs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<ProcessOutcome | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const addLog = (message: string) => {
    console.log(`SilentAuth: ${message}`);
    setLogs((prev) => [...prev, message]);
  };

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [logs]);

  // Equivalente ao UnicoSDK.initializeSDK do AppDelegate: resolve o host config o quanto antes,
  // para que startSilentValidation tenha tempo de coletar os dados em background.
  useEffect(() => {
    unicoCamera
      .initializeSDK(unicoConfig)
      .then(() => addLog('SDK inicializada.'))
      .catch((error: unknown) => addLog(`Erro ao inicializar a SDK: ${errorText(error)}`));
  }, []);

  const requireBearer = () => {
    if (bearerToken.trim()) return true;
    addLog('Erro: preencha o Bearer Token antes de criar o processo.');
    return false;
  };

  const runProcess = async (apiKey: string, extra: { externalUserId?: string; imageBase64?: string }) => {
    if (!requireBearer()) return;
    if (extra.externalUserId) {
      addLog(`CreateProcess -> externalUserId="${extra.externalUserId}" (len=${extra.externalUserId.length})`);
    }
    addLog('Disparando CreateProcess...');
    try {
      const result = await createProcess(
        {
          apiKey,
          bearerToken: bearerToken.trim(),
          subject: { code: subjectCode.trim(), name: subjectName.trim() },
          ...extra,
        },
        addLog,
      );
      addLog(`CreateProcess -> HTTP ${result.status}: ${result.body}`);
      const action = interpretResponse(result, addLog);
      if (action.type === 'outcome') {
        setOutcome(action.outcome);
      } else if (action.type === 'openSelfie') {
        addLog('SilentAuth retornou "no". Abrindo câmera para captura de selfie...');
        setMainText('SilentAuth: não validado. Capture a selfie.');
        await openSelfieCamera();
      }
    } catch (error) {
      addLog(`Erro ao chamar CreateProcess: ${errorText(error)}`);
    }
  };

  const openSelfieCamera = async () => {
    try {
      const cameraOpener = await unicoCamera.prepareSelfieCamera(unicoConfig, SelfieCameraTypes.LIVENESS);
      cameraOpener.open({
        on: {
          success: (obj: { encrypted?: string }) => {
            addLog('Selfie capturada com sucesso.');
            setMainText('Selfie capturada com sucesso.');
            if (obj?.encrypted) {
              addLog('Criando processo com selfie (imageBase64)...');
              void runProcess(credentials.selfieApiKey, { imageBase64: obj.encrypted });
            }
          },
          error: (error: unknown) => {
            addLog(`Erro na captura da selfie: ${errorText(error)}`);
            setMainText('Erro na captura da selfie.');
          },
          user_canceled: () => {
            addLog('Usuário fechou a câmera manualmente.');
            setMainText('Camera fechada manualmente.');
          },
        },
      });
    } catch (error) {
      addLog(`Falha na câmera: ${errorText(error)}`);
      setMainText(errorText(error));
    }
  };

  const testSilentAuth = async () => {
    const id = externalUserId.trim();
    if (!id) {
      addLog('Erro: informe um externalUserId antes de testar o SilentAuth.');
      return;
    }
    setBusy(true);
    addLog(`Iniciando teste SilentAuth. externalUserId=${id}`);
    try {
      // Em erro nada mais é disparado — nem a captura de biometria, nem o processo com a apiKey da selfie.
      await unicoCamera.startSilentValidation(id);
    } catch (error) {
      addLog(`SilentAuth erro: ${errorText(error)}`);
      setBusy(false);
      return;
    }
    addLog('SilentAuth sucesso.');
    await runProcess(credentials.silentAuthApiKey, { externalUserId: id });
    setBusy(false);
  };

  const selfieOnly = async () => {
    addLog('Permissão de câmera concedida. Iniciando SDK Liveness.');
    await openSelfieCamera();
  };

  return (
    <div className="mx-auto max-w-xl px-4 pb-[210px] pt-4">
      <section className="space-y-3 rounded-2xl border border-[#E1E5EE] bg-white p-[18px]">
        <h1 className="text-[17px] font-bold text-[#1A1F36]">Teste de autenticação silenciosa</h1>
        <p className="text-[13px] text-[#6B7280]">{mainText}</p>
        <input className={inputClass} placeholder="externalUserId (CPF/e-mail/ID do usuário)"
          value={externalUserId} onChange={(e) => setExternalUserId(e.target.value)}
          autoCapitalize="none" autoCorrect="off" />
        <input className={inputClass} placeholder="subject.code (CPF)" inputMode="numeric"
          value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} />
        <input className={inputClass} placeholder="subject.name"
          value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
        <input className={inputClass} placeholder="Bearer token (colar manualmente)" type="password"
          value={bearerToken} onChange={(e) => setBearerToken(e.target.value)} />
        <button onClick={selfieOnly} disabled={busy}
          className="h-12 w-full rounded-lg border border-[#0057FF] font-medium text-[#0057FF] disabled:opacity-50">
          Criar processo com Selfie
        </button>
        <button onClick={testSilentAuth} disabled={busy}
          className="h-12 w-full rounded-lg bg-[#0057FF] font-medium text-white disabled:opacity-50">
          Testar SilentAuth
        </button>
      </section>

      <section className="fixed inset-x-4 bottom-4 mx-auto flex h-[170px] max-w-xl flex-col rounded-2xl bg-[#0B1B33] p-3.5">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-[13px] font-bold text-white">Logs</h2>
          <button onClick={() => setLogs(['Log limpo.'])} className="text-[13px] text-[#4C8CFF]">
            Limpar
          </button>
        </div>
        <div ref={logRef} className="flex-1 overflow-y-auto whitespace-pre-wrap break-all font-mono text-xs text-[#D7E3FF]">
          {logs.length ? logs.join('\n') : LOG_PLACEHOLDER}
        </div>
      </section>

      {outcome && <ResultModal outcome={outcome} onClose={() => setOutcome(null)} />}
    </div>
  );
};

export default SilentAuth;
