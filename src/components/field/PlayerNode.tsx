import React, { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { PlayerState } from '../../types/playbook';
import { COLORS } from '../../theme/colors';

interface PlayerNodeProps {
  player: PlayerState;
  isSelected: boolean;
  isDrawingMode: boolean;
  onSelect: (player: PlayerState) => void;
  onPositionChange: (playerId: string, newX: number, newY: number) => void;
  fieldWidth: number;
  fieldHeight: number;
}

export const PLAYER_RADIUS = 20;

export const PlayerNode: React.FC<PlayerNodeProps> = ({
  player,
  isSelected,
  isDrawingMode,
  onSelect,
  onPositionChange,
  fieldWidth,
  fieldHeight,
}) => {
  const isOffense = player.team === 'offense';
  const startX = useRef(player.x);
  const startY = useRef(player.y);

  const panGesture = Gesture.Pan()
    .enabled(!isDrawingMode)
    .runOnJS(true)
    .onBegin(() => {
      startX.current = player.x;
      startY.current = player.y;
      onSelect(player);
    })
    .onUpdate((event) => {
      const nextX = Math.max(
        PLAYER_RADIUS,
        Math.min(fieldWidth - PLAYER_RADIUS, startX.current + event.translationX)
      );
      const nextY = Math.max(
        PLAYER_RADIUS,
        Math.min(fieldHeight - PLAYER_RADIUS, startY.current + event.translationY)
      );
      onPositionChange(player.id, nextX, nextY);
    });

  const tapGesture = Gesture.Tap()
    .enabled(!isDrawingMode)
    .runOnJS(true)
    .onEnd(() => {
      onSelect(player);
    });

  const composedGesture = Gesture.Race(panGesture, tapGesture);

  let badgeColor = isOffense ? COLORS.offensePrimary : COLORS.defensePrimary;
  let borderColor = isOffense ? COLORS.offenseBorder : COLORS.defenseBorder;
  let textColor = '#FFFFFF';

  if (player.isQB) {
    badgeColor = COLORS.offenseBadge;
    borderColor = '#B78103';
    textColor = '#0A192F';
  } else if (player.isRusher) {
    badgeColor = '#DC2626';
    borderColor = '#991B1B';
    textColor = '#FFFFFF';
  }

  if (player.isBall) {
    return (
      <View
        pointerEvents={isDrawingMode ? 'none' : 'auto'}
        style={[
          styles.container,
          styles.ballContainer,
          {
            left: player.x - PLAYER_RADIUS,
            top: player.y - PLAYER_RADIUS,
          },
        ]}
      >
        <GestureDetector gesture={composedGesture}>
          <View
            style={[
              styles.ballCircle,
              isSelected && styles.selectedCircle,
            ]}
          >
            {/* Cintas blancas del balón */}
            <View style={styles.ballLace} />
            <View style={styles.ballLace} />
            <View style={styles.ballLace} />

            {!!player.route && (
              <View style={[styles.routeDot, { backgroundColor: '#F59E0B' }]} />
            )}
          </View>
        </GestureDetector>
      </View>
    );
  }

  return (
    <View
      pointerEvents={isDrawingMode ? 'none' : 'auto'}
      style={[
        styles.container,
        {
          left: player.x - PLAYER_RADIUS,
          top: player.y - PLAYER_RADIUS,
        },
      ]}
    >
      <GestureDetector gesture={composedGesture}>
        <View
          style={[
            styles.circle,
            {
              backgroundColor: badgeColor,
              borderColor: isSelected ? '#FFFFFF' : borderColor,
              borderWidth: isSelected ? 3.5 : 2,
            },
            isSelected && styles.selectedCircle,
          ]}
        >
          <Text style={[styles.playerLabel, { color: textColor }]}>
            {player.isQB ? 'QB' : player.isRusher ? 'R' : player.label}
          </Text>

          {!!player.route && (
            <View
              style={[
                styles.routeDot,
                {
                  backgroundColor: isOffense ? COLORS.offenseRoute : COLORS.defenseRoute,
                },
              ]}
            />
          )}
        </View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    width: PLAYER_RADIUS * 2,
    height: PLAYER_RADIUS * 2,
    zIndex: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ballContainer: {
    zIndex: 999,
    elevation: 999,
  },
  ballCircle: {
    width: 28,
    height: 18,
    borderRadius: 12,
    backgroundColor: '#654321', // Café cuero balón
    borderColor: '#FFFFFF', // Contorno blanco de alto contraste
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.7,
    shadowRadius: 4,
    elevation: 12,
  },
  ballLace: {
    width: 8,
    height: 1.5,
    backgroundColor: '#FFFFFF',
    marginVertical: 0.8,
  },
  circle: {
    width: PLAYER_RADIUS * 2,
    height: PLAYER_RADIUS * 2,
    borderRadius: PLAYER_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 4,
    elevation: 5,
  },
  selectedCircle: {
    shadowColor: '#00E5FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 10,
    transform: [{ scale: 1.08 }],
  },
  playerLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    textAlign: 'center',
  },
  routeDot: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});