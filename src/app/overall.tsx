import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Background } from '@/components/Background';
import { CategoryPieChart } from '@/components/CategoryPieChart';
import { Navbar } from '@/components/Navbar';
import { Pagination } from '@/components/Pagination';
import { SearchInput } from '@/components/SearchInput';
import { WinnersModal } from '@/components/WinnersModal';
import { formatDate, formatTime } from '@/lib/format';
import { filterRecords, paginateItems } from '@/lib/tableQuery';
import { useRaffleStore } from '@/store/useRaffleStore';
import { ballColorFor, colors, fonts, radius } from '@/theme/colors';
import type { Participant, ParticipantCategory } from '@/types';

type Filter = 'All' | ParticipantCategory;

interface OverallEntry extends Participant {
  status: 'In Drum' | 'Overall Only' | 'Winner';
}

export default function OverallScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isSidebar = width >= 768;
  const narrow = width < 560;

  const participants = useRaffleStore((s) => s.participants);
  const winners = useRaffleStore((s) => s.winners);
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showWinners, setShowWinners] = useState(false);

  const entries = useMemo<OverallEntry[]>(() => {
    const active: OverallEntry[] = participants.map((p) => ({
      ...p,
      status: p.category === 'Member' ? 'In Drum' : 'Overall Only',
    }));
    const drawn: OverallEntry[] = winners.map((w) => ({
      id: w.id,
      number: w.number,
      fullName: w.fullName,
      age: w.age,
      category: w.category,
      addedAt: w.addedAt,
      status: 'Winner',
    }));
    return [...active, ...drawn]
      .sort((a, b) => a.number - b.number)
      .map((entry, idx) => ({ ...entry, number: idx + 1 }));
  }, [participants, winners]);

  const memberCount = useMemo(() => entries.filter((e) => e.category === 'Member').length, [entries]);
  const visitorCount = useMemo(() => entries.filter((e) => e.category === 'Visitor').length, [entries]);
  const averageAge = useMemo(() => {
    if (entries.length === 0) return null;
    const sum = entries.reduce((acc, e) => acc + e.age, 0);
    return Math.round((sum / entries.length) * 10) / 10;
  }, [entries]);

  const filtered = useMemo(() => {
    const byCat = filter === 'All' ? entries : entries.filter((e) => e.category === filter);
    return filterRecords(byCat, search, true);
  }, [entries, filter, search]);

  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  const { pageItems: paged, safePage } = useMemo(() => paginateItems(filtered, page, 20), [filtered, page]);

  return (
    <Background>
      <View style={[styles.shell, isSidebar && styles.shellRow]}>
        <Navbar onOpenWinners={() => setShowWinners(true)} />
        <View style={styles.main}>
          <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: 22, paddingBottom: insets.bottom + 32 }]}>
            <View style={styles.container}>
              <Text style={styles.pageTitle}>OVERALL REGISTERED PARTICIPANTS</Text>

              {/* Summary cards */}
              <View style={styles.summaryRow}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{entries.length}</Text>
                  <Text style={styles.summaryLabel}>TOTAL</Text>
                </View>
                <View style={[styles.summaryCard, styles.summaryMember]}>
                  <Text style={[styles.summaryValue, { color: colors.gold }]}>{memberCount}</Text>
                  <Text style={styles.summaryLabel}>MEMBERS</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryValue}>{visitorCount}</Text>
                  <Text style={styles.summaryLabel}>VISITORS</Text>
                </View>
              </View>

              {/* Descriptive Analytics Pie Chart */}
              <CategoryPieChart
                memberCount={memberCount}
                visitorCount={visitorCount}
                winnerCount={winners.length}
                averageAge={averageAge}
              />

              {/* Filter tabs */}
              <View style={styles.filterRow}>
                {(['All', 'Member', 'Visitor'] as const).map((f) => {
                  const active = filter === f;
                  const label = f === 'All' ? `All (${entries.length})` : f === 'Member' ? `Members (${memberCount})` : `Visitors (${visitorCount})`;
                  useEffect(() => {
    setPage(1);
  }, [filter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / 20));
  const safePage = Math.min(page, totalPages);
  const paged = useMemo(() => filtered.slice((safePage - 1) * 20, safePage * 20), [filtered, safePage]);

  return (
                    <Pressable
                      key={f}
                      onPress={() => setFilter(f)}
                      style={[styles.filterBtn, active && styles.filterBtnActive]}
                    >
                      <Text style={[styles.filterText, active && styles.filterTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Search */}
              <SearchInput value={search} onChangeText={setSearch} />

              {/* Overall table */}
              <View style={styles.card}>
                <View style={[styles.row, styles.headerRow]}>
                  <Text style={[styles.th, styles.colNum]}>#</Text>
                  <Text style={[styles.th, styles.colName]}>Full name</Text>
                  <Text style={[styles.th, styles.colAge]}>Age</Text>
                  <Text style={[styles.th, styles.colCat]}>Category</Text>
                  <Text style={[styles.th, styles.colTime]}>{narrow ? 'Time' : 'Time added'}</Text>
                </View>

                {filtered.length === 0 ? (
                  <View style={styles.empty}>
                    <Text style={styles.emptyTitle}>
                      {search.trim().length > 0 ? 'No matching records' : 'No records yet'}
                    </Text>
                    <Text style={styles.emptyText}>
                      {search.trim().length > 0
                        ? 'Try a different name, ball number, age, or category.'
                        : 'Add Members or Visitors in the Registration tab to see them here.'}
                    </Text>
                  </View>
                ) : (
                  paged.map((item, i) => (
                    <View key={`${item.id}-${item.status}`} style={[styles.row, i % 2 === 1 && styles.rowAlt]}>
                      <View style={styles.colNum}>
                        <View style={[styles.ball, { backgroundColor: ballColorFor(item.number) }]}>
                          <Text style={styles.ballText}>{item.number}</Text>
                        </View>
                      </View>
                      <View style={styles.colName}>
                        <Text style={[styles.td, styles.name]}>{item.fullName}</Text>
                        {item.status === 'Winner' ? <Text style={styles.winnerTag}>🏆 Winner</Text> : null}
                      </View>
                      <Text style={[styles.td, styles.colAge]}>{item.age}</Text>
                      <View style={styles.colCat}>
                        <View style={[styles.catBadge, item.category === 'Member' ? styles.catMember : styles.catVisitor]}>
                          <Text style={[styles.catText, item.category === 'Member' ? styles.catMemberText : styles.catVisitorText]}>
                            {item.category}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.colTime}>
                        <Text style={styles.td}>{formatTime(item.addedAt)}</Text>
                        {!narrow ? <Text style={styles.tdSub}>{formatDate(item.addedAt)}</Text> : null}
                      </View>
                    </View>
                  ))
                )}
              </View>

              <Pagination page={safePage} totalItems={filtered.length} pageSize={20} onPageChange={setPage} />
            </View>
          </ScrollView>
        </View>
      </View>

      <WinnersModal visible={showWinners} onClose={() => setShowWinners(false)} />
    </Background>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  shellRow: { flexDirection: 'row' },
  main: { flex: 1 },
  scroll: { paddingHorizontal: 16, flexGrow: 1 },
  container: { width: '100%', maxWidth: 920, alignSelf: 'center', gap: 16 },
  pageTitle: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 24, fontWeight: '700', letterSpacing: 1.5, textAlign: 'center' },
  pageSub: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 13, textAlign: 'center', marginTop: -8 },
  summaryRow: { flexDirection: 'row', gap: 10 },
  summaryCard: {
    flex: 1,
    backgroundColor: 'rgba(43,37,33,0.82)',
    borderColor: 'rgba(232,149,74,0.25)',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 2,
  },
  summaryMember: { borderColor: 'rgba(242,182,109,0.5)' },
  summaryValue: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 24, fontWeight: '700' },
  summaryLabel: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  filterRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, flexWrap: 'wrap' },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(43,37,33,0.85)',
    borderWidth: 1,
    borderColor: colors.smoke,
  },
  filterBtnActive: { backgroundColor: colors.amber, borderColor: colors.gold },
  filterText: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 13, fontWeight: '700' },
  filterTextActive: { color: colors.bgDeep },
  card: {
    backgroundColor: 'rgba(43,37,33,0.82)',
    borderColor: 'rgba(232,149,74,0.25)',
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  headerRow: { backgroundColor: 'rgba(154,78,31,0.55)', paddingVertical: 12 },
  rowAlt: { backgroundColor: 'rgba(58,50,44,0.55)' },
  th: { color: colors.gold, fontFamily: fonts.sans, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  td: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14 },
  tdSub: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 11, marginTop: 2 },
  name: { fontWeight: '600' },
  winnerTag: { color: colors.gold, fontFamily: fonts.sans, fontSize: 11, fontWeight: '700', marginTop: 2 },
  colNum: { width: 34 },
  colName: { flex: 2.2, minWidth: 90 },
  colAge: { width: 40, textAlign: 'center' },
  colCat: { width: 78, alignItems: 'center' },
  colTime: { flex: 1.3, minWidth: 74 },
  ball: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.25)' },
  ballText: { color: colors.bgDeep, fontFamily: fonts.sans, fontWeight: '800', fontSize: 12 },
  catBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
  catMember: { backgroundColor: 'rgba(232,149,74,0.16)', borderColor: 'rgba(232,149,74,0.5)' },
  catVisitor: { backgroundColor: 'rgba(156,149,140,0.14)', borderColor: 'rgba(156,149,140,0.4)' },
  catText: { fontFamily: fonts.sans, fontSize: 11, fontWeight: '700' },
  catMemberText: { color: colors.gold },
  catVisitorText: { color: colors.smokeLight },
  empty: { padding: 32, alignItems: 'center', gap: 6 },
  emptyTitle: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18 },
  emptyText: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center' },
});
