import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from './types';
import { PlaybooksListScreen } from '../screens/PlaybooksListScreen';
import { CreatePlaybookScreen } from '../screens/CreatePlaybookScreen';
import { PlaybookDetailScreen } from '../screens/PlaybookDetailScreen';
import { PlayDesignerScreen } from '../screens/PlayDesignerScreen';
import { COLORS } from '../theme/colors';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="PlaybooksList"
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="PlaybooksList" component={PlaybooksListScreen} />
        <Stack.Screen name="CreatePlaybook" component={CreatePlaybookScreen} />
        <Stack.Screen name="PlaybookDetail" component={PlaybookDetailScreen} />
        <Stack.Screen name="PlayDesigner" component={PlayDesignerScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
