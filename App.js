import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@warden_student_registry/students_v1';
const HOUSES = ['Makkah', 'Medina', 'Riyadh', 'Midday'];

function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function App() {
  const [students, setStudents] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const [search, setSearch] = useState('');
  const [formVisible, setFormVisible] = useState(false);
  const [detailsStudent, setDetailsStudent] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [dorm, setDorm] = useState('');
  const [house, setHouse] = useState('Makkah');

  useEffect(() => {
    let active = true;
    const loadStudents = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved && active) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setStudents(parsed);
        }
      } catch (error) {
        Alert.alert('Could not load records', 'Stored student records could not be read on this device.');
      } finally {
        if (active) setIsReady(true);
      }
    };
    loadStudents();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(students)).catch(() => {
      Alert.alert('Save issue', 'Your latest changes could not be saved. Please check device storage.');
    });
  }, [students, isReady]);

  const sortedStudents = useMemo(
    () => [...students].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)),
    [students]
  );

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return sortedStudents;
    return sortedStudents.filter((student) => student.name.toLocaleLowerCase().includes(term));
  }, [search, sortedStudents]);

  const dormCount = useMemo(
    () => new Set(students.map((student) => student.dorm.trim().toLocaleLowerCase()).filter(Boolean)).size,
    [students]
  );

  const openNewForm = () => {
    setEditingId(null);
    setName('');
    setDorm('');
    setHouse('Makkah');
    setFormVisible(true);
  };

  const openEditForm = (student) => {
    setDetailsStudent(null);
    setEditingId(student.id);
    setName(student.name);
    setDorm(student.dorm);
    setHouse(student.house);
    setFormVisible(true);
  };

  const saveStudent = () => {
    const cleanName = name.trim().replace(/\s+/g, ' ');
    const cleanDorm = dorm.trim().replace(/\s+/g, ' ');

    if (!cleanName) {
      Alert.alert('Student name required', 'Enter the student’s full name.');
      return;
    }
    if (!cleanDorm) {
      Alert.alert('Dorm required', 'Enter the dorm or room allocation.');
      return;
    }
    if (!HOUSES.includes(house)) {
      Alert.alert('Choose a house', 'Select Makkah, Medina, Riyadh, or Midday.');
      return;
    }

    if (editingId) {
      setStudents((current) => current.map((student) =>
        student.id === editingId
          ? { ...student, name: cleanName, dorm: cleanDorm, house, updatedAt: Date.now() }
          : student
      ));
    } else {
      setStudents((current) => [
        { id: makeId(), name: cleanName, dorm: cleanDorm, house, createdAt: Date.now() },
        ...current,
      ]);
    }
    setFormVisible(false);
  };

  const removeStudent = (student) => {
    Alert.alert(
      'Delete student record?',
      `This will remove ${student.name} from this device.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setStudents((current) => current.filter((item) => item.id !== student.id));
            setDetailsStudent(null);
          },
        },
      ]
    );
  };

  const showingSearch = search.trim().length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.pageContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topLine}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>W</Text></View>
            <View style={styles.brandTextWrap}>
              <Text style={styles.eyebrow}>WARDEN DESK</Text>
              <Text style={styles.brandSub}>STUDENT HOUSING</Text>
            </View>
            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>{isReady ? 'READY' : 'LOADING'}</Text>
            </View>
          </View>

          <View style={styles.hero}>
            <Text style={styles.heroKicker}>CAMPUS RECORDS</Text>
            <Text style={styles.heroTitle}>Student{ '\n' }registry<Text style={styles.heroAccent}>.</Text></Text>
            <Text style={styles.heroDescription}>Find a student fast. Know their dorm and house at a glance.</Text>
          </View>

          <View style={styles.statsRow}>
            <StatCard label="STUDENTS" value={students.length} />
            <StatCard label="DORMS IN USE" value={dormCount} />
            <StatCard label="HOUSES" value={HOUSES.length} />
          </View>

          <View style={styles.sectionHeadingRow}>
            <View>
              <Text style={styles.sectionEyebrow}>QUICK LOOKUP</Text>
              <Text style={styles.sectionTitle}>Find a student</Text>
            </View>
            <Pressable style={styles.addButton} onPress={openNewForm}>
              <Text style={styles.addButtonPlus}>＋</Text>
              <Text style={styles.addButtonText}>Add student</Text>
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Type a student name..."
              placeholderTextColor={COLORS.muted}
              style={styles.searchInput}
              autoCapitalize="words"
              returnKeyType="search"
              accessibilityLabel="Search students by name"
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch('')} style={styles.clearSearch} accessibilityLabel="Clear search">
                <Text style={styles.clearSearchText}>×</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.searchHint}>Search by name to see the student’s dorm and house.</Text>

          <View style={styles.directoryHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>{showingSearch ? 'SEARCH RESULTS' : 'YOUR RECORDS'}</Text>
              <Text style={styles.sectionTitle}>{showingSearch ? 'Matching students' : 'Student directory'}</Text>
            </View>
            <View style={styles.countPill}>
              <Text style={styles.countText}>{filteredStudents.length} {filteredStudents.length === 1 ? 'record' : 'records'}</Text>
            </View>
          </View>

          {!isReady ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>Loading student records…</Text>
            </View>
          ) : filteredStudents.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}><Text style={styles.emptyIconText}>{showingSearch ? '⌕' : '＋'}</Text></View>
              <Text style={styles.emptyTitle}>{showingSearch ? 'No student found' : 'No students registered yet'}</Text>
              <Text style={styles.emptyText}>
                {showingSearch
                  ? 'Check the spelling or try another part of the name.'
                  : 'Add your first student to start building the dormitory register.'}
              </Text>
              {!showingSearch && (
                <Pressable style={styles.emptyButton} onPress={openNewForm}>
                  <Text style={styles.emptyButtonText}>＋  Register first student</Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={styles.studentList}>
              {filteredStudents.map((student) => (
                <Pressable
                  key={student.id}
                  style={({ pressed }) => [styles.studentCard, pressed && styles.pressedCard]}
                  onPress={() => setDetailsStudent(student)}
                >
                  <View style={styles.avatar}><Text style={styles.avatarText}>{initials(student.name)}</Text></View>
                  <View style={styles.studentInfo}>
                    <Text style={styles.studentName} numberOfLines={1}>{student.name}</Text>
                    <Text style={styles.studentDorm} numberOfLines={1}>{student.dorm}</Text>
                    <View style={styles.houseTag}><View style={styles.houseTagDot} /><Text style={styles.houseTagText}>{student.house} House</Text></View>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={styles.footerLine}>
            <Text style={styles.footerText}>WARDEN DESK  ·  PRIVATE ON THIS DEVICE</Text>
          </View>
        </ScrollView>
      </View>

      <Modal visible={formVisible} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setFormVisible(false)}>
        <SafeAreaView style={styles.modalScreen}>
          <StatusBar barStyle="light-content" backgroundColor={COLORS.background} />
          <KeyboardAvoidingView style={styles.modalScreen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.modalContent} keyboardShouldPersistTaps="handled">
              <View style={styles.modalTopRow}>
                <Pressable style={styles.backButton} onPress={() => setFormVisible(false)}>
                  <Text style={styles.backButtonText}>‹</Text>
                </Pressable>
                <Text style={styles.modalTopLabel}>{editingId ? 'EDIT RECORD' : 'NEW RECORD'}</Text>
                <View style={{ width: 42 }} />
              </View>
              <Text style={styles.modalTitle}>{editingId ? 'Update student' : 'Register student'}<Text style={styles.heroAccent}>.</Text></Text>
              <Text style={styles.modalDescription}>Enter the student’s details and allocation below.</Text>

              <FormLabel>STUDENT FULL NAME</FormLabel>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Amina Ahmed"
                placeholderTextColor={COLORS.muted}
                style={styles.formInput}
                autoCapitalize="words"
                returnKeyType="next"
              />

              <FormLabel>DORM / ROOM ALLOCATION</FormLabel>
              <TextInput
                value={dorm}
                onChangeText={setDorm}
                placeholder="e.g. Block B, Dorm 04"
                placeholderTextColor={COLORS.muted}
                style={styles.formInput}
                autoCapitalize="words"
                returnKeyType="done"
              />

              <FormLabel>HOUSE</FormLabel>
              <View style={styles.houseGrid}>
                {HOUSES.map((item) => {
                  const selected = house === item;
                  return (
                    <Pressable
                      key={item}
                      onPress={() => setHouse(item)}
                      style={[styles.houseOption, selected && styles.houseOptionSelected]}
                    >
                      <View style={[styles.houseOptionDot, selected && styles.houseOptionDotSelected]} />
                      <Text style={[styles.houseOptionText, selected && styles.houseOptionTextSelected]}>{item}</Text>
                      {selected && <Text style={styles.houseCheck}>✓</Text>}
                    </Pressable>
                  );
                })}
              </View>

              <Pressable style={styles.saveButton} onPress={saveStudent}>
                <Text style={styles.saveButtonText}>{editingId ? 'Save changes' : 'Save student record'}</Text>
                <Text style={styles.saveButtonArrow}>→</Text>
              </Pressable>
              <Text style={styles.formFootnote}>Records are saved locally on this device.</Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      <Modal visible={!!detailsStudent} transparent animationType="fade" onRequestClose={() => setDetailsStudent(null)}>
        <View style={styles.detailOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDetailsStudent(null)} />
          {detailsStudent && (
            <View style={styles.detailCard}>
              <View style={styles.detailHandle} />
              <View style={styles.detailTopRow}>
                <Text style={styles.sectionEyebrow}>STUDENT PROFILE</Text>
                <Pressable onPress={() => setDetailsStudent(null)} style={styles.detailClose}>
                  <Text style={styles.detailCloseText}>×</Text>
                </Pressable>
              </View>
              <View style={styles.detailIdentity}>
                <View style={styles.detailAvatar}><Text style={styles.detailAvatarText}>{initials(detailsStudent.name)}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailName}>{detailsStudent.name}</Text>
                  <Text style={styles.detailCaption}>Registered student</Text>
                </View>
              </View>
              <View style={styles.detailDivider} />
              <DetailRow label="DORM / ROOM" value={detailsStudent.dorm} />
              <DetailRow label="HOUSE" value={`${detailsStudent.house} House`} accent />
              <View style={styles.detailActions}>
                <Pressable style={styles.editButton} onPress={() => openEditForm(detailsStudent)}>
                  <Text style={styles.editButtonText}>Edit record</Text>
                </Pressable>
                <Pressable style={styles.deleteButton} onPress={() => removeStudent(detailsStudent)}>
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const COLORS = {
  background: '#070B14',
  panel: '#101827',
  panelAlt: '#0C1422',
  border: '#1D2B40',
  blue: '#267BFF',
  blueBright: '#58A0FF',
  text: '#F4F7FC',
  muted: '#7D8CA3',
  faint: '#AAB7C9',
};

function StatCard({ label, value }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function FormLabel({ children }) {
  return <Text style={styles.formLabel}>{children}</Text>;
}

function DetailRow({ label, value, accent }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, accent && styles.detailValueAccent]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  screen: { flex: 1, backgroundColor: COLORS.background },
  pageContent: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 34 },
  topLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 28 },
  brandMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: COLORS.blue, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.blue, shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 5 },
  brandMarkText: { color: '#FFFFFF', fontSize: 23, fontWeight: '900', fontStyle: 'italic' },
  brandTextWrap: { marginLeft: 11, flex: 1 },
  eyebrow: { color: COLORS.text, fontSize: 12, fontWeight: '900', letterSpacing: 2.2 },
  brandSub: { color: COLORS.muted, fontSize: 9, fontWeight: '700', letterSpacing: 1.7, marginTop: 3 },
  statusPill: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#20334B', paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20, backgroundColor: '#0D1726' },
  statusDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#40D99A', marginRight: 6 },
  statusText: { color: '#B6C7DB', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  hero: { marginBottom: 22 },
  heroKicker: { color: COLORS.blueBright, fontSize: 10, fontWeight: '900', letterSpacing: 2.5, marginBottom: 10 },
  heroTitle: { color: COLORS.text, fontSize: 42, lineHeight: 45, fontWeight: '900', letterSpacing: -1.4 },
  heroAccent: { color: COLORS.blueBright },
  heroDescription: { color: COLORS.muted, fontSize: 13, lineHeight: 20, marginTop: 10, maxWidth: 285 },
  statsRow: { flexDirection: 'row', gap: 9, marginBottom: 30 },
  statCard: { flex: 1, backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.border, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 14, minHeight: 76, justifyContent: 'center' },
  statValue: { color: COLORS.text, fontSize: 23, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { color: COLORS.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 5 },
  sectionHeadingRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 14 },
  sectionEyebrow: { color: COLORS.blueBright, fontSize: 9, fontWeight: '900', letterSpacing: 2, marginBottom: 5 },
  sectionTitle: { color: COLORS.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  addButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.blue, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10 },
  addButtonPlus: { color: '#FFFFFF', fontSize: 17, fontWeight: '500', marginRight: 5, marginTop: -1 },
  addButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panel, borderWidth: 1, borderColor: '#263A55', borderRadius: 13, minHeight: 54, paddingHorizontal: 14 },
  searchIcon: { color: COLORS.blueBright, fontSize: 28, marginRight: 9, marginTop: -4 },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 14, paddingVertical: 13 },
  clearSearch: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#1B2B42', alignItems: 'center', justifyContent: 'center' },
  clearSearchText: { color: COLORS.faint, fontSize: 21, lineHeight: 24 },
  searchHint: { color: COLORS.muted, fontSize: 10, marginTop: 8, marginBottom: 27 },
  directoryHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 13 },
  countPill: { backgroundColor: '#111D2E', borderRadius: 20, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 10, paddingVertical: 6 },
  countText: { color: COLORS.faint, fontSize: 9, fontWeight: '700' },
  studentList: { gap: 9 },
  studentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panel, borderRadius: 14, borderWidth: 1, borderColor: COLORS.border, padding: 12, minHeight: 83 },
  pressedCard: { opacity: 0.78, borderColor: COLORS.blue },
  avatar: { width: 47, height: 47, borderRadius: 15, backgroundColor: '#142D4D', borderWidth: 1, borderColor: '#275184', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#8FC1FF', fontSize: 15, fontWeight: '900' },
  studentInfo: { flex: 1, marginLeft: 12 },
  studentName: { color: COLORS.text, fontSize: 14, fontWeight: '800', marginBottom: 3 },
  studentDorm: { color: COLORS.muted, fontSize: 11, marginBottom: 7 },
  houseTag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#102645', borderRadius: 5, paddingHorizontal: 7, paddingVertical: 4 },
  houseTagDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: COLORS.blueBright, marginRight: 5 },
  houseTagText: { color: '#9AC5FF', fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  chevron: { color: '#607895', fontSize: 27, marginLeft: 8, marginRight: 2, marginTop: -3 },
  emptyState: { backgroundColor: COLORS.panelAlt, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed', paddingHorizontal: 22, paddingVertical: 27, alignItems: 'center' },
  emptyIcon: { width: 47, height: 47, borderRadius: 15, backgroundColor: '#122B4B', alignItems: 'center', justifyContent: 'center', marginBottom: 13 },
  emptyIconText: { color: COLORS.blueBright, fontSize: 27 },
  emptyTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 7, maxWidth: 250 },
  emptyButton: { marginTop: 17, backgroundColor: COLORS.blue, borderRadius: 9, paddingHorizontal: 15, paddingVertical: 11 },
  emptyButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  footerLine: { borderTopWidth: 1, borderTopColor: '#172438', marginTop: 28, paddingTop: 15, alignItems: 'center' },
  footerText: { color: '#50617A', fontSize: 8, fontWeight: '800', letterSpacing: 1.4 },
  modalScreen: { flex: 1, backgroundColor: COLORS.background },
  modalContent: { paddingHorizontal: 22, paddingTop: 12, paddingBottom: 35 },
  modalTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 30 },
  backButton: { width: 42, height: 42, borderRadius: 12, backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  backButtonText: { color: COLORS.text, fontSize: 32, lineHeight: 34, marginTop: -4 },
  modalTopLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  modalTitle: { color: COLORS.text, fontSize: 31, fontWeight: '900', letterSpacing: -0.8 },
  modalDescription: { color: COLORS.muted, fontSize: 12, marginTop: 7, marginBottom: 30, lineHeight: 18 },
  formLabel: { color: '#9FB0C6', fontSize: 9, fontWeight: '900', letterSpacing: 1.5, marginBottom: 9, marginTop: 20 },
  formInput: { backgroundColor: COLORS.panel, borderColor: '#263A55', borderWidth: 1, borderRadius: 11, paddingHorizontal: 14, paddingVertical: 15, color: COLORS.text, fontSize: 14 },
  houseGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  houseOption: { width: '48%', minHeight: 54, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.panel, borderWidth: 1, borderColor: COLORS.border, borderRadius: 11, paddingHorizontal: 11 },
  houseOptionSelected: { backgroundColor: '#10294A', borderColor: COLORS.blue },
  houseOptionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#46566C', marginRight: 9 },
  houseOptionDotSelected: { backgroundColor: COLORS.blueBright },
  houseOptionText: { color: COLORS.faint, fontSize: 12, fontWeight: '700', flex: 1 },
  houseOptionTextSelected: { color: '#FFFFFF' },
  houseCheck: { color: COLORS.blueBright, fontSize: 14, fontWeight: '900' },
  saveButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.blue, borderRadius: 12, paddingVertical: 16, marginTop: 32, shadowColor: COLORS.blue, shadowOpacity: 0.25, shadowRadius: 12, shadowOffset: { width: 0, height: 5 }, elevation: 4 },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
  saveButtonArrow: { color: '#FFFFFF', fontSize: 19, fontWeight: '700', marginLeft: 12, marginTop: -2 },
  formFootnote: { color: '#5F7088', textAlign: 'center', fontSize: 9, marginTop: 13 },
  detailOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end', paddingHorizontal: 12, paddingBottom: 12 },
  detailCard: { backgroundColor: '#0D1625', borderRadius: 22, borderWidth: 1, borderColor: '#253A55', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 22 },
  detailHandle: { width: 38, height: 4, borderRadius: 3, backgroundColor: '#344760', alignSelf: 'center', marginBottom: 17 },
  detailTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailClose: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#1B2B40', alignItems: 'center', justifyContent: 'center' },
  detailCloseText: { color: COLORS.faint, fontSize: 22, lineHeight: 25 },
  detailIdentity: { flexDirection: 'row', alignItems: 'center', marginTop: 18, marginBottom: 20 },
  detailAvatar: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#15345A', borderWidth: 1, borderColor: '#2B5B91', alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  detailAvatarText: { color: '#A4CEFF', fontSize: 18, fontWeight: '900' },
  detailName: { color: COLORS.text, fontSize: 20, fontWeight: '900' },
  detailCaption: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  detailDivider: { height: 1, backgroundColor: COLORS.border, marginBottom: 4 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#1B2A3E' },
  detailLabel: { color: COLORS.muted, fontSize: 9, fontWeight: '900', letterSpacing: 1.2 },
  detailValue: { color: COLORS.text, fontSize: 13, fontWeight: '800', maxWidth: '58%', textAlign: 'right' },
  detailValueAccent: { color: COLORS.blueBright },
  detailActions: { flexDirection: 'row', gap: 10, marginTop: 22 },
  editButton: { flex: 1, backgroundColor: COLORS.blue, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  editButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  deleteButton: { backgroundColor: '#241923', borderWidth: 1, borderColor: '#543044', borderRadius: 10, paddingHorizontal: 20, paddingVertical: 13, alignItems: 'center' },
  deleteButtonText: { color: '#F39AB5', fontSize: 12, fontWeight: '900' },
});
