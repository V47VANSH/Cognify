'use client';

import { useState } from 'react';
import { api, ApiRequestError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Field';
import { FormError } from '@/components/ui/Feedback';
import type { RequestStatus } from '@/lib/models/AccessRequest';

export interface RequestAccessDialogProps {
  postId: string;
  /** Existing request status, if the viewer has already asked. */
  status: RequestStatus | null;
  onRequested: (status: RequestStatus) => void;
}

const STATUS_LABEL: Record<RequestStatus, string> = {
  pending: 'Access requested — awaiting a decision',
  accepted: 'Access granted',
  rejected: 'Access request declined',
};

export function RequestAccessDialog({ postId, status, onRequested }: RequestAccessDialogProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (status) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {STATUS_LABEL[status]}
      </p>
    );
  }

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const { request } = await api.createRequest(postId, message);
      setOpen(false);
      setMessage('');
      onRequested(request.status);
    } catch (caught) {
      setError(caught instanceof ApiRequestError ? caught.message : 'Could not send the request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>Request access</Button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Request access"
        description="Tell the author who you are and how you intend to use the data. A specific request is far more likely to be approved."
      >
        <div className="space-y-4">
          <Textarea
            label="Message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="I'm a final-year student researching urban air quality and would like to…"
            maxLength={1000}
            required
          />
          <FormError message={error} />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} loading={submitting} disabled={!message.trim()}>
              Send request
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
