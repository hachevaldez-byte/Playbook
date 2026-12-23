import React from 'react';
import Svg, { Line, Path, Polygon, G } from 'react-native-svg';
import { DrawingToolType, PlayerState, RoutePoint } from '../../types/playbook';
import { COLORS } from '../../theme/colors';
import {
  calculateArrowHead,
  calculateStopTicks,
  generateSvgPath,
} from '../../utils/routeGeometry';

interface RouteRendererProps {
  players: PlayerState[];
  currentDrawingPlayerId: string | null;
  currentDrawingPoints: RoutePoint[];
  currentDrawingTool: DrawingToolType;
  userTeam: 'offense' | 'defense';
  isEditing: boolean;
  width: number;
  height: number;
}

export const RouteRenderer: React.FC<RouteRendererProps> = ({
  players,
  currentDrawingPlayerId,
  currentDrawingPoints,
  currentDrawingTool,
  userTeam,
  isEditing,
  width,
  height,
}) => {
  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', top: 0, left: 0 }}
      pointerEvents="none"
    >
      {/* 1. Rutas existentes de los jugadores y del balón */}
      {players.map((player) => {
        const allRoutes = [
          ...(player.route && player.route.points?.length >= 2 ? [player.route] : []),
          ...(player.extraRoutes?.filter((r) => r.points?.length >= 2) || []),
        ];

        if (allRoutes.length === 0) {
          return null;
        }

        const isBall = player.isBall || player.team === 'ball';
        const isUserTeam = player.team === userTeam || isBall;

        // En animación o exportación, rival es 100% invisible. En edición: opacity 0.3
        if (!isUserTeam && !isEditing) {
          return null;
        }

        const opacity = isUserTeam ? 1.0 : 0.3;
        const isOffense = player.team === 'offense';
        const strokeColor = isBall
          ? '#F59E0B'
          : isOffense
          ? COLORS.offenseRoute
          : COLORS.defenseRoute;

        return (
          <G key={`routes-${player.id}`} opacity={opacity}>
            {allRoutes.map((routeItem, routeIdx) => {
              const isDashed = routeItem.tool === 'motion' || isBall;
              const pathD =
                routeItem.pathString || generateSvgPath(routeItem.points, routeItem.tool);
              const stopsTicks = calculateStopTicks(routeItem.points, routeItem.stops || []);
              const arrow = calculateArrowHead(routeItem.points);

              return (
                <G key={`route-${player.id}-${routeIdx}`}>
                  <Path
                    d={pathD}
                    stroke={strokeColor}
                    strokeWidth={isBall ? 2.5 : 3}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={isDashed ? '6,5' : undefined}
                  />

                  {stopsTicks.map((tick, i) => (
                    <Line
                      key={`stop-${player.id}-${routeIdx}-${i}`}
                      x1={tick.x1}
                      y1={tick.y1}
                      x2={tick.x2}
                      y2={tick.y2}
                      stroke={strokeColor}
                      strokeWidth={3.5}
                      strokeLinecap="round"
                    />
                  ))}

                  {arrow && (
                    <Polygon
                      points={`${arrow.tip.x},${arrow.tip.y} ${arrow.p1.x},${arrow.p1.y} ${arrow.p2.x},${arrow.p2.y}`}
                      fill={strokeColor}
                    />
                  )}
                </G>
              );
            })}
          </G>
        );
      })}

      {/* 2. Trazo en progreso mientras el usuario dibuja con el dedo */}
      {currentDrawingPlayerId && currentDrawingPoints.length > 1 && (
        <G opacity={0.9}>
          <Path
            d={generateSvgPath(currentDrawingPoints, currentDrawingTool)}
            stroke={COLORS.accent}
            strokeWidth={3.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={currentDrawingTool === 'motion' ? '5,5' : undefined}
          />
        </G>
      )}
    </Svg>
  );
};