import { useState } from 'react';

import { requestPasswordReset } from '@shared/passwordReset';

import { supabase } from '@/lib/supabase';
import { space } from '@/theme';

import { Button, Card, Notice, PageHeader, TextField } from './ui';

/** Asks for an email address and sends a reset link to it. The link opens the website. */
export function ForgotPassword({ initialEmail, onBack }: { initialEmail: string; onBack: () => void }) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!email.trim()) return setError('Enter your account’s email.');
    setBusy(true);
    const problem = await requestPasswordReset(supabase, email.trim());
    setBusy(false);
    setError(problem);
    setSent(!problem);
  }

  const back = <Button variant="secondary" label="Back to sign in" onPress={onBack} />;

  if (sent) {
    return (
      <PageHeader
        eyebrow="Forgot password"
        title="Check your email"
        description={`If ${email.trim()} has an account, a reset link is on its way. It can take a few minutes, and may land in spam. Choose a new password on the page it opens, then come back here and sign in.`}>
        {back}
      </PageHeader>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Forgot password"
        title="Reset it"
        description="Enter your account’s email, and we’ll send you a link to choose a new password."
      />
      <Card style={{ gap: space.lg }}>
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          onSubmitEditing={() => void submit()}
          inputMode="email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="username"
        />
        {error && <Notice tone="danger">{error}</Notice>}
        <Button label="Send reset link" busy={busy} onPress={() => void submit()} />
        {back}
      </Card>
    </>
  );
}
