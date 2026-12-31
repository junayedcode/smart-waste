'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, RefreshCcw, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { apiFetch, ApiClientError } from '@/lib/api';
import type { OperatorSummary, PickupRequest } from '@/lib/types';

const CANCELLABLE = ['REQUESTED', 'APPROVED', 'SCHEDULED'];

export function AdminRequestActions({
  request,
  refresh,
}: {
  request: PickupRequest;
  refresh: () => Promise<void>;
}) {
  const [operators, setOperators] = useState<OperatorSummary[] | null>(null);
  const [operatorId, setOperatorId] = useState(request.assignedOperatorId || '');
  const [reassignId, setReassignId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  async function ensureOperators() {
    if (operators) return operators;
    try {
      const list = await apiFetch<OperatorSummary[]>('/operators/active');
      setOperators(list);
      return list;
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Could not load active operators');
      return [];
    }
  }

  async function act(key: string, path: string, body: unknown, message: string) {
    setBusy(key);
    try {
      await apiFetch(path, { method: 'POST', body });
      toast.success(message);
      setReason('');
      await refresh();
    } catch (err) {
      toast.error(err instanceof ApiClientError ? err.message : 'Action failed');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-5">
      {request.status === 'REQUESTED' && (
        <Card className="surface-card border-indigo-200 bg-indigo-50/40">
          <CardHeader>
            <CardTitle className="text-base">Review & decide</CardTitle>
            <CardDescription>Approve and assign an active operator, or reject with a clear reason for the customer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <Label>Assign active operator <span className="text-destructive">*</span></Label>
                <Select
                  value={operatorId}
                  onValueChange={setOperatorId}
                  onOpenChange={(open) => { if (open) void ensureOperators(); }}
                >
                  <SelectTrigger><SelectValue placeholder="Select an operator" /></SelectTrigger>
                  <SelectContent>
                    {(operators ?? []).map((op) => <SelectItem key={op._id} value={op._id}>{op.name} ({op.email})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button
                disabled={busy === 'approve' || !operatorId}
                onClick={() => void act('approve', `/requests/${request._id}/approve`, { operatorId }, 'Request approved and assigned')}
              >
                {busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Approve & assign
              </Button>
            </div>

            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="reject-reason">Rejection reason <span className="text-destructive">*</span></Label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <Textarea
                  id="reject-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this request cannot be collected (min 5 characters)"
                  maxLength={500}
                  className="flex-1"
                />
                <Button
                  variant="destructive"
                  className="sm:w-36"
                  disabled={busy === 'reject' || reason.trim().length < 5}
                  onClick={() => void act('reject', `/requests/${request._id}/reject`, { reason: reason.trim() }, 'Request rejected')}
                >
                  {busy === 'reject' ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />} Reject
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {CANCELLABLE.includes(request.status) && request.status !== 'REQUESTED' && request.paymentStatus !== 'PAID' && (
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base">Reassign operator</CardTitle>
            <CardDescription>Reassignment is allowed before collection starts and resets any confirmed schedule.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <Label>New active operator</Label>
              <Select
                value={reassignId}
                onValueChange={setReassignId}
                onOpenChange={(open) => { if (open) void ensureOperators(); }}
              >
                <SelectTrigger><SelectValue placeholder="Select an operator" /></SelectTrigger>
                <SelectContent>
                  {(operators ?? []).filter((op) => op._id !== request.assignedOperatorId).map((op) => (
                    <SelectItem key={op._id} value={op._id}>{op.name} ({op.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="outline"
              disabled={busy === 'reassign' || !reassignId}
              onClick={() => void act('reassign', `/requests/${request._id}/reassign`, { operatorId: reassignId }, 'Operator reassigned')}
            >
              {busy === 'reassign' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCcw className="h-4 w-4" />} Reassign
            </Button>
          </CardContent>
        </Card>
      )}

      {CANCELLABLE.includes(request.status) && request.paymentStatus !== 'PAID' && (
        <Card className="surface-card border-rose-200 bg-rose-50/30">
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-sm font-semibold">Administrative cancellation</p>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Optional cancellation reason" maxLength={500} className="max-w-sm" />
            </div>
            <ConfirmDialog
              trigger={<Button variant="destructive" disabled={busy === 'cancel'}><XCircle className="h-4 w-4" /> Cancel request</Button>}
              title="Cancel this pickup request?"
              description="Cancelling notifies the customer and the assigned operator."
              confirmLabel="Cancel request"
              destructive
              loading={busy === 'cancel'}
              onConfirm={() => act('cancel', `/requests/${request._id}/cancel`, { reason: reason.trim() || undefined }, 'Request cancelled')}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
