import React, { useId } from 'react';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { LEAVE_TYPES, buildLeaveReason, parseLeaveReason } from './leaveType';

interface Props {
  reason: string;
  setReason: (reason: string) => void;
}

/** Required leave type (Ferie/Feriefridag/Afspadsering) plus optional note, stored together in `reason`. */
const LeaveTypeReasonField: React.FC<Props> = ({ reason, setReason }) => {
  const { type, note } = parseLeaveReason(reason);
  const id = useId();
  return (
    <>
      <div className="space-y-2">
        <Label id={`${id}-label`}>Type af fri *</Label>
        <RadioGroup
          required
          name="leaveType"
          value={type ?? ''}
          onValueChange={(value) => {
            const selected = LEAVE_TYPES.find((lt) => lt === value);
            if (selected) setReason(buildLeaveReason(selected, note));
          }}
          aria-labelledby={`${id}-label`}
          className="grid grid-cols-3 gap-2"
        >
          {LEAVE_TYPES.map((lt) => {
            const active = type === lt;
            return (
              <Label
                key={lt}
                htmlFor={`${id}-${lt}`}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-md border px-2 text-sm font-medium transition-colors focus-within:ring-2 focus-within:ring-ring',
                  active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-foreground hover:bg-accent'
                )}
              >
                <RadioGroupItem id={`${id}-${lt}`} value={lt} className="sr-only" />
                <span>{lt}</span>
              </Label>
            );
          })}
        </RadioGroup>
        {!type && <p className="text-xs text-muted-foreground">Vælg om du søger om ferie, feriefridag eller afspadsering.</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${id}-note`}>Bemærkning (valgfri)</Label>
        <Textarea id={`${id}-note`} disabled={!type} value={note} onChange={(e) => setReason(buildLeaveReason(type, e.target.value))} />
      </div>
    </>
  );
};

export default LeaveTypeReasonField;
