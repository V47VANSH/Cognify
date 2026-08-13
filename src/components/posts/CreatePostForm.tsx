'use client';

import { useState, type FormEvent } from 'react';
import { api, ApiRequestError } from '@/lib/api/client';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { FormError } from '@/components/ui/Feedback';
import type { AccessLevel, PostType } from '@/lib/models/Post';
import type { PostSummary } from '@/lib/types';

const MAX_SAMPLE_BYTES = 2 * 1024 * 1024;

/** Reads a file into a data URL so it can be sent as JSON. */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected file'));
    reader.readAsDataURL(file);
  });
}

export interface CreatePostFormProps {
  onCreated: (post: PostSummary) => void;
  onCancel?: () => void;
}

export function CreatePostForm({ onCreated, onCancel }: CreatePostFormProps) {
  const [type, setType] = useState<PostType | ''>('');
  const [heading, setHeading] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('');
  const [accessLevel, setAccessLevel] = useState<AccessLevel>('public');
  const [dataLink, setDataLink] = useState('');
  const [sample, setSample] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isAnnouncement = type === 'announcement';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!type) return;

    setError(null);
    setSubmitting(true);

    try {
      let dataSample: string | null = null;
      if (sample) {
        if (sample.size > MAX_SAMPLE_BYTES) {
          throw new Error('Sample file must be smaller than 2 MB');
        }
        dataSample = await readAsDataUrl(sample);
      }

      const { post } = await api.createPost({
        heading,
        content,
        type,
        tags,
        ...(isAnnouncement ? { accessLevel, dataLink } : {}),
        dataSample,
      });

      // Reset so the form is reusable without a remount.
      setType('');
      setHeading('');
      setContent('');
      setTags('');
      setAccessLevel('public');
      setDataLink('');
      setSample(null);

      onCreated(post);
    } catch (caught) {
      setError(
        caught instanceof ApiRequestError || caught instanceof Error
          ? caught.message
          : 'Something went wrong',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Select
        label="What are you posting?"
        value={type}
        onChange={(event) => setType(event.target.value as PostType | '')}
        required
      >
        <option value="">Choose one…</option>
        <option value="announcement">A dataset I want to share</option>
        <option value="request">A request for data I need</option>
      </Select>

      {type && (
        <>
          <Input
            label="Title"
            value={heading}
            onChange={(event) => setHeading(event.target.value)}
            placeholder={
              isAnnouncement
                ? 'e.g. Delhi air quality, 2019–2024'
                : 'e.g. Looking for rainfall data'
            }
            maxLength={200}
            required
          />

          <Textarea
            label={isAnnouncement ? 'Description' : 'What do you need?'}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            hint={
              isAnnouncement
                ? 'Describe what the dataset contains, how it was collected, and any caveats.'
                : 'Explain the data you are looking for and what you plan to use it for.'
            }
            maxLength={5000}
            required
          />

          <Input
            label="Topics"
            value={tags}
            onChange={(event) => setTags(event.target.value)}
            placeholder="climate, air quality, india"
            hint="Comma separated. These power search and appear in other people's feeds."
            required
          />

          {isAnnouncement && (
            <>
              <Input
                label="Dataset link"
                type="url"
                value={dataLink}
                onChange={(event) => setDataLink(event.target.value)}
                placeholder="https://…"
                hint="Where the data actually lives. Restricted links stay hidden until you approve a request."
                required
              />

              <Select
                label="Who can open the link?"
                value={accessLevel}
                onChange={(event) => setAccessLevel(event.target.value as AccessLevel)}
              >
                <option value="public">Anyone on Cognify</option>
                <option value="restricted">Only people I approve</option>
              </Select>

              <div className="space-y-1.5">
                <label htmlFor="data-sample" className="block text-sm font-medium">
                  Sample preview <span className="text-muted-foreground">(optional)</span>
                </label>
                <input
                  id="data-sample"
                  type="file"
                  onChange={(event) => setSample(event.target.files?.[0] ?? null)}
                  className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  An image or small file that shows what the data looks like. Max 2 MB.
                </p>
              </div>
            </>
          )}

          <FormError message={error} />

          <div className="flex items-center gap-3">
            <Button type="submit" loading={submitting}>
              Publish
            </Button>
            {onCancel && (
              <Button type="button" variant="ghost" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </>
      )}
    </form>
  );
}
