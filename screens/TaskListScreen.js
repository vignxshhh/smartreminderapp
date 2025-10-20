import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Animated,
  TouchableOpacity,
} from 'react-native';
import {
  Card,
  Text,
  IconButton,
  FAB,
  SegmentedButtons,
  useTheme,
} from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export default function TaskListScreen({ navigation }) {
  const { colors } = useTheme();
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState('all'); // all, active, completed
  const anims = useRef([]).current;

  const load = async () => {
    const raw = await AsyncStorage.getItem('tasks');
    const arr = raw ? JSON.parse(raw) : [];
    setTasks(arr);
    arr.forEach((_, i) => {
      anims[i] = new Animated.Value(0);
      Animated.timing(anims[i], { toValue: 1, duration: 500 + i * 80, useNativeDriver: true }).start();
    });
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', load);
    load();
    return unsubscribe;
  }, [navigation]);

  const remove = async (id) => {
    const arr = tasks.filter(t => t.id !== id);
    setTasks(arr);
    await AsyncStorage.setItem('tasks', JSON.stringify(arr));
    const removed = tasks.find(t => t.id === id);
    if (removed?.notificationId) {
      try { await Notifications.cancelScheduledNotificationAsync(removed.notificationId); } catch {}
    }
  };

  const toggleComplete = async (id) => {
    const arr = tasks.map(t => {
      if (t.id === id) return { ...t, completed: !t.completed };
      return t;
    });
    setTasks(arr);
    await AsyncStorage.setItem('tasks', JSON.stringify(arr));
  };

  const filtered = tasks.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'active') return !t.completed;
    return t.completed;
  });

  const getColor = (freq) => {
    switch (freq) {
      case 'daily': return '#7C4DFF';   // primary purple
      case 'weekly': return '#B388FF';  // accent violet
      case 'monthly': return '#7C4DFF';
      case 'custom': return '#B388FF';
      default: return '#333333';         // dark grey
    }
  };

  return (
    <View style={[styles.wrap, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.logo, { color: colors.primary }]}>TaskReminder</Text>
        <Text style={[styles.subtitle, { color: colors.text }]}>Stay organized and never miss a task</Text>
        <View style={{ alignItems: 'center', marginTop: 10 }}>
          <ButtonEnableNotifications />
        </View>
      </View>

      <ScrollView style={styles.container}>
        <Card style={[styles.formCard, { backgroundColor: colors.surface }]}>
          <Card.Content>
            <Text style={[styles.formTitle, { color: colors.primary }]}>Quick Add</Text>
            <Text style={[styles.formHint, { color: colors.text }]}>Tap the + button to add a full task</Text>
            <TouchableOpacity
              style={[styles.quickAddRow, { backgroundColor: colors.accent }]}
              onPress={() => navigation.navigate('AddTask')}
            >
              <Text style={{ color: '#fff', fontWeight: '600' }}>Open add task</Text>
            </TouchableOpacity>
          </Card.Content>
        </Card>

        <SegmentedButtons
          value={filter}
          onValueChange={setFilter}
          buttons={[
            { value: 'all', label: `All (${tasks.length})` },
            { value: 'active', label: `Active (${tasks.filter(t=>!t.completed).length})` },
            { value: 'completed', label: `Completed (${tasks.filter(t=>t.completed).length})` },
          ]}
          style={{ marginVertical: 16 }}
        />

        {filtered.length === 0 ? (
          <Text style={[styles.placeholder, { color: colors.placeholder }]}>No tasks yet. Add one to get started!</Text>
        ) : (
          filtered.map((t, i) => (
            <Animated.View key={t.id} style={{
              opacity: anims[i] || 1,
              transform: [{ translateY: (anims[i] ? anims[i].interpolate({ inputRange:[0,1], outputRange:[20,0] }) : 0) }],
            }}>
              <Card style={[styles.card, { borderLeftColor: getColor(t.frequency), backgroundColor: colors.surface }]}>
                <Card.Title
                  title={t.title}
                  subtitle={`${t.frequency === 'custom' ? `${t.customDays} days` : t.frequency} • ${new Date(t.date).toLocaleString()}`}
                  right={(props) => (
                    <>
                      <IconButton {...props} icon={t.completed ? "checkbox-marked-circle" : "checkbox-blank-circle-outline"} onPress={() => toggleComplete(t.id)} color={colors.primary} />
                      <IconButton {...props} icon="delete" onPress={() => remove(t.id)} color={colors.accent} />
                    </>
                  )}
                />
              </Card>
            </Animated.View>
          ))
        )}

        <View style={{ height: 120 }} />
      </ScrollView>

      <FAB
        style={[styles.fab, { backgroundColor: colors.primary }]}
        icon="plus"
        label="Add Task"
        onPress={() => navigation.navigate('AddTask')}
      />
    </View>
  );
}

function ButtonEnableNotifications() {
  const { colors } = useTheme();
  const onPress = async () => {
    if (Platform.OS === 'web') {
      alert('Notifications are not supported in the web preview. Build the Android app to receive native notifications.');
      return;
    }
    try {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status === 'granted') alert('Notifications enabled!');
      else alert('Notifications not enabled.');
    } catch (e) {
      alert('Could not enable notifications.');
    }
  };
  return <IconButton icon="bell" mode="contained" onPress={onPress} size={28} style={{ backgroundColor: colors.accent }} color="#fff" />;
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  header: { paddingTop: 18, paddingHorizontal: 18, paddingBottom: 6, alignItems: 'center' },
  logo: { fontSize: 28, fontWeight: '800' },
  subtitle: { marginTop: 6, color: '#333' },
  container: { padding: 14 },
  formCard: { borderRadius: 16, marginBottom: 12, elevation: 6, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
  formTitle: { fontSize: 18, fontWeight: '700' },
  formHint: { fontSize: 14, marginTop: 4 },
  quickAddRow: { marginTop: 10, padding: 12, borderRadius: 16, alignItems: 'center', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  card: { marginBottom: 12, borderLeftWidth: 6, borderRadius: 16, elevation: 4, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  placeholder: { textAlign: 'center', marginTop: 40, color: '#888' },
  fab: { position: 'absolute', right: 16, bottom: 18, borderRadius: 16 },
});
