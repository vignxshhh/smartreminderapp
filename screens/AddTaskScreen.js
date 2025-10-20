import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Platform,
  StyleSheet,
  Alert,
  Animated,
  KeyboardAvoidingView,
} from 'react-native';
import {
  TextInput,
  Button,
  Card,
  RadioButton,
  Text,
  useTheme,
} from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export default function AddTaskScreen({ navigation }) {
  const { colors } = useTheme();
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [frequency, setFrequency] = useState('none');
  const [customDays, setCustomDays] = useState('');

  const fade = useRef(new Animated.Value(0)).current;
  const translate = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(translate, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]).start();
  }, []);

  const scheduleNotification = async () => {
    if (Platform.OS === 'web') return null;

    let trigger;
    if (frequency === 'daily') {
      trigger = { hour: date.getHours(), minute: date.getMinutes(), repeats: true };
    } else if (frequency === 'weekly') {
      trigger = { weekday: date.getDay() + 1, hour: date.getHours(), minute: date.getMinutes(), repeats: true };
    } else if (frequency === 'monthly') {
      trigger = { seconds: 30 * 24 * 60 * 60, repeats: true };
    } else if (frequency === 'custom') {
      const d = parseInt(customDays, 10);
      if (!d || d < 1) { Alert.alert('Invalid', 'Enter a valid number of days for custom repeat.'); return null; }
      trigger = { seconds: d * 24 * 60 * 60, repeats: true };
    } else { trigger = date; }

    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: '⏰ ' + (title || 'Reminder'),
          body: title ? title : 'You have a scheduled task',
          sound: true,
        },
        trigger,
      });
      return id;
    } catch (err) { console.warn('Failed to schedule notification:', err); return null; }
  };

  const onSave = async () => {
    if (!title.trim()) { Alert.alert('Required', 'Please enter a task name.'); return; }

    const notificationId = await scheduleNotification();

    const newTask = {
      id: Date.now().toString(),
      title: title.trim(),
      date: date.toString(),
      frequency,
      customDays: frequency === 'custom' ? customDays : '',
      notificationId,
      completed: false,
      createdAt: new Date().toString(),
    };

    try {
      const raw = await AsyncStorage.getItem('tasks');
      const arr = raw ? JSON.parse(raw) : [];
      arr.unshift(newTask);
      await AsyncStorage.setItem('tasks', JSON.stringify(arr));
      setTitle(''); setCustomDays(''); setFrequency('none'); setDate(new Date());
      Alert.alert('Saved', 'Task saved successfully.');
      navigation.navigate('TaskList');
    } catch (e) {
      console.error(e);
      Alert.alert('Error', 'Could not save the task.');
    }
  };

  const webDateValue = date.toISOString().slice(0, 16);

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.outer, { backgroundColor: colors.background }]}>
      <Animated.View style={[styles.container, { opacity: fade, transform: [{ translateY: translate }] }]}>
        <Card style={[styles.card, { backgroundColor: colors.surface }]}>
          <Card.Content>
            <Text style={[styles.title, { color: colors.primary }]}>Add Task</Text>

            <TextInput
              label="Task"
              mode="outlined"
              value={title}
              onChangeText={setTitle}
              left={<TextInput.Icon name="note-outline" />}
              style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
              placeholderTextColor={colors.placeholder}
            />

            {Platform.OS === 'web' ? (
              <TextInput
              label="Due date & time"
              mode="outlined"
              value={webDateValue}
              onChangeText={(val) => {
              const parsed = new Date(val);
              if (!isNaN(parsed)) setDate(parsed);
            }}
            right={<TextInput.Icon name="calendar" />}
            style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
            placeholderTextColor={colors.placeholder}
            />
          ) : (
          <>
          <Button
          mode="outlined"
          icon="calendar"
          onPress={() => setShowPicker(true)}
          style={[styles.pickerButton, { borderColor: colors.primary }]}
          textColor={colors.text}
          >
            {date.toLocaleString()}
            </Button>
            {showPicker && (
              <DateTimePicker
              value={date}
              mode="datetime"
              display={Platform.OS === 'ios' ? 'inline' : 'default'} // inline for iOS, default for Android
              onChange={(event, selectedDate) => {
                if (Platform.OS === 'android') setShowPicker(false); // hide picker after selection on Android
                if (selectedDate) setDate(selectedDate); // update only if a date is picked
              }}
            />
          )}
        </>
      )}



            <Text style={[styles.label, { color: colors.text }]}>Repeat</Text>
            <RadioButton.Group onValueChange={setFrequency} value={frequency}>
              <RadioButton.Item label="None" value="none" labelStyle={{ color: colors.text }} />
              <RadioButton.Item label="Daily" value="daily" labelStyle={{ color: colors.text }} />
              <RadioButton.Item label="Weekly" value="weekly" labelStyle={{ color: colors.text }} />
              <RadioButton.Item label="Monthly" value="monthly" labelStyle={{ color: colors.text }} />
              <RadioButton.Item label="Custom (every X days)" value="custom" labelStyle={{ color: colors.text }} />
            </RadioButton.Group>

            {frequency === 'custom' && (
              <TextInput
                label="Every X days"
                mode="outlined"
                keyboardType="numeric"
                value={customDays}
                onChangeText={setCustomDays}
                left={<TextInput.Icon name="calendar-repeat" />}
                style={[styles.input, { backgroundColor: colors.surface, color: colors.text }]}
                placeholderTextColor={colors.placeholder}
              />
            )}

            <Button
              mode="contained"
              onPress={onSave}
              style={[styles.save, { backgroundColor: colors.primary }]}
              textColor="#fff"
            >
              + Add Task
            </Button>
          </Card.Content>
        </Card>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1 },
  container: { flex: 1, padding: 18, justifyContent: 'center' },
  card: { borderRadius: 16, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 6 },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center', marginBottom: 12 },
  input: { marginBottom: 12 },
  pickerButton: { marginBottom: 12, borderWidth: 1, borderRadius: 12 },
  label: { fontSize: 14, marginTop: 6, marginBottom: 6 },
  save: { marginTop: 12, borderRadius: 12 },
});
