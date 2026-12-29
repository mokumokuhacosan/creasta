import { useAuth, useSignIn } from '@clerk/expo';
import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';


type MobileNovel = {
  id: string;
  title: string;
  synopsis: string | null;
  targetWordCount: number;
  episodeCount: number;
  createdAt: string;
  updatedAt: string;
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

export default function HomeScreen() {
  const { isLoaded, isSignedIn, signOut, getToken } = useAuth();
  const { signIn, errors, fetchStatus } = useSignIn();
  const colorScheme = useColorScheme();

  const [emailAddress, setEmailAddress] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [message, setMessage] = useState('');
  const [novels, setNovels] = useState<MobileNovel[]>([]);
  const [isLoadingNovels, setIsLoadingNovels] = useState(false);
  const [novelMessage, setNovelMessage] = useState('');

  const isDark = colorScheme === 'dark';
  const isSubmitting = fetchStatus === 'fetching';

  const colors = {
    background: isDark ? '#1b1b1f' : '#fcfcfb',
    text: isDark ? '#e7e5e4' : '#27272a',
    muted: isDark ? '#a8a29e' : '#71717a',
    border: isDark ? '#44403c' : '#d4d4d8',
    inputBackground: isDark ? '#27272a' : '#ffffff',
    buttonBackground: isDark ? '#e7e5e4' : '#27272a',
    buttonText: isDark ? '#27272a' : '#ffffff',
    error: isDark ? '#fca5a5' : '#b91c1c',
  };

  async function finishSignIn() {
    await signIn.finalize({
      navigate: ({ session }) => {
        if (session?.currentTask) {
          setMessage('追加の確認が必要だよ。');
        }
      },
    });
  }

  async function handleSignIn() {
    const trimmedEmailAddress = emailAddress.trim();

    if (!trimmedEmailAddress || !password) {
      setMessage('メールアドレスとパスワードを入力してね。');
      return;
    }

    setMessage('');

    const { error } = await signIn.password({
      emailAddress: trimmedEmailAddress,
      password,
    });

    if (error) {
      setMessage('ログインできなかったよ。入力内容を確認してね。');
      return;
    }

    if (
      signIn.status === 'needs_second_factor' ||
      signIn.status === 'needs_client_trust'
    ) {
      const emailCodeFactor = signIn.supportedSecondFactors.find(
        (factor) => factor.strategy === 'email_code',
      );

      if (!emailCodeFactor) {
        setMessage('このアカウントでは、メールでの本人確認を使えないよ。');
        return;
      }

      const { error: sendError } = await signIn.mfa.sendEmailCode();

      if (sendError) {
        setMessage('確認コードを送れなかったよ。もう一度試してね。');
        return;
      }

      setShowCode(true);
      setMessage('メールへ確認コードを送ったよ。');
      return;
    }

    if (signIn.status === 'complete') {
      await finishSignIn();
      return;
    }

    setMessage('ログインを完了できなかったよ。もう一度試してね。');
  }

  async function handleVerifyCode() {
    if (!code.trim()) {
      setMessage('確認コードを入力してね。');
      return;
    }

    setMessage('');

    const { error } = await signIn.mfa.verifyEmailCode({
      code: code.trim(),
    });

    if (error) {
      setMessage('確認コードが合っていないか、期限が切れているよ。');
      return;
    }

    if (signIn.status === 'complete') {
      await finishSignIn();
      return;
    }

    setMessage('本人確認を完了できなかったよ。もう一度試してね。');
  }

  async function handleResendCode() {
    const { error } = await signIn.mfa.sendEmailCode();

    if (error) {
      setMessage('確認コードを再送できなかったよ。');
      return;
    }

    setMessage('確認コードを再送したよ。');
  }

  function handleStartOver() {
    signIn.reset();
    setCode('');
    setShowCode(false);
    setMessage('');
  }

  async function loadNovels() {
    if (!apiBaseUrl) {
      setNovelMessage('接続先が設定されていないよ。');
      return;
    }

    setIsLoadingNovels(true);
    setNovelMessage('');

    try {
      const token = await getToken();

      if (!token) {
        setNovelMessage('ログイン証明を取得できなかったよ。');
        return;
      }

      const response = await fetch(`${apiBaseUrl}/api/mobile/novels`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-Tunnel-Skip-AntiPhishing-Page': 'true',
        },
      });

      const responseText = await response.text();
      let data: unknown;

      try {
        data = JSON.parse(responseText);
      } catch {
        setNovelMessage(
          `APIからJSONではない返事が来たよ。状態は${response.status}だよ。先頭は ${responseText.slice(0, 120)}`,
        );
        return;
      }

      if (!response.ok) {
        const errorMessage =
          typeof data === 'object' &&
            data !== null &&
            'error' in data &&
            typeof data.error === 'string'
            ? data.error
            : '作品一覧を取得できなかったよ。';

        setNovelMessage(`${errorMessage} 状態は${response.status}だよ。`);
        return;
      }

      const novelList =
        typeof data === 'object' &&
          data !== null &&
          'novels' in data &&
          Array.isArray(data.novels)
          ? data.novels
          : [];

      setNovels(novelList as MobileNovel[]);
    } catch (error) {
      const detail =
        error instanceof Error ? `${error.name}: ${error.message}` : '不明なエラー';

      setNovelMessage(`接続先 ${apiBaseUrl} へ届かなかったよ。${detail}`);
    } finally {
      setIsLoadingNovels(false);
    }
  }

  useEffect(() => {
    if (isSignedIn) {
      loadNovels();
    }
  }, [isSignedIn]);

  if (!isLoaded) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>creasta</Text>
        <Text style={{ color: colors.muted }}>ログイン状態を確認中だよ。</Text>
      </SafeAreaView>
    );
  }

  if (isSignedIn) {
    return (
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.form}>
          <Text style={[styles.title, { color: colors.text }]}>作品一覧</Text>

          {isLoadingNovels ? (
            <Text style={{ color: colors.muted }}>作品を読み込み中だよ。</Text>
          ) : novelMessage ? (
            <Text style={{ color: colors.error }}>{novelMessage}</Text>
          ) : novels.length === 0 ? (
            <Text style={{ color: colors.muted }}>作品はまだないよ。</Text>
          ) : (
            novels.map((novel) => (
              <View
                key={novel.id}
                style={[
                  styles.novelCard,
                  {
                    backgroundColor: colors.inputBackground,
                    borderColor: colors.border,
                  },
                ]}>
                <Text style={[styles.novelTitle, { color: colors.text }]}>
                  {novel.title}
                </Text>
                <Text style={{ color: colors.muted }}>
                  {novel.episodeCount}話・目標{novel.targetWordCount}字
                </Text>
                {novel.synopsis ? (
                  <Text style={{ color: colors.text }}>{novel.synopsis}</Text>
                ) : null}
              </View>
            ))
          )}

          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.buttonBackground },
              isLoadingNovels && styles.buttonDisabled,
            ]}
            onPress={loadNovels}
            disabled={isLoadingNovels}>
            <Text style={[styles.buttonText, { color: colors.buttonText }]}>
              {isLoadingNovels ? '読み込み中' : '再読み込み'}
            </Text>
          </Pressable>

          <Pressable style={styles.secondaryButton} onPress={() => signOut()}>
            <Text style={{ color: colors.text }}>ログアウト</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  if (showCode) {
    return (
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text style={[styles.title, { color: colors.text }]}>本人確認</Text>
          <Text style={{ color: colors.muted }}>
            メールへ送った確認コードを入力してね。
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>確認コード</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={code}
            onChangeText={setCode}
            autoCapitalize="none"
            autoComplete="one-time-code"
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            placeholder="確認コード"
            placeholderTextColor={colors.muted}
          />
          {errors.fields.code && (
            <Text style={{ color: colors.error }}>
              {errors.fields.code.message}
            </Text>
          )}

          {message ? (
            <Text style={{ color: colors.muted }}>{message}</Text>
          ) : null}

          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.buttonBackground },
              isSubmitting && styles.buttonDisabled,
            ]}
            onPress={handleVerifyCode}
            disabled={isSubmitting}>
            <Text style={[styles.buttonText, { color: colors.buttonText }]}>
              {isSubmitting ? '確認中' : '確認する'}
            </Text>
          </Pressable>

          <Pressable style={styles.secondaryButton} onPress={handleResendCode}>
            <Text style={{ color: colors.text }}>コードを再送する</Text>
          </Pressable>

          <Pressable style={styles.secondaryButton} onPress={handleStartOver}>
            <Text style={{ color: colors.text }}>最初からやり直す</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <Text style={[styles.title, { color: colors.text }]}>creasta</Text>
        <Text style={{ color: colors.muted }}>
          ブラウザ版と同じアカウントでログインしてね。
        </Text>

        <Text style={[styles.label, { color: colors.text }]}>
          メールアドレス
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          value={emailAddress}
          onChangeText={setEmailAddress}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="メールアドレス"
          placeholderTextColor={colors.muted}
        />
        {errors.fields.identifier && (
          <Text style={{ color: colors.error }}>
            {errors.fields.identifier.message}
          </Text>
        )}

        <Text style={[styles.label, { color: colors.text }]}>パスワード</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.inputBackground,
              borderColor: colors.border,
              color: colors.text,
            },
          ]}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="password"
          secureTextEntry
          textContentType="password"
          placeholder="パスワード"
          placeholderTextColor={colors.muted}
        />
        {errors.fields.password && (
          <Text style={{ color: colors.error }}>
            {errors.fields.password.message}
          </Text>
        )}

        {message ? <Text style={{ color: colors.error }}>{message}</Text> : null}

        <Pressable
          style={[
            styles.button,
            { backgroundColor: colors.buttonBackground },
            isSubmitting && styles.buttonDisabled,
          ]}
          onPress={handleSignIn}
          disabled={isSubmitting}>
          <Text style={[styles.buttonText, { color: colors.buttonText }]}>
            {isSubmitting ? 'ログイン中' : 'ログイン'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    gap: 12,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
  },
  form: {
    gap: 12,
    width: '100%',
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  button: {
    alignItems: 'center',
    borderRadius: 8,
    marginTop: 16,
    paddingVertical: 14,
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  novelCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 16,
    gap: 8,
  },
  novelTitle: {
    fontSize: 20,
    fontWeight: '700',
  },

});