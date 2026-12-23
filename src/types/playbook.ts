export type PlaybookType = 'Ofensivo' | 'Defensivo';

export type PlaybookCategory =
  | 'U6'
  | 'U8'
  | 'U10'
  | 'U12'
  | 'U14'
  | 'U15'
  | 'U17'
  | 'U18'
  | 'Libre';

export type PlaybookModality = '5 vs 5' | '6 vs 6' | '7 vs 7' | '8 vs 8';

export type FieldZoneType = 'open_field' | 'goal_line';

export type DrawingToolType = 'straight' | 'curve' | 'zigzag' | 'motion' | 'stop';

export type DesignerToolType = 'move' | 'straight' | 'curve' | 'zigzag' | 'motion' | 'stop';

export type PlayConcept =
  | 'Smash'
  | 'Flood'
  | 'Levels'
  | 'Mesh'
  | 'Dagger'
  | 'Drive'
  | 'Y-Cross'
  | 'Four Verticals';

export type PlayYardage =
  | 'Corto yardaje'
  | 'Corrida'
  | 'Medio yardaje'
  | 'Largo yardaje';

export interface RoutePoint {
  x: number;
  y: number;
}

export interface RouteData {
  tool: DrawingToolType;
  points: RoutePoint[];
  pathString: string;
  stops: number[]; // Guarda el % de progreso (0 a 1) donde el usuario hizo tap
}

export interface PlayerState {
  id: string;
  team: 'offense' | 'defense' | 'ball';
  role: string;
  label: string;
  isQB?: boolean;
  isRusher?: boolean;
  isBall?: boolean;
  x: number; // Posición X en el canvas
  y: number; // Posición Y en el canvas
  route?: RouteData;
  extraRoutes?: RouteData[]; // Rutas adicionales (ej. múltiples pases/pitch del balón)
}

export interface Play {
  id: string;
  playbookId: string;
  name: string;
  concept?: PlayConcept;
  yardage?: PlayYardage;
  thumbnailUri?: string;
  thumbnailSvg?: string;
  fieldType: FieldZoneType;
  players: PlayerState[];
  createdAt: number;
  updatedAt: number;
}

export interface Playbook {
  id: string;
  name: string;
  type: PlaybookType;
  category: PlaybookCategory;
  modality: PlaybookModality;
  plays: Play[];
  createdAt: number;
  updatedAt: number;
}