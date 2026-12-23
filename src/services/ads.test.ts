/** Ödüllü reklam: hazır değilken istenirse SDK başlar, yükleme beklenir. */
type Listener = () => void;
interface FakeAd {
  emit: (type: string) => void;
}

const mockAds: FakeAd[] = [];
const mockInitialize = jest.fn(() => Promise.resolve([]));

jest.mock('react-native', () => ({ Platform: { OS: 'android' }, TurboModuleRegistry: { get: () => ({}) } }));
jest.mock('expo-network', () => ({ getNetworkStateAsync: () => Promise.resolve({ isConnected: true, isInternetReachable: true }) }));
jest.mock('expo-tracking-transparency', () => ({ requestTrackingPermissionsAsync: () => Promise.resolve({}) }));
jest.mock('./music', () => ({ music: { hold: jest.fn() } }));
jest.mock('./analytics', () => ({ track: jest.fn() }));
jest.mock('./store', () => ({ useStore: { getState: () => ({ entitlements: [] }) } }));
jest.mock('react-native-google-mobile-ads', () => {
  const create = (keep: boolean) => () => {
    const listeners: Record<string, Listener[]> = {};
    const emit = (type: string) => (listeners[type] ?? []).forEach((listener) => listener());
    if (keep) mockAds.push({ emit });
    return {
      addAdEventListener: (type: string, listener: Listener) => (listeners[type] ??= []).push(listener),
      load: jest.fn(),
      show: () => {
        emit('earned');
        emit('closed');
        return Promise.resolve();
      },
    };
  };
  return {
    __esModule: true,
    default: () => ({ setRequestConfiguration: () => Promise.resolve(), initialize: mockInitialize }),
    AdsConsent: { requestInfoUpdate: () => Promise.resolve({}), loadAndShowConsentFormIfRequired: () => Promise.resolve({}) },
    AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
    MaxAdContentRating: { G: 'G' },
    AdEventType: { LOADED: 'loaded', ERROR: 'error', CLOSED: 'closed' },
    RewardedAdEventType: { LOADED: 'loaded', EARNED_REWARD: 'earned' },
    RewardedAd: { createForAdRequest: create(true) },
    InterstitialAd: { createForAdRequest: create(false) },
  };
});

const flush = () => jest.advanceTimersByTimeAsync(0);

function load(): typeof import('./ads').ads {
  let ads!: typeof import('./ads').ads;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ads = (require('./ads') as typeof import('./ads')).ads;
  });
  return ads;
}

beforeEach(() => {
  jest.useFakeTimers();
  mockAds.length = 0;
  mockInitialize.mockClear();
});
afterEach(() => {
  jest.clearAllTimers();
  jest.useRealTimers();
});

describe('ads.showRewarded', () => {
  it('SDK başlamadan istenirse başlatır, yüklenince gösterir', async () => {
    const ads = load();
    ads.maybeStart(3);
    expect(mockInitialize).not.toHaveBeenCalled();
    const result = ads.showRewarded();
    await flush();
    expect(mockInitialize).toHaveBeenCalledTimes(1);
    expect(mockAds).toHaveLength(1);
    mockAds[0]!.emit('loaded');
    await expect(result).resolves.toBe('earned');
  });

  it('doldurma yoksa hemen "unavailable" döner; sonraki istek 30 saniyeyi beklemeden yeniden dener', async () => {
    const ads = load();
    const first = ads.showRewarded();
    await flush();
    mockAds[0]!.emit('error');
    await expect(first).resolves.toBe('unavailable');
    const second = ads.showRewarded();
    await flush();
    expect(mockAds).toHaveLength(2);
    mockAds[1]!.emit('loaded');
    await expect(second).resolves.toBe('earned');
  });

  it('yanıt gelmezse sonsuza kadar beklemez', async () => {
    const ads = load();
    const result = ads.showRewarded();
    await jest.advanceTimersByTimeAsync(25_000);
    await expect(result).resolves.toBe('unavailable');
  });

  it('beklerken vazgeçilirse reklam açılmaz, sonrası için saklanır', async () => {
    const ads = load();
    const result = ads.showRewarded();
    await flush();
    ads.cancelRewarded();
    await expect(result).resolves.toBe('cancelled');
    mockAds[0]!.emit('loaded');
    expect(ads.canShowNow()).toBe(true);
  });

  it('SDK başlatılamadıysa sonraki istek yeniden başlatır', async () => {
    const ads = load();
    mockInitialize.mockRejectedValueOnce(new Error('init'));
    await Promise.all([expect(ads.showRewarded()).resolves.toBe('unavailable'), flush()]);
    void ads.showRewarded();
    await flush();
    expect(mockInitialize).toHaveBeenCalledTimes(2);
  });
});
