'use client';

// Env Template Maker — strips values from .env to produce a .env.example.
// Everything runs locally in the browser using plain string parsing.

import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DropZone, downloadBlob, copyWithFeedback, PrivacyStrip } from '@/components/instant/instant-kit';
import { useToolSettings } from '@/hooks/use-tool-settings';

const DEFAULTS = { keepQuotes: true };

export function DotenvTemplateTool() {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [settings, set] = useToolSettings('dotenv-template', DEFAULTS);

  const blankValues = useCallback(
    (text: string) => {
      const lines = text.split(/\r?\n/);
      const result = lines.map((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) return line;
        const eqIndex = line.indexOf('=');
        if (eqIndex === -1) return line;
        const key = line.slice(0, eqIndex + 1);
        const rest = line.slice(eqIndex + 1);
        const quote = settings.keepQuotes && (rest.trimStart().startsWith('"') || rest.trimStart().startsWith("'")) ? rest.trimStart()[0] : '';
        return quote ? `${key}${quote}${quote}` : `${key}`;
      });
      return result.join('\n');
    },
    [settings.keepQuotes]
  );

  const run = useCallback(() => {
    if (!input.trim()) {
      toast.error('Paste or drop a .env file first.');
      return;
    }
    const generated = blankValues(input);
    setOutput(generated);
    if (!generated.trim()) toast.error('No valid env lines found.');
  }, [input, blankValues]);

  const handleFiles = useCallback(
    (files: File[]) => {
      const file = files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        setInput(text);
        setOutput(blankValues(text));
        toast.success('File loaded — template generated.');
      };
      reader.readAsText(file);
    },
    [blankValues]
  );

  const download = useCallback(() => {
    if (!output) {
      toast.error('Generate a template first.');
      return;
    }
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, '.env.example');
  }, [output]);

  return (
    <div className="space-y-4">
      <PrivacyStrip detail="All parsing happens in this tab — your env values never leave your device." />

      <div className="space-y-2">
        <Label htmlFor="env-input">Your .env content</Label>
        <Textarea
          id="env-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="DB_HOST=localhost\nDB_USER=admin\nAPI_KEY=secret123"
          className="min-h-40 font-mono text-sm"
        />
      </div>

      <DropZone onFiles={handleFiles} title="Drop .env file here" hint="or click to browse" accept=".env,text/plain" multiple={false} />

      <div className="flex flex-wrap gap-2">
        <Button onClick={run} className="min-h-11 flex-1 sm:flex-none">Generate Template</Button>
        <Button variant="outline" onClick={() => { setInput(''); setOutput(''); }} className="min-h-11 flex-1 sm:flex-none">Clear</Button>
      </div>

      {output && (
        <div className="space-y-2">
          <Label htmlFor="env-output">.env.example preview</Label>
          <div className="flex items-start gap-2">
            <Textarea
              id="env-output"
              readOnly
              value={output}
              className="min-h-40 flex-1 font-mono text-sm"
            />
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" className="min-h-11" onClick={() => copyWithFeedback(output)}>Copy</Button>
              <Button variant="outline" size="sm" className="min-h-11" onClick={download}>Download</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
