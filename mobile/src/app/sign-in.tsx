import { useState } from 'react';
import { Pressable } from 'react-native';

import { MIN_PASSWORD } from '@shared/passwordReset';

import { ForgotPassword } from '@/components/ForgotPassword';
import { Button, Card, Notice, PageHeader, Screen, Split, Text, TextField } from '@/components/ui';
import { signIn, signUp } from '@/lib/store';
import { space } from '@/theme';

const PERKS = [
  'Log every set, rep and kilo',
  'Book CrossFit, Pilates and more',
  'An AI coach that plans your week',
];

export default function SignInScreen() {
  const [signingUp, setSigningUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const [forgot, setForgot] = useState(false);

  async function submit() {
    if (!email.trim() || password.length < MIN_PASSWORD) {
      return setError(`Enter your email, and a password of at least ${MIN_PASSWORD} characters.`);
    }
    setBusy(true);
    setError(null);
    try {
      if (signingUp) {
        const res = await signUp(email.trim(), password);
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) setCheckEmail(true);
      } else {
        // On success the root layout swaps this screen for the app.
        setError(await signIn(email.trim(), password));
      }
    } finally {
      setBusy(false);
    }
  }

  function switchMode(toSignUp: boolean) {
    setSigningUp(toSignUp);
    setError(null);
    setCheckEmail(false);
  }

  if (forgot) {
    return (
      <Screen>
        <ForgotPassword initialEmail={email} onBack={() => setForgot(false)} />
      </Screen>
    );
  }

  if (checkEmail) {
    return (
      <Screen>
        <PageHeader
          eyebrow="One more step"
          title="Check your email"
          description={`We sent a confirmation link to ${email.trim()}. Open it, then come back here and sign in.`}>
          <Button variant="secondary" label="Back to sign in" onPress={() => switchMode(false)} />
        </PageHeader>
      </Screen>
    );
  }

  return (
    <Screen>
      <Split
        main={
          <Card tone="spotlight" style={{ gap: space.md }}>
            <Text variant="eyebrow" color="spotlightFg">
              Gym Tracker
            </Text>
            <Text variant="display" color="spotlightFg">
              {signingUp ? 'Begin your practice.' : 'Welcome back.'}
            </Text>
            {PERKS.map((p) => (
              <Text key={p} color="spotlightFg">{`✓  ${p}`}</Text>
            ))}
          </Card>
        }
        side={
          <Card style={{ gap: space.lg }}>
            <Text variant="title">{signingUp ? 'Create your account' : 'Sign in'}</Text>
            <TextField
              label="Email"
              value={email}
              onChangeText={setEmail}
              inputMode="email"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="username"
            />
            <TextField
              label="Password"
              hint={signingUp ? `At least ${MIN_PASSWORD} characters.` : undefined}
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={() => void submit()}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={signingUp ? 'new-password' : 'current-password'}
              textContentType={signingUp ? 'newPassword' : 'password'}
            />
            {error && <Notice tone="danger">{error}</Notice>}
            <Button
              label={signingUp ? 'Create account' : 'Sign in'}
              busy={busy}
              onPress={() => void submit()}
            />
            {!signingUp && (
              <Button
                variant="ghost"
                label="Forgot password?"
                onPress={() => {
                  setForgot(true);
                  setError(null);
                }}
              />
            )}
            <Pressable role="button" hitSlop={8} onPress={() => switchMode(!signingUp)}>
              <Text color="muted" style={{ textAlign: 'center' }}>
                {signingUp ? 'Already have an account? ' : 'New here? '}
                <Text variant="strong" color="accent">
                  {signingUp ? 'Sign in' : 'Create an account'}
                </Text>
              </Text>
            </Pressable>
          </Card>
        }
      />
    </Screen>
  );
}
