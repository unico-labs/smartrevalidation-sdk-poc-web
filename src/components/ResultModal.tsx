import { useState } from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';
import type { ProcessOutcome } from '../lib/process';

const accents = {
  success: { color: '#16A34A', Icon: Check },
  failure: { color: '#DC2626', Icon: X },
  error: { color: '#DC2626', Icon: X },
  warning: { color: '#D97706', Icon: AlertTriangle },
};

const ResultModal = ({ outcome, onClose }: { outcome: ProcessOutcome; onClose: () => void }) => {
  const [copied, setCopied] = useState(false);
  const { color, Icon } = accents[outcome.kind];

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(outcome.processId ?? '');
      setCopied(true);
    } catch {
      /* clipboard indisponível */
    }
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/60 px-7" role="dialog">
      <div className="w-full max-w-sm rounded-3xl bg-white px-[22px] pb-[22px] pt-7 shadow-2xl">
        <div
          className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}24` }}
        >
          <Icon className="h-7 w-7" strokeWidth={3} style={{ color }} />
        </div>
        <h2 className="mb-3 text-center text-xl font-bold text-[#1A1F36]">{outcome.title}</h2>
        <p className="mb-3 text-center text-sm text-[#6B7280]">{outcome.message}</p>
        {outcome.processId && (
          <div className="mb-5 rounded-xl bg-[#F3F5FA] px-3 pb-1.5 pt-3 text-center">
            <p className="text-[11px] font-semibold text-[#6B7280]">ID DO PROCESSO</p>
            <p className="mt-1 break-all font-mono text-[13px] font-medium text-[#1A1F36]">{outcome.processId}</p>
            <button onClick={copyId} className="mt-1 py-1 text-[13px] font-semibold text-[#0057FF]">
              {copied ? 'Copiado ✓' : 'Copiar ID'}
            </button>
          </div>
        )}
        <button onClick={onClose} className="h-12 w-full rounded-lg bg-[#0B1B33] font-medium text-white">
          Fechar
        </button>
      </div>
    </div>
  );
};

export default ResultModal;
