/** İzin sırası: rıza formu → izleme izni; yanıtlanmadan ölçüm başlamaz. */
const mockCalls: string[] = [];
const mockInfo = jest.fn<Promise<object>, []>();
const mockRequest = jest.fn<Promise<{ status: string }>, []>();
const mockGet = jest.fn<Promise<{ status: string }>, []>();
const mockInitialize = jest.fn(() => Promise.resolve([]));

jest.mock('react-native', () => ({ Platform: { OS: 'ios' }, AppState: { currentState: 'active' }, TurboModuleRegistry: { get: () => ({}) } }));
jest.mock('expo-network', () => ({}));
jest.mock('./music', () => ({ music: {} }));
jest.mock('./analytics', () => ({ track: jest.fn() }));
jest.mock('./store', () => ({ useStore: {} }));
jest.mock('expo-tracking-transparency', () => ({
  requestTrackingPermissionsAsync: () => {
    mockCalls.push('tracking');
    return mockRequest();
  },
  getTrackingPermissionsAsync: () => mockGet(),
}));
jest.mock('react-native-google-mobile-ads', () => ({
  __esModule: true,
  default: () => ({ initialize: mockInitialize }),
  AdsConsent: {
    requestInfoUpdate: () => mockInfo(),
    loadAndShowConsentFormIfRequired: () => {
      mockCalls.push('form');
      return Promise.resolve({ privacyOptionsRequirementStatus: 'REQUIRED' });
    },
  },
  AdsConsentPrivacyOptionsRequirementStatus: { REQUIRED: 'REQUIRED' },
}));

function load<T>(path: './adConsent' | './ads'): T {
  let loaded!: T;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require(path) as T;
  });
  return loaded;
}
const consent = () => load<typeof import('./adConsent')>('./adConsent');

beforeEach(() => {
  jest.useFakeTimers();
  mockCalls.length = 0;
  mockInitialize.mockClear();
  mockInfo.mockReset().mockResolvedValue({});
  mockRequest.mockReset().mockResolvedValue({ status: 'denied' });
  mockGet.mockReset().mockResolvedValue({ status: 'undetermined' });
});
afterEach(() => jest.useRealTimers());

it('önce rıza formunu, sonra izleme iznini sorar; ikinci çağrı yeniden sormaz', async () => {
  const { askAdConsent } = consent();
  await expect(askAdConsent()).resolves.toEqual({ privacyOptions: true });
  await askAdConsent();
  expect(mockCalls).toEqual(['form', 'tracking']);
});

it('rıza bilgisi gelmezse izleme izni yine sorulur; sonraki çağrı formu yeniden dener', async () => {
  const { askAdConsent } = consent();
  mockInfo.mockReturnValueOnce(new Promise(() => undefined));
  const first = askAdConsent();
  await jest.advanceTimersByTimeAsync(6_000);
  await first;
  expect(mockCalls).toEqual(['tracking']);
  await askAdConsent();
  expect(mockCalls).toEqual(['tracking', 'form', 'tracking']);
});

it('pencere açılamadıysa yeniden dener', async () => {
  const { askAdConsent } = consent();
  mockRequest.mockResolvedValueOnce({ status: 'undetermined' });
  const asked = askAdConsent();
  await jest.advanceTimersByTimeAsync(1_000);
  await asked;
  expect(mockRequest).toHaveBeenCalledTimes(2);
});

it('trackingAnswered yanıttan önce tamamlanmaz', async () => {
  const { askAdConsent, trackingAnswered } = consent();
  const done = jest.fn();
  void trackingAnswered().then(done);
  await jest.advanceTimersByTimeAsync(0);
  expect(done).not.toHaveBeenCalled();
  await askAdConsent();
  expect(done).toHaveBeenCalled();
});

it('önceki açılışta yanıtlandıysa trackingAnswered hemen tamamlanır', async () => {
  mockGet.mockResolvedValue({ status: 'granted' });
  await expect(consent().trackingAnswered()).resolves.toBeUndefined();
});

it('erken sorulan izinler reklam SDK\'sını başlatmaz', async () => {
  load<typeof import('./ads')>('./ads').ads.askPermissions();
  await jest.advanceTimersByTimeAsync(0);
  expect(mockCalls).toEqual(['form', 'tracking']);
  expect(mockInitialize).not.toHaveBeenCalled();
});
