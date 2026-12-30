import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  MessageSquareText,
  Minus,
  Package,
  PhoneCall,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  UserPlus,
} from 'lucide-react';
import type { EmergencyContact, Medication } from '../types/gharcare';

export interface MedicationSupplyPatch {
  supplyRemaining?: number;
  lowSupplyThreshold?: number;
  supplyUnit?: string;
}

interface MedicationRefillTrackerProps {
  patientName: string;
  medications: Medication[];
  contacts: EmergencyContact[];
  onUpdateSupply: (medicationId: string, patch: MedicationSupplyPatch) => Promise<void> | void;
  onAddContact?: (entry: Omit<EmergencyContact, 'id' | 'createdBy'>) => Promise<void> | void;
  onPostRefillToChat?: (message: string) => Promise<void> | void;
  headingId?: string;
}

export function inferSupplyUnit(med: Medication): string {
  if (med.supplyUnit && med.supplyUnit.trim()) return med.supplyUnit.trim();
  const hay = `${med.dose} ${med.name}`.toLowerCase();
  if (hay.includes('puff') || hay.includes('inhaler')) return 'inhaler';
  if (hay.includes('sachet') || hay.includes('packet')) return 'packets';
  if (hay.includes('capsule')) return 'capsules';
  if (hay.includes('drop')) return 'bottle';
  if (hay.includes('ml') || hay.includes('syrup')) return 'bottle';
  return 'tablets';
}

export function getEffectiveSupply(med: Medication): {
  remaining: number;
  threshold: number;
  unit: string;
  dailyDoses: number;
  isPrn: boolean;
  isOut: boolean;
  isLow: boolean;
  daysLeft: number | null;
} {
  const unit = inferSupplyUnit(med);
  const isPrn = med.slots.length === 0 || (med.slots.length === 1 && med.slots[0] === 'as-needed');
  const dailyDoses = isPrn
    ? 0
    : Math.max(1, med.slots.filter((s) => s !== 'as-needed').length);
  const defaultRemaining = unit === 'inhaler' || unit === 'bottle' ? 1 : med.status === 'continued' ? 14 : 10;
  const defaultThreshold = unit === 'inhaler' || unit === 'bottle' ? 1 : 5;

  const remaining =
    typeof med.supplyRemaining === 'number' && Number.isFinite(med.supplyRemaining)
      ? Math.min(999, Math.max(0, Math.round(med.supplyRemaining)))
      : defaultRemaining;
  const threshold =
    typeof med.lowSupplyThreshold === 'number' && Number.isFinite(med.lowSupplyThreshold)
      ? Math.min(99, Math.max(1, Math.round(med.lowSupplyThreshold)))
      : defaultThreshold;

  const isOut = remaining <= 0;
  const isLow = remaining <= threshold;
  const daysLeft =
    !isPrn && unit !== 'inhaler' && unit !== 'bottle' && dailyDoses > 0
      ? Math.floor(remaining / dailyDoses)
      : null;

  return {
    remaining,
    threshold,
    unit,
    dailyDoses,
    isPrn,
    isOut,
    isLow,
    daysLeft,
  };
}

export function countLowSupplyMedications(medications: Medication[]): number {
  return medications.filter((m) => getEffectiveSupply(m).isLow).length;
}

function sanitizeTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

function buildSmsHref(phone: string, body: string): string {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned) return '';
  return `sms:${cleaned}?body=${encodeURIComponent(body)}`;
}

function pickDefaultRefillContact(contacts: EmergencyContact[]): EmergencyContact | null {
  if (contacts.length === 0) return null;
  const pharmacy = contacts.find((c) =>
    /pharm|chemist|drug|store|apollo|medplus/i.test(`${c.name} ${c.role} ${c.notes ?? ''}`)
  );
  if (pharmacy) return pharmacy;
  const clinic = contacts.find((c) =>
    /doctor|clinic|pcp|hospital/i.test(`${c.name} ${c.role}`)
  );
  return clinic ?? contacts[0];
}

export function MedicationRefillTracker({
  patientName,
  medications,
  contacts,
  onUpdateSupply,
  onAddContact,
  onPostRefillToChat,
  headingId = 'refill-tracker-heading',
}: MedicationRefillTrackerProps) {
  const defaultContact = useMemo(() => pickDefaultRefillContact(contacts), [contacts]);
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [editingThresholdId, setEditingThresholdId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [sentToChatKey, setSentToChatKey] = useState<string | null>(null);
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactRole, setNewContactRole] = useState('Local Pharmacy');
  const [newContactPhone, setNewContactPhone] = useState('');
  const [contactError, setContactError] = useState<string | null>(null);
  const [savingContact, setSavingContact] = useState(false);

  const activeContact = useMemo(() => {
    if (selectedContactId) {
      const found = contacts.find((c) => c.id === selectedContactId);
      if (found) return found;
    }
    return defaultContact;
  }, [contacts, selectedContactId, defaultContact]);

  const supplyRows = useMemo(
    () =>
      medications.map((med) => ({
        med,
        info: getEffectiveSupply(med),
      })),
    [medications]
  );

  const lowSupplyRows = useMemo(
    () => supplyRows.filter((row) => row.info.isLow),
    [supplyRows]
  );

  const buildOrderMessage = (targetRows = lowSupplyRows.length > 0 ? lowSupplyRows : supplyRows) => {
    const contactGreeting = activeContact ? `Hello ${activeContact.name}, ` : 'Hello, ';
    const lines = targetRows.map(
      ({ med, info }) =>
        `- ${med.name} (${med.dose}) — ${info.remaining} ${info.unit} left`
    );
    return `${contactGreeting}please help with a medication refill order for ${patientName}:\n${lines.join('\n')}\nPlease confirm availability and pickup/delivery time.`;
  };

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Fallback ignored silently if clipboard blocked
    }
  };

  const handlePostChat = async (key: string, text: string) => {
    if (!onPostRefillToChat) return;
    await onPostRefillToChat(text);
    setSentToChatKey(key);
    window.setTimeout(() => {
      setSentToChatKey((prev) => (prev === key ? null : prev));
    }, 2600);
  };

  const handleSaveNewContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddContact) return;
    const name = newContactName.trim().slice(0, 120);
    const phone = newContactPhone.trim().slice(0, 40);
    const role = (newContactRole.trim() || 'Local Pharmacy').slice(0, 120);
    if (!name || !phone) {
      setContactError('Enter both a pharmacy or clinic name and phone number.');
      return;
    }
    setContactError(null);
    setSavingContact(true);
    try {
      await onAddContact({
        name,
        role,
        phone,
        notes: 'Medication refill contact',
      });
      setNewContactName('');
      setNewContactPhone('');
      setNewContactRole('Local Pharmacy');
      setShowAddContact(false);
    } catch {
      setContactError('Could not save that refill contact right now.');
    } finally {
      setSavingContact(false);
    }
  };

  const bulkOrderText = buildOrderMessage();
  const activeTelHref = activeContact ? sanitizeTelHref(activeContact.phone) : '';
  const activeSmsHref = activeContact ? buildSmsHref(activeContact.phone, bulkOrderText) : '';

  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border border-[#DCEAE6] bg-[#FFFFFF] p-5 sm:p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 shrink-0 text-[#0D6E6E]" aria-hidden="true" />
            <h2
              id={headingId}
              className="font-display text-base font-semibold text-[#0F2537]"
            >
              Low-Supply Medication Refill Tracker
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm leading-relaxed text-[#5B7083]">
            Track remaining doses at home and quickly call or text your pharmacy or clinic before any medicine runs out.
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs font-semibold tabular-nums shrink-0 sm:pt-0.5">
          {lowSupplyRows.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-[#B45309]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {lowSupplyRows.length} low supply
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#0D9488]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              All stocked
            </span>
          )}
          <span className="text-[#C2D9D3]" aria-hidden="true">·</span>
          <span className="text-[#5B7083]">{medications.length} tracked</span>
        </div>
      </div>

      {/* Quick-Order Refill Contact Bar */}
      <div className="rounded-xl border border-[#DCEAE6] bg-[#F4FAF8] p-4 space-y-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-[#5B7083]">
              Quick-Order Refill Contact
            </p>
            {activeContact ? (
              <p className="text-sm font-semibold text-[#0F2537] truncate">
                {activeContact.name}
                <span className="ml-2 font-mono text-xs font-medium text-[#0D6E6E]">
                  {activeContact.phone}
                </span>
              </p>
            ) : (
              <p className="text-sm text-[#5B7083]">
                Add your local pharmacy or clinic number for one-tap refill ordering.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {contacts.length > 1 && (
              <label className="inline-flex items-center">
                <span className="sr-only">Choose refill contact</span>
                <select
                  value={activeContact?.id ?? ''}
                  onChange={(e) => setSelectedContactId(e.target.value)}
                  className="min-h-[38px] max-w-[220px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#0F2537] focus:border-[#0D6E6E] focus:outline-none cursor-pointer"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.role})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {onAddContact && (
              <button
                type="button"
                onClick={() => {
                  setShowAddContact((prev) => !prev);
                  setContactError(null);
                }}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0D6E6E] hover:text-[#0D6E6E] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {showAddContact ? 'Cancel' : 'Add pharmacy'}
              </button>
            )}
          </div>
        </div>

        {/* Optional Inline Add Pharmacy / Refill Contact Form */}
        {showAddContact && onAddContact && (
          <form
            onSubmit={(e) => void handleSaveNewContact(e)}
            className="grid gap-2.5 border-t border-[#DCEAE6] pt-3 sm:grid-cols-4"
          >
            <input
              type="text"
              maxLength={120}
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="Pharmacy or doctor name"
              className="min-h-[40px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs text-[#0F2537] placeholder:text-[#94A3B8] focus:border-[#0D6E6E] focus:outline-none sm:col-span-2"
            />
            <input
              type="tel"
              maxLength={40}
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="Phone number"
              className="min-h-[40px] rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3 text-xs text-[#0F2537] placeholder:text-[#94A3B8] focus:border-[#0D6E6E] focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingContact}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#0D6E6E] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#095555] disabled:opacity-50 whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Save contact
            </button>
            {contactError && (
              <p role="alert" className="text-xs font-semibold text-[#D14338] sm:col-span-4">
                {contactError}
              </p>
            )}
          </form>
        )}

        {/* Primary Quick-Order Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {activeTelHref && (
            <a
              href={activeTelHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#0D6E6E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#095555] whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Call to Refill
            </a>
          )}
          {activeSmsHref && (
            <a
              href={activeSmsHref}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#B7E1DC] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0D6E6E] transition-colors hover:bg-[#E6F5F3] whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {lowSupplyRows.length > 0
                ? `Text Order (${lowSupplyRows.length} low)`
                : 'Text Refill Order'}
            </a>
          )}
          <button
            type="button"
            onClick={() => void handleCopyText('bulk', bulkOrderText)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0F2537] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'bulk' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                Copied order text
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#5B7083] shrink-0" aria-hidden="true" />
                Copy refill list
              </>
            )}
          </button>
          {onPostRefillToChat && lowSupplyRows.length > 0 && (
            <button
              type="button"
              onClick={() =>
                void handlePostChat(
                  'bulk-chat',
                  `Refill needed (${lowSupplyRows.length}): ${lowSupplyRows
                    .map(({ med, info }) => `${med.name} (${info.remaining} ${info.unit} left)`)
                    .join(', ')}.`
                )
              }
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-[#C2D9D3] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0D6E6E] hover:text-[#0D6E6E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {sentToChatKey === 'bulk-chat' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                  Sent to family chat
                </>
              ) : (
                <>
                  <MessageSquareText className="h-3.5 w-3.5 text-[#0D6E6E] shrink-0" aria-hidden="true" />
                  Ask family to pick up
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Medication Supply List */}
      {supplyRows.length === 0 ? (
        <p className="border-t border-[#EBF5F2] pt-4 text-sm text-[#5B7083]">
          No medications are listed yet. Upload or confirm a discharge summary to track refill supplies.
        </p>
      ) : (
        <ul className="divide-y divide-[#EBF5F2] border-t border-[#EBF5F2]">
          {supplyRows.map(({ med, info }) => {
            const isEditingThreshold = editingThresholdId === med.id;
            const restockStep =
              info.unit === 'inhaler' || info.unit === 'bottle'
                ? 1
                : med.status === 'continued'
                  ? 30
                  : 10;
            const singleSmsHref = activeContact
              ? buildSmsHref(activeContact.phone, buildOrderMessage([{ med, info }]))
              : '';

            return (
              <li
                key={med.id}
                className="py-4 first:pt-4 last:pb-0 space-y-3"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  {/* Left: Medicine Identity & Status */}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 lang="en" className="font-display text-sm sm:text-base font-semibold text-[#0F2537]">
                        {med.name}
                      </h3>
                      <span lang="en" className="font-mono text-xs font-medium text-[#0D6E6E]">
                        {med.dose}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      {info.isOut ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#D14338]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Out of supply
                        </span>
                      ) : info.isLow ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Low supply (alert ≤ {info.threshold})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#0D9488]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          In stock
                        </span>
                      )}

                      <span className="text-[#C2D9D3]" aria-hidden="true">·</span>

                      <span className="font-mono tabular-nums text-[#5B7083]">
                        {info.daysLeft !== null
                          ? info.daysLeft === 0
                            ? 'Less than 1 day left'
                            : `~${info.daysLeft} ${info.daysLeft === 1 ? 'day' : 'days'} left`
                          : info.isPrn
                            ? 'As needed'
                            : med.timingLabel}
                      </span>
                    </div>
                  </div>

                  {/* Right: Stepper, Refill +N & Alert Threshold Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="inline-flex items-center rounded-lg border border-[#C2D9D3] bg-[#FFFFFF]">
                      <button
                        type="button"
                        aria-label={`Decrease supply for ${med.name}`}
                        disabled={info.remaining <= 0}
                        onClick={() =>
                          void onUpdateSupply(med.id, {
                            supplyRemaining: Math.max(0, info.remaining - 1),
                          })
                        }
                        className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-l-lg text-[#344B5E] transition-colors hover:bg-[#F4FAF8] hover:text-[#0F2537] disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>

                      <label htmlFor={`supply-count-${headingId}-${med.id}`} className="sr-only">
                        Remaining {info.unit} for {med.name}
                      </label>
                      <input
                        id={`supply-count-${headingId}-${med.id}`}
                        type="number"
                        min={0}
                        max={999}
                        value={info.remaining}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (!Number.isFinite(parsed)) return;
                          void onUpdateSupply(med.id, {
                            supplyRemaining: Math.min(999, Math.max(0, Math.round(parsed))),
                          });
                        }}
                        className="h-[38px] w-14 border-x border-[#DCEAE6] bg-transparent text-center font-mono text-sm font-semibold tabular-nums text-[#0F2537] focus:outline-none"
                      />

                      <button
                        type="button"
                        aria-label={`Increase supply for ${med.name}`}
                        disabled={info.remaining >= 999}
                        onClick={() =>
                          void onUpdateSupply(med.id, {
                            supplyRemaining: Math.min(999, info.remaining + 1),
                          })
                        }
                        className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-r-lg text-[#344B5E] transition-colors hover:bg-[#F4FAF8] hover:text-[#0F2537] disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <span className="text-xs font-medium text-[#5B7083] min-w-[46px]">
                      {info.unit}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSupply(med.id, {
                          supplyRemaining: Math.min(999, info.remaining + restockStep),
                        })
                      }
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[#B7E1DC] bg-[#E6F5F3] px-2.5 text-xs font-semibold text-[#0D6E6E] transition-colors hover:bg-[#D5EEEA] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Refilled +{restockStep}
                    </button>

                    <button
                      type="button"
                      aria-expanded={isEditingThreshold}
                      aria-label={`Adjust low-supply alert threshold for ${med.name}`}
                      onClick={() =>
                        setEditingThresholdId((prev) => (prev === med.id ? null : med.id))
                      }
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isEditingThreshold
                          ? 'border-[#0D6E6E] bg-[#E6F5F3] text-[#0D6E6E]'
                          : 'border-[#DCEAE6] bg-[#FFFFFF] text-[#5B7083] hover:border-[#C2D9D3] hover:text-[#0F2537]'
                      }`}
                    >
                      <SlidersHorizontal className="h-3 w-3 shrink-0" aria-hidden="true" />
                      Alert ≤ {info.threshold}
                    </button>
                  </div>
                </div>

                {/* Expandable Threshold Setting */}
                {isEditingThreshold && (
                  <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[#DCEAE6] bg-[#F4FAF8] px-3.5 py-2.5 text-xs text-[#344B5E]">
                    <label
                      htmlFor={`threshold-${headingId}-${med.id}`}
                      className="font-semibold text-[#0F2537]"
                    >
                      Flag low supply when remaining {info.unit} reaches:
                    </label>
                    <input
                      id={`threshold-${headingId}-${med.id}`}
                      type="number"
                      min={1}
                      max={99}
                      value={info.threshold}
                      onChange={(e) => {
                        const parsed = Number(e.target.value);
                        if (!Number.isFinite(parsed)) return;
                        void onUpdateSupply(med.id, {
                          lowSupplyThreshold: Math.min(99, Math.max(1, Math.round(parsed))),
                        });
                      }}
                      className="min-h-[34px] w-16 rounded-md border border-[#C2D9D3] bg-[#FFFFFF] px-2 text-center font-mono text-xs font-semibold tabular-nums text-[#0F2537]"
                    />
                    <span className="text-[#5B7083]">{info.unit} or fewer</span>
                  </div>
                )}

                {/* Per-Medicine Quick-Order Strip when Low or Out of Supply */}
                {info.isLow && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F3D8A8] bg-[#FEF8EC] px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-[#78350F]">
                      {info.isOut
                        ? `No ${info.unit} left — order ${med.name} soon.`
                        : `Only ${info.remaining} ${info.unit} left — time to reorder ${med.name}.`}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {activeTelHref && (
                        <a
                          href={activeTelHref}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#0D6E6E] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#095555] whitespace-nowrap"
                        >
                          <PhoneCall className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Call
                        </a>
                      )}
                      {singleSmsHref && (
                        <a
                          href={singleSmsHref}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#C2D9D3] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0D6E6E] hover:text-[#0D6E6E] whitespace-nowrap"
                        >
                          <MessageSquare className="h-3 w-3 shrink-0" aria-hidden="true" />
                          Order SMS
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(med.id, buildOrderMessage([{ med, info }]))
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[#C2D9D3] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#0F2537] transition-colors hover:border-[#0F2537] whitespace-nowrap cursor-pointer"
                      >
                        {copiedKey === med.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#0D9488] shrink-0" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3 text-[#5B7083] shrink-0" aria-hidden="true" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
