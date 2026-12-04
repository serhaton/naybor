/** Ekran görüntüsü sahneleri: yalnızca ekran görüntüsü modunda açılır. */
import { Redirect } from 'expo-router';

import { SCREENSHOT_MODE } from '@/config';
import { ShotScreen } from '@/screens/ShotScreen';

export default function Route() {
  if (!SCREENSHOT_MODE) return <Redirect href="/" />;
  return <ShotScreen />;
}
