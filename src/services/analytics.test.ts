import { flatten, setAnalyticsBackend, setUserProps, track, trackScreen, type AnalyticsBackend } from './analytics';

function recorder() {
  const calls: { kind: string; name?: string; params?: Record<string, string | number> }[] = [];
  const backend: AnalyticsBackend = {
    log: (name, params) => void calls.push({ kind: 'log', name, params }),
    setUserProps: (params) => void calls.push({ kind: 'props', params }),
    screen: (name) => void calls.push({ kind: 'screen', name }),
  };
  return { calls, backend };
}

afterEach(() => setAnalyticsBackend(null));

describe('analytics', () => {
  it('sağlayıcı yokken sessizce hiçbir şey yapmaz', () => {
    expect(() => track('shop_view', {})).not.toThrow();
  });

  it('mantıksal değerleri 1/0 yapar, boşları atar', () => {
    expect(flatten({ a: true, b: false, c: 3, d: 'x', e: undefined })).toEqual({ a: 1, b: 0, c: 3, d: 'x' });
  });

  it('olayları, ekranları ve özellikleri sağlayıcıya iletir', () => {
    const { calls, backend } = recorder();
    setAnalyticsBackend(backend);
    track('help_used', { kind: 'hint', method: 'free', mode: 'campaign', level: 12 });
    trackScreen('map');
    setUserProps({ max_level: '13' });
    expect(calls).toEqual([
      { kind: 'log', name: 'help_used', params: { kind: 'hint', method: 'free', mode: 'campaign', level: 12 } },
      { kind: 'screen', name: 'map' },
      { kind: 'props', params: { max_level: '13' } },
    ]);
  });

  it('sağlayıcı hatası oyunu etkilemez', () => {
    setAnalyticsBackend({
      log: () => {
        throw new Error('boom');
      },
      setUserProps: () => Promise.reject(new Error('boom')),
      screen: () => undefined,
    });
    expect(() => track('shop_view', {})).not.toThrow();
    expect(() => setUserProps({ no_ads: '1' })).not.toThrow();
  });
});
