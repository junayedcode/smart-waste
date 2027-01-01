'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Trash2,
  Recycle,
  MapPin,
  ClipboardCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageUploader } from '@/components/shared/image-uploader';
import { EmptyState } from '@/components/shared/states';
import { apiFetch, ApiClientError } from '@/lib/api';
import { formatCurrency, TIME_SLOTS } from '@/lib/format';
import type { Category, PickupRequest, ServiceArea } from '@/lib/types';
import { cn } from '@/lib/utils';

const formSchema = z.object({
  items: z.array(z.object({
    categoryId: z.string().min(1, 'Select a category'),
    estimatedKg: z.number({ error: 'Enter a valid weight' }).positive('Must be greater than 0').max(10000),
    description: z.string().trim().max(500).optional(),
    imageUrl: z.string().optional(),
  })).min(1, 'Select at least one waste category'),
  areaId: z.string().min(1, 'Select an active service area'),
  street: z.string().trim().min(5, 'Enter a complete street address').max(300),
  landmark: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2, 'Enter your city').max(100),
  preferredDate: z.string().min(1, 'Choose a preferred date'),
  preferredTimeSlot: z.enum(TIME_SLOTS),
  instructions: z.string().trim().max(1000).optional(),
  wasteImageUrl: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const STEPS = [
  { title: 'Waste & weight', icon: Recycle, description: 'Choose active categories and estimated kg' },
  { title: 'Pickup details', icon: MapPin, description: 'Location, service area and time slot' },
  { title: 'Review & submit', icon: ClipboardCheck, description: 'Confirm details and estimated fee' },
];

export function PickupRequestForm({ categories, areas }: { categories: Category[]; areas: ServiceArea[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      items: categories.length ? [{ categoryId: categories[0]._id, estimatedKg: 5, description: '', imageUrl: '' }] : [],
      areaId: areas.length ? areas[0]._id : '',
      street: '',
      landmark: '',
      city: areas.length ? areas[0].city : '',
      preferredDate: today,
      preferredTimeSlot: TIME_SLOTS[0],
      instructions: '',
      wasteImageUrl: '',
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'items' });
  const watchedItems = watch('items');
  const watchedArea = watch('areaId');
  const watchedImage = watch('wasteImageUrl');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c._id, c])), [categories]);

  const estimatedFee = useMemo(
    () => watchedItems.reduce((sum, item) => {
      const cat = categoryMap.get(item.categoryId);
      return sum + (Number(item.estimatedKg) || 0) * (cat?.pricePerKg ?? 0);
    }, 0),
    [watchedItems, categoryMap]
  );
  const totalKg = useMemo(
    () => watchedItems.reduce((sum, item) => sum + (Number(item.estimatedKg) || 0), 0),
    [watchedItems]
  );

  function toggleCategory(categoryId: string) {
    const exists = watchedItems.some((i) => i.categoryId === categoryId);
    if (exists) {
      if (watchedItems.length > 1) {
        remove(watchedItems.findIndex((i) => i.categoryId === categoryId));
      } else {
        toast.info('Keep at least one category selected');
      }
    } else {
      append({ categoryId, estimatedKg: 2, description: '', imageUrl: '' });
    }
  }

  async function nextStep() {
    setServerError(null);
    const valid = await trigger(
      step === 0
        ? ['items']
        : ['areaId', 'street', 'landmark', 'city', 'preferredDate', 'preferredTimeSlot', 'instructions']
    );
    if (valid) setStep((s) => Math.min(2, s + 1));
  }

  async function onSubmit(values: FormValues) {
    setSubmitting(true);
    setServerError(null);
    try {
      const created = await apiFetch<PickupRequest>('/requests', {
        method: 'POST',
        body: {
          areaId: values.areaId,
          items: values.items.map((i) => ({
            categoryId: i.categoryId,
            estimatedKg: Number(i.estimatedKg),
            description: i.description?.trim() || undefined,
            imageUrl: i.imageUrl || undefined,
          })),
          address: {
            street: values.street,
            landmark: values.landmark || undefined,
            city: values.city,
          },
          preferredDate: values.preferredDate,
          preferredTimeSlot: values.preferredTimeSlot,
          instructions: values.instructions || undefined,
          wasteImageUrl: values.wasteImageUrl || undefined,
        },
      });
      toast.success(`Request ${created.requestNumber} submitted`);
      router.push(`/dashboard/requests/${created._id}`);
      router.refresh();
    } catch (err) {
      setServerError(err instanceof ApiClientError ? err.message : 'Could not submit your request');
    } finally {
      setSubmitting(false);
    }
  }

  if (!categories.length || !areas.length) {
    return (
      <EmptyState
        title="Pickup booking is not ready yet"
        description="Active waste categories and service areas must be configured by an administrator before new requests can be created."
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      {/* Stepper */}
      <div className="grid gap-3 sm:grid-cols-3">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          const active = i === step;
          const done = i < step;
          return (
            <button
              key={s.title}
              type="button"
              onClick={() => i < step && setStep(i)}
              disabled={i > step}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-4 text-left transition-colors',
                active ? 'border-primary bg-forest-50' : done ? 'border-forest-200 bg-card' : 'border-border bg-card opacity-60'
              )}
            >
              <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', active || done ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                {done ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Step {i + 1}</p>
                <p className="text-sm font-semibold">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.description}</p>
              </div>
            </button>
          );
        })}
      </div>

      {serverError && (
        <div className="rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">{serverError}</div>
      )}

      {/* Step 1: categories & weights */}
      {step === 0 && (
        <Card className="surface-card">
          <CardHeader>
            <CardTitle>Select waste categories</CardTitle>
            <CardDescription>Choose one or more active streams and enter your estimated weight in kilograms.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-2">
              {categories.map((cat) => {
                const selected = watchedItems.some((i) => i.categoryId === cat._id);
                return (
                  <button
                    type="button"
                    key={cat._id}
                    onClick={() => toggleCategory(cat._id)}
                    className={cn(
                      'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors',
                      selected ? 'border-primary bg-forest-50/70' : 'hover:bg-muted/40'
                    )}
                  >
                    <Checkbox checked={selected} className="mt-0.5 pointer-events-none" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{cat.name}</p>
                        <span className="text-xs font-semibold text-primary">{formatCurrency(cat.pricePerKg)}/kg</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{cat.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 border-t pt-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Estimated quantities</h3>
                <Button type="button" variant="outline" size="sm" onClick={() => {
                  const unused = categories.find((c) => !watchedItems.some((i) => i.categoryId === c._id));
                  if (unused) append({ categoryId: unused._id, estimatedKg: 2, description: '', imageUrl: '' });
                  else toast.info('All categories are already selected');
                }}>
                  <Plus className="h-4 w-4" /> Add category
                </Button>
              </div>
              {fields.map((field, index) => {
                const current = watchedItems[index];
                const cat = categoryMap.get(current?.categoryId);
                return (
                  <div key={field.id} className="space-y-3 rounded-xl border bg-muted/20 p-4">
                    <div className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-end">
                      <div className="space-y-1.5">
                        <Label>Category</Label>
                        <Select
                          value={current?.categoryId || ''}
                          onValueChange={(value) => {
                            const duplicate = watchedItems.some((item, itemIndex) => itemIndex !== index && item.categoryId === value);
                            if (duplicate) {
                              toast.error('Each waste category can only be selected once');
                              return;
                            }
                            setValue(`items.${index}.categoryId`, value, { shouldValidate: true, shouldDirty: true });
                          }}
                        >
                          <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                          <SelectContent>
                            {categories.map((c) => (
                              <SelectItem
                                key={c._id}
                                value={c._id}
                                disabled={c._id !== current?.categoryId && watchedItems.some((item, itemIndex) => itemIndex !== index && item.categoryId === c._id)}
                              >
                                {c.name} - {formatCurrency(c.pricePerKg)}/kg
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Estimated kg</Label>
                        <Input type="number" step="0.1" min="0.1" {...register(`items.${index}.estimatedKg`, { valueAsNumber: true })} />
                        {errors.items?.[index]?.estimatedKg && (
                          <p className="text-xs text-destructive">{errors.items[index]?.estimatedKg?.message}</p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="text-sm font-semibold text-forest-800 sm:w-24 sm:text-right">
                          {formatCurrency((Number(current?.estimatedKg) || 0) * (cat?.pricePerKg ?? 0))}
                        </span>
                        <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length === 1} aria-label="Remove category">
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Item description (optional)</Label>
                        <Input placeholder="e.g. Flattened boxes, clean bottles" {...register(`items.${index}.description`)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Item image (optional)</Label>
                        <ImageUploader
                          type="waste"
                          label="Upload item photo"
                          value={watch(`items.${index}.imageUrl`) || ''}
                          onChange={(url) => setValue(`items.${index}.imageUrl`, url, { shouldDirty: true, shouldValidate: true })}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              {errors.items?.root && <p className="text-xs text-destructive">{errors.items.root.message}</p>}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-forest-900 px-5 py-4 text-white">
              <div>
                <p className="text-xs uppercase tracking-wider text-forest-200">Estimated total</p>
                <p className="text-sm text-forest-100">Approx. {totalKg.toFixed(1)} kg · Final fee uses actual collected weight</p>
              </div>
              <p className="font-display text-2xl font-semibold">{formatCurrency(estimatedFee)}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: address & schedule */}
      {step === 1 && (
        <Card className="surface-card">
          <CardHeader>
            <CardTitle>Pickup location & schedule</CardTitle>
            <CardDescription>We only collect within active service areas. Choose a preferred date and time window.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Service area <span className="text-destructive">*</span></Label>
                <Select
                  value={watchedArea}
                  onValueChange={(value) => {
                    setValue('areaId', value, { shouldValidate: true });
                    const area = areas.find((a) => a._id === value);
                    if (area) setValue('city', area.city, { shouldValidate: true });
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Select service area" /></SelectTrigger>
                  <SelectContent>
                    {areas.map((a) => <SelectItem key={a._id} value={a._id}>{a.name} ({a.city})</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.areaId && <p className="text-xs text-destructive">{errors.areaId.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>City <span className="text-destructive">*</span></Label>
                <Input placeholder="City" {...register('city')} />
                {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Street address <span className="text-destructive">*</span></Label>
                <Input placeholder="House, road, area" {...register('street')} />
                {errors.street && <p className="text-xs text-destructive">{errors.street.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Landmark <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Input placeholder="Nearby landmark" {...register('landmark')} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Preferred date <span className="text-destructive">*</span></Label>
                <Input type="date" min={today} {...register('preferredDate')} />
                {errors.preferredDate && <p className="text-xs text-destructive">{errors.preferredDate.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Preferred time slot <span className="text-destructive">*</span></Label>
                <Select
                  value={watch('preferredTimeSlot')}
                  onValueChange={(v) => setValue('preferredTimeSlot', v as FormValues['preferredTimeSlot'], { shouldValidate: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((slot) => <SelectItem key={slot} value={slot}>{slot}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Instructions <span className="font-normal text-muted-foreground">(optional)</span></Label>
              <Textarea placeholder="Access notes, gate code, how items are packed…" {...register('instructions')} />
            </div>

            <ImageUploader
              type="waste"
              label="Photo of your waste (optional)"
              value={watchedImage}
              onChange={(url) => setValue('wasteImageUrl', url)}
            />
          </CardContent>
        </Card>
      )}

      {/* Step 3: review */}
      {step === 2 && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="surface-card lg:col-span-8">
            <CardHeader><CardTitle>Review your request</CardTitle><CardDescription>Prices are saved with your request and will not change later.</CardDescription></CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Materials</h3>
                <div className="mt-2 divide-y rounded-lg border">
                  {watchedItems.map((item, idx) => {
                    const cat = categoryMap.get(item.categoryId);
                    return (
                      <div key={idx} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <div>
                          <p className="font-medium">{cat?.name ?? 'Unknown category'}</p>
                          <p className="text-xs text-muted-foreground">{Number(item.estimatedKg)} kg × {formatCurrency(cat?.pricePerKg ?? 0)}/kg</p>
                        </div>
                        <span className="font-semibold">{formatCurrency(Number(item.estimatedKg) * (cat?.pricePerKg ?? 0))}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pickup address</p>
                  <p className="mt-2 font-medium">{watch('street')}</p>
                  <p className="text-muted-foreground">{watch('city')} · {areas.find((a) => a._id === watchedArea)?.name}</p>
                  {watch('landmark') && <p className="text-muted-foreground">Landmark: {watch('landmark')}</p>}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Schedule</p>
                  <p className="mt-2 font-medium">{watch('preferredDate')}</p>
                  <p className="text-muted-foreground">{watch('preferredTimeSlot')}</p>
                </div>
              </div>
              {watch('instructions') && (
                <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Instructions</p><p className="mt-1 text-sm">{watch('instructions')}</p></div>
              )}
              {watchedImage && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Waste photo</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={watchedImage} alt="Waste to be collected" className="mt-2 h-28 w-40 rounded-lg border object-cover" />
                </div>
              )}
            </CardContent>
          </Card>
          <Card className="surface-card h-fit lg:col-span-4">
            <CardHeader><CardTitle className="text-base">Estimated fee</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="font-display text-3xl font-semibold text-forest-900">{formatCurrency(estimatedFee)}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                This is an estimate based on your entered weights. After collection, the operator records actual weights and the backend calculates your final fee using the saved prices above.
              </p>
              <div className="rounded-lg bg-forest-50 p-3 text-xs text-forest-900">
                You can cancel before collection starts. Payment is only due after verified weighing.
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)} disabled={step === 0 || submitting}>
          <ChevronLeft className="h-4 w-4" /> Back
        </Button>
        {step < 2 ? (
          <Button type="button" onClick={() => void nextStep()}>Continue <ChevronRight className="h-4 w-4" /></Button>
        ) : (
          <Button type="submit" disabled={submitting}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit pickup request
          </Button>
        )}
      </div>
    </form>
  );
}
