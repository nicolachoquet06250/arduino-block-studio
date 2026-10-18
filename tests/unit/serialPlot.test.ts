import { describe, expect, it } from 'vitest'
import { parseSerialMetrics, samplesFromEntries, plotFrame, serialSamplesCsv } from '@/services/serialPlot'

describe('SPEC-59: courbes série', () => {
  it('extrait les données numériques nommées et délimitées de la liaison série', () => {
    expect(parseSerialMetrics('temp:24.5;hum:59.8')).toEqual({temp:24.5,hum:59.8})
    expect(parseSerialMetrics('voltage = -1.25e-2 V')).toEqual({voltage:-.0125})
    expect(parseSerialMetrics('26.5,60')).toEqual({'Canal 1':26.5,'Canal 2':60})
    expect(parseSerialMetrics('42')).toEqual({Valeur:42})
  })
  it('ignore les messages non numériques et les commandes envoyées', () => {
    const entries = [
      {id:1,time:100,direction:'system' as const,text:'connecté'},
      {id:2,time:200,direction:'out' as const,text:'TEMP:55'},
      {id:3,time:300,direction:'in' as const,text:'TEMP:25'},
      {id:4,time:400,direction:'in' as const,text:'Bonjour !'},
    ]
    expect(samplesFromEntries(entries)).toEqual([{id:3,at:300,metric:'TEMP',value:25}])
  })
  it('construit plusieurs courbes avec échelle et fenêtre bornées', () => {
    const samples = [
      {id:1,at:100,metric:'TEMP',value:20},{id:1,at:100,metric:'HUM',value:50},
      {id:2,at:200,metric:'TEMP',value:30},{id:2,at:200,metric:'HUM',value:60},
    ]
    const frame = plotFrame(samples,['TEMP','HUM'])
    expect(frame.lines).toHaveLength(2)
    expect(frame.lower).toBeLessThan(20)
    expect(frame.upper).toBeGreaterThan(60)
    expect(frame.lines[0]?.points).toContain(',')
    expect(plotFrame(samples,['TEMP']).lines).toHaveLength(1)
    expect(plotFrame(samples,[]).lines).toHaveLength(0)
  })
  it('exporte les échantillons reçus en CSV avec noms de canaux échappés', () => {
    const csv = serialSamplesCsv([{id:7,at:0,metric:'Capteur "A"',value:5.25}])
    expect(csv).toContain('horodatage;canal;valeur')
    expect(csv).toContain('1970-01-01T00:00:00.000Z;"Capteur ""A""";5.25')
  })
})
