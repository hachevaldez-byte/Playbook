import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Platform,
  StatusBar,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import ViewShot from 'react-native-view-shot';
import { RootStackParamList } from '../navigation/types';
import { usePlaybookStore } from '../store/playbookStore';
import {
  DesignerToolType,
  DrawingToolType,
  FieldZoneType,
  PlayConcept,
  PlayYardage,
  PlayerState,
  RouteData,
  RoutePoint,
} from '../types/playbook';
import { COLORS } from '../theme/colors';
import { TurfField } from '../components/field/TurfField';
import { RouteRenderer } from '../components/field/RouteRenderer';
import { PlayerNode } from '../components/field/PlayerNode';
import { getDefaultPlayersForModality } from '../utils/formations';
import { generateSvgPath, getPointAtProgress, calculatePathLength } from '../utils/routeGeometry';
import { Ionicons } from '@expo/vector-icons';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'PlayDesigner'>;
type DesignerRouteProp = RouteProp<RootStackParamList, 'PlayDesigner'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CANVAS_WIDTH = SCREEN_WIDTH;
const CANVAS_HEIGHT = Math.round(SCREEN_WIDTH * 1.18); // Reducido para que quepan los combos arriba
const SPEED_PIXELS_PER_SECOND = 150;

const CONCEPTS: PlayConcept[] = [
  'Smash',
  'Flood',
  'Levels',
  'Mesh',
  'Dagger',
  'Drive',
  'Y-Cross',
  'Four Verticals',
];

const YARDAGES: PlayYardage[] = [
  'Corto yardaje',
  'Corrida',
  'Medio yardaje',
  'Largo yardaje',
];

const smoothCurvePoints = (points: RoutePoint[], intensity: number = 3): RoutePoint[] => {
  if (points.length < intensity * 2) return points;
  const smoothed: RoutePoint[] = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    let sumX = 0, sumY = 0, count = 0;
    for (let j = Math.max(0, i - intensity); j <= Math.min(points.length - 1, i + intensity); j++) {
      sumX += points[j].x;
      sumY += points[j].y;
      count++;
    }
    smoothed.push({ x: sumX / count, y: sumY / count });
  }
  smoothed.push(points[points.length - 1]);
  return smoothed;
};

const findClosestProgressOnRoute = (
  points: RoutePoint[],
  touchX: number,
  touchY: number
): number | null => {
  if (!points || points.length < 2) return null;
  let minDist = Infinity;
  let closestIndex = 0;

  for (let i = 0; i < points.length; i++) {
    const dist = Math.hypot(points[i].x - touchX, points[i].y - touchY);
    if (dist < minDist) {
      minDist = dist;
      closestIndex = i;
    }
  }

  if (minDist > 30) return null;

  const totalLength = calculatePathLength(points);
  if (totalLength === 0) return 0;

  const partialPoints = points.slice(0, closestIndex + 1);
  const partialLength = calculatePathLength(partialPoints);
  return partialLength / totalLength;
};

export const PlayDesignerScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<DesignerRouteProp>();
  const { playbookId, playId } = route.params;

  const { getPlaybook, savePlay } = usePlaybookStore();
  const playbook = getPlaybook(playbookId);

  const userTeam = playbook?.type === 'Defensivo' ? 'defense' : 'offense';

  const [playName, setPlayName] = useState(
    'Jugada ' + (playbook?.plays.length ? playbook.plays.length + 1 : 1)
  );
  const [concept, setConcept] = useState<PlayConcept | undefined>(undefined);
  const [yardage, setYardage] = useState<PlayYardage | undefined>(undefined);
  const [pickerModalType, setPickerModalType] = useState<'concept' | 'yardage' | null>(null);

  const [fieldType, setFieldType] = useState<FieldZoneType>('open_field');
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const [activeTool, setActiveTool] = useState<DesignerToolType>('move');
  const isDrawingMode =
    activeTool === 'straight' ||
    activeTool === 'curve' ||
    activeTool === 'zigzag' ||
    activeTool === 'motion' ||
    activeTool === 'stop';

  const [undoHistory, setUndoHistory] = useState<string[]>([]);
  const [drawingPoints, setDrawingPoints] = useState<RoutePoint[]>([]);
  const drawingPlayerIdRef = useRef<string | null>(null);
  const baseSegmentPointsRef = useRef<RoutePoint[]>([]);

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasFinishedAnimation, setHasFinishedAnimation] = useState(false);
  const [animatedPositions, setAnimatedPositions] = useState<{ [id: string]: RoutePoint }>({});
  const animationFrameRef = useRef<number | null>(null);
  const animationStartTimeRef = useRef<number>(0);

  const viewShotRef = useRef<any>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isNameModalVisible, setIsNameModalVisible] = useState(false);

  useEffect(() => {
    if (playId) {
      const existingPlay = playbook?.plays.find((p) => p.id === playId);
      if (existingPlay) {
        setPlayName(existingPlay.name);
        setConcept(existingPlay.concept);
        setYardage(existingPlay.yardage);
        setFieldType(existingPlay.fieldType);
        setPlayers(existingPlay.players);
        if (existingPlay.players.length > 0) {
          setSelectedPlayerId(existingPlay.players[0].id);
        }
        return;
      }
    }

    if (playbook) {
      const defaultPlayers = getDefaultPlayersForModality(
        playbook.modality,
        CANVAS_WIDTH,
        CANVAS_HEIGHT
      );
      setPlayers(defaultPlayers);
      if (defaultPlayers.length > 0) {
        const qb = defaultPlayers.find((p) => p.isQB) || defaultPlayers[0];
        setSelectedPlayerId(qb.id);
      }
    }
  }, [playbook, playId]);

  const handleSelectPlayer = (player: PlayerState) => {
    setSelectedPlayerId(player.id);
  };

  const handlePositionChange = (playerId: string, newX: number, newY: number) => {
    setPlayers((prev) => {
      const movedPlayer = prev.find((p) => p.id === playerId);
      if (!movedPlayer) return prev;

      const dx = newX - movedPlayer.x;
      const dy = newY - movedPlayer.y;
      const isQbMoving = movedPlayer.isQB || movedPlayer.id === 'o-qb' || movedPlayer.role === 'QB';

      const shiftRoute = (r?: RouteData): RouteData | undefined => {
        if (!r || r.points.length === 0) return r;
        const shiftedPoints = r.points.map((pt) => ({
          x: pt.x + dx,
          y: pt.y + dy,
        }));
        return {
          ...r,
          points: shiftedPoints,
          pathString: generateSvgPath(shiftedPoints, r.tool),
        };
      };

      return prev.map((p) => {
        if (p.id === playerId) {
          return {
            ...p,
            x: newX,
            y: newY,
            route: shiftRoute(p.route),
            extraRoutes: p.extraRoutes?.map((er) => shiftRoute(er)!),
          };
        }

        // Requisito: Si el QB se mueve, el balón actualiza su posición inicial automáticamente con él
        if (isQbMoving && p.isBall) {
          return {
            ...p,
            x: newX + 8,
            y: newY - 8,
            route: shiftRoute(p.route),
            extraRoutes: p.extraRoutes?.map((er) => shiftRoute(er)!),
          };
        }

        return p;
      });
    });
  };

  const drawGesture = Gesture.Pan()
    .enabled(isDrawingMode && !isPlaying)
    .runOnJS(true)
    .onBegin((event) => {
      const touchX = event.x;
      const touchY = event.y;

      if (activeTool === 'stop') {
        let stopAdded = false;
        setPlayers((prev) =>
          prev.map((p) => {
            if (!stopAdded && p.route && p.route.points.length > 1) {
              const progress = findClosestProgressOnRoute(p.route.points, touchX, touchY);
              if (progress !== null) {
                stopAdded = true;
                return {
                  ...p,
                  route: {
                    ...p.route,
                    stops: [...(p.route.stops || []), progress],
                  },
                };
              }
            }
            return p;
          })
        );
        return;
      }

      const nearbyPlayer = players.find((p) => Math.hypot(p.x - touchX, p.y - touchY) < 45);
      const activePlayer =
        nearbyPlayer || players.find((p) => p.id === selectedPlayerId) || players[0];

      if (activePlayer) {
        setSelectedPlayerId(activePlayer.id);
        drawingPlayerIdRef.current = activePlayer.id;

        // 1. Si es el BALÓN: puede iniciar desde el balón o encadenar desde el final de cualquier pase previo
        if (activePlayer.isBall) {
          const existingBallRoutes = [
            ...(activePlayer.route ? [activePlayer.route] : []),
            ...(activePlayer.extraRoutes || []),
          ];

          let matchedEndPoint: RoutePoint | null = null;
          for (const r of existingBallRoutes) {
            if (r.points.length > 0) {
              const endPt = r.points[r.points.length - 1];
              if (Math.hypot(endPt.x - touchX, endPt.y - touchY) < 40) {
                matchedEndPoint = endPt;
                break;
              }
            }
          }

          baseSegmentPointsRef.current = matchedEndPoint
            ? [matchedEndPoint]
            : [{ x: activePlayer.x, y: activePlayer.y }];

          setDrawingPoints([...baseSegmentPointsRef.current, { x: touchX, y: touchY }]);
          return;
        }

        // 2. Si es ZIG-ZAG: encadena segmentos rectos limpios al arrastrar desde la punta anterior
        if (activeTool === 'zigzag') {
          if (
            activePlayer.route &&
            activePlayer.route.tool === 'zigzag' &&
            activePlayer.route.points.length > 0
          ) {
            const lastPoint = activePlayer.route.points[activePlayer.route.points.length - 1];
            if (Math.hypot(lastPoint.x - touchX, lastPoint.y - touchY) < 40) {
              baseSegmentPointsRef.current = [...activePlayer.route.points];
              setDrawingPoints([...baseSegmentPointsRef.current, { x: touchX, y: touchY }]);
              return;
            }
          }
          baseSegmentPointsRef.current = [{ x: activePlayer.x, y: activePlayer.y }];
          setDrawingPoints([...baseSegmentPointsRef.current, { x: touchX, y: touchY }]);
          return;
        }

        // 3. Resto de herramientas (straight, curve, motion)
        if (activeTool === 'straight') {
          baseSegmentPointsRef.current = [{ x: activePlayer.x, y: activePlayer.y }];
          setDrawingPoints([{ x: activePlayer.x, y: activePlayer.y }, { x: touchX, y: touchY }]);
          return;
        }

        if (activePlayer.route && activePlayer.route.points.length > 0) {
          const lastPoint = activePlayer.route.points[activePlayer.route.points.length - 1];
          if (Math.hypot(lastPoint.x - touchX, lastPoint.y - touchY) < 40) {
            baseSegmentPointsRef.current = [...activePlayer.route.points];
            setDrawingPoints([...activePlayer.route.points, { x: touchX, y: touchY }]);
            return;
          }
        }

        baseSegmentPointsRef.current = [{ x: activePlayer.x, y: activePlayer.y }];
        setDrawingPoints([{ x: activePlayer.x, y: activePlayer.y }, { x: touchX, y: touchY }]);
      }
    })
    .onUpdate((event) => {
      if (activeTool === 'stop' || !drawingPlayerIdRef.current) return;

      // Para Zig-Zag y Recta: línea recta limpia tipo banda elástica desde el último vértice
      if (activeTool === 'zigzag' || activeTool === 'straight') {
        setDrawingPoints([...baseSegmentPointsRef.current, { x: event.x, y: event.y }]);
        return;
      }

      setDrawingPoints((prev) => {
        if (prev.length === 0) return [{ x: event.x, y: event.y }];
        const lastP = prev[prev.length - 1];
        if (Math.hypot(event.x - lastP.x, event.y - lastP.y) > 8) {
          return [...prev, { x: event.x, y: event.y }];
        }
        return prev;
      });
    })
    .onEnd(() => {
      if (activeTool === 'stop') return;

      const playerId = drawingPlayerIdRef.current;
      if (!playerId) return;

      setDrawingPoints((finalPoints) => {
        if (finalPoints.length >= 2) {
          const drawingTool: DrawingToolType = activeTool === 'move' ? 'curve' : activeTool;
          const processedPoints =
            drawingTool === 'curve' ? smoothCurvePoints(finalPoints, 4) : finalPoints;
          const smoothedSvg = generateSvgPath(processedPoints, drawingTool);

          const newRoute: RouteData = {
            tool: drawingTool,
            points: processedPoints,
            pathString: smoothedSvg,
            stops: [],
          };

          setPlayers((prev) =>
            prev.map((p) => {
              if (p.id === playerId) {
                if (p.isBall) {
                  // El balón acumula múltiples líneas de pase/pitch sin borrar las anteriores
                  if (p.route) {
                    return {
                      ...p,
                      extraRoutes: [...(p.extraRoutes || []), newRoute],
                    };
                  }
                  return {
                    ...p,
                    route: newRoute,
                  };
                }

                return {
                  ...p,
                  route: {
                    ...newRoute,
                    stops: p.route?.stops || [],
                  },
                };
              }
              return p;
            })
          );
          setUndoHistory((prev) => [...prev, playerId]);
        }
        return [];
      });
      drawingPlayerIdRef.current = null;
      baseSegmentPointsRef.current = [];
    });

  const handleUndo = () => {
    if (undoHistory.length === 0) {
      Alert.alert('Deshacer', 'No hay rutas recientes para deshacer.');
      return;
    }

    const newHistory = [...undoHistory];
    const lastPlayerId = newHistory.pop()!;

    setPlayers((prev) =>
      prev.map((p) => {
        if (p.id === lastPlayerId) {
          if (p.extraRoutes && p.extraRoutes.length > 0) {
            return {
              ...p,
              extraRoutes: p.extraRoutes.slice(0, -1),
            };
          }
          return {
            ...p,
            route: undefined,
          };
        }
        return p;
      })
    );

    setUndoHistory(newHistory);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      setIsPlaying(false);
      return;
    }

    if (hasFinishedAnimation) {
      setAnimatedPositions({});
      setHasFinishedAnimation(false);
    }

    setIsPlaying(true);
    animationStartTimeRef.current = Date.now();

    const routeLengths: { [id: string]: number } = {};
    let maxDuration = 0;

    players.forEach((p) => {
      if (p.isBall) return; // El balón permanece estático mostrando posibles pases
      if (p.route && p.route.points.length > 1) {
        const len = calculatePathLength(p.route.points);
        routeLengths[p.id] = len;
        const moveTime = (len / SPEED_PIXELS_PER_SECOND) * 1000;
        const stopsTime = (p.route.stops ? p.route.stops.length : 0) * 500;
        if (moveTime + stopsTime > maxDuration) maxDuration = moveTime + stopsTime;
      }
    });

    if (maxDuration === 0) {
      setIsPlaying(false);
      return;
    }

    const animateLoop = () => {
      const elapsed = Date.now() - animationStartTimeRef.current;
      const nextPositions: { [id: string]: RoutePoint } = {};

      players.forEach((p) => {
        if (p.isBall || !p.route || !p.route.points || p.route.points.length < 2) {
          nextPositions[p.id] = { x: p.x, y: p.y };
          return;
        }

        const totalLen = routeLengths[p.id];
        const stops = (p.route.stops || []).sort((a, b) => a - b);

        let timeRemaining = elapsed;
        let finalProgress = 0;

        let lastStopRatio = 0;
        for (let i = 0; i <= stops.length; i++) {
          const nextStopRatio = i < stops.length ? stops[i] : 1;
          const segmentRatio = nextStopRatio - lastStopRatio;
          const segmentPixels = segmentRatio * totalLen;
          const timeToRunSegment = (segmentPixels / SPEED_PIXELS_PER_SECOND) * 1000;

          if (timeRemaining <= timeToRunSegment) {
            const progressInSegment =
              timeToRunSegment > 0 ? timeRemaining / timeToRunSegment : 1;
            finalProgress = lastStopRatio + segmentRatio * progressInSegment;
            break;
          } else {
            timeRemaining -= timeToRunSegment;
            finalProgress = nextStopRatio;

            if (i < stops.length) {
              if (timeRemaining <= 500) {
                break;
              } else {
                timeRemaining -= 500;
              }
            }
          }
          lastStopRatio = nextStopRatio;
        }

        const boundedProgress = Math.min(1, Math.max(0, finalProgress));
        nextPositions[p.id] = getPointAtProgress(p.route.points, boundedProgress);
      });

      // Si el balón no tiene trayectoria propia, acompaña dinámicamente al QB
      const qbPlayer = players.find((p) => p.isQB || p.id === 'o-qb' || p.role === 'QB');
      if (qbPlayer) {
        const qbPos = nextPositions[qbPlayer.id] || { x: qbPlayer.x, y: qbPlayer.y };
        players.forEach((p) => {
          if (p.isBall && (!p.route || !p.route.points || p.route.points.length < 2)) {
            nextPositions[p.id] = { x: qbPos.x + 8, y: qbPos.y - 8 };
          }
        });
      }

      setAnimatedPositions(nextPositions);

      if (elapsed < maxDuration) {
        animationFrameRef.current = requestAnimationFrame(animateLoop);
      } else {
        setIsPlaying(false);
        setHasFinishedAnimation(true);
      }
    };

    animationFrameRef.current = requestAnimationFrame(animateLoop);
  };

  const handleResetPositions = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    setIsPlaying(false);
    setHasFinishedAnimation(false);
    setAnimatedPositions({});
  };

  const handleSavePlay = async () => {
    if (!playbook) return;

    try {
      setIsCapturing(true);
      await new Promise((resolve) => setTimeout(resolve, 100));

      let thumbnailUri: string | undefined = undefined;
      if (viewShotRef.current && viewShotRef.current.capture) {
        thumbnailUri = await viewShotRef.current.capture();
      }

      setIsCapturing(false);

      await savePlay(playbook.id, {
        id: playId,
        playbookId: playbook.id,
        name: playName.trim(),
        concept,
        yardage,
        fieldType,
        thumbnailUri,
        players,
      });

      navigation.goBack();
    } catch (error) {
      console.error('Error al guardar jugada:', error);
      setIsCapturing(false);
      Alert.alert('Error', 'No se pudo guardar la jugada.');
    }
  };

  return (
    <GestureHandlerRootView style={styles.rootContainer}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" {...({ backgroundColor: COLORS.background, translucent: true } as any)} />

        {/* Header */}
        <View
          style={[
            styles.header,
            { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 10 : 10 },
          ]}
        >
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.nameHeaderContainer}
            onPress={() => setIsNameModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.headerPlayName} numberOfLines={1}>
              {playName}
            </Text>
            <Ionicons name="pencil" size={14} color={COLORS.accent} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSavePlay}
            activeOpacity={0.8}
          >
            <Ionicons name="save-outline" size={18} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>Guardar</Text>
          </TouchableOpacity>
        </View>

        {/* Sub-header: Zona y Modo */}
        <View style={styles.subHeader}>
          <View style={styles.zoneToggleContainer}>
            <TouchableOpacity
              style={[
                styles.zoneToggleBtn,
                fieldType === 'open_field' && styles.zoneToggleBtnActive,
              ]}
              onPress={() => setFieldType('open_field')}
            >
              <Text
                style={[
                  styles.zoneToggleText,
                  fieldType === 'open_field' && styles.zoneToggleTextActive,
                ]}
              >
                Campo Abierto
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.zoneToggleBtn,
                fieldType === 'goal_line' && styles.zoneToggleBtnActive,
              ]}
              onPress={() => setFieldType('goal_line')}
            >
              <Text
                style={[
                  styles.zoneToggleText,
                  fieldType === 'goal_line' && styles.zoneToggleTextActive,
                ]}
              >
                Zona Gol
              </Text>
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.modeStatusBadge,
              isDrawingMode ? styles.modeStatusDraw : styles.modeStatusMove,
            ]}
          >
            <Ionicons
              name={activeTool === 'stop' ? 'pause-circle' : isDrawingMode ? 'brush' : 'move'}
              size={13}
              color="#FFFFFF"
            />
            <Text style={styles.modeStatusText}>
              {activeTool === 'stop'
                ? 'Toca para Stop (+0.5s)'
                : isDrawingMode
                ? `Dibujando (${activeTool.toUpperCase()})`
                : 'Modo Mover (Drag)'}
            </Text>
          </View>
        </View>

        {/* Combos de Concepto y Yardaje */}
        <View style={styles.combosRow}>
          <TouchableOpacity
            style={styles.comboButton}
            onPress={() => setPickerModalType('concept')}
            activeOpacity={0.75}
          >
            <Text style={styles.comboLabel}>Concepto:</Text>
            <Text style={styles.comboValue} numberOfLines={1}>
              {concept || 'Sin asignar'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.comboButton}
            onPress={() => setPickerModalType('yardage')}
            activeOpacity={0.75}
          >
            <Text style={styles.comboLabel}>Yardaje:</Text>
            <Text style={styles.comboValue} numberOfLines={1}>
              {yardage || 'Sin asignar'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Barra de Jugador Activo */}
        <View style={styles.playerBarContainer}>
          <Text style={styles.playerBarLabel}>Activo:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.playerBarScroll}
          >
            {players.map((p) => {
              const isSel = p.id === selectedPlayerId;
              const isOff = p.team === 'offense';
              const isBall = p.isBall;

              let borderColor = COLORS.defenseBorder;
              if (isSel) borderColor = '#FFFFFF';
              else if (isBall) borderColor = '#FFFFFF';
              else if (isOff) borderColor = COLORS.offenseBorder;

              let dotBg = COLORS.defensePrimary;
              if (isBall) dotBg = '#654321';
              else if (p.isQB) dotBg = COLORS.offenseBadge;
              else if (isOff) dotBg = COLORS.offensePrimary;

              return (
                <TouchableOpacity
                  key={`bar-${p.id}`}
                  style={[
                    styles.playerChip,
                    isSel && styles.playerChipSelected,
                    { borderColor },
                  ]}
                  onPress={() => handleSelectPlayer(p)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.chipDot, { backgroundColor: dotBg }]} />
                  <Text style={[styles.playerChipText, isSel && styles.playerChipTextSelected]}>
                    {p.isBall ? 'BALÓN' : p.isQB ? 'QB' : p.isRusher ? 'R' : p.label}
                  </Text>
                  {!!p.route && (
                    <Ionicons
                      name="checkmark"
                      size={12}
                      color={isSel ? '#FFFFFF' : COLORS.accent}
                      style={{ marginLeft: 2 }}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Lienzo de Cancha */}
        <View style={styles.fieldOuterContainer}>
          <ViewShot
            ref={viewShotRef}
            options={{ format: 'png', quality: 0.85 }}
            style={[
              styles.canvasContainer,
              { width: CANVAS_WIDTH, height: CANVAS_HEIGHT },
            ]}
          >
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <TurfField
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                fieldType={fieldType}
              />
            </View>

            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <RouteRenderer
                players={players}
                currentDrawingPlayerId={selectedPlayerId}
                currentDrawingPoints={drawingPoints}
                currentDrawingTool={
                  activeTool === 'move' || activeTool === 'stop' ? 'curve' : activeTool
                }
                userTeam={userTeam}
                isEditing={!isPlaying && !isCapturing}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
              />
            </View>

            <View
              style={StyleSheet.absoluteFill}
              pointerEvents={isDrawingMode ? 'none' : 'box-none'}
            >
              {/* 1. Jugadores regulares (Ofensiva y Defensiva) */}
              {players
                .filter((p) => !p.isBall)
                .map((player) => {
                  const animPos = animatedPositions[player.id];
                  const displayedPlayer: PlayerState = animPos
                    ? { ...player, x: animPos.x, y: animPos.y }
                    : player;

                  return (
                    <PlayerNode
                      key={player.id}
                      player={displayedPlayer}
                      isSelected={selectedPlayerId === player.id}
                      isDrawingMode={isDrawingMode}
                      onSelect={handleSelectPlayer}
                      onPositionChange={handlePositionChange}
                      fieldWidth={CANVAS_WIDTH}
                      fieldHeight={CANVAS_HEIGHT}
                    />
                  );
                })}

              {/* 2. BALÓN (Top Layer: siempre al final para dibujarse por encima de todos) */}
              {players
                .filter((p) => p.isBall)
                .map((ballPlayer) => {
                  const animPos = animatedPositions[ballPlayer.id];
                  const displayedBall: PlayerState = animPos
                    ? { ...ballPlayer, x: animPos.x, y: animPos.y }
                    : ballPlayer;

                  return (
                    <PlayerNode
                      key={ballPlayer.id}
                      player={displayedBall}
                      isSelected={selectedPlayerId === ballPlayer.id}
                      isDrawingMode={isDrawingMode}
                      onSelect={handleSelectPlayer}
                      onPositionChange={handlePositionChange}
                      fieldWidth={CANVAS_WIDTH}
                      fieldHeight={CANVAS_HEIGHT}
                    />
                  );
                })}
            </View>

            <GestureDetector gesture={drawGesture}>
              <View
                style={StyleSheet.absoluteFill}
                pointerEvents={isDrawingMode ? 'auto' : 'none'}
              />
            </GestureDetector>
          </ViewShot>
        </View>

        {/* Toolbar Inferior */}
        <View style={styles.bottomToolbar}>
          <View style={styles.toolsRow}>
            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'move' && styles.toolButtonActiveMove,
              ]}
              onPress={() => setActiveTool('move')}
              activeOpacity={0.7}
            >
              <Ionicons
                name="hand-left-outline"
                size={21}
                color={activeTool === 'move' ? '#00D2FF' : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'move' && { color: '#00D2FF', fontWeight: '800' },
                ]}
              >
                Mover
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'straight' && styles.toolButtonActive,
              ]}
              onPress={() => setActiveTool('straight')}
              activeOpacity={0.7}
            >
              <Ionicons
                name="remove-outline"
                size={22}
                color={activeTool === 'straight' ? COLORS.accent : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'straight' && styles.toolLabelActive,
                ]}
              >
                Recta
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'curve' && styles.toolButtonActive,
              ]}
              onPress={() => setActiveTool('curve')}
              activeOpacity={0.7}
            >
              <Ionicons
                name="git-commit-outline"
                size={20}
                color={activeTool === 'curve' ? COLORS.accent : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'curve' && styles.toolLabelActive,
                ]}
              >
                Curva
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'zigzag' && styles.toolButtonActive,
              ]}
              onPress={() => setActiveTool('zigzag')}
              activeOpacity={0.7}
            >
              <Ionicons
                name="trending-up-outline"
                size={20}
                color={activeTool === 'zigzag' ? COLORS.accent : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'zigzag' && styles.toolLabelActive,
                ]}
              >
                Zig-Zag
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'motion' && styles.toolButtonActive,
              ]}
              onPress={() => setActiveTool('motion')}
              activeOpacity={0.7}
            >
              <Ionicons
                name="ellipsis-horizontal"
                size={20}
                color={activeTool === 'motion' ? COLORS.accent : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'motion' && styles.toolLabelActive,
                ]}
              >
                Motion
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.toolButton,
                activeTool === 'stop' && styles.toolButtonActiveStop,
              ]}
              onPress={() => {
                setActiveTool('stop');
                Alert.alert(
                  'Modo Stop',
                  'Toca cualquier parte de una ruta dibujada para insertar una pausa de 0.5 segundos.'
                );
              }}
              activeOpacity={0.7}
            >
              <Ionicons
                name="pause-circle-outline"
                size={20}
                color={activeTool === 'stop' ? COLORS.warning : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.toolLabel,
                  activeTool === 'stop' && { color: COLORS.warning, fontWeight: '800' },
                ]}
              >
                Stop
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.toolButton, styles.undoButton]}
              onPress={handleUndo}
              activeOpacity={0.7}
            >
              <Ionicons name="arrow-undo-outline" size={20} color={COLORS.danger} />
              <Text style={[styles.toolLabel, { color: COLORS.danger }]}>Deshacer</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.animControlsRow}>
            <TouchableOpacity
              style={styles.resetButton}
              onPress={handleResetPositions}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh" size={17} color={COLORS.textSecondary} />
              <Text style={styles.resetButtonText}>Reiniciar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.playButton, isPlaying && styles.playButtonActive]}
              onPress={handleTogglePlay}
              activeOpacity={0.8}
            >
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color="#FFFFFF" />
              <Text style={styles.playButtonText}>
                {isPlaying ? 'Pausar' : hasFinishedAnimation ? 'Repetir' : 'Reproducir'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Modal para Editar Nombre de la Jugada */}
        <Modal
          visible={isNameModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setIsNameModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.nameModalContent}>
              <Text style={styles.modalTitle}>Nombre de la Jugada</Text>
              <TextInput
                style={styles.modalInput}
                value={playName}
                onChangeText={setPlayName}
                autoFocus
                selectTextOnFocus
              />
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={() => setIsNameModalVisible(false)}
              >
                <Text style={styles.modalConfirmText}>Listo</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* Modal Selector de Concepto o Yardaje */}
        <Modal
          visible={!!pickerModalType}
          transparent
          animationType="fade"
          onRequestClose={() => setPickerModalType(null)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setPickerModalType(null)}
          >
            <View style={styles.pickerModalContent}>
              <Text style={styles.modalTitle}>
                {pickerModalType === 'concept'
                  ? 'Seleccionar Concepto'
                  : 'Seleccionar Yardaje'}
              </Text>

              <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                <TouchableOpacity
                  style={[
                    styles.pickerOption,
                    ((pickerModalType === 'concept' && !concept) ||
                      (pickerModalType === 'yardage' && !yardage)) &&
                      styles.pickerOptionSelected,
                  ]}
                  onPress={() => {
                    if (pickerModalType === 'concept') setConcept(undefined);
                    else setYardage(undefined);
                    setPickerModalType(null);
                  }}
                >
                  <Text style={styles.pickerOptionText}>Ninguno</Text>
                </TouchableOpacity>

                {(pickerModalType === 'concept' ? CONCEPTS : YARDAGES).map((item) => {
                  const isSel =
                    pickerModalType === 'concept' ? concept === item : yardage === item;
                  return (
                    <TouchableOpacity
                      key={item}
                      style={[
                        styles.pickerOption,
                        isSel && styles.pickerOptionSelected,
                      ]}
                      onPress={() => {
                        if (pickerModalType === 'concept') {
                          setConcept(item as PlayConcept);
                        } else {
                          setYardage(item as PlayYardage);
                        }
                        setPickerModalType(null);
                      }}
                    >
                      <Text
                        style={[
                          styles.pickerOptionText,
                          isSel && styles.pickerOptionTextSelected,
                        ]}
                      >
                        {item}
                      </Text>
                      {isSel && <Ionicons name="checkmark" size={18} color={COLORS.accent} />}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  headerButton: {
    padding: 6,
  },
  nameHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceHighlight,
    maxWidth: SCREEN_WIDTH * 0.55,
  },
  headerPlayName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  subHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  zoneToggleContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceHighlight,
    borderRadius: 8,
    padding: 2,
  },
  zoneToggleBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  zoneToggleBtnActive: {
    backgroundColor: COLORS.accent,
  },
  zoneToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  zoneToggleTextActive: {
    color: '#FFFFFF',
  },
  modeStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 8,
    gap: 4,
  },
  modeStatusMove: {
    backgroundColor: 'rgba(0, 210, 255, 0.25)',
  },
  modeStatusDraw: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
  },
  modeStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  combosRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
  },
  comboButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceHighlight,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  comboLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  comboValue: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playerBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#0F1626',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    gap: 8,
  },
  playerBarLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  playerBarScroll: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  playerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 5,
  },
  playerChipSelected: {
    backgroundColor: '#1E293B',
    borderColor: '#FFFFFF',
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  playerChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  playerChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  fieldOuterContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  canvasContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  bottomToolbar: {
    flex: 1,
    backgroundColor: COLORS.cardBackground,
    borderTopWidth: 1,
    borderTopColor: COLORS.cardBorder,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  toolsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toolButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 10,
    minWidth: 44,
  },
  toolButtonActive: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  toolButtonActiveMove: {
    backgroundColor: 'rgba(0, 210, 255, 0.2)',
  },
  toolButtonActiveStop: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  undoButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  toolLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  toolLabelActive: {
    color: COLORS.accent,
  },
  animControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 6,
    gap: 10,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceHighlight,
  },
  resetButtonText: {
    color: COLORS.textSecondary,
    fontWeight: '700',
    fontSize: 13,
  },
  playButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.accent,
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 4,
  },
  playButtonActive: {
    backgroundColor: COLORS.warning,
  },
  playButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  nameModalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  modalConfirmBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalConfirmText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  pickerModalContent: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: 12,
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceHighlight,
    marginBottom: 6,
  },
  pickerOptionSelected: {
    backgroundColor: 'rgba(0, 229, 255, 0.15)',
    borderWidth: 1,
    borderColor: COLORS.accent,
  },
  pickerOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pickerOptionTextSelected: {
    color: COLORS.accent,
    fontWeight: '700',
  },
});