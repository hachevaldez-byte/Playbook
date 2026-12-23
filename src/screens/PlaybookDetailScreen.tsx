import React, { useState, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
  StatusBar,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { usePlaybookStore } from '../store/playbookStore';
import { Play, PlayConcept, PlayYardage } from '../types/playbook';
import { COLORS } from '../theme/colors';
import { PlayThumbnail } from '../components/field/PlayThumbnail';
import { ConfirmationModal } from '../components/common/ConfirmationModal';
import { exportPlaybookToPdf } from '../utils/pdfGenerator';
import { Ionicons } from '@expo/vector-icons';
import { setupSafeInterstitial, SafeInterstitialManager } from '../services/adMobService';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'PlaybookDetail'>;
type DetailRouteProp = RouteProp<RootStackParamList, 'PlaybookDetail'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_PADDING = 16;
const GRID_GAP = 12;
const CARD_WIDTH = (SCREEN_WIDTH - GRID_PADDING * 2 - GRID_GAP) / 2;
const THUMBNAIL_HEIGHT = CARD_WIDTH * 1.35;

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

export const PlaybookDetailScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<DetailRouteProp>();
  const { playbookId } = route.params;

  const { getPlaybook, deletePlay } = usePlaybookStore();
  const playbook = getPlaybook(playbookId);

  const [selectedPlayForMenu, setSelectedPlayForMenu] = useState<Play | null>(null);
  const [playToDelete, setPlayToDelete] = useState<Play | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Filtros combinables
  const [selectedConcept, setSelectedConcept] = useState<PlayConcept | null>(null);
  const [selectedYardage, setSelectedYardage] = useState<PlayYardage | null>(null);

  // --- LÓGICA DE ANUNCIOS SEGURA (AdMob) ---
  const adManagerRef = useRef<SafeInterstitialManager | null>(null);

  useEffect(() => {
    const manager = setupSafeInterstitial();
    adManagerRef.current = manager;

    return () => {
      manager.destroy();
    };
  }, []);

  const handleCreatePlay = () => {
    if (adManagerRef.current) {
      adManagerRef.current.show(() => {
        if (playbook) {
          navigation.navigate('PlayDesigner', { playbookId: playbook.id });
        }
      });
    } else if (playbook) {
      navigation.navigate('PlayDesigner', { playbookId: playbook.id });
    }
  };
  // ----------------------------------

  if (!playbook) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Playbook no encontrado</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Volver al Inicio</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const allPlays = playbook.plays || [];
  const filteredPlays = allPlays.filter((play) => {
    const matchConcept = !selectedConcept || play.concept === selectedConcept;
    const matchYardage = !selectedYardage || play.yardage === selectedYardage;
    return matchConcept && matchYardage;
  });

  const handleExportPdf = async () => {
    if (allPlays.length === 0) {
      Alert.alert(
        'Sin jugadas',
        'Agrega al menos una jugada a este playbook para poder exportarlo a PDF.'
      );
      return;
    }

    try {
      setIsExportingPdf(true);
      await exportPlaybookToPdf(playbook);
    } catch (error: any) {
      console.error('Error al exportar PDF:', error);
      Alert.alert('Error', error.message || 'No se pudo generar el PDF.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handlePlayLongPress = (play: Play) => {
    setSelectedPlayForMenu(play);
  };

  const handleConfirmDeletePlay = async () => {
    if (playToDelete) {
      await deletePlay(playbook.id, playToDelete.id);
      setPlayToDelete(null);
    }
  };

  const renderPlayItem = ({ item }: { item: Play }) => {
    return (
      <TouchableOpacity
        style={styles.playCard}
        activeOpacity={0.85}
        onPress={() =>
          navigation.navigate('PlayDesigner', {
            playbookId: playbook.id,
            playId: item.id,
          })
        }
        onLongPress={() => handlePlayLongPress(item)}
      >
        <View style={styles.thumbnailWrapper}>
          <PlayThumbnail
            play={item}
            width={CARD_WIDTH}
            height={THUMBNAIL_HEIGHT}
          />
          <TouchableOpacity
            style={styles.menuDotsBtn}
            onPress={() => handlePlayLongPress(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="ellipsis-vertical" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.cardInfo}>
          <Text style={styles.playName} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.playTagRow}>
            <View
              style={[
                styles.zoneTag,
                item.fieldType === 'goal_line' ? styles.goalZoneTag : styles.openZoneTag,
              ]}
            >
              <Text style={styles.zoneTagText}>
                {item.fieldType === 'goal_line' ? 'Zona Gol' : 'Campo Abierto'}
              </Text>
            </View>

            {!!item.concept && (
              <View style={[styles.zoneTag, styles.conceptTag]}>
                <Text style={styles.zoneTagText}>{item.concept}</Text>
              </View>
            )}

            {!!item.yardage && (
              <View style={[styles.zoneTag, styles.yardageTag]}>
                <Text style={styles.zoneTagText}>{item.yardage}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" {...({ backgroundColor: COLORS.background, translucent: true } as any)} />

      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 0) + 14 : 14 },
        ]}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {playbook.name}
          </Text>
          <Text style={styles.headerSubtitle}>
            {playbook.type.toUpperCase()} • {playbook.category} • {playbook.modality}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.exportPdfButton}
          onPress={handleExportPdf}
          disabled={isExportingPdf}
          activeOpacity={0.8}
        >
          {isExportingPdf ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
              <Text style={styles.exportPdfText}>PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Filtros por Concepto y Yardaje */}
      {allPlays.length > 0 && (
        <View style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Text style={styles.filterLabel}>Concepto:</Text>
            <TouchableOpacity
              style={[styles.filterChip, !selectedConcept && styles.filterChipActive]}
              onPress={() => setSelectedConcept(null)}
            >
              <Text
                style={[styles.filterChipText, !selectedConcept && styles.filterChipTextActive]}
              >
                Todos
              </Text>
            </TouchableOpacity>
            {CONCEPTS.map((c) => {
              const active = selectedConcept === c;
              return (
                <TouchableOpacity
                  key={c}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setSelectedConcept(active ? null : c)}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {c}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Text style={styles.filterLabel}>Yardaje:</Text>
            <TouchableOpacity
              style={[styles.filterChip, !selectedYardage && styles.filterChipActive]}
              onPress={() => setSelectedYardage(null)}
            >
              <Text
                style={[styles.filterChipText, !selectedYardage && styles.filterChipTextActive]}
              >
                Todos
              </Text>
            </TouchableOpacity>
            {YARDAGES.map((y) => {
              const active = selectedYardage === y;
              return (
                <TouchableOpacity
                  key={y}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setSelectedYardage(active ? null : y)}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {y}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Grid de Jugadas */}
      <FlatList
        data={filteredPlays}
        keyExtractor={(item) => item.id}
        renderItem={renderPlayItem}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          allPlays.length > 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="filter-outline" size={40} color={COLORS.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No hay jugadas con estos filtros</Text>
              <Text style={styles.emptySubtitle}>
                Prueba cambiando el concepto o el yardaje seleccionado.
              </Text>
              <TouchableOpacity
                style={styles.emptyAddButton}
                onPress={() => {
                  setSelectedConcept(null);
                  setSelectedYardage(null);
                }}
              >
                <Ionicons name="refresh" size={18} color="#FFFFFF" />
                <Text style={styles.emptyAddButtonText}>Limpiar filtros</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="football-outline" size={48} color={COLORS.textMuted} />
              </View>
              <Text style={styles.emptyTitle}>No hay jugadas creadas</Text>
              <Text style={styles.emptySubtitle}>
                Presiona el botón "+" para diseñar tu primera jugada táctica en la pizarra interactiva.
              </Text>
              <TouchableOpacity style={styles.emptyAddButton} onPress={handleCreatePlay}>
                <Ionicons name="add" size={20} color="#FFFFFF" />
                <Text style={styles.emptyAddButtonText}>Diseñar Primera Jugada</Text>
              </TouchableOpacity>
            </View>
          )
        }
      />

      {/* Botón flotante (+) conectado al anuncio */}
      <TouchableOpacity style={styles.fab} onPress={handleCreatePlay} activeOpacity={0.85}>
        <Ionicons name="add" size={30} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Menú Contextual */}
      <Modal
        visible={!!selectedPlayForMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPlayForMenu(null)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setSelectedPlayForMenu(null)}
        >
          <View style={styles.menuSheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.menuPlayTitle} numberOfLines={1}>
              {selectedPlayForMenu?.name}
            </Text>

            <TouchableOpacity
              style={styles.menuOption}
              onPress={() => {
                const play = selectedPlayForMenu;
                setSelectedPlayForMenu(null);
                if (play) {
                  navigation.navigate('PlayDesigner', {
                    playbookId: playbook.id,
                    playId: play.id,
                  });
                }
              }}
            >
              <Ionicons name="create-outline" size={22} color={COLORS.accent} />
              <Text style={styles.menuOptionText}>Editar Jugada</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuOption, styles.menuOptionDestructive]}
              onPress={() => {
                const play = selectedPlayForMenu;
                setSelectedPlayForMenu(null);
                if (play) {
                  setPlayToDelete(play);
                }
              }}
            >
              <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
              <Text style={[styles.menuOptionText, { color: COLORS.danger }]}>
                Eliminar Jugada
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <ConfirmationModal
        visible={!!playToDelete}
        title="¿Eliminar Jugada?"
        message={`¿Estás seguro de que deseas eliminar permanentemente la jugada "${playToDelete?.name}"?`}
        confirmText="Eliminar"
        cancelText="Cancelar"
        isDestructive={true}
        onConfirm={handleConfirmDeletePlay}
        onCancel={() => setPlayToDelete(null)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
    letterSpacing: 0.5,
  },
  exportPdfButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  exportPdfText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  filtersContainer: {
    backgroundColor: COLORS.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.cardBorder,
    paddingVertical: 8,
    gap: 6,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 6,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    marginRight: 2,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceHighlight,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  filterChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    padding: GRID_PADDING,
    paddingBottom: 90,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: GRID_GAP,
  },
  playCard: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.cardBackground,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  thumbnailWrapper: {
    position: 'relative',
    backgroundColor: COLORS.turfGreenDark,
  },
  menuDotsBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    padding: 10,
    gap: 6,
  },
  playName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  playTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  zoneTag: {
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  openZoneTag: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
  },
  goalZoneTag: {
    backgroundColor: 'rgba(249, 115, 22, 0.18)',
  },
  conceptTag: {
    backgroundColor: 'rgba(0, 210, 255, 0.16)',
  },
  yardageTag: {
    backgroundColor: 'rgba(168, 85, 247, 0.18)',
  },
  zoneTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  menuSheet: {
    backgroundColor: COLORS.cardBackground,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    gap: 16,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  menuPlayTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: COLORS.surfaceHighlight,
  },
  menuOptionDestructive: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  menuOptionText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 70,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.cardBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  emptyAddButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  backBtn: {
    backgroundColor: COLORS.accent,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
  },
  backBtnText: {
    color: '#FFF',
    fontWeight: '700',
  },
});