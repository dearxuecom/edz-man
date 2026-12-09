/**
 * #34 关键词多语言同义词断言。
 *
 * overunder / mech / alarm 三条规则原先只有中文关键词，
 * 英文/德文 EDZ 命中不了会落 via:'none' 不产功能行。
 * 本文件锁住：英/德别名可命中 + 规则顺序不回归。
 */
import { describe, expect, it } from 'vitest'
import { inferFeature, KEYWORD_RULES } from './feature-map.js'

const hit = (text: string, poleCount = 2) => inferFeature({ text, poleCount })

describe('overunder 英/德别名', () => {
  it.each([
    'Over/undervoltage release',
    'Over and undervoltage release',
    'Overvoltage and undervoltage release',
    'Undervoltage and overvoltage release',
    'Überspannung und Unterspannung Auslöser',
  ])('「%s」→ 过压脱扣（近似）', (text) => {
    const r = hit(text)
    expect(r.via).toBe('keyword')
    expect(r.target?.featureDefinition).toBe('过压脱扣,2 个连接点')
    expect(r.approximate).toBe(true)
  })

  it('中文原词不回归', () => {
    expect(hit('过欠压一体式脱扣器').target?.featureDefinition).toBe('过压脱扣,2 个连接点')
  })

  it('单边英文仍落 under/over，不被 overunder 抢走', () => {
    expect(hit('Undervoltage release').target?.featureDefinition).toBe('欠压脱扣,2 个连接点')
    expect(hit('Overvoltage release').target?.featureDefinition).toBe('过压脱扣,2 个连接点')
  })

  it('规则顺序：overunder 在 under/over 之前（首命中即返回）', () => {
    const ids = KEYWORD_RULES.map((r) => r.id)
    expect(ids.indexOf('overunder')).toBeLessThan(ids.indexOf('under'))
    expect(ids.indexOf('overunder')).toBeLessThan(ids.indexOf('over'))
  })
})

describe('mech 英/德别名', () => {
  it.each([
    'Padlocking device',
    'Padlock for circuit breaker',
    'Handle locking device',
    'Locking mechanism',
    'Rotary operating handle',
    'Operating handle for MCB',
    'Rotary handle',
    'Drehantrieb für Leitungsschutzschalter',
    'Hängeschloss',
  ])('「%s」→ 机械/系统附件', (text) => {
    const r = hit(text)
    expect(r.via).toBe('keyword')
    expect(r.target?.featureDefinition).toBe('系统附件')
    expect(r.target?.featurePath[0]).toBe('机械')
  })

  it('中文原词不回归', () => {
    expect(hit('手柄锁定装置，适用于各种小型断路器').target?.featureDefinition).toBe('系统附件')
    expect(hit('旋转操作手柄').target?.featureDefinition).toBe('系统附件')
  })

  it('mech 在 breaker 之前：英文兼容性描述不被判成断路器', () => {
    const ids = KEYWORD_RULES.map((r) => r.id)
    expect(ids.indexOf('mech')).toBeLessThan(ids.indexOf('breaker'))
    // 「Operating handle for MCB」含 MCB，但 mech 先接住
    expect(hit('Operating handle for MCB').target?.featureDefinition).toBe('系统附件')
  })
})

describe('alarm 英/德别名', () => {
  it.each([
    'Fault signal contact',
    'Signal contact',
    'Alarm contact',
    'Fault contact',
    'Störmeldekontakt',
  ])('「%s」→ 转换触点,辅助触点', (text) => {
    const r = hit(text)
    expect(r.via).toBe('keyword')
    expect(r.target?.featureDefinition).toBe('转换触点,辅助触点')
    expect(r.target?.symbolName).toBe('W2')
  })

  it('中文原词不回归', () => {
    expect(hit('故障信号触点').target?.featureDefinition).toBe('转换触点,辅助触点')
    expect(hit('报警触点').target?.featureDefinition).toBe('转换触点,辅助触点')
  })

  it('aux 在 alarm 之前：auxiliary contact 仍归 aux', () => {
    const ids = KEYWORD_RULES.map((r) => r.id)
    expect(ids.indexOf('aux')).toBeLessThan(ids.indexOf('alarm'))
    expect(hit('Auxiliary contact').target?.featureDefinition).toBe('常开触点,辅助触点')
  })
})

describe('三条规则均已双语（数据表完整性）', () => {
  it('每条都含至少一个 ASCII 关键词', () => {
    for (const id of ['overunder', 'mech', 'alarm']) {
      const r = KEYWORD_RULES.find((x) => x.id === id)!
      expect(r.keywords.some((k) => /^[\x00-\x7F]+$/.test(k))).toBe(true)
    }
  })
})
