import { MotorCategory, VisualMode } from '../types/motolens.ts';

export const VISUAL_ASSETS = {
  motoXray: '/src/assets/images/moto_xray_side_1798250510012.jpg',
  motoCutaway: '/src/assets/images/moto_cutaway_engine_1798250508761.jpg',
  motoBebekXray: '/src/assets/images/moto_bebek_xray_1798251531482.jpg',
  motoSportXray: '/src/assets/images/moto_sport_xray_1798251533113.jpg',
  motoKarbuCutaway: '/src/assets/images/moto_karbu_cutaway_1798251533103.jpg',
  partInjector: '/src/assets/images/part_fuel_injector_1798250509937.jpg',
  partFuelPump: '/src/assets/images/part_fuel_pump_1798250512373.jpg',
  partSparkPlug: '/src/assets/images/part_spark_plug_1798250510586.jpg',
  partCvt: '/src/assets/images/part_cvt_assembly_1798250513828.jpg',
} as const;

export const XRAY_COORDS: Record<string, { x: number; y: number; zoom: number }> = {
  radiator_coolant: { x: 290, y: 248, zoom: 2.3 },
  battery_ecu: { x: 416, y: 388, zoom: 2.3 },
  crank_piston: { x: 540, y: 292, zoom: 2.4 },
  spark_plug: { x: 580, y: 246, zoom: 2.6 },
  ignition_coil: { x: 602, y: 274, zoom: 2.4 },
  fuel_injector_assy: { x: 588, y: 312, zoom: 2.5 },
  throttle_body: { x: 618, y: 342, zoom: 2.3 },
  fuel_pump_module: { x: 696, y: 184, zoom: 2.4 },
  air_filter: { x: 730, y: 338, zoom: 2.2 },
  cvt_unit: { x: 670, y: 416, zoom: 2.2 },
  o2_sensor: { x: 482, y: 396, zoom: 2.5 },
  engine_oil: { x: 534, y: 392, zoom: 2.4 },
};

export const CUTAWAY_COORDS: Record<string, { x: number; y: number; zoom: number }> = {
  air_filter: { x: 428, y: 138, zoom: 2.1 },
  throttle_body: { x: 552, y: 128, zoom: 2.4 },
  fuel_injector_assy: { x: 646, y: 132, zoom: 2.6 },
  fuel_pump_module: { x: 626, y: 78, zoom: 2.3 },
  spark_plug: { x: 814, y: 60, zoom: 2.6 },
  ignition_coil: { x: 782, y: 86, zoom: 2.4 },
  crank_piston: { x: 706, y: 256, zoom: 2.2 },
  radiator_coolant: { x: 778, y: 274, zoom: 2.3 },
  cvt_unit: { x: 320, y: 330, zoom: 1.9 },
  o2_sensor: { x: 704, y: 432, zoom: 2.4 },
  engine_oil: { x: 668, y: 408, zoom: 2.2 },
  battery_ecu: { x: 748, y: 396, zoom: 2.3 },
};

export const BEBEK_XRAY_COORDS: Record<string, { x: number; y: number; zoom: number }> = {
  battery_ecu: { x: 348, y: 276, zoom: 2.3 },
  spark_plug: { x: 422, y: 322, zoom: 2.5 },
  crank_piston: { x: 436, y: 356, zoom: 2.4 },
  engine_oil: { x: 498, y: 364, zoom: 2.3 },
  ignition_coil: { x: 468, y: 290, zoom: 2.4 },
  fuel_injector_assy: { x: 512, y: 312, zoom: 2.5 },
  throttle_body: { x: 536, y: 300, zoom: 2.4 },
  air_filter: { x: 594, y: 296, zoom: 2.2 },
  fuel_pump_module: { x: 654, y: 236, zoom: 2.3 },
  o2_sensor: { x: 532, y: 392, zoom: 2.4 },
};

export const SPORT_XRAY_COORDS: Record<string, { x: number; y: number; zoom: number }> = {
  fuel_pump_module: { x: 508, y: 184, zoom: 2.4 },
  battery_ecu: { x: 284, y: 248, zoom: 2.3 },
  air_filter: { x: 436, y: 278, zoom: 2.2 },
  throttle_body: { x: 524, y: 254, zoom: 2.4 },
  fuel_injector_assy: { x: 546, y: 272, zoom: 2.5 },
  spark_plug: { x: 588, y: 244, zoom: 2.6 },
  ignition_coil: { x: 562, y: 226, zoom: 2.4 },
  crank_piston: { x: 562, y: 318, zoom: 2.4 },
  radiator_coolant: { x: 646, y: 268, zoom: 2.4 },
  engine_oil: { x: 506, y: 364, zoom: 2.3 },
  o2_sensor: { x: 530, y: 414, zoom: 2.4 },
};

export const KARBU_CUTAWAY_COORDS: Record<string, { x: number; y: number; zoom: number }> = {
  spark_plug: { x: 494, y: 104, zoom: 2.5 },
  ignition_coil: { x: 548, y: 100, zoom: 2.4 },
  crank_piston: { x: 494, y: 238, zoom: 2.1 },
  throttle_body: { x: 724, y: 172, zoom: 2.4 },
  air_filter: { x: 778, y: 182, zoom: 2.2 },
  engine_oil: { x: 494, y: 384, zoom: 2.2 },
  battery_ecu: { x: 362, y: 196, zoom: 2.3 },
};

export function getStageVisual(
  category: MotorCategory,
  viewMode: VisualMode
): { image: string; coords: Record<string, { x: number; y: number; zoom: number }>; label: string } {
  if (viewMode === 'CUTAWAY') {
    if (category === 'karburator') {
      return {
        image: VISUAL_ASSETS.motoKarbuCutaway,
        coords: KARBU_CUTAWAY_COORDS,
        label: 'Potongan Mesin Karburator',
      };
    }
    return {
      image: VISUAL_ASSETS.motoCutaway,
      coords: CUTAWAY_COORDS,
      label: 'Potongan Mesin 150cc & CVT',
    };
  }
  if (category === 'bebek_injeksi') {
    return {
      image: VISUAL_ASSETS.motoBebekXray,
      coords: BEBEK_XRAY_COORDS,
      label: 'X-Ray Motor Bebek Injeksi',
    };
  }
  if (category === 'sport_injeksi') {
    return {
      image: VISUAL_ASSETS.motoSportXray,
      coords: SPORT_XRAY_COORDS,
      label: 'X-Ray Motor Sport Injeksi',
    };
  }
  if (category === 'karburator') {
    return {
      image: VISUAL_ASSETS.motoKarbuCutaway,
      coords: KARBU_CUTAWAY_COORDS,
      label: 'Skema Mesin Karburator',
    };
  }
  return {
    image: VISUAL_ASSETS.motoXray,
    coords: XRAY_COORDS,
    label: 'X-Ray Motor Matik Injeksi',
  };
}

export function getPartImage(componentId: string, category?: MotorCategory): string {
  if (category === 'karburator' && componentId === 'throttle_body') {
    return VISUAL_ASSETS.motoKarbuCutaway;
  }
  switch (componentId) {
    case 'fuel_injector_assy':
      return VISUAL_ASSETS.partInjector;
    case 'fuel_pump_module':
      return VISUAL_ASSETS.partFuelPump;
    case 'spark_plug':
    case 'ignition_coil':
      return VISUAL_ASSETS.partSparkPlug;
    case 'cvt_unit':
      return VISUAL_ASSETS.partCvt;
    case 'crank_piston':
    case 'throttle_body':
    case 'air_filter':
    case 'o2_sensor':
    case 'engine_oil':
      return category === 'karburator' ? VISUAL_ASSETS.motoKarbuCutaway : VISUAL_ASSETS.motoCutaway;
    default:
      if (category === 'bebek_injeksi') return VISUAL_ASSETS.motoBebekXray;
      if (category === 'sport_injeksi') return VISUAL_ASSETS.motoSportXray;
      return VISUAL_ASSETS.motoXray;
  }
}

export const EXPLODED_PART_CARDS: {
  id: string;
  image: string;
  baseX: number;
  baseY: number;
  targetX: number;
  targetY: number;
  w: number;
  h: number;
  label: string;
}[] = [
  {
    id: 'fuel_pump_module',
    image: VISUAL_ASSETS.partFuelPump,
    baseX: 696,
    baseY: 184,
    targetX: 830,
    targetY: 96,
    w: 170,
    h: 124,
    label: 'Fuel Pump & Filter',
  },
  {
    id: 'spark_plug',
    image: VISUAL_ASSETS.partSparkPlug,
    baseX: 580,
    baseY: 246,
    targetX: 165,
    targetY: 98,
    w: 175,
    h: 126,
    label: 'Busi & Koil HT',
  },
  {
    id: 'fuel_injector_assy',
    image: VISUAL_ASSETS.partInjector,
    baseX: 588,
    baseY: 312,
    targetX: 168,
    targetY: 438,
    w: 175,
    h: 126,
    label: 'Injektor BBM',
  },
  {
    id: 'cvt_unit',
    image: VISUAL_ASSETS.partCvt,
    baseX: 670,
    baseY: 416,
    targetX: 830,
    targetY: 444,
    w: 190,
    h: 128,
    label: 'CVT, Roller & V-Belt',
  },
];
