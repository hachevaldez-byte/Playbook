import { PlaybookModality, PlayerState } from '../types/playbook';

export function getDefaultPlayersForModality(
  modality: PlaybookModality,
  fieldWidth: number,
  fieldHeight: number
): PlayerState[] {
  // Coordenadas relativas al campo
  const centerX = fieldWidth / 2;
  const scrimmageY = fieldHeight * 0.76; // Tercio inferior para la línea de scrimmage
  const offenseY = scrimmageY + 18;
  const qbY = scrimmageY + 68;
  const defenseLineY = scrimmageY - 45;
  const rusherY = scrimmageY - 100; // Rusher a 7 yardas
  const safetyY = scrimmageY - 180;
  const BALL_OFFSET_X = 8;
  const BALL_OFFSET_Y = -8;

  const ballPlayer: PlayerState = {
    id: 'ball',
    team: 'ball',
    role: 'BALL',
    label: '',
    isBall: true,
    x: centerX + BALL_OFFSET_X,
    y: qbY + BALL_OFFSET_Y,
  };

  switch (modality) {
    case '5 vs 5':
      return [
        // OFENSIVA
        { id: 'o-c', team: 'offense', role: 'C', label: 'C', x: centerX, y: offenseY },
        { id: 'o-qb', team: 'offense', role: 'QB', label: 'QB', isQB: true, x: centerX, y: qbY },
        { id: 'o-wr1', team: 'offense', role: 'WR1', label: 'WR1', x: centerX - 120, y: offenseY },
        { id: 'o-wr2', team: 'offense', role: 'WR2', label: 'WR2', x: centerX + 120, y: offenseY },
        { id: 'o-rb', team: 'offense', role: 'RB', label: 'RB', x: centerX - 45, y: qbY },

        // DEFENSA
        { id: 'd-r', team: 'defense', role: 'R', label: 'R', isRusher: true, x: centerX, y: rusherY },
        { id: 'd-cb1', team: 'defense', role: 'CB1', label: 'CB1', x: centerX - 120, y: defenseLineY },
        { id: 'd-cb2', team: 'defense', role: 'CB2', label: 'CB2', x: centerX + 120, y: defenseLineY },
        { id: 'd-s1', team: 'defense', role: 'S1', label: 'S1', x: centerX - 55, y: safetyY },
        { id: 'd-s2', team: 'defense', role: 'S2', label: 'S2', x: centerX + 55, y: safetyY },

        // BALÓN (Top Layer: siempre al final)
        ballPlayer,
      ];

    case '6 vs 6':
      return [
        // OFENSIVA
        { id: 'o-c', team: 'offense', role: 'C', label: 'C', x: centerX, y: offenseY },
        { id: 'o-qb', team: 'offense', role: 'QB', label: 'QB', isQB: true, x: centerX, y: qbY },
        { id: 'o-wr1', team: 'offense', role: 'WR1', label: 'WR1', x: centerX - 130, y: offenseY },
        { id: 'o-wr2', team: 'offense', role: 'WR2', label: 'WR2', x: centerX + 130, y: offenseY },
        { id: 'o-wr3', team: 'offense', role: 'WR3', label: 'WR3', x: centerX + 65, y: offenseY },
        { id: 'o-rb', team: 'offense', role: 'RB', label: 'RB', x: centerX - 45, y: qbY },

        // DEFENSA
        { id: 'd-r', team: 'defense', role: 'R', label: 'R', isRusher: true, x: centerX, y: rusherY },
        { id: 'd-cb1', team: 'defense', role: 'CB1', label: 'CB1', x: centerX - 130, y: defenseLineY },
        { id: 'd-cb2', team: 'defense', role: 'CB2', label: 'CB2', x: centerX + 130, y: defenseLineY },
        { id: 'd-lb', team: 'defense', role: 'LB', label: 'LB', x: centerX + 50, y: defenseLineY - 30 },
        { id: 'd-s1', team: 'defense', role: 'S1', label: 'S1', x: centerX - 60, y: safetyY },
        { id: 'd-s2', team: 'defense', role: 'S2', label: 'S2', x: centerX + 60, y: safetyY },

        // BALÓN (Top Layer: siempre al final)
        ballPlayer,
      ];

    case '7 vs 7':
      return [
        // OFENSIVA
        { id: 'o-c', team: 'offense', role: 'C', label: 'C', x: centerX, y: offenseY },
        { id: 'o-qb', team: 'offense', role: 'QB', label: 'QB', isQB: true, x: centerX, y: qbY },
        { id: 'o-wr1', team: 'offense', role: 'WR1', label: 'WR1', x: centerX - 140, y: offenseY },
        { id: 'o-wr2', team: 'offense', role: 'WR2', label: 'WR2', x: centerX + 140, y: offenseY },
        { id: 'o-wr3', team: 'offense', role: 'WR3', label: 'WR3', x: centerX - 75, y: offenseY },
        { id: 'o-te', team: 'offense', role: 'TE', label: 'TE', x: centerX + 45, y: offenseY },
        { id: 'o-rb', team: 'offense', role: 'RB', label: 'RB', x: centerX - 40, y: qbY },

        // DEFENSA
        { id: 'd-r', team: 'defense', role: 'R', label: 'R', isRusher: true, x: centerX, y: rusherY },
        { id: 'd-cb1', team: 'defense', role: 'CB1', label: 'CB1', x: centerX - 140, y: defenseLineY },
        { id: 'd-cb2', team: 'defense', role: 'CB2', label: 'CB2', x: centerX + 140, y: defenseLineY },
        { id: 'd-mlb', team: 'defense', role: 'MLB', label: 'MLB', x: centerX - 40, y: defenseLineY - 30 },
        { id: 'd-wlb', team: 'defense', role: 'WLB', label: 'WLB', x: centerX + 40, y: defenseLineY - 30 },
        { id: 'd-fs', team: 'defense', role: 'FS', label: 'FS', x: centerX - 60, y: safetyY },
        { id: 'd-ss', team: 'defense', role: 'SS', label: 'SS', x: centerX + 60, y: safetyY },

        // BALÓN (Top Layer: siempre al final)
        ballPlayer,
      ];

    case '8 vs 8':
      return [
        // OFENSIVA
        { id: 'o-c', team: 'offense', role: 'C', label: 'C', x: centerX, y: offenseY },
        { id: 'o-lg', team: 'offense', role: 'LG', label: 'LG', x: centerX - 30, y: offenseY },
        { id: 'o-rg', team: 'offense', role: 'RG', label: 'RG', x: centerX + 30, y: offenseY },
        { id: 'o-qb', team: 'offense', role: 'QB', label: 'QB', isQB: true, x: centerX, y: qbY },
        { id: 'o-wr1', team: 'offense', role: 'WR1', label: 'WR1', x: centerX - 145, y: offenseY },
        { id: 'o-wr2', team: 'offense', role: 'WR2', label: 'WR2', x: centerX + 145, y: offenseY },
        { id: 'o-te', team: 'offense', role: 'TE', label: 'TE', x: centerX + 70, y: offenseY },
        { id: 'o-rb', team: 'offense', role: 'RB', label: 'RB', x: centerX - 40, y: qbY },

        // DEFENSA
        { id: 'd-r', team: 'defense', role: 'R', label: 'R', isRusher: true, x: centerX - 25, y: rusherY },
        { id: 'd-dt', team: 'defense', role: 'DT', label: 'DT', x: centerX + 25, y: defenseLineY },
        { id: 'd-cb1', team: 'defense', role: 'CB1', label: 'CB1', x: centerX - 145, y: defenseLineY },
        { id: 'd-cb2', team: 'defense', role: 'CB2', label: 'CB2', x: centerX + 145, y: defenseLineY },
        { id: 'd-mlb', team: 'defense', role: 'MLB', label: 'MLB', x: centerX - 50, y: defenseLineY - 30 },
        { id: 'd-olb', team: 'defense', role: 'OLB', label: 'OLB', x: centerX + 50, y: defenseLineY - 30 },
        { id: 'd-fs', team: 'defense', role: 'FS', label: 'FS', x: centerX - 70, y: safetyY },
        { id: 'd-ss', team: 'defense', role: 'SS', label: 'SS', x: centerX + 70, y: safetyY },

        // BALÓN (Top Layer: siempre al final)
        ballPlayer,
      ];
  }
}