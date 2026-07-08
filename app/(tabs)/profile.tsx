import { theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signIn, signUp, signOut } = useAuth();

  const [mode, setMode]         = useState<'signIn' | 'signUp'>('signIn');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const error = mode === 'signIn'
      ? await signIn(email.trim(), password)
      : await signUp(email.trim(), password);
    if (error) setErrorMsg(error);
    setLoading(false);
  };

  const switchMode = () => {
    setMode((m) => (m === 'signIn' ? 'signUp' : 'signIn'));
    setErrorMsg(null);
  };

  // ── Connecté ──────────────────────────────────────────────────────────────
  if (user) {
    return (
      <View style={[s.screen, { paddingTop: insets.top }]}>
        <View style={s.profileContent}>
          <View style={s.avatar}>
            <FontAwesome name="user" size={28} color={theme.colors.accent} />
          </View>
          <Text style={s.emailText}>{user.email}</Text>
          <Text style={s.memberLabel}>Member</Text>
        </View>
        <Pressable style={[s.signOutBtn, { marginBottom: insets.bottom + theme.space.xl }]} onPress={signOut}>
          <Text style={s.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    );
  }

  // ── Non connecté : formulaire ──────────────────────────────────────────────
  return (
    <KeyboardAvoidingView
      style={s.kav}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[s.form, { paddingTop: insets.top + theme.space.xl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.formTitle}>
          {mode === 'signIn' ? 'Welcome back' : 'Create account'}
        </Text>
        <Text style={s.formSub}>
          {mode === 'signIn'
            ? 'Sign in to save your favorites.'
            : 'Join FUEL to save and track your meals.'}
        </Text>

        <TextInput
          style={s.input}
          placeholder="Email"
          placeholderTextColor={theme.colors.textSecondary}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          keyboardAppearance="dark"
        />
        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor={theme.colors.textSecondary}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
          keyboardAppearance="dark"
        />

        {errorMsg ? <Text style={s.error}>{errorMsg}</Text> : null}

        <Pressable
          style={[s.submitBtn, loading && s.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color={theme.colors.bg} />
            : <Text style={s.submitText}>{mode === 'signIn' ? 'Sign in' : 'Sign up'}</Text>
          }
        </Pressable>

        <Pressable onPress={switchMode} style={s.toggleWrap}>
          <Text style={s.toggleText}>
            {mode === 'signIn' ? "Don't have an account? " : 'Already have an account? '}
            <Text style={s.toggleLink}>
              {mode === 'signIn' ? 'Sign up' : 'Sign in'}
            </Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  kav:    { flex: 1, backgroundColor: theme.colors.bg },
  screen: { flex: 1, backgroundColor: theme.colors.bg, paddingHorizontal: theme.space.lg },

  // ── Profil connecté
  profileContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.space.md,
  },
  emailText:   { fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary },
  memberLabel: { fontSize: 13, color: theme.colors.textSecondary },
  signOutBtn: {
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    borderRadius: theme.radius.card,
    paddingVertical: 16,
    alignItems: 'center',
    marginHorizontal: theme.space.lg,
  },
  signOutText: { fontSize: 15, fontWeight: '700', color: theme.colors.accent },

  // ── Formulaire
  form: {
    flexGrow: 1,
    paddingHorizontal: theme.space.lg,
    paddingBottom: theme.space.xxl,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.textPrimary,
    marginBottom: theme.space.sm,
  },
  formSub: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.space.xl,
    lineHeight: 20,
  },
  input: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.btn,
    borderWidth: 1,
    borderColor: theme.colors.border,
    color: theme.colors.textPrimary,
    fontSize: 15,
    paddingHorizontal: theme.space.lg,
    paddingVertical: 14,
    marginBottom: theme.space.md,
  },
  error: {
    color: '#FF4444',
    fontSize: 13,
    fontWeight: '500',
    marginBottom: theme.space.md,
  },
  submitBtn: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radius.card,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: theme.space.lg,
    marginTop: theme.space.xs,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitText: { fontSize: 16, fontWeight: '800', color: theme.colors.bg },

  toggleWrap: { alignItems: 'center', paddingVertical: theme.space.sm },
  toggleText: { fontSize: 14, color: theme.colors.textSecondary },
  toggleLink: { color: theme.colors.accent, fontWeight: '700' },
});
