import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName =
  | 'cut' | 'clock' | 'gbp' | 'box' | 'cal' | 'back' | 'check' | 'alert' | 'arrow'
  | 'pin' | 'plus' | 'bell' | 'minus' | 'close' | 'moon' | 'sun'
  | 'home' | 'truck' | 'wrench' | 'users' | 'heart' | 'star' | 'arm' | 'mic' | 'play'
  | 'camera' | 'shield' | 'swap' | 'chat' | 'lock' | 'search';

const BOLD: IconName[] = ['alert', 'check', 'arrow'];
const FILLED: IconName[] = ['play'];

/** Line icons on a 24 by 24 grid. They always sit in the centre of their box. */
export function Icon({ name, size = 20, color = '#202435' }: { name: IconName; size?: number; color?: string }) {
  const sw = BOLD.includes(name) ? 3 : 2;
  const p = { stroke: color, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: FILLED.includes(name) ? color : 'none' };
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
      {name === 'home' && (
        <Path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" {...p} />
      )}
      {name === 'truck' && (
        <>
          <Path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2M15 18H9M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14" {...p} />
          <Circle cx={17} cy={18} r={2} {...p} />
          <Circle cx={7} cy={18} r={2} {...p} />
        </>
      )}
      {name === 'wrench' && (
        <Path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" {...p} />
      )}
      {name === 'users' && (
        <>
          <Path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" {...p} />
          <Circle cx={9} cy={7} r={4} {...p} />
        </>
      )}
      {name === 'heart' && (
        <Path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" {...p} />
      )}
      {name === 'star' && (
        <Path d="M11.53 2.3a.53.53 0 0 1 .95 0l2.31 4.68a2.12 2.12 0 0 0 1.6 1.16l5.16.76a.53.53 0 0 1 .3.9l-3.74 3.64a2.12 2.12 0 0 0-.61 1.88l.88 5.14a.53.53 0 0 1-.77.56l-4.62-2.43a2.12 2.12 0 0 0-1.97 0L6.4 21.01a.53.53 0 0 1-.77-.56l.88-5.14a2.12 2.12 0 0 0-.61-1.88L2.16 9.8a.53.53 0 0 1 .3-.91l5.16-.75a2.12 2.12 0 0 0 1.6-1.16z" {...p} />
      )}
      {name === 'arm' && (
        <Path d="M14.4 14.4 9.6 9.6M18.66 21.49a2 2 0 1 1-2.83-2.83l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.36-6.36a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z" {...p} />
      )}
      {name === 'mic' && (
        <>
          <Path d="M12 19v3M19 10v2a7 7 0 0 1-14 0v-2" {...p} />
          <Rect x={9} y={2} width={6} height={13} rx={3} {...p} />
        </>
      )}
      {name === 'play' && <Path d="M7 4.5v15l12.5-7.5z" {...p} />}
      {name === 'camera' && (
        <>
          <Path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" {...p} />
          <Circle cx={12} cy={13} r={3} {...p} />
        </>
      )}
      {name === 'shield' && (
        <Path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4" {...p} />
      )}
      {name === 'swap' && <Path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" {...p} />}
      {name === 'search' && (
        <>
          <Circle cx={11} cy={11} r={7} {...p} />
          <Path d="m20 20-4.3-4.3" {...p} />
        </>
      )}
      {name === 'chat' && <Path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" {...p} />}
      {name === 'lock' && (
        <>
          <Rect x={3} y={11} width={18} height={11} rx={2} {...p} />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" {...p} />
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
