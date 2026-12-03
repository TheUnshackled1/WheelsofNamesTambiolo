import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { formatDate, formatTime } from '@/lib/format';
import { ballColorFor, colors, fonts, radius } from '@/theme/colors';
import type { Participant } from '@/types';

interface Props {
  participants: Participant[];
  editingId: string | null;
  onEdit: (p: Participant) => void;
  onDelete: (p: Participant) => void;
}

export function ParticipantTable({ participants, editingId, onEdit, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const narrow = width < 560;

  return (
    <View style={styles.card}>
      <View style={[styles.row, styles.headerRow]}>
        <Text style={[styles.th, styles.colNum]} numberOfLines={1}>#</Text>
        <Text style={[styles.th, styles.colName]} numberOfLines={1}>Full name</Text>
        <Text style={[styles.th, styles.colAge]} numberOfLines={1}>Age</Text>
        <Text style={[styles.th, styles.colTime]} numberOfLines={1}>{narrow ? 'Time' : 'Time added'}</Text>
        <View style={styles.colActions} />
      </View>

      {participants.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>The tambiolo is empty</Text>
          <Text style={styles.emptyText}>Add people above. Each one becomes a numbered ball inside the drum.</Text>
        </View>
      ) : (
        participants.map((p, i) => (
          <View
            key={p.id}
            style={[styles.row, i % 2 === 1 && styles.rowAlt, editingId === p.id && styles.rowEditing]}
          >
            <View style={styles.colNum}>
              <View style={[styles.ball, { backgroundColor: ballColorFor(p.number) }]}>
                <Text style={styles.ballText}>{p.number}</Text>
              </View>
            </View>
            <View style={styles.colName}>
              <Text style={[styles.td, styles.name]} numberOfLines={2}>
                {p.fullName}
              </Text>
              <View style={[styles.catBadge, p.category === 'Member' ? styles.catMember : styles.catVisitor]}>
                <Text style={[styles.catBadgeText, p.category === 'Member' ? styles.catMemberText : styles.catVisitorText]}>
                  {p.category}
                </Text>
              </View>
            </View>
            <Text style={[styles.td, styles.colAge]}>{p.age}</Text>
            <View style={styles.colTime}>
              <Text style={styles.td}>{formatTime(p.addedAt)}</Text>
              {!narrow ? <Text style={styles.tdSub}>{formatDate(p.addedAt)}</Text> : null}
            </View>
            <View style={[styles.colActions, styles.actions]}>
              <Pressable accessibilityLabel={`Edit ${p.fullName}`} onPress={() => onEdit(p)} style={styles.iconBtn} hitSlop={6}>
                <Text style={styles.iconEdit}>✎</Text>
              </Pressable>
              <Pressable accessibilityLabel={`Delete ${p.fullName}`} onPress={() => onDelete(p)} style={styles.iconBtn} hitSlop={6}>
                <Text style={styles.iconDelete}>✕</Text>
              </Pressable>
            </View>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  rowEditing: { backgroundColor: 'rgba(232,149,74,0.18)' },
  th: { color: colors.gold, fontFamily: fonts.sans, fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  td: { color: colors.ivory, fontFamily: fonts.sans, fontSize: 14 },
  tdSub: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 11, marginTop: 2 },
  name: { fontWeight: '600' },
  catBadge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  catMember: { backgroundColor: 'rgba(232,149,74,0.16)', borderColor: 'rgba(232,149,74,0.5)' },
  catVisitor: { backgroundColor: 'rgba(156,149,140,0.14)', borderColor: 'rgba(156,149,140,0.4)' },
  catBadgeText: { fontFamily: fonts.sans, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  catMemberText: { color: colors.gold },
  catVisitorText: { color: colors.smokeLight },
  colNum: { width: 34 },
  colName: { flex: 2.2, minWidth: 90 },
  colAge: { width: 40, textAlign: 'center' },
  colTime: { flex: 1.3, minWidth: 74 },
  colActions: { width: 60 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4 },
  ball: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(0,0,0,0.25)' },
  ballText: { color: colors.bgDeep, fontFamily: fonts.sans, fontWeight: '800', fontSize: 12 },
  iconBtn: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(30,26,23,0.6)' },
  iconEdit: { color: colors.amber, fontSize: 14 },
  iconDelete: { color: '#E58B7F', fontSize: 13, fontWeight: '700' },
  empty: { padding: 32, alignItems: 'center', gap: 6 },
  emptyTitle: { color: colors.ivory, fontFamily: fonts.serif, fontSize: 18 },
  emptyText: { color: colors.smokeLight, fontFamily: fonts.sans, fontSize: 14, textAlign: 'center' },
});
