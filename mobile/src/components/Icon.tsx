import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'cut' | 'clock' | 'gbp' | 'box' | 'cal' | 'back' | 'check' | 'alert' | 'arrow'
  | 'pin' | 'plus' | 'bell' | 'minus' | 'close' | 'moon' | 'sun';

const BOLD: IconName[] = ['alert', 'check', 'arrow'];

/** Line icons on a 24 by 24 grid. They always sit in the centre of their box. */
export function Icon({ name, size = 20, color = '#202435' }: { name: IconName; size?: number; color?: string }) {
  const sw = BOLD.includes(name) ? 3 : 2;
  const p = { stroke: color, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'cut' && (
        <>
          <Circle cx={6} cy={6} r={3} {...p} />
          <Circle cx={6} cy={18} r={3} {...p} />
          <Path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" {...p} />
        </>
      )}
      {name === 'clock' && (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M12 7v5l3 2" {...p} />
        </>
      )}
      {name === 'gbp' && <Path d="M17 7.2A4.2 4.2 0 0 0 9.5 9.6V20M6.5 20h11M6.5 13.5h8" {...p} />}
      {name === 'box' && (
        <Path
          d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73zM12 22V12M3.3 7 12 12l8.7-5"
          {...p}
        />
      )}
      {name === 'cal' && (
        <>
          <Rect x={3} y={4.5} width={18} height={17} rx={3} {...p} />
          <Path d="M16 2.5v4M8 2.5v4M3 10h18" {...p} />
        </>
      )}
      {name === 'back' && <Path d="m15 18-6-6 6-6" {...p} />}
      {name === 'check' && <Path d="M20 6 9 17l-5-5" {...p} />}
      {name === 'alert' && <Path d="M12 7v6M12 17h.01" {...p} />}
      {name === 'arrow' && <Path d="M5 12h14M12 5l7 7-7 7" {...p} />}
      {name === 'pin' && (
        <>
          <Path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0" {...p} />
          <Circle cx={12} cy={10} r={3} {...p} />
        </>
      )}
      {name === 'plus' && <Path d="M5 12h14M12 5v14" {...p} />}
      {name === 'minus' && <Path d="M5 12h14" {...p} />}
      {name === 'close' && <Path d="M18 6 6 18M6 6l12 12" {...p} />}
      {name === 'moon' && <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" {...p} />}
      {name === 'sun' && (
        <>
          <Circle cx={12} cy={12} r={4} {...p} />
          <Path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" {...p} />
        </>
      )}
      {name === 'bell' && (
        <Path
          d="M10.27 21a2 2 0 0 0 3.46 0M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"
          {...p}
        />
      )}
    </Svg>
  );
}
