import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Line, Pattern, Rect, Text as SvgText } from 'react-native-svg';
import { COLORS } from '../../theme/colors';
import { FieldZoneType } from '../../types/playbook';

interface TurfFieldProps {
  width: number;
  height: number;
  fieldType: FieldZoneType;
}

export const TurfField: React.FC<TurfFieldProps> = ({ width, height, fieldType }) => {
  const isGoalLine = fieldType === 'goal_line';
  const scrimmageY = height * 0.76;
  const endzoneHeight = height * 0.18;

  // Marcas de yardas (4 líneas principales en el campo de juego)
  const yardLines = [0.18, 0.32, 0.46, 0.60];

  return (
    <View style={[styles.container, { width, height }]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          {/* Textura de Césped Sintético */}
          <Pattern id="syntheticTurf" width="24" height="24" patternUnits="userSpaceOnUse">
            <Rect width="24" height="24" fill={COLORS.turfGreenDark} />
            <Rect x="0" y="0" width="12" height="12" fill={COLORS.turfGreenLight} opacity="0.35" />
            <Rect x="12" y="12" width="12" height="12" fill={COLORS.turfGreenLight} opacity="0.35" />
          </Pattern>
        </Defs>

        {/* Base Césped */}
        <Rect width={width} height={height} fill="url(#syntheticTurf)" />

        {/* Zona de Gol (Endzone) o Campo Abierto */}
        {isGoalLine ? (
          <>
            {/* Franja de Anotación (Endzone) */}
            <Rect
              x={0}
              y={0}
              width={width}
              height={endzoneHeight}
              fill="rgba(234, 88, 12, 0.3)"
            />
            {/* Línea de Goal (Gol) */}
            <Line
              x1={0}
              y1={endzoneHeight}
              x2={width}
              y2={endzoneHeight}
              stroke="#FFFFFF"
              strokeWidth={3}
            />
            <SvgText
              x={width / 2}
              y={endzoneHeight * 0.58}
              fill="rgba(255, 255, 255, 0.75)"
              fontSize="16"
              fontWeight="900"
              textAnchor="middle"
              letterSpacing="6"
            >
              END ZONE
            </SvgText>
          </>
        ) : (
          <>
            {/* Campo abierto: línea límite superior */}
            <Line
              x1={0}
              y1={height * 0.08}
              x2={width}
              y2={height * 0.08}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth={1.5}
            />
            <SvgText
              x={width / 2}
              y={height * 0.055}
              fill="rgba(255, 255, 255, 0.4)"
              fontSize="11"
              fontWeight="800"
              textAnchor="middle"
              letterSpacing="3"
            >
              CAMPO ABIERTO
            </SvgText>
          </>
        )}

        {/* Líneas de yardas horizontales */}
        {yardLines.map((ratio, index) => {
          const y = height * ratio;
          return (
            <React.Fragment key={`yard-${index}`}>
              <Line
                x1={0}
                y1={y}
                x2={width}
                y2={y}
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={1.5}
              />
              {/* Hash marks en el centro */}
              <Line
                x1={width / 2 - 25}
                y1={y - 5}
                x2={width / 2 - 25}
                y2={y + 5}
                stroke="rgba(255, 255, 255, 0.35)"
                strokeWidth={1.5}
              />
              <Line
                x1={width / 2 + 25}
                y1={y - 5}
                x2={width / 2 + 25}
                y2={y + 5}
                stroke="rgba(255, 255, 255, 0.35)"
                strokeWidth={1.5}
              />
            </React.Fragment>
          );
        })}

        {/* Línea de Scrimmage punteada en el tercio inferior */}
        <Line
          x1={0}
          y1={scrimmageY}
          x2={width}
          y2={scrimmageY}
          stroke={COLORS.scrimmageLine}
          strokeWidth={2.5}
          strokeDasharray="6,4"
        />

        {/* Etiqueta de Scrimmage Line */}
        <SvgText
          x={14}
          y={scrimmageY - 6}
          fill={COLORS.scrimmageLine}
          fontSize="9"
          fontWeight="800"
          letterSpacing="1"
        >
          SCRIMMAGE LINE
        </SvgText>

        {/* Bordes laterales del campo */}
        <Line x1={1} y1={0} x2={1} y2={height} stroke="rgba(255,255,255,0.4)" strokeWidth={2} />
        <Line
          x1={width - 1}
          y1={0}
          x2={width - 1}
          y2={height}
          stroke="rgba(255,255,255,0.4)"
          strokeWidth={2}
        />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: COLORS.turfGreenDark,
  },
});
