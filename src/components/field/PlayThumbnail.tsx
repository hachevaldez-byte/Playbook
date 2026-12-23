import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { Play } from '../../types/playbook';
import { COLORS } from '../../theme/colors';

interface PlayThumbnailProps {
  play: Play;
  width: number;
  height: number;
}

export const PlayThumbnail: React.FC<PlayThumbnailProps> = ({ play, width, height }) => {
  if (play.thumbnailUri) {
    return (
      <View style={[styles.container, { width, height }]}>
        <Image
          source={{ uri: play.thumbnailUri }}
          style={styles.image}
          resizeMode="cover"
        />
      </View>
    );
  }

  // Si aún no tiene thumbnail capturado en imagen, renderizamos el vector SVG directo
  const scaleX = width / 360;
  const scaleY = height / 520;
  const isGoalLine = play.fieldType === 'goal_line';
  const scrimmageY = 430 * scaleY;

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Fondo Cancha */}
        <Rect width={width} height={height} fill={COLORS.turfGreenDark} rx={8} />

        {isGoalLine && (
          <>
            <Rect
              x={0}
              y={0}
              width={width}
              height={60 * scaleY}
              fill="rgba(249, 115, 22, 0.25)"
            />
            <Line
              x1={0}
              y1={60 * scaleY}
              x2={width}
              y2={60 * scaleY}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          </>
        )}

        {/* Líneas de yardas */}
        <Line
          x1={0}
          y1={height * 0.25}
          x2={width}
          y2={height * 0.25}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={1}
        />
        <Line
          x1={0}
          y1={height * 0.5}
          x2={width}
          y2={height * 0.5}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={1}
        />
        <Line
          x1={0}
          y1={height * 0.75}
          x2={width}
          y2={height * 0.75}
          stroke="rgba(255,255,255,0.15)"
          strokeWidth={1}
        />

        {/* Línea de scrimmage */}
        <Line
          x1={0}
          y1={scrimmageY}
          x2={width}
          y2={scrimmageY}
          stroke={COLORS.scrimmageLine}
          strokeWidth={1.5}
          strokeDasharray="4,3"
        />

        {/* Rutas */}
        {play.players.map((player) => {
          if (!player.route || !player.route.points || player.route.points.length < 2) return null;
          const isOffense = player.team === 'offense';
          const stroke = player.isBall ? '#F59E0B' : isOffense ? COLORS.offenseRoute : COLORS.defenseRoute;
          const pts = player.route.points.map((p) => ({
            x: p.x * scaleX,
            y: p.y * scaleY,
          }));

          let pathD = `M ${pts[0].x} ${pts[0].y}`;
          for (let i = 1; i < pts.length; i++) {
            pathD += ` L ${pts[i].x} ${pts[i].y}`;
          }

          return (
            <Path
              key={`rt-${player.id}`}
              d={pathD}
              stroke={stroke}
              strokeWidth={2}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={player.route.tool === 'motion' ? '3,3' : undefined}
            />
          );
        })}

        {/* 1. Jugadores regulares (Ofensiva y Defensiva) */}
        {play.players
          .filter((p) => !p.isBall)
          .map((player) => {
            const px = player.x * scaleX;
            const py = player.y * scaleY;
            const isOffense = player.team === 'offense';
            const fill = player.isQB
              ? COLORS.offenseBadge
              : isOffense
              ? COLORS.offensePrimary
              : COLORS.defensePrimary;

            return (
              <Circle
                key={player.id}
                cx={px}
                cy={py}
                r={7}
                fill={fill}
                stroke={isOffense ? COLORS.offenseBorder : COLORS.defenseBorder}
                strokeWidth={1.2}
              />
            );
          })}

        {/* 2. BALÓN (Último elemento en SVG: Top Layer con contorno blanco de alto contraste) */}
        {(() => {
          const ball = play.players.find((p) => p.isBall);
          if (!ball) return null;
          const bx = ball.x * scaleX;
          const by = ball.y * scaleY;
          return (
            <G key="ball-svg">
              <Ellipse
                cx={bx}
                cy={by}
                rx={6.5}
                ry={4.2}
                fill="#654321"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
              <Line x1={bx - 2} y1={by - 1.5} x2={bx - 2} y2={by + 1.5} stroke="#FFFFFF" strokeWidth={0.8} />
              <Line x1={bx} y1={by - 1.5} x2={bx} y2={by + 1.5} stroke="#FFFFFF" strokeWidth={0.8} />
              <Line x1={bx + 2} y1={by - 1.5} x2={bx + 2} y2={by + 1.5} stroke="#FFFFFF" strokeWidth={0.8} />
            </G>
          );
        })()}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: COLORS.turfGreenDark,
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
