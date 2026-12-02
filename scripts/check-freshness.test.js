const { assertFresh } = require('./check-freshness')

test('允许最新文章处于阈值内', () => {
  const now = new Date('2026-12-02T05:00:00Z').getTime()
  const result = assertFresh(
    [{ pubDate: '2026-12-02T04:30:00Z' }, { pubDate: '2026-12-02T03:00:00Z' }],
    { now, maxAgeHours: 8 }
  )

  expect(result.latest.toISOString()).toBe('2026-12-02T04:30:00.000Z')
  expect(result.ageHours).toBe(0.5)
})

test('拒绝超过阈值的文章数据', () => {
  const now = new Date('2026-12-02T05:00:00Z').getTime()

  expect(() =>
    assertFresh([{ pubDate: '2026-12-01T13:43:10Z' }], { now, maxAgeHours: 8 })
  ).toThrow('文章数据已过期')
})

test('拒绝没有有效发布日期的文章数据', () => {
  expect(() => assertFresh([{ pubDate: 'invalid' }])).toThrow('没有可用的发布日期')
})

test('抓取时间优先用于数据新鲜度判断', () => {
  const now = new Date('2026-12-02T07:00:00Z').getTime()
  const result = assertFresh(
    [{ pubDate: '2026-12-01T16:00:00Z', fetchedAt: '2026-12-02T06:30:00Z' }],
    { now, maxAgeHours: 8 }
  )

  expect(result.latest.toISOString()).toBe('2026-12-02T06:30:00.000Z')
})
