import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  Bot,
  CheckCircle2,
  Info,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { NeighborhoodSnapshot } from '../data/operatorTwinData';
import type { AtmospherePhase } from '../services/simulationEngineService';
import { CircuitRevealText } from './CircuitRevealText';
import { useReducedMotion } from '../hooks/useReducedMotion';

const POPUP_GLASS_STYLE = {
  background:
    'linear-gradient(155deg, rgba(11, 37, 88, 0.86) 0%, rgba(28, 97, 139, 0.56) 50%, rgba(6, 20, 52, 0.90) 100%)',
};

interface ChatMsg {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

function buildXaiReply(
  question: string,
  snapshot: NeighborhoodSnapshot,
  atmosphere: AtmospherePhase
): string {
  const q = question.toLowerCase();
  const topHouse = [...snapshot.houses].sort((a, b) => b.demandKw - a.demandKw)[0];

  if (q.includes('battery') || q.includes('bess') || q.includes('soc')) {
    return `At ${snapshot.formattedTime} (${atmosphere}), the community battery bank is at ${snapshot.batterySoc}% SoC (BESS-01: ${snapshot.bess1Soc}%, BESS-02: ${snapshot.bess2Soc}%), currently ${
      snapshot.batteryPowerKw >= 0
        ? `charging at +${snapshot.batteryPowerKw} kW from rooftop solar surplus.`
        : `discharging ${Math.abs(snapshot.batteryPowerKw)} kW to offset cottage demand.`
    }`;
  }
  if (q.includes('alert') || q.includes('incident') || q.includes('warning')) {
    if (snapshot.activeAlerts.length === 0) {
      return `All clear at ${snapshot.formattedTime} — there are no active incident alerts across Area 1.`;
    }
    const list = snapshot.activeAlerts
      .map((a) => `${a.assetName}: ${a.title} (${a.severity})`)
      .join('; ');
    return `${snapshot.activeAlerts.length} active alert(s) at ${snapshot.formattedTime}: ${list}.`;
  }
  if (q.includes('next') || q.includes('forecast') || q.includes('hour')) {
    return `For ${snapshot.nextHour.label} (+1h), Area 1 is projected at ${snapshot.nextHour.demandKw} kW demand vs ${snapshot.nextHour.solarKw} kW solar production, with battery SoC moving to ${snapshot.nextHour.batterySoc}% (${snapshot.nextHour.outlook}).`;
  }
  return `At ${snapshot.formattedTime} (${atmosphere}), Area 1 generates ${snapshot.totalSolarKw} kW solar against ${snapshot.totalDemandKw} kW demand. Highest draw is ${topHouse.profile.name} (${topHouse.profile.code}) at ${topHouse.demandKw} kW (HVAC ${topHouse.hvacKw} kW, EV ${topHouse.evKw} kW).`;
}

/**
 * Floating circular Robot Chat AI launcher at bottom-right (matches the user's reference FAB)
 * with an expandable translucent XAI chat drawer anchored directly above it.
 */
export function FloatingAiChat({
  snapshot,
  atmosphere,
  hidden = false,
}: {
  snapshot: NeighborhoodSnapshot;
  atmosphere: AtmospherePhase;
  hidden?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `AetherGrid XAI is synced to ${snapshot.formattedTime} (${atmosphere}). Ask about house loads, battery state, active alerts, or the next-hour forecast.`,
    },
  ]);

  if (hidden) return null;

  const sendQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const reply = buildXaiReply(trimmed, snapshot, atmosphere);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: reply },
    ]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const quickPrompts = [
    'Explain battery status',
    'Any active alerts?',
    'Next-hour forecast',
  ];

  return (
    <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.section
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            aria-label="XAI Operator Chat"
            className="flex w-[calc(100vw-2.5rem)] max-w-[390px] flex-col overflow-hidden rounded-[22px] border border-[#3FBFC0]/35 text-[#F2FEFF] shadow-[0_28px_80px_rgba(3,10,28,0.82)] backdrop-blur-2xl"
            style={POPUP_GLASS_STYLE}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#3FBFC0]/20 px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#53F2B8]/45 bg-[#1C618B]/75 text-[#F2FEFF]">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <CircuitRevealText
                    as="h2"
                    triggerKey="floating-ai-chat"
                    delayMs={90}
                    circuitHoldMs={520}
                    charStepMs={36}
                    className="text-sm font-semibold leading-tight text-[#F2FEFF]"
                  >
                    XAI Operator Chat
                  </CircuitRevealText>
                  <p className="font-mono text-[10.5px] text-[#53F2B8]">
                    Synced · {snapshot.formattedTime} ({atmosphere})
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI chat"
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/28 bg-[#040D24]/55 text-[#D0FEFF]/85 transition-colors hover:border-[#FFE14D]/65 hover:text-[#FFE14D]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[250px] space-y-2.5 overflow-y-auto p-3.5">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-8 border border-[#FFE14D]/35 bg-[#FFE14D]/14 text-[#F2FEFF]'
                      : 'mr-5 border border-[#3FBFC0]/25 bg-[#040D24]/60 text-[#D0FEFF]/90'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#53F2B8]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      AetherGrid XAI
                    </span>
                  )}
                  <p>{m.text}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-[#3FBFC0]/18 px-3.5 py-3">
              <div className="mb-2.5 flex flex-wrap gap-1.5">
                {quickPrompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => sendQuestion(p)}
                    className="cursor-pointer rounded-full border border-[#3FBFC0]/28 bg-[#0B2558]/60 px-2.5 py-1 text-[10.5px] font-medium text-[#D0FEFF]/85 transition-colors hover:border-[#FFE14D]/55 hover:text-[#FFE14D]"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about energy flow, battery, or alerts..."
                  className="flex-1 rounded-xl border border-[#3FBFC0]/28 bg-[#040D24]/70 px-3 py-2 text-xs text-[#F2FEFF] placeholder:text-[#D0FEFF]/45 focus:border-[#53F2B8] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#53F2B8]/45 bg-[#1C618B] text-[#F2FEFF] transition-colors hover:border-[#FFE14D]/65 hover:text-[#FFE14D]"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Circular Floating Robot FAB (bottom-right) */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
        aria-expanded={open}
        aria-label={open ? 'Close AI assistant chat' : 'Open AI assistant chat'}
        className={`group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-2 text-[#F2FEFF] shadow-[0_14px_34px_rgba(3,10,28,0.68),0_0_24px_rgba(83,242,184,0.28)] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFE14D] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040D24] ${
          open
            ? 'border-[#FFE14D]/75 bg-gradient-to-br from-[#1C618B] to-[#0B2558]'
            : 'border-[#53F2B8]/60 bg-gradient-to-br from-[#1f6a64] via-[#1C618B] to-[#0B2558] hover:border-[#FFE14D]/75'
        }`}
      >
        {open ? (
          <X className="h-6 w-6 text-[#FFE14D]" aria-hidden="true" />
        ) : (
          <Bot className="h-7 w-7 text-[#F2FEFF] transition-transform duration-200 group-hover:scale-105" aria-hidden="true" />
        )}
      </motion.button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Notifications & Alerts Popover (from top menu)                             */
/* -------------------------------------------------------------------------- */
export function NotificationsAlertsPopup({
  snapshot,
  onSelectAsset,
  onClose,
}: {
  snapshot: NeighborhoodSnapshot;
  onSelectAsset: (assetId: string) => void;
  onClose: () => void;
}) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.section
      initial={prefersReducedMotion ? false : { opacity: 0, y: -14, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, y: -14, scale: 0.97 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Notifications and Active Alerts"
      className="fixed left-1/2 top-[4.5rem] z-30 w-[calc(100vw-1.5rem)] max-w-[440px] -translate-x-1/2 overflow-hidden rounded-[22px] border border-[#3FBFC0]/35 text-[#F2FEFF] shadow-[0_28px_80px_rgba(3,10,28,0.8)] backdrop-blur-2xl"
      style={POPUP_GLASS_STYLE}
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#3FBFC0]/20 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#FFE14D]/40 bg-[#040D24]/60 text-[#FFE14D]">
            <Bell className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <CircuitRevealText
              as="h2"
              triggerKey="alerts-popup"
              delayMs={100}
              circuitHoldMs={540}
              charStepMs={36}
              className="text-base font-semibold leading-tight text-[#F2FEFF]"
            >
              Notifications & Alerts
            </CircuitRevealText>
            <p className="font-mono text-[11px] text-[#D0FEFF]/68">
              {snapshot.activeAlerts.length} active at {snapshot.formattedTime}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close notifications"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#3FBFC0]/28 bg-[#040D24]/55 text-[#D0FEFF]/85 transition-colors hover:border-[#FFE14D]/65 hover:text-[#FFE14D]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[320px] space-y-2.5 overflow-y-auto p-4">
        {snapshot.activeAlerts.length === 0 ? (
          <div className="flex items-center gap-2.5 rounded-xl border border-[#53F2B8]/30 bg-[#53F2B8]/10 p-3.5 text-xs text-[#D0FEFF]">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#53F2B8]" aria-hidden="true" />
            <span>All Area 1 assets are operating normally at {snapshot.formattedTime}.</span>
          </div>
        ) : (
          snapshot.activeAlerts.map((alert) => {
            const Icon =
              alert.severity === 'critical'
                ? ShieldAlert
                : alert.severity === 'warning'
                  ? AlertTriangle
                  : Info;
            const tone =
              alert.severity === 'critical'
                ? 'border-rose-400/50 bg-rose-500/14 text-rose-200'
                : alert.severity === 'warning'
                  ? 'border-[#FFE14D]/45 bg-[#FFE14D]/10 text-[#FFE14D]'
                  : 'border-[#3FBFC0]/40 bg-[#1C618B]/30 text-[#53F2B8]';

            return (
              <button
                key={alert.id}
                type="button"
                onClick={() => {
                  onSelectAsset(alert.assetId);
                  onClose();
                }}
                className={`w-full cursor-pointer rounded-xl border p-3 text-left transition-all hover:brightness-110 ${tone}`}
              >
                <div className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F2FEFF]">{alert.title}</span>
                      <span className="font-mono text-[10px] uppercase">{alert.severity}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-[#D0FEFF]/90">
                      {alert.assetName}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#D0FEFF]/75">
                      {alert.detail}
                    </p>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </motion.section>
  );
}
