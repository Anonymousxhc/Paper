'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';

export default function AdminAnnouncements() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sendTelegram, setSendTelegram] = useState(true);
  const [showInApp, setShowInApp] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: async () =>
      (
        await api.post('/admin/announcements', {
          title,
          body,
          sendTelegram,
          showInApp,
        })
      ).data,
    onSuccess: () => {
      setTitle('');
      setBody('');
      setMsg('Announcement sent.');
    },
    onError: (e) => setMsg((e as Error).message),
  });

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-bold">Announcements</h1>
      <Card className="max-w-2xl p-5">
        <div className="space-y-3">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div>
            <label className="mb-1 block text-xs font-medium">Body</label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-md border border-kite-border bg-white px-3 py-2 text-sm outline-none focus:border-kite-blue focus:ring-2 focus:ring-kite-blue-soft"
            />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sendTelegram}
                onChange={(e) => setSendTelegram(e.target.checked)}
              />
              Send to verified Telegram users
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={showInApp}
                onChange={(e) => setShowInApp(e.target.checked)}
              />
              Show in-app banner
            </label>
          </div>
          <Button onClick={() => send.mutate()} loading={send.isPending}>
            Send announcement
          </Button>
          {msg && <div className="text-sm text-kite-green">{msg}</div>}
        </div>
      </Card>
    </div>
  );
}
