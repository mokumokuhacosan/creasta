import AsyncStorage from '@react-native-async-storage/async-storage';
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

type EpisodeDraft = {
  episodeNumber: string;
  title: string;
  content: string;
  updatedAt: string;
};

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

function draftKey(novelId: string) {
  return `creasta-episode-draft:${novelId}`;
}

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
  const [selectedNovel, setSelectedNovel] = useState<MobileNovel | null>(null);
  const [episodeNumber, setEpisodeNumber] = useState('1');
  const [episodeTitle, setEpisodeTitle] = useState('');
  const [episodeContent, setEpisodeContent] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [isSavingEpisode, setIsSavingEpisode] = useState(false);
  const [needsOverwrite, setNeedsOverwrite] = useState(false);
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);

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
          setMessage('追加の確認が必要です。');
        }
      },
    });
  }

  async function handleSignIn() {
    const trimmedEmailAddress = emailAddress.trim();

    if (!trimmedEmailAddress || !password) {
      setMessage('メールアドレスとパスワードを入力してください。');
      return;
    }

    setMessage('');

    const { error } = await signIn.password({
      emailAddress: trimmedEmailAddress,
      password,
    });

    if (error) {
      setMessage('ログインできませんでした。入力内容を確認してください。');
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
        setMessage('このアカウントでは、メールでの本人確認を利用できません。');
        return;
      }

      const { error: sendError } = await signIn.mfa.sendEmailCode();

      if (sendError) {
        setMessage('確認コードを送信できませんでした。再度お試しください。');
        return;
      }

      setShowCode(true);
      setMessage('確認コードを送信しました。');
      return;
    }

    if (signIn.status === 'complete') {
      await finishSignIn();
      return;
    }

    setMessage('ログインを完了できませんでした。再度お試しください。');
  }

  async function handleVerifyCode() {
    if (!code.trim()) {
      setMessage('確認コードを入力してください。');
      return;
    }

    setMessage('');

    const { error } = await signIn.mfa.verifyEmailCode({
      code: code.trim(),
    });

    if (error) {
      setMessage('確認コードが正しくないか、有効期限が切れています。');
      return;
    }

    if (signIn.status === 'complete') {
      await finishSignIn();
      return;
    }

    setMessage('本人確認を完了できませんでした。再度お試しください。');
  }

  async function handleResendCode() {
    const { error } = await signIn.mfa.sendEmailCode();

    if (error) {
      setMessage('確認コードを再送できませんでした。');
      return;
    }

    setMessage('確認コードを再送しました。');
  }

  function handleStartOver() {
    signIn.reset();
    setCode('');
    setShowCode(false);
    setMessage('');
  }

  async function loadNovels() {
    if (!apiBaseUrl) {
      setNovelMessage('接続先が設定されていません。');
      return;
    }

    setIsLoadingNovels(true);
    setNovelMessage('');

    try {
      const token = await getToken();

      if (!token) {
        setNovelMessage('ログイン証明を取得できませんでした。');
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
          `APIからJSONではない応答が返りました。ステータスは${response.status}です。`,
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
            : '作品一覧を取得できませんでした。';

        setNovelMessage(`${errorMessage} ステータスは${response.status}です。`);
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

      setNovelMessage(`接続先へ接続できませんでした。${detail}`);
    } finally {
      setIsLoadingNovels(false);
    }
  }

  useEffect(() => {
    if (isSignedIn) {
      loadNovels();
    }
  }, [isSignedIn]);

  async function selectNovel(novel: MobileNovel) {
    setSelectedNovel(novel);
    setIsDraftLoaded(false);
    setSaveMessage('');
    setNeedsOverwrite(false);

    try {
      const storedDraft = await AsyncStorage.getItem(draftKey(novel.id));

      if (storedDraft) {
        const draft = JSON.parse(storedDraft) as EpisodeDraft;
        setEpisodeNumber(draft.episodeNumber);
        setEpisodeTitle(draft.title);
        setEpisodeContent(draft.content);
        setSaveMessage('端末に保存された下書きを復元しました。');
      } else {
        setEpisodeNumber(String(novel.episodeCount + 1));
        setEpisodeTitle('');
        setEpisodeContent('');
      }
    } catch {
      setEpisodeNumber(String(novel.episodeCount + 1));
      setEpisodeTitle('');
      setEpisodeContent('');
      setSaveMessage('下書きを読み込めませんでした。');
    } finally {
      setIsDraftLoaded(true);
    }
  }

  useEffect(() => {
    if (!selectedNovel || !isDraftLoaded) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        if (!episodeTitle && !episodeContent) {
          await AsyncStorage.removeItem(draftKey(selectedNovel.id));
          return;
        }

        const draft: EpisodeDraft = {
          episodeNumber,
          title: episodeTitle,
          content: episodeContent,
          updatedAt: new Date().toISOString(),
        };

        await AsyncStorage.setItem(
          draftKey(selectedNovel.id),
          JSON.stringify(draft),
        );
      } catch {
        setSaveMessage('下書きを端末へ保存できませんでした。');
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [selectedNovel, isDraftLoaded, episodeNumber, episodeTitle, episodeContent]);

  async function saveEpisode(confirmOverwrite = false) {
    if (!selectedNovel || !apiBaseUrl) {
      setSaveMessage('保存先の作品または接続先が選択されていません。');
      return;
    }

    const parsedEpisodeNumber = Number(episodeNumber);

    if (!Number.isInteger(parsedEpisodeNumber) || parsedEpisodeNumber < 1) {
      setSaveMessage('話数は1以上の整数で入力してください。');
      return;
    }

    if (!episodeTitle.trim() || !episodeContent.trim()) {
      setSaveMessage('題名と本文を入力してください。');
      return;
    }

    setIsSavingEpisode(true);
    setSaveMessage('');

    try {
      const token = await getToken();

      if (!token) {
        setSaveMessage('ログイン証明を取得できませんでした。');
        return;
      }

      const response = await fetch(`${apiBaseUrl}/api/mobile/episodes`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          'X-Tunnel-Skip-AntiPhishing-Page': 'true',
        },
        body: JSON.stringify({
          novelId: selectedNovel.id,
          episodeNumber: parsedEpisodeNumber,
          title: episodeTitle.trim(),
          content: episodeContent,
          confirmOverwrite,
        }),
      });

      const responseText = await response.text();
      let data: unknown;

      try {
        data = JSON.parse(responseText);
      } catch {
        setSaveMessage(
          `APIからJSONではない応答が返りました。ステータスは${response.status}です。`,
        );
        return;
      }

      if (response.status === 409) {
        setNeedsOverwrite(true);
        setSaveMessage('同じ話数がすでに存在します。上書きするか確認してください。');
        return;
      }

      if (!response.ok) {
        const errorMessage =
          typeof data === 'object' &&
          data !== null &&
          'error' in data &&
          typeof data.error === 'string'
            ? data.error
            : '話を保存できませんでした。';

        setSaveMessage(`${errorMessage} ステータスは${response.status}です。`);
        return;
      }

      await AsyncStorage.removeItem(draftKey(selectedNovel.id));
      setNeedsOverwrite(false);
      setSaveMessage('保存しました。ブラウザ版でも確認してください。');
    } catch (error) {
      const detail =
        error instanceof Error ? `${error.name}: ${error.message}` : '不明なエラー';

      setSaveMessage(`接続先へ接続できませんでした。${detail}`);
    } finally {
      setIsSavingEpisode(false);
    }
  }

  if (!isLoaded) {
    return (
      <SafeAreaView
        style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>creasta</Text>
        <Text style={{ color: colors.muted }}>ログイン状態を確認しています。</Text>
      </SafeAreaView>
    );
  }

  if (isSignedIn && selectedNovel) {
    return (
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.form}>
          <Text style={[styles.title, { color: colors.text }]}>
            {selectedNovel.title}
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>話数</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={episodeNumber}
            onChangeText={setEpisodeNumber}
            keyboardType="number-pad"
          />

          <Text style={[styles.label, { color: colors.text }]}>題名</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={episodeTitle}
            onChangeText={setEpisodeTitle}
            placeholder="話の題名"
            placeholderTextColor={colors.muted}
          />

          <Text style={[styles.label, { color: colors.text }]}>本文</Text>
          <TextInput
            style={[
              styles.input,
              styles.textarea,
              {
                backgroundColor: colors.inputBackground,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
            value={episodeContent}
            onChangeText={setEpisodeContent}
            multiline
            textAlignVertical="top"
            placeholder="本文を入力してください"
            placeholderTextColor={colors.muted}
          />

          {saveMessage ? (
            <Text style={{ color: colors.muted }}>{saveMessage}</Text>
          ) : null}

          <Pressable
            style={[
              styles.button,
              { backgroundColor: colors.buttonBackground },
              isSavingEpisode && styles.buttonDisabled,
            ]}
            onPress={() => saveEpisode()}
            disabled={isSavingEpisode}>
            <Text style={[styles.buttonText, { color: colors.buttonText }]}>
              {isSavingEpisode ? '保存中' : '保存する'}
            </Text>
          </Pressable>

          {needsOverwrite ? (
            <Pressable
              style={[
                styles.button,
                { backgroundColor: colors.buttonBackground },
                isSavingEpisode && styles.buttonDisabled,
              ]}
              onPress={() => saveEpisode(true)}
              disabled={isSavingEpisode}>
              <Text style={[styles.buttonText, { color: colors.buttonText }]}>
                上書きして保存する
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            style={styles.secondaryButton}
            onPress={() => {
              setSelectedNovel(null);
              setIsDraftLoaded(false);
              loadNovels();
            }}>
            <Text style={{ color: colors.text }}>作品一覧へ戻る</Text>
          </Pressable>
        </View>
      </ScrollView>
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
            <Text style={{ color: colors.muted }}>作品を読み込み中です。</Text>
          ) : novelMessage ? (
            <Text style={{ color: colors.error }}>{novelMessage}</Text>
          ) : novels.length === 0 ? (
            <Text style={{ color: colors.muted }}>作品はまだありません。</Text>
          ) : (
            novels.map((novel) => (
              <Pressable
                key={novel.id}
                onPress={() => selectNovel(novel)}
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
              </Pressable>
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
            メールへ送信した確認コードを入力してください。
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
          ブラウザ版と同じアカウントでログインしてください。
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
  textarea: {
    minHeight: 240,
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