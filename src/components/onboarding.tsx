import { useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../theme';
import { Tap } from './tap';

const STEPS = [
  {
    glyph: '🗂️',
    title: 'All your documents in one place',
    body: 'IDs, passports, bills, PDFs, photos and any other file — one private wallet instead of scattered apps and folders.',
  },
  {
    glyph: '🔒',
    title: 'Stored locally on your device',
    body: 'Every file is copied into DocWallet’s private storage. Nothing is uploaded, and there is no account or cloud.',
  },
  {
    glyph: '📁',
    title: 'Organized the way you think',
    body: 'Prebuilt folders for ID cards, travel, health, finance and more. Rename, move or create your own folders.',
  },
] as const;

/** First-launch intro. One screen, three paged slides, no extra dependencies. */
export function Onboarding({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const last = index === STEPS.length - 1;

  const goNext = () => {
    if (last) {
      onDone();
      return;
    }
    const next = index + 1;
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  return (
    <View
      style={[
        styles.root,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 },
      ]}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <View style={styles.brandDot} />
          <Text style={styles.brandText}>DocWallet</Text>
        </View>
        {!last ? (
          <Tap onPress={onDone}>
            <Text style={styles.skip}>Skip</Text>
          </Tap>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.carousel}>
        {STEPS.map((step) => (
          <View key={step.title} style={[styles.slide, { width }]}>
            <View style={styles.art}>
              <Text style={styles.artGlyph}>{step.glyph}</Text>
            </View>
            <Text style={styles.title}>{step.title}</Text>
            <Text style={styles.body}>{step.body}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {STEPS.map((step, dotIndex) => (
            <View
              key={step.title}
              style={[styles.dot, dotIndex === index && styles.dotActive]}
            />
          ))}
        </View>
        <Tap onPress={goNext} rippleColor="rgba(0, 0, 0, 0.18)" style={styles.cta}>
          <Text style={styles.ctaText}>{last ? 'Get started' : 'Continue'}</Text>
        </Tap>
        <Text style={styles.footnote}>No account. No cloud. Your files stay on this device.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 8,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: C.accent,
  },
  brandText: {
    color: C.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  skip: {
    color: C.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  carousel: {
    flex: 1,
  },
  slide: {
    paddingHorizontal: 28,
    justifyContent: 'center',
  },
  art: {
    alignSelf: 'flex-start',
    width: 118,
    height: 118,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 32,
  },
  artGlyph: {
    fontSize: 54,
  },
  title: {
    color: C.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  body: {
    color: C.muted,
    fontSize: 16,
    lineHeight: 24,
    marginTop: 14,
    maxWidth: 440,
  },
  footer: {
    paddingHorizontal: 24,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.border,
  },
  dotActive: {
    width: 24,
    backgroundColor: C.accent,
  },
  cta: {
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 999,
    backgroundColor: C.accent,
    overflow: 'hidden',
  },
  ctaText: {
    color: C.accentText,
    fontSize: 16,
    fontWeight: '800',
  },
  footnote: {
    color: C.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 14,
  },
});
