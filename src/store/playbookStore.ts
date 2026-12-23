import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Playbook, Play, PlaybookType, PlaybookCategory, PlaybookModality } from '../types/playbook';

const STORAGE_KEY = '@flag_playbooks_store_v1';

interface PlaybookState {
  playbooks: Playbook[];
  isLoading: boolean;
  loadPlaybooks: () => Promise<void>;
  createPlaybook: (data: {
    name: string;
    type: PlaybookType;
    category: PlaybookCategory;
    modality: PlaybookModality;
  }) => Promise<Playbook>;
  deletePlaybook: (id: string) => Promise<void>;
  getPlaybook: (id: string) => Playbook | undefined;
  savePlay: (playbookId: string, playData: Omit<Play, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<Play>;
  deletePlay: (playbookId: string, playId: string) => Promise<void>;
  getPlay: (playbookId: string, playId: string) => Play | undefined;
}

export const usePlaybookStore = create<PlaybookState>((set, get) => ({
  playbooks: [],
  isLoading: true,

  loadPlaybooks: async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        set({ playbooks: JSON.parse(data), isLoading: false });
      } else {
        // Seed inicial con un playbook de ejemplo para visualización inmediata
        const samplePlaybooks: Playbook[] = [
          {
            id: 'sample-pb-1',
            name: 'Ofensiva 5v5 Razzle Dazzle',
            type: 'Ofensivo',
            category: 'Libre',
            modality: '5 vs 5',
            createdAt: Date.now(),
            updatedAt: Date.now(),
            plays: [
              {
                id: 'sample-play-1',
                playbookId: 'sample-pb-1',
                name: 'Flood Right / Post Corner',
                fieldType: 'open_field',
                createdAt: Date.now(),
                updatedAt: Date.now(),
                players: [
                  {
                    id: 'o-c',
                    team: 'offense',
                    role: 'C',
                    label: 'C',
                    x: 180,
                    y: 440,
                    route: {
                      tool: 'straight',
                      points: [{ x: 180, y: 440 }, { x: 180, y: 340 }, { x: 230, y: 310 }],
                      pathString: 'M 180 440 L 180 340 L 230 310',
                      stops: [],
                    },
                  },
                  {
                    id: 'o-qb',
                    team: 'offense',
                    role: 'QB',
                    label: 'QB',
                    isQB: true,
                    x: 180,
                    y: 500,
                  },
                  {
                    id: 'o-wr1',
                    team: 'offense',
                    role: 'WR1',
                    label: 'WR1',
                    x: 60,
                    y: 440,
                    route: {
                      tool: 'curve',
                      points: [{ x: 60, y: 440 }, { x: 60, y: 300 }, { x: 140, y: 220 }, { x: 280, y: 160 }],
                      pathString: 'M 60 440 C 60 300 140 220 280 160',
                      stops: [0.5],
                    },
                  },
                  {
                    id: 'o-wr2',
                    team: 'offense',
                    role: 'WR2',
                    label: 'WR2',
                    x: 300,
                    y: 440,
                    route: {
                      tool: 'zigzag',
                      points: [{ x: 300, y: 440 }, { x: 300, y: 320 }, { x: 330, y: 270 }],
                      pathString: 'M 300 440 L 300 320 L 330 270',
                      stops: [],
                    },
                  },
                  {
                    id: 'o-rb',
                    team: 'offense',
                    role: 'RB',
                    label: 'RB',
                    x: 120,
                    y: 500,
                    route: {
                      tool: 'motion',
                      points: [{ x: 120, y: 500 }, { x: 60, y: 480 }, { x: 40, y: 380 }],
                      pathString: 'M 120 500 L 60 480 L 40 380',
                      stops: [],
                    },
                  },
                  {
                    id: 'd-rusher',
                    team: 'defense',
                    role: 'R',
                    label: 'R',
                    isRusher: true,
                    x: 180,
                    y: 280,
                    route: {
                      tool: 'straight',
                      points: [{ x: 180, y: 280 }, { x: 180, y: 460 }],
                      pathString: 'M 180 280 L 180 460',
                      stops: [],
                    },
                  },
                  {
                    id: 'd-cb1',
                    team: 'defense',
                    role: 'CB1',
                    label: 'CB1',
                    x: 60,
                    y: 350,
                  },
                  {
                    id: 'd-cb2',
                    team: 'defense',
                    role: 'CB2',
                    label: 'CB2',
                    x: 300,
                    y: 350,
                  },
                  {
                    id: 'd-s1',
                    team: 'defense',
                    role: 'S1',
                    label: 'S1',
                    x: 130,
                    y: 200,
                  },
                  {
                    id: 'd-s2',
                    team: 'defense',
                    role: 'S2',
                    label: 'S2',
                    x: 230,
                    y: 200,
                  },
                ],
              },
            ],
          },
        ];
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(samplePlaybooks));
        set({ playbooks: samplePlaybooks, isLoading: false });
      }
    } catch (error) {
      console.error('Error al cargar playbooks:', error);
      set({ isLoading: false });
    }
  },

  createPlaybook: async ({ name, type, category, modality }) => {
    const newPlaybook: Playbook = {
      id: `pb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: name.trim(),
      type,
      category,
      modality,
      plays: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [newPlaybook, ...get().playbooks];
    set({ playbooks: updated });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newPlaybook;
  },

  deletePlaybook: async (id: string) => {
    const updated = get().playbooks.filter((pb) => pb.id !== id);
    set({ playbooks: updated });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  getPlaybook: (id: string) => {
    return get().playbooks.find((pb) => pb.id === id);
  },

  savePlay: async (playbookId, playData) => {
    const playbooks = [...get().playbooks];
    const pbIndex = playbooks.findIndex((pb) => pb.id === playbookId);
    if (pbIndex === -1) throw new Error('Playbook no encontrado');

    const targetPlaybook = { ...playbooks[pbIndex] };
    const plays = [...targetPlaybook.plays];

    let savedPlay: Play;
    if (playData.id) {
      // Editar existente
      const playIndex = plays.findIndex((p) => p.id === playData.id);
      savedPlay = {
        ...(plays[playIndex] || {}),
        ...playData,
        id: playData.id,
        playbookId,
        updatedAt: Date.now(),
      } as Play;
      if (playIndex >= 0) {
        plays[playIndex] = savedPlay;
      } else {
        plays.push(savedPlay);
      }
    } else {
      // Crear nueva jugada
      savedPlay = {
        ...playData,
        id: `play-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        playbookId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      plays.push(savedPlay);
    }

    targetPlaybook.plays = plays;
    targetPlaybook.updatedAt = Date.now();
    playbooks[pbIndex] = targetPlaybook;

    set({ playbooks });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(playbooks));
    return savedPlay;
  },

  deletePlay: async (playbookId, playId) => {
    const playbooks = [...get().playbooks];
    const pbIndex = playbooks.findIndex((pb) => pb.id === playbookId);
    if (pbIndex === -1) return;

    const targetPlaybook = { ...playbooks[pbIndex] };
    targetPlaybook.plays = targetPlaybook.plays.filter((p) => p.id !== playId);
    targetPlaybook.updatedAt = Date.now();
    playbooks[pbIndex] = targetPlaybook;

    set({ playbooks });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(playbooks));
  },

  getPlay: (playbookId, playId) => {
    const pb = get().playbooks.find((p) => p.id === playbookId);
    return pb?.plays.find((p) => p.id === playId);
  },
}));
