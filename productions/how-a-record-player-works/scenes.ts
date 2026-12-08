export interface CalloutSpec {
  code: string;
  label: string;
  spec: string;
  side: 'left' | 'right';
  screenYRatio: number;
}

export const TURNTABLE_CALLOUTS: CalloutSpec[] = [
  { code: '01', label: '180G VINYL LP', spec: '33⅓ RPM · MICROGROOVE', side: 'left', screenYRatio: 0.24 },
  { code: '02', label: 'ALUMINUM PLATTER', spec: 'DIE-CAST · 1.8 KG FLYWHEEL', side: 'left', screenYRatio: 0.48 },
  { code: '03', label: 'BELT-DRIVE MOTOR', spec: 'SYNCHRONOUS · ISOLATED PULLEY', side: 'left', screenYRatio: 0.72 },
  { code: '04', label: 'S-TUBE TONEARM', spec: '2.0 G TRACKING FORCE', side: 'right', screenYRatio: 0.28 },
  { code: '05', label: 'DIAMOND STYLUS', spec: 'MOVING-MAGNET CARTRIDGE', side: 'right', screenYRatio: 0.52 },
  { code: '06', label: 'WALNUT PLINTH', spec: 'DAMPED CHASSIS & FEET', side: 'right', screenYRatio: 0.74 },
];
