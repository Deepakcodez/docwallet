import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PdfView } from 'react-native-better-pdf';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Tap } from '@/components/tap';
import { Icon } from '@/components/icon';
import { C } from '@/theme';
import { useWallet } from '@/wallet/wallet-context';

/** In-app PDF reader for documents stored in the wallet. */
export default function PdfScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wallet = useWallet();
  const doc = wallet.docs.find((item) => item.id === id);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [error, setError] = useState<string | undefined>();

  if (!doc) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.missing}>
          <Tap onPress={() => router.back()} style={styles.backButton}>
            <View style={styles.backCircle}>
              <Icon name="back" size={20} color={C.text} />
            </View>
          </Tap>
          <Text style={styles.missingText}>This document is no longer in your wallet.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Tap onPress={() => router.back()} style={styles.backButton}>
          <View style={styles.backCircle}>
            <Icon name="back" size={20} color={C.text} />
          </View>
        </Tap>
        <View style={styles.headerBody}>
          <Text style={styles.title} numberOfLines={1}>
            {doc.title}
          </Text>
          {pageCount > 0 ? (
            <Text style={styles.pageLabel}>
              {`Page ${page + 1} of ${pageCount}`}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.viewer}>
        {error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorTitle}>Could not open this PDF</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : (
          <PdfView
            style={styles.pdf}
            source={{ uri: doc.uri }}
            onLoad={({ pageCount: count }) => setPageCount(count)}
            onPageChange={({ page: current }) => setPage(current)}
            onError={(pdfError) => setError(pdfError.message)}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerBody: {
    flex: 1,
  },
  title: {
    color: C.text,
    fontSize: 17,
    fontWeight: '700',
  },
  pageLabel: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
  },
  backButton: {
    height: 50,
    width: 50,
    borderRadius: 100,
  },
  backCircle: {
    padding: 8,
    backgroundColor: C.card,
    width: 50,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 100,
  },
  viewer: {
    flex: 1,
    marginTop: 4,
    backgroundColor: C.bg,
  },
  pdf: {
    flex: 1,
    backgroundColor: C.bg,
  },
  errorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  errorTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: '700',
  },
  errorText: {
    color: C.muted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  missing: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  missingText: {
    color: C.muted,
    fontSize: 15,
    marginTop: 24,
  },
});
