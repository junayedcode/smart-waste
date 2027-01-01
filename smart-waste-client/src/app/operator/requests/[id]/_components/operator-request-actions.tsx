'use client';

import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, CreditCard, Loader2, Recycle, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUploader } from '@/components/shared/image-uploader';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { apiFetch, ApiClientError } from '@/lib/api';
import { formatCurrency, formatWeight } from '@/lib/format';
import type { PickupRequest, RecyclingCenter } from '@/lib/types';

interface RecyclingRow {
  itemId: string;
  name: string;
  actualKg: number;
  recyclableKg: string;
  nonRecyclableKg: string;
  recyclingCenterId: string;
  processed: boolean;
}

export function OperatorRequestActions({
  request,
  refresh,
}: {
  request: PickupRequest;
  refresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [scheduleDate, setScheduleDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('');
  const [actuals, setActuals] = useState<Record<string, string>>(() =>
    Object.fromEntries(request.items.map((i) => [i._id, i.actualKg != null ? String(i.actualKg) : String(i.estimatedKg)]))
  );
  const [proofImageUrl, setProofImageUrl] = useState(request.proofImageUrl || '');
  const [collectionNotes, setCollectionNotes] = useState('');
  const [recyclingRows, setRecyclingRows] = useState<RecyclingRow[]>(() =>
    request.items.map((i) => ({
      itemId: i._id,
      name: i.categoryName,
      actualKg: i.actualKg ?? 0,
      recyclableKg: i.recyclableKg != null ? String(i.recyclableKg) : String(i.actualKg ?? 0),
      nonRecyclableKg: i.nonRecyclableKg != null ? String(i.nonRecyclableKg) : '0',
      recyclingCenterId: i.recyclingCenterId ?? '',
      processed: i.processingStatus ? i.processingStatus === 'PROCESSED' : i.processed,
    }))
  );
  const [recyclingNotes, setRecyclingNotes] = useState('');
  const [recyclingCenters, setRecyclingCenters] = useState<RecyclingCenter[]>([]);

  useEffect(() => {
    if (request.status !== 'PAID') return;
    apiFetch<RecyclingCenter[]>('/recycling-centers/active')
      .then(setRecyclingCenters)
      .catch((err) => {
        toast.error(err instanceof ApiClientError ? err.message : 'Could not load active recycling centers');
      });
  }, [request.status]);

  async function act(key: string, method: 'POST' | 'PUT', path: string, body?: unknown, successMessage?: string) {
    setBusy(key);
    try {
      await apiFetch(path, { method, body });
      toast.success(successMessage || 'Updated');
      await refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  const calculatedFinalFee = request.items.reduce((sum, item) => {
    const actual = Number(actuals[item._id]) || 0;
    return sum + actual * item.pricePerKg;
  }, 0);

  const recyclingValid = recyclingRows.every((row) => {
    const sum = Number(row.recyclableKg || 0) + Number(row.nonRecyclableKg || 0);
    return Math.abs(sum - row.actualKg) < 0.001;
  });
  const allProcessed = recyclingRows.every((row) => row.processed);

  return (
    <div className="space-y-5">
      {request.status === 'APPROVED' && (
        <Card className="surface-card border-violet-200 bg-violet-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4" /> Step 1 — Confirm pickup schedule</CardTitle>
            <CardDescription>Set the confirmed collection date and time for this assignment.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="schedule-date">Scheduled date <span className="text-destructive">*</span></Label>
                <Input id="schedule-date" type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} min={new Date().toISOString().slice(0,10)} />
              </div>
              <div className="space-y-1.5">
                <Label>Time slot <span className="text-destructive">*</span></Label>
                <Select value={timeSlot} onValueChange={setTimeSlot}>
                  <SelectTrigger><SelectValue placeholder="Select time slot" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Morning (8AM - 12PM)">Morning (8AM - 12PM)</SelectItem>
                    <SelectItem value="Afternoon (12PM - 4PM)">Afternoon (12PM - 4PM)</SelectItem>
                    <SelectItem value="Evening (4PM - 7PM)">Evening (4PM - 7PM)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="schedule-notes">Notes (optional)</Label>
                <Input id="schedule-notes" value={scheduleNotes} onChange={(e) => setScheduleNotes(e.target.value)} placeholder="Crew details, arrival window…" maxLength={500} />
              </div>
            </div>
            <Button
              disabled={busy === 'schedule' || !scheduleDate || !timeSlot}
              onClick={() => void act('schedule', 'POST', `/requests/${request._id}/schedule`, {
                scheduledDate: scheduleDate,
                timeSlot,
                notes: scheduleNotes.trim() || undefined,
              }, 'Pickup scheduled')}
            >
              {busy === 'schedule' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarClock className="h-4 w-4" />} Confirm schedule
            </Button>
          </CardContent>
        </Card>
      )}

      {request.status === 'SCHEDULED' && (
        <Card className="surface-card border-amber-200 bg-amber-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Scale className="h-4 w-4" /> Step 2 — Record collection & actual weights</CardTitle>
            <CardDescription>Enter the weighed quantity for every category. Proof image and notes are optional. The server computes the final fee from saved prices.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              {request.items.map((item) => (
                <div key={item._id} className="flex flex-col gap-3 rounded-lg border bg-card p-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">{item.categoryName}</p>
                    <p className="text-xs text-muted-foreground">Estimated {formatWeight(item.estimatedKg)} · {formatCurrency(item.pricePerKg)}/kg</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-36 space-y-1">
                      <Label htmlFor={`actual-${item._id}`} className="text-xs">Actual weight (kg)</Label>
                      <Input
                        id={`actual-${item._id}`}
                        type="number"
                        step="0.001"
                        min="0"
                        value={actuals[item._id] ?? ''}
                        onChange={(e) => setActuals((prev) => ({ ...prev, [item._id]: e.target.value }))}
                      />
                    </div>
                    <div className="w-28 text-right text-sm font-semibold text-forest-800">
                      {formatCurrency((Number(actuals[item._id]) || 0) * item.pricePerKg)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-forest-900 px-5 py-3.5 text-white">
              <div>
                <p className="text-xs uppercase tracking-wider text-forest-200">Calculated final invoice</p>
                <p className="text-xs text-forest-100">Total weight {request.items.reduce((s, i) => s + (Number(actuals[i._id]) || 0), 0).toFixed(3)} kg</p>
              </div>
              <p className="font-display text-2xl font-semibold">{formatCurrency(calculatedFinalFee)}</p>
            </div>
            <ImageUploader
              type="proof"
              label="Collection proof photo (optional)"
              hint="Photo of weighed material or collection completion"
              value={proofImageUrl}
              onChange={setProofImageUrl}
            />
            <div className="space-y-1.5">
              <Label htmlFor="collection-notes">Collection notes (optional)</Label>
              <Textarea
                id="collection-notes"
                value={collectionNotes}
                onChange={(e) => setCollectionNotes(e.target.value)}
                placeholder="Weighing details, condition of materials, any observations…"
                maxLength={1000}
              />
            </div>
            <Button
              disabled={busy === 'collect' || calculatedFinalFee <= 0}
              onClick={() => void act('collect', 'POST', `/requests/${request._id}/collect`, {
                items: request.items.map((i) => ({ itemId: i._id, actualKg: Number(actuals[i._id]) || 0 })),
                proofImageUrl: proofImageUrl || undefined,
                notes: collectionNotes.trim() || undefined,
              }, 'Collection recorded and final fee calculated')}
            >
              {busy === 'collect' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />} Record collection
            </Button>
          </CardContent>
        </Card>
      )}

      {request.status === 'COLLECTED' && (
        <Card className="surface-card border-orange-200 bg-orange-50/40">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold"><CreditCard className="h-4 w-4" /> Step 3 — Request customer payment</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Final invoice {formatCurrency(request.finalFee)} is ready. Notify the customer to pay via SSLCommerz before recycling can be completed.
              </p>
            </div>
            <ConfirmDialog
              trigger={<Button disabled={busy === 'request-payment'}><CreditCard className="h-4 w-4" /> Request payment</Button>}
              title="Request payment from customer?"
              description={`This moves the request to AWAITING_PAYMENT for ${formatCurrency(request.finalFee)}.`}
              confirmLabel="Send payment request"
              loading={busy === 'request-payment'}
              onConfirm={() => act('request-payment', 'POST', `/requests/${request._id}/request-payment`, undefined, 'Payment requested')}
            />
          </CardContent>
        </Card>
      )}

      {request.status === 'AWAITING_PAYMENT' && (
        <Card className="surface-card border-orange-200">
          <CardContent className="flex items-center gap-3 p-5 text-sm text-orange-900">
            <CreditCard className="h-5 w-5 shrink-0" />
            Waiting for the customer to complete the {formatCurrency(request.finalFee)} SSLCommerz payment. Recycling processing unlocks after verification.
          </CardContent>
        </Card>
      )}

      {request.status === 'PAID' && (
        <Card className="surface-card border-emerald-200 bg-emerald-50/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><Recycle className="h-4 w-4" /> Step 4 — Record recycling & complete</CardTitle>
            <CardDescription>
              For each category, recyclable + non-recyclable must equal the actual collected weight (kg), and every category must be marked processed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              {recyclingRows.map((row, index) => {
                const sum = Number(row.recyclableKg || 0) + Number(row.nonRecyclableKg || 0);
                const valid = Math.abs(sum - row.actualKg) < 0.001;
                const update = (patch: Partial<RecyclingRow>) =>
                  setRecyclingRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
                return (
                  <div key={row.itemId} className={`rounded-lg border bg-card p-3.5 ${valid ? '' : 'border-destructive/40'}`}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{row.name}</p>
                      <span className="text-xs text-muted-foreground">Collected: <span className="font-semibold text-foreground">{formatWeight(row.actualKg)}</span></span>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-4">
                      <div className="space-y-1">
                        <Label className="text-xs">Recyclable (kg)</Label>
                        <Input type="number" step="0.001" min="0" value={row.recyclableKg} onChange={(e) => update({ recyclableKg: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Non-recyclable (kg)</Label>
                        <Input type="number" step="0.001" min="0" value={row.nonRecyclableKg} onChange={(e) => update({ nonRecyclableKg: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Recycling center (optional)</Label>
                        <Select value={row.recyclingCenterId || 'none'} onValueChange={(value) => update({ recyclingCenterId: value === 'none' ? '' : value })}>
                          <SelectTrigger><SelectValue placeholder="Select center" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Not selected</SelectItem>
                            {recyclingCenters.map((center) => (
                              <SelectItem key={center._id} value={center._id}>{center.name} · {center.city}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end gap-2 pb-1">
                        <Checkbox id={`processed-${row.itemId}`} checked={row.processed} onCheckedChange={(v) => update({ processed: v === true })} />
                        <Label htmlFor={`processed-${row.itemId}`} className="text-xs font-medium">Marked as processed</Label>
                      </div>
                    </div>
                    {!valid && (
                      <p className="mt-2 text-xs text-destructive">
                        Sum ({sum.toFixed(3)} kg) must equal actual collected weight ({row.actualKg.toFixed(3)} kg).
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="recycling-notes">Recycling notes <span className="text-destructive">*</span></Label>
              <Textarea
                id="recycling-notes"
                value={recyclingNotes}
                onChange={(e) => setRecyclingNotes(e.target.value)}
                placeholder="Sorting outcome, recovery notes, residue handling…"
                maxLength={1000}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                disabled={busy === 'recycling' || !recyclingValid || !recyclingNotes.trim()}
                onClick={() => void act('recycling', 'PUT', `/requests/${request._id}/recycling`, {
                  items: recyclingRows.map((r) => ({
                    itemId: r.itemId,
                    recyclableKg: Number(r.recyclableKg || 0),
                    nonRecyclableKg: Number(r.nonRecyclableKg || 0),
                    recyclingCenterId: r.recyclingCenterId || undefined,
                    processed: r.processed,
                  })),
                  notes: recyclingNotes.trim(),
                }, 'Recycling details saved')}
              >
                {busy === 'recycling' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Recycle className="h-4 w-4" />} Save recycling details
              </Button>

              <ConfirmDialog
                trigger={<Button disabled={busy === 'complete' || !recyclingValid || !allProcessed || !request.items.every((i) => i.processed)}><CheckCircle2 className="h-4 w-4" /> Complete processing</Button>}
                title="Mark request as completed?"
                description="Requires a verified payment and all categories processed with balanced recyclable/non-recyclable weights."
                confirmLabel="Complete"
                loading={busy === 'complete'}
                onConfirm={() => act('complete', 'POST', `/requests/${request._id}/complete`, undefined, 'Request completed')}
              />
            </div>
            {!request.items.every((i) => i.processed) && (
              <p className="text-xs text-muted-foreground">Save recycling details with every category marked processed before completing.</p>
            )}
          </CardContent>
        </Card>
      )}

      {request.status === 'COMPLETED' && (
        <Card className="surface-card border-forest-200 bg-forest-50/60">
          <CardContent className="flex items-center gap-3 p-5 text-sm text-forest-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            All categories processed, payment verified and recycling completed.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
