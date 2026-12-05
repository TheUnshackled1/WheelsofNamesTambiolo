import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, radius } from '@/theme/colors';

interface Props {
  page: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, totalItems, pageSize = 20, onPageChange }: Props) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * pageSize + 1;
  const end = Math.min(current * pageSize, totalItems);

  return (
    <View style={styles.wrap}>
      <Text style={styles.info}>
        Showing {start}–{end} of {totalItems}
      </Text>

      {totalPages > 1 ? (
        <View style={styles.controls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous page"
            disabled={current <= 1}
            onPress={() => onPageChange(current - 1)}
            style={[styles.btn, current <= 1 && styles.btnDisabled]}
          >
            <Text style={styles.btnText}>← Prev</Text>
          </Pressable>

          <Text style={styles.pageLabel}>
            Page {current} / {totalPages}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next page"
            disabled={current >= totalPages}
            onPress={() => onPageChange(current + 1)}
            style={[styles.btn, current >= totalPages && styles.btnDisabled]}
          >
            <Text style={styles.btnText}>Next →</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 4,
  },
  info: {
    color: colors.smokeLight,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  btn: {
    backgroundColor: colors.bgElevated,
    borderColor: 'rgba(232,149,74,0.35)',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  btnDisabled: {
    opacity: 0.4,
  },
  btnText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  pageLabel: {
    color: colors.ivory,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
});
