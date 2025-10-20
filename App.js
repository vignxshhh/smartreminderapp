import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';
import * as Notifications from 'expo-notifications';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import TaskListScreen from './screens/TaskListScreen';
import AddTaskScreen from './screens/AddTaskScreen';

// Notification handler (mobile)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Lavender & purple theme
const theme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: '#7C4DFF',         // Purple (buttons, headers)
    accent: '#B388FF',          // Soft violet
    background: '#F5F5FF',      // Soft lavender
    surface: '#FFFFFF',          // White for cards
    text: '#333333',             // Dark grey text
    placeholder: '#888888',      // Subtle placeholder
  },
};

const Stack = createNativeStackNavigator();

export default function App() {
  useEffect(() => {
    // Request permissions on mobile once
    const ask = async () => {
      if (Platform.OS !== 'web') {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== 'granted') {
          alert('Notifications permission not granted. Enable it in settings to get reminders.');
        }
      }
    };
    ask();
  }, []);

  return (
    <PaperProvider theme={theme}>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="TaskList"
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.primary },
            headerTitleStyle: { color: '#fff', fontWeight: '700' },
          }}
        >
          <Stack.Screen name="TaskList" component={TaskListScreen} options={{ title: 'TaskReminder' }} />
          <Stack.Screen name="AddTask" component={AddTaskScreen} options={{ title: 'Add Task' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </PaperProvider>
  );
}
